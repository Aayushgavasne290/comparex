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

@Injectable()
export class AiService {
  private readonly ollamaUrl: string;
  private readonly ollamaModel: string;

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

    this.ollamaModel =
      this.configService?.get<string>('OLLAMA_MODEL') ??
      process.env.OLLAMA_MODEL ??
      'qwen2.5:3b';
  }

  async getStatus(): Promise<AiStatusResponse> {
    const ollamaAvailable = await this.checkOllamaAvailable();
    return {
      provider: ollamaAvailable ? 'ollama' : 'local-knowledge',
      model: this.ollamaModel,
      ollamaAvailable,
    };
  }

  async ask(dto: AskAiDto): Promise<AskAiResponse> {
    const matchedEntries = searchKnowledgeBase(dto.question, 3);
    const matchedTopics = matchedEntries.map((entry) => entry.topic);
    const [highlights, snapshots] = await Promise.all([
      this.safeGetHighlights(),
      this.safeGetProductSnapshots(),
    ]);

    const ollamaAnswer = await this.tryAskOllama(
      dto,
      matchedEntries,
      highlights,
      snapshots,
    );

    if (ollamaAnswer) {
      return {
        answer: ollamaAnswer,
        source: 'ollama',
        model: this.ollamaModel,
        matchedTopics,
      };
    }

    return {
      answer: this.buildFallbackAnswer(
        dto.question,
        matchedEntries,
        highlights,
        snapshots,
      ),
      source: 'local-knowledge',
      model: `${this.ollamaModel} (local fallback)`,
      matchedTopics,
    };
  }

  private async checkOllamaAvailable(): Promise<boolean> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 1800);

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
    dto: AskAiDto,
    matchedEntries: KnowledgeEntry[],
    highlights: HomeHighlightsResponse | null,
    snapshots: LiveProductSnapshots,
  ): Promise<string | null> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);

    const factsText = matchedEntries
      .map((entry) => `- ${entry.topic}: ${entry.summary}`)
      .join('\n');

    const liveRateLines: string[] = [];
    if (highlights?.bestFdRate !== null && highlights?.bestFdRate !== undefined) {
      liveRateLines.push(`Best FD rate: ${highlights.bestFdRate}% p.a.`);
    }
    if (
      highlights?.lowestHomeLoanRate !== null &&
      highlights?.lowestHomeLoanRate !== undefined
    ) {
      liveRateLines.push(
        `Lowest Home Loan rate: ${highlights.lowestHomeLoanRate}% p.a.`,
      );
    }
    if (
      highlights?.bestCashbackRate !== null &&
      highlights?.bestCashbackRate !== undefined
    ) {
      liveRateLines.push(
        `Best Credit Card cashback: ${highlights.bestCashbackRate}%`,
      );
    }

    const systemPrompt = [
      'You are a warm, friendly human-like financial assistant for CompareX, an Indian banking product comparison website.',
      'Speak naturally like a helpful human advisor—conversational, clear, and easy to understand in 2 to 5 concise sentences.',
      'Feel free to answer any question naturally (greetings, personal finance questions, or general questions), and whenever banking, FDs, loans, EMIs, credit cards, CIBIL scores, RBI rules, or CompareX features come up, use the verified CompareX facts and live database numbers below without making up bank rates.',
      '',
      'CompareX Facts & RBI Guidelines:',
      factsText,
      liveRateLines.length > 0
        ? `\nLive Database Highlights:\n${liveRateLines.join('\n')}`
        : '',
      snapshots.loanLines.length > 0
        ? `\nLive CompareX Loans:\n${snapshots.loanLines.join('\n')}`
        : '',
      snapshots.cardLine
        ? `\nLive CompareX Credit Cards:\n${snapshots.cardLine}`
        : '',
      dto.pageContext ? `\nCurrent page: ${dto.pageContext}` : '',
      dto.liveSummary ? `\nUser comparison context: ${dto.liveSummary}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    try {
      const response = await fetch(`${this.ollamaUrl}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          model: this.ollamaModel,
          stream: false,
          options: { temperature: 0.45 },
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
      const content = data.message?.content?.trim();
      return content && content.length > 0 ? content : null;
    } catch {
      return null;
    } finally {
      clearTimeout(timer);
    }
  }

  private buildFallbackAnswer(
    question: string,
    matchedEntries: KnowledgeEntry[],
    highlights: HomeHighlightsResponse | null,
    snapshots: LiveProductSnapshots,
  ): string {
    const lower = question.toLowerCase().trim();

    if (isGreetingQuestion(question)) {
      return "Hey there! I'm doing great and happy to help you out. Ask me anything about comparing Fixed Deposits, planning Loan EMIs, picking the right Credit Card, checking CIBIL rules, or RBI banking safeguards on CompareX.";
    }

    if (/^(thanks|thank you|thx|ok|okay|cool|nice|great|awesome)[!.\s]*$/i.test(lower)) {
      return "You're very welcome! Let me know anytime if you want help comparing rates, checking loan EMIs, or finding the best card for your monthly spend.";
    }

    const primary = matchedEntries[0];
    const secondary = matchedEntries[1];

    const asksAboutRates =
      lower.includes('rate') ||
      lower.includes('best') ||
      lower.includes('today') ||
      lower.includes('highest') ||
      lower.includes('lowest');

    const asksAboutLoans =
      lower.includes('loan') ||
      lower.includes('emi') ||
      lower.includes('home') ||
      lower.includes('car') ||
      lower.includes('vehicle') ||
      lower.includes('personal') ||
      lower.includes('mortgage');

    const asksAboutCards =
      lower.includes('card') ||
      lower.includes('cashback') ||
      lower.includes('reward') ||
      lower.includes('annual fee') ||
      lower.includes('millennia') ||
      lower.includes('supercard') ||
      lower.includes('atlas');

    const parts: string[] = [];

    if (asksAboutRates && highlights) {
      const rateParts: string[] = [];
      if (highlights.bestFdRate !== null) {
        rateParts.push(`Best FD up to ${highlights.bestFdRate}% p.a.`);
      }
      if (highlights.lowestHomeLoanRate !== null) {
        rateParts.push(`Home loans from ${highlights.lowestHomeLoanRate}% p.a.`);
      }
      if (highlights.bestCashbackRate !== null) {
        rateParts.push(`Credit card cashback up to ${highlights.bestCashbackRate}%`);
      }
      if (rateParts.length > 0) {
        parts.push(
          `Right now on CompareX, here are the top numbers: ${rateParts.join(' · ')}.`,
        );
      }
    }

    if (asksAboutLoans && snapshots.loanLines.length > 0) {
      parts.push(
        `Looking at our current lender offers: ${snapshots.loanLines.join(' | ')}.`,
      );
    }

    if (asksAboutCards && snapshots.cardLine) {
      parts.push(`Here is what our card lineup looks like: ${snapshots.cardLine}.`);
    }

    if (primary) {
      parts.push(primary.summary);
    }
    if (secondary && parts.length < 2) {
      parts.push(secondary.summary);
    }

    return parts.join(' ');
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
