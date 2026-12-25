import { Test } from '@nestjs/testing';
import { HomeService } from '../home/home.service';
import { AiService } from './ai.service';
import { searchKnowledgeBase } from './comparex-knowledge';

describe('AiService & CompareX Knowledge Base', () => {
  const mockHomeService = {
    getHighlights: jest.fn(),
  };

  let service: AiService;
  const originalFetch = global.fetch;

  beforeEach(async () => {
    jest.clearAllMocks();
    mockHomeService.getHighlights.mockResolvedValue({
      bestFdRate: 7.65,
      lowestHomeLoanRate: 8.15,
      bestCashbackRate: 5,
      latestUpdatedAt: '2026-12-23T10:00:00.000Z',
      latestVerifiedAt: null,
      recentUpdates: [],
    });

    const moduleRef = await Test.createTestingModule({
      providers: [
        AiService,
        { provide: HomeService, useValue: mockHomeService },
      ],
    }).compile();

    service = moduleRef.get(AiService);
  });

  afterEach(() => {
    global.fetch = originalFetch;
  });

  it('matches relevant CompareX knowledge topics for user questions', () => {
    const dicgcMatches = searchKnowledgeBase('What is DICGC 5 lakh limit?', 2);
    expect(dicgcMatches[0].id).toBe('dicgc');

    const cibilMatches = searchKnowledgeBase('Why do I need a CIBIL score?', 2);
    expect(cibilMatches[0].id).toBe('cibil-score');
  });

  it('uses Ollama Qwen 2.5 response when local Ollama server is reachable', async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        message: {
          content:
            'DICGC insures bank deposits up to ₹5,00,000 per depositor per bank.',
        },
      }),
    }) as unknown as typeof fetch;

    const result = await service.ask({
      question: 'How does DICGC coverage work on CompareX?',
    });

    expect(result.source).toBe('ollama');
    expect(result.answer).toContain('5,00,000');
    expect(result.matchedTopics).toContain('DICGC ₹5 Lakh Insurance Split');
  });

  it('falls back cleanly to grounded local knowledge when Ollama is offline', async () => {
    global.fetch = jest
      .fn()
      .mockRejectedValue(new Error('connect ECONNREFUSED')) as unknown as typeof fetch;

    const result = await service.ask({
      question: 'What are the best rates today on CompareX?',
    });

    expect(result.source).toBe('local-knowledge');
    expect(result.answer).toContain('7.65%');
    expect(result.answer).toContain('8.15%');
    expect(result.answer).toContain('5%');
  });

  it('declines off-topic non-banking questions without calling Ollama', async () => {
    const fetchSpy = jest.fn();
    global.fetch = fetchSpy as unknown as typeof fetch;

    const result = await service.ask({
      question: 'Give me a pasta food recipe and write Python bubble sort code.',
    });

    expect(fetchSpy).not.toHaveBeenCalled();
    expect(result.source).toBe('local-knowledge');
    expect(result.matchedTopics).toEqual([]);
    expect(result.answer).toContain('only answer basic questions related to CompareX');
  });

  it('replies politely to basic greetings with banking scope guidance', async () => {
    const fetchSpy = jest.fn();
    global.fetch = fetchSpy as unknown as typeof fetch;

    const result = await service.ask({ question: 'hello' });

    expect(fetchSpy).not.toHaveBeenCalled();
    expect(result.source).toBe('local-knowledge');
    expect(result.answer).toContain('CompareX Banking Assistant');
  });

  it('reports ollamaAvailable=false when /api/tags is unreachable', async () => {
    global.fetch = jest
      .fn()
      .mockRejectedValue(new Error('connect ECONNREFUSED')) as unknown as typeof fetch;

    const status = await service.getStatus();

    expect(status.ollamaAvailable).toBe(false);
    expect(status.provider).toBe('local-knowledge');
    expect(status.model).toBe('qwen2.5:3b');
  });
});
