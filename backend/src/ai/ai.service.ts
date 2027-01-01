import { Injectable, Optional } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { CardsService } from '../cards/cards.service';
import { HomeHighlightsResponse, HomeService } from '../home/home.service';
import { LoanType } from '../loans/loan-product.entity';
import { LoanOfferItem, LoansService } from '../loans/loans.service';
import {
  isGreetingQuestion,
  KnowledgeEntry,
  searchKnowledgeBase,
} from './comparex-knowledge';
import { AskAiDto } from './dto/ask-ai.dto';

export interface AiStatusResponse {
  provider: 'ollama' | 'local-knowledge';
  model: string;
  ollamaAvailable: boolean;
}

export interface AskAiResponse {
  answer: string;
  source: 'ollama' | 'local-knowledge';
  model: string;
  matchedTopics: string[];
  latencyMs?: number;
  cached?: boolean;
}

interface OllamaTagsResponse {
  models?: Array<{ name?: string }>;
}

interface OllamaChatResponse {
  message?: { content?: string };
}

interface LiveProductSnapshots {
  loanLines: string[];
  cardLine: string | null;
}

interface CachedEntry<T> {
  value: T;
  expiresAt: number;
}

interface QuestionIntent {
  asksRatesOrOverview: boolean;
  asksLoans: boolean;
  asksCards: boolean;
  asksDeposits: boolean;
}

const SNAPSHOT_TTL_MS = 60_000;
const ANSWER_CACHE_TTL_MS = 5 * 60_000;
const MAX_ANSWER_CACHE_SIZE = 100;
const CUSTOM_MODEL_NAME = 'comparex-qwen';

@Injectable()
export class AiService {
  private readonly ollamaUrl: string;
  private readonly ollamaModel: string;
  private readonly explicitModelConfigured: boolean;
  private detectedModel: string | null = null;

  private highlightsCache: CachedEntry<HomeHighlightsResponse | null> | null =
    null;
  private snapshotsCache: CachedEntry<LiveProductSnapshots> | null = null;
  private readonly answerCache = new Map<string, CachedEntry<AskAiResponse>>();

  constructor(
    private readonly homeService: HomeService,
    @Optional() private readonly configService?: ConfigService,
    @Optional() private readonly loansService?: LoansService,
    @Optional() private readonly cardsService?: CardsService,
  ) {
    this.ollamaUrl = (
      this.configService?.get<string>('OLLAMA_URL') ??
      process.env.OLLAMA_URL ??
      'http://127.0.0.1:11434'
    ).replace(/\/+$/, '');

    const envModel =
      this.configService?.get<string>('OLLAMA_MODEL') ??
      process.env.OLLAMA_MODEL;
    this.explicitModelConfigured = Boolean(envModel && envModel.trim());
    this.ollamaModel = envModel?.trim() || 'qwen2.5:3b';
  }

  private getActiveModel(): string {
    if (this.explicitModelConfigured) {
      return this.ollamaModel;
    }
    return this.detectedModel ?? this.ollamaModel;
  }

  async getStatus(): Promise<AiStatusResponse> {
    const ollamaAvailable = await this.checkOllamaAvailable();
    return {
      provider: ollamaAvailable ? 'ollama' : 'local-knowledge',
      model: this.getActiveModel(),
      ollamaAvailable,
    };
  }

  async ask(dto: AskAiDto): Promise<AskAiResponse> {
    const startedAt = Date.now();
    const activeModel = this.getActiveModel();
    const cacheKey = this.buildAnswerCacheKey(activeModel, dto);
    const cached = this.getCachedAnswer(cacheKey);
    if (cached) {
      return {
        ...cached,
        cached: true,
        latencyMs: Date.now() - startedAt,
      };
    }

    const intent = this.classifyIntent(dto.question);
    const matchedEntries = searchKnowledgeBase(dto.question, 2);
    const matchedTopics = matchedEntries.map((entry) => entry.topic);

    const needsHighlights =
      intent.asksRatesOrOverview ||
      intent.asksLoans ||
      intent.asksCards ||
      intent.asksDeposits;
    const needsSnapshots =
      intent.asksRatesOrOverview || intent.asksLoans || intent.asksCards;

    const [highlights, snapshots] = await Promise.all([
      needsHighlights ? this.getCachedHighlights() : Promise.resolve(null),
      needsSnapshots
        ? this.getCachedSnapshots()
        : Promise.resolve({ loanLines: [], cardLine: null }),
    ]);

    const ollamaAnswer = await this.tryAskOllama(
      activeModel,
      dto,
      intent,
      matchedEntries,
      highlights,
      snapshots,
    );

    if (ollamaAnswer) {
      const result: AskAiResponse = {
        answer: ollamaAnswer,
        source: 'ollama',
        model: activeModel,
        matchedTopics,
        latencyMs: Date.now() - startedAt,
        cached: false,
      };
      this.setCachedAnswer(cacheKey, result);
      return result;
    }

    const fallbackResult: AskAiResponse = {
      answer: this.buildFallbackAnswer(
        dto.question,
        intent,
        matchedEntries,
        highlights,
        snapshots,
      ),
      source: 'local-knowledge',
      model: `${activeModel} (local fallback)`,
      matchedTopics,
      latencyMs: Date.now() - startedAt,
      cached: false,
    };
    this.setCachedAnswer(cacheKey, fallbackResult);
    return fallbackResult;
  }

  private classifyIntent(question: string): QuestionIntent {
    const lower = question.toLowerCase().trim();
    const asksRatesOrOverview =
      /\b(rate|rates|best|today|highest|lowest|comparex|what is|what does|how it works|overview|features|tools)\b/.test(
        lower,
      );
    const asksLoans =
      /\b(loan|loans|emi|emis|home|car|vehicle|personal|gold|ltv|mortgage|prepay|prepayment|borrow|lender)\b/.test(
        lower,
      );
    const asksCards =
      /\b(card|cards|cashback|reward|rewards|annual fee|millennia|supercard|atlas|combo)\b/.test(
        lower,
      );
    const asksDeposits =
      /\b(fd|fds|fixed deposit|savings|80tta|80ttb|dicgc|bsbda|zero balance)\b/.test(
        lower,
      );

    return { asksRatesOrOverview, asksLoans, asksCards, asksDeposits };
  }

  private buildAnswerCacheKey(model: string, dto: AskAiDto): string {
    const q = dto.question.trim().toLowerCase().replace(/\s+/g, ' ');
    const page = (dto.pageContext ?? '').trim().toLowerCase();
    const summary = (dto.liveSummary ?? '').trim().toLowerCase();
    return `${model}::${q}::${page}::${summary}`;
  }

  private getCachedAnswer(key: string): AskAiResponse | null {
    const entry = this.answerCache.get(key);
    if (!entry) return null;
    if (Date.now() > entry.expiresAt) {
      this.answerCache.delete(key);
      return null;
    }
    return entry.value;
  }

  private setCachedAnswer(key: string, value: AskAiResponse): void {
    if (this.answerCache.size >= MAX_ANSWER_CACHE_SIZE) {
      const oldestKey = this.answerCache.keys().next().value;
      if (oldestKey !== undefined) {
        this.answerCache.delete(oldestKey);
      }
    }
    this.answerCache.set(key, {
      value,
      expiresAt: Date.now() + ANSWER_CACHE_TTL_MS,
    });
  }

  private async checkOllamaAvailable(): Promise<boolean> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 1500);

    try {
      const response = await fetch(`${this.ollamaUrl}/api/tags`, {
        method: 'GET',
        signal: controller.signal,
      });
      if (!response.ok) {
        return false;
      }

      const data = (await response.json()) as OllamaTagsResponse;
      const models = data.models ?? [];
      if (models.length === 0) {
        return false;
      }

      if (!this.explicitModelConfigured) {
        const hasCustomTrained = models.some((item) =>
          (item.name ?? '').toLowerCase().startsWith(CUSTOM_MODEL_NAME),
        );
        if (hasCustomTrained) {
          this.detectedModel = CUSTOM_MODEL_NAME;
          return true;
        }
      }

      const baseName = this.ollamaModel.split(':')[0].toLowerCase();
      return models.some((item) =>
        (item.name ?? '').toLowerCase().startsWith(baseName),
      );
    } catch {
      return false;
    } finally {
      clearTimeout(timer);
    }
  }

  private async tryAskOllama(
    model: string,
    dto: AskAiDto,
    intent: QuestionIntent,
    matchedEntries: KnowledgeEntry[],
    highlights: HomeHighlightsResponse | null,
    snapshots: LiveProductSnapshots,
  ): Promise<string | null> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 18000);

    const factsText = matchedEntries
      .map((entry) => {
        const topBullets = entry.bullets
          .slice(0, 2)
          .map((bullet) => `  * ${bullet}`)
          .join('\n');
        return `- ${entry.topic}: ${entry.summary}${topBullets ? `\n${topBullets}` : ''}`;
      })
      .join('\n');

    const liveRateLines: string[] = [];
    if (highlights?.bestFdRate !== null && highlights?.bestFdRate !== undefined) {
      liveRateLines.push(`Best FD: ${highlights.bestFdRate}% p.a.`);
    }
    if (
      highlights?.lowestHomeLoanRate !== null &&
      highlights?.lowestHomeLoanRate !== undefined
    ) {
      liveRateLines.push(`Lowest Home Loan: ${highlights.lowestHomeLoanRate}% p.a.`);
    }
    if (
      highlights?.bestCashbackRate !== null &&
      highlights?.bestCashbackRate !== undefined
    ) {
      liveRateLines.push(`Best Card Cashback: ${highlights.bestCashbackRate}%`);
    }

    const relevantLoanLines =
      intent.asksLoans || intent.asksRatesOrOverview ? snapshots.loanLines : [];
    const relevantCardLine =
      intent.asksCards || intent.asksRatesOrOverview ? snapshots.cardLine : null;

    const systemPrompt = [
      'You are CompareX AI, a crisp and accurate Indian banking assistant for CompareX.',
      'Format cleanly without clutter: give 1 direct opening sentence + up to 3 short bullet points (`- ...`). Bold key numbers/rates and cite exact paths (/fd-compare, /loans, /cards, /dashboard). Never invent rates.',
      '',
      'Verified CompareX Facts:',
      factsText,
      liveRateLines.length > 0
        ? `\nLive Highlights: ${liveRateLines.join(' | ')}`
        : '',
      relevantLoanLines.length > 0
        ? `\nLive Loans: ${relevantLoanLines.join(' | ')}`
        : '',
      relevantCardLine ? `\nLive Cards: ${relevantCardLine}` : '',
      dto.pageContext ? `\nPage: ${dto.pageContext}` : '',
      dto.liveSummary ? `\nComparison context: ${dto.liveSummary}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    try {
      const response = await fetch(`${this.ollamaUrl}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          model,
          stream: false,
          keep_alive: '15m',
          options: {
            temperature: 0.2,
            top_p: 0.85,
            repeat_penalty: 1.08,
            num_ctx: 1024,
            num_predict: 165,
          },
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: dto.question },
          ],
        }),
      });

      if (!response.ok) {
        return null;
      }

      const data = (await response.json()) as OllamaChatResponse;
      const content = data.message?.content?.replace(/\\n/g, '\n').trim();
      return content && content.length > 0 ? content : null;
    } catch {
      return null;
    } finally {
      clearTimeout(timer);
    }
  }

  private buildFallbackAnswer(
    question: string,
    intent: QuestionIntent,
    matchedEntries: KnowledgeEntry[],
    highlights: HomeHighlightsResponse | null,
    snapshots: LiveProductSnapshots,
  ): string {
    const lower = question.toLowerCase().trim();

    if (isGreetingQuestion(question)) {
      return "Hey there! I'm happy to help you compare Indian banking products cleanly.\n- Ask about **Fixed Deposits & Savings Banks** (`/fd-compare`), **Loans, EMI & Gold LTV** (`/loans`), **Credit Cards** (`/cards`), or **RBI consumer rules**.";
    }

    if (
      /^(thanks|thank you|thx|ok|okay|cool|nice|great|awesome)[!.\s]*$/i.test(
        lower,
      )
    ) {
      return "You're very welcome! Ask anytime if you want help comparing FD returns, Loan EMIs, Gold Loan LTV, or Credit Card cashback.";
    }

    const lines: string[] = [];
    const primary = matchedEntries[0];

    if (primary) {
      lines.push(primary.summary);
      for (const bullet of primary.bullets.slice(0, 3)) {
        lines.push(`- ${bullet}`);
      }
    }

    if (intent.asksRatesOrOverview && highlights) {
      const rateParts: string[] = [];
      if (highlights.bestFdRate !== null) {
        rateParts.push(`Best FD up to **${highlights.bestFdRate}% p.a.**`);
      }
      if (highlights.lowestHomeLoanRate !== null) {
        rateParts.push(`Home loans from **${highlights.lowestHomeLoanRate}% p.a.**`);
      }
      if (highlights.bestCashbackRate !== null) {
        rateParts.push(`Credit card cashback up to **${highlights.bestCashbackRate}%**`);
      }
      if (rateParts.length > 0) {
        lines.push(`- **Live Highlights**: ${rateParts.join(' · ')}`);
      }
    }

    if (intent.asksLoans && snapshots.loanLines.length > 0) {
      lines.push(`- **Live Lenders**: ${snapshots.loanLines.join(' | ')}`);
    }

    if (intent.asksCards && snapshots.cardLine) {
      lines.push(`- **Live Cards**: ${snapshots.cardLine}`);
    }

    return lines.join('\n');
  }

  private async getCachedHighlights(): Promise<HomeHighlightsResponse | null> {
    if (this.highlightsCache && Date.now() < this.highlightsCache.expiresAt) {
      return this.highlightsCache.value;
    }
    const value = await this.safeGetHighlights();
    this.highlightsCache = {
      value,
      expiresAt: Date.now() + SNAPSHOT_TTL_MS,
    };
    return value;
  }

  private async getCachedSnapshots(): Promise<LiveProductSnapshots> {
    if (this.snapshotsCache && Date.now() < this.snapshotsCache.expiresAt) {
      return this.snapshotsCache.value;
    }
    const value = await this.safeGetProductSnapshots();
    this.snapshotsCache = {
      value,
      expiresAt: Date.now() + SNAPSHOT_TTL_MS,
    };
    return value;
  }

  private async safeGetHighlights(): Promise<HomeHighlightsResponse | null> {
    try {
      return await this.homeService.getHighlights();
    } catch {
      return null;
    }
  }

  private formatLoanTopOffers(
    label: string,
    offers: LoanOfferItem[],
  ): string | null {
    if (!offers || offers.length === 0) {
      return null;
    }
    const cleanOffers = offers.filter(
      (item) => !item.bankName.toLowerCase().includes('(sample)'),
    );
    const chosen = (cleanOffers.length > 0 ? cleanOffers : offers).slice(0, 3);
    const summary = chosen
      .map(
        (item) =>
          `${item.bankName} ${item.interestRate}% (fee ${item.processingFeePercent}%, CIBIL ${item.minCibilScore}+)`,
      )
      .join(', ');
    return `${label}: ${summary}`;
  }

  private async safeGetProductSnapshots(): Promise<LiveProductSnapshots> {
    const loanLines: string[] = [];
    let cardLine: string | null = null;

    if (this.loansService) {
      try {
        const [homeRes, carRes, personalRes] = await Promise.all([
          this.loansService.compareLoans({
            loanType: LoanType.HOME,
            amount: 3000000,
            tenureMonths: 240,
          }),
          this.loansService.compareLoans({
            loanType: LoanType.CAR,
            amount: 800000,
            tenureMonths: 60,
          }),
          this.loansService.compareLoans({
            loanType: LoanType.PERSONAL,
            amount: 500000,
            tenureMonths: 36,
          }),
        ]);

        const homeText = this.formatLoanTopOffers(
          'Home Loans (Rs 30L/20y)',
          homeRes.offers,
        );
        const carText = this.formatLoanTopOffers(
          'Car Loans (Rs 8L/5y)',
          carRes.offers,
        );
        const personalText = this.formatLoanTopOffers(
          'Personal Loans (Rs 5L/3y)',
          personalRes.offers,
        );

        if (homeText) loanLines.push(homeText);
        if (carText) loanLines.push(carText);
        if (personalText) loanLines.push(personalText);
      } catch {
        // Ignore optional loan DB snapshot error so AI still answers cleanly
      }
    }

    if (this.cardsService) {
      try {
        const cardsRes = await this.cardsService.compareCards({
          food: 12000,
          fuel: 6000,
          shopping: 15000,
          travel: 8000,
          other: 9000,
        });
        if (cardsRes.cards.length > 0) {
          const cardsSummary = cardsRes.cards
            .slice(0, 5)
            .map(
              (card) =>
                `${card.cardName} (Rs ${card.annualFee} fee, ${card.rewardRateDisplay} ${card.bestRewardLabel}, CIBIL ${card.minCibilScore}+)`,
            )
            .join(', ');
          cardLine = `Credit Cards: ${cardsSummary}`;
        }
      } catch {
        // Ignore optional card DB snapshot error so AI still answers cleanly
      }
    }

    return { loanLines, cardLine };
  }
}
