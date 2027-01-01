import { Test } from '@nestjs/testing';
import { CardsService } from '../cards/cards.service';
import { HomeService } from '../home/home.service';
import { LoanType } from '../loans/loan-product.entity';
import { LoansService } from '../loans/loans.service';
import { AiService } from './ai.service';
import {
  isCompareXBankingQuestion,
  searchKnowledgeBase,
} from './comparex-knowledge';

describe('AiService & CompareX Knowledge Base', () => {
  const mockHomeService = {
    getHighlights: jest.fn(),
  };
  const mockLoansService = {
    compareLoans: jest.fn(),
  };
  const mockCardsService = {
    compareCards: jest.fn(),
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

    mockLoansService.compareLoans.mockImplementation(
      async (query: { loanType: LoanType }) => ({
        loanType: query.loanType,
        amount: 3000000,
        tenureMonths: 240,
        cibilScore: null,
        count: 1,
        offers:
          query.loanType === LoanType.HOME
            ? [
                {
                  bankName: 'Bajaj Finance',
                  interestRate: 8.15,
                  processingFeePercent: 0,
                  minCibilScore: 720,
                },
              ]
            : query.loanType === LoanType.CAR
              ? [
                  {
                    bankName: 'State Bank of India',
                    interestRate: 8.75,
                    processingFeePercent: 0,
                    minCibilScore: 680,
                  },
                ]
              : [
                  {
                    bankName: 'HDFC Bank',
                    interestRate: 10.65,
                    processingFeePercent: 1.25,
                    minCibilScore: 730,
                  },
                ],
      }),
    );

    mockCardsService.compareCards.mockResolvedValue({
      monthlySpend: 50000,
      annualSpend: 600000,
      cibilScore: null,
      count: 2,
      cards: [
        {
          cardName: 'HDFC Millennia',
          annualFee: 1000,
          rewardRateDisplay: 'Up to 5.0%',
          bestRewardLabel: 'Shopping',
          minCibilScore: 720,
        },
        {
          cardName: 'SBI Cashback Card',
          annualFee: 999,
          rewardRateDisplay: 'Up to 5.0%',
          bestRewardLabel: 'Food & Shopping',
          minCibilScore: 730,
        },
      ],
      bestTwoCardCombo: null,
    });

    const moduleRef = await Test.createTestingModule({
      providers: [
        AiService,
        { provide: HomeService, useValue: mockHomeService },
        { provide: LoansService, useValue: mockLoansService },
        { provide: CardsService, useValue: mockCardsService },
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

  it('auto-selects comparex-qwen when present in Ollama and caches repeat answers', async () => {
    const fetchMock = jest
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          models: [{ name: 'comparex-qwen:latest' }, { name: 'qwen2.5:3b' }],
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          message: {
            content:
              'CompareX compares FDs, Savings, Loans, and Cards.\n- **FD & Savings**: Quarterly compounding and 80TTA tax checks.',
          },
        }),
      });
    global.fetch = fetchMock as unknown as typeof fetch;

    const status = await service.getStatus();
    expect(status.ollamaAvailable).toBe(true);
    expect(status.model).toBe('comparex-qwen');

    const first = await service.ask({
      question: 'What does CompareX do?',
    });
    expect(first.source).toBe('ollama');
    expect(first.model).toBe('comparex-qwen');
    expect(first.cached).toBe(false);

    const second = await service.ask({
      question: '  what does comparex do? ',
    });
    expect(second.cached).toBe(true);
    expect(second.answer).toBe(first.answer);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('matches specialized RBI rules for loans and credit cards', () => {
    const rbiLoanMatches = searchKnowledgeBase(
      'What are RBI KFS and foreclosure rules for home loans?',
      2,
    );
    expect(rbiLoanMatches[0].id).toBe('rbi-guidelines');

    const rbiCardMatches = searchKnowledgeBase(
      'What is the RBI 7 day credit card closure rule and minimum due rule?',
      2,
    );
    expect(rbiCardMatches[0].id).toBe('rbi-card-rules');

    const goldMatches = searchKnowledgeBase(
      'How does a Gold Loan 75% LTV help build low CIBIL?',
      2,
    );
    expect(goldMatches[0].id).toBe('gold-loans');
  });

  it('includes live database loan and credit card offers in fallback and Ollama prompt', async () => {
    global.fetch = jest
      .fn()
      .mockRejectedValue(new Error('connect ECONNREFUSED')) as unknown as typeof fetch;

    const loanResult = await service.ask({
      question: 'Which bank offers the lowest home loan rate?',
    });
    expect(loanResult.answer).toContain('Bajaj Finance 8.15%');
    expect(loanResult.answer).toContain('CIBIL 720+');

    const cardResult = await service.ask({
      question: 'Which credit cards have the highest cashback on CompareX?',
    });
    expect(cardResult.answer).toContain('HDFC Millennia');
    expect(cardResult.answer).toContain('SBI Cashback Card');
  });

  it('passes general and personal finance questions openly to Ollama Qwen for natural human replies', async () => {
    const fetchSpy = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        message: {
          content:
            'Hey! A simple way to start saving is setting aside 20% of your monthly income into a high-yield FD first.',
        },
      }),
    });
    global.fetch = fetchSpy as unknown as typeof fetch;

    const result = await service.ask({
      question: 'How should a beginner start saving monthly?',
    });

    expect(fetchSpy).toHaveBeenCalledTimes(1);
    expect(result.source).toBe('ollama');
    expect(result.answer).toContain('saving');
  });

  it('replies warmly in human form to greetings and thanks when Ollama is offline', async () => {
    global.fetch = jest
      .fn()
      .mockRejectedValue(new Error('connect ECONNREFUSED')) as unknown as typeof fetch;

    const greetResult = await service.ask({ question: 'hello' });
    expect(greetResult.source).toBe('local-knowledge');
    expect(greetResult.answer).toContain('happy to help');

    const thanksResult = await service.ask({ question: 'thanks!' });
    expect(thanksResult.source).toBe('local-knowledge');
    expect(thanksResult.answer).toContain('welcome');
  });

  it('matches savings accounts, zero-balance BSBDA, and 80TTA/80TTB tax knowledge', async () => {
    const matches = searchKnowledgeBase(
      'Which zero balance savings account works with 80TTA deduction?',
      2,
    );
    expect(matches[0].id).toBe('savings-accounts');
    expect(
      isCompareXBankingQuestion(
        'What is the Section 80TTA deduction limit on savings interest?',
      ),
    ).toBe(true);
    expect(
      isCompareXBankingQuestion(
        'Does Kotak 811 offer a zero balance BSBDA savings account?',
      ),
    ).toBe(true);

    global.fetch = jest
      .fn()
      .mockRejectedValue(new Error('connect ECONNREFUSED')) as unknown as typeof fetch;

    const savingsResult = await service.ask({
      question: 'Explain bank savings account rates and 80TTA exemption',
    });
    expect(savingsResult.source).toBe('local-knowledge');
    expect(savingsResult.answer).toContain('80TTA');
    expect(savingsResult.answer).toContain('80TTB');
    expect(savingsResult.answer).toContain('/fd-compare');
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
