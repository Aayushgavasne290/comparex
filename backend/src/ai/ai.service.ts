import { Injectable, Optional } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { HomeHighlightsResponse, HomeService } from '../home/home.service';
import {
  isCompareXBankingQuestion,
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

@Injectable()
export class AiService {
  private readonly ollamaUrl: string;
  private readonly ollamaModel: string;

  constructor(
    private readonly homeService: HomeService,
    @Optional() private readonly configService?: ConfigService,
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
    if (isGreetingQuestion(dto.question)) {
      return {
        answer:
          'Hello! I am the CompareX Banking Assistant. Ask me basic questions about CompareX or banking products: Fixed Deposits & DICGC safety, Loans & EMI, Credit Card rewards, CIBIL score requirements, or RBI consumer guidelines.',
        source: 'local-knowledge',
        model: `${this.ollamaModel} (scoped assistant)`,
        matchedTopics: ['About CompareX'],
      };
    }

    if (!isCompareXBankingQuestion(dto.question, dto.pageContext)) {
      return {
        answer:
          'I can only answer basic questions related to CompareX and banking topics (Fixed Deposits, Loans & EMI, Credit Cards, CIBIL score, and RBI guidelines). Please ask about CompareX tools, interest rates, eligibility, or banking rules—for example: "What are today\'s best rates?", "How is EMI calculated?", or "How does DICGC ₹5 lakh insurance work?"',
        source: 'local-knowledge',
        model: `${this.ollamaModel} (scope guard)`,
        matchedTopics: [],
      };
    }

    const matchedEntries = searchKnowledgeBase(dto.question, 3);
    const matchedTopics = matchedEntries.map((entry) => entry.topic);
    const highlights = await this.safeGetHighlights();

    const ollamaAnswer = await this.tryAskOllama(
      dto,
      matchedEntries,
      highlights,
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
      'You are the CompareX Banking Assistant for an Indian banking product comparison website.',
      'Strict Scope: ONLY answer basic questions about CompareX website features, Fixed Deposits, Loans & EMI, Credit Cards, CIBIL scores, and RBI consumer banking guidelines.',
      'If the user asks anything unrelated to CompareX or banking (such as coding, general knowledge, sports, movies, recipes, or trivia), politely decline in one sentence and ask them to ask a CompareX or banking question.',
      'Keep replies simple, basic, and accurate in 2 to 4 plain sentences using only the verified CompareX facts and live data below.',
      '',
      'CompareX Facts:',
      factsText,
      liveRateLines.length > 0
        ? `\nLive Database Highlights:\n${liveRateLines.join('\n')}`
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
          options: { temperature: 0.2 },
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
  ): string {
    const primary = matchedEntries[0];
    const secondary = matchedEntries[1];
    const lower = question.toLowerCase();

    const asksAboutRates =
      lower.includes('rate') ||
      lower.includes('best') ||
      lower.includes('today') ||
      lower.includes('highest') ||
      lower.includes('lowest');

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
        parts.push(`Current CompareX database highlights: ${rateParts.join(' · ')}.`);
      }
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
}
