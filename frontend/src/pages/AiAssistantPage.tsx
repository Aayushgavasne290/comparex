import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AiStatusResponse,
  askCompareXAi,
  getAiStatus,
} from '../api/ai';
import { Navbar } from '../components/Navbar';
import { AiCompanionIllustration } from '../components/illustrations/FlowStateIllustrations';
import { CompareXLogo } from '../components/ui/CompareXLogo';
import { FormattedAiText } from '../components/ui/FormattedAiText';
import {
  AI_FAQ_CATEGORIES,
  AiFaqCategory,
  STRUCTURED_AI_FAQS,
} from '../data/aiFaqs';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  source?: 'ollama' | 'local-knowledge';
  model?: string;
  matchedTopics?: string[];
  latencyMs?: number;
  cached?: boolean;
}

const STARTER_QUESTIONS = [
  'What does the CompareX website do?',
  "What are today's best rates on CompareX?",
  'Compare Fixed Deposits vs Savings Banks & Sec 80TTA',
  'How are Loan EMIs and Total Borrowing Cost calculated?',
  'How can a Gold Loan 75% LTV help a low CIBIL score?',
  'How does CompareX rank credit cards?',
] as const;

const WELCOME_MESSAGE: ChatMessage = {
  id: 'welcome',
  role: 'assistant',
  content:
    "Hi! I'm the **CompareX AI Assistant** powered by customized **Qwen 2.5** (`comparex-qwen`).\n- Ask concise questions about **FD & Savings Banks** (`/fd-compare`), **Loans, EMI & Gold LTV** (`/loans`), **Credit Cards** (`/cards`), or **what CompareX does**.\n- You can also browse the structured topic FAQs right below the chat.",
  source: 'local-knowledge',
  matchedTopics: ['About CompareX'],
};

export function AiAssistantPage() {
  const [status, setStatus] = useState<AiStatusResponse | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([WELCOME_MESSAGE]);
  const [input, setInput] = useState('');
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [faqCategory, setFaqCategory] = useState<AiFaqCategory>('ALL');
  const [expandedFaqId, setExpandedFaqId] = useState<string | null>(
    STRUCTURED_AI_FAQS[0].id,
  );
  const chatSectionRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    let active = true;
    getAiStatus()
      .then((res) => {
        if (active) setStatus(res);
      })
      .catch(() => {
        if (active) setStatus(null);
      });
    return () => {
      active = false;
    };
  }, []);

  const visibleFaqs = useMemo(
    () =>
      faqCategory === 'ALL'
        ? STRUCTURED_AI_FAQS
        : STRUCTURED_AI_FAQS.filter((item) => item.category === faqCategory),
    [faqCategory],
  );

  const sendQuestion = async (rawQuestion: string) => {
    const trimmed = rawQuestion.trim();
    if (!trimmed || asking) return;

    setError(null);
    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: trimmed,
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setAsking(true);

    try {
      const response = await askCompareXAi({
        question: trimmed,
        pageContext: 'ai-assistant',
      });

      const assistantMsg: ChatMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        content: response.answer,
        source: response.source,
        model: response.model,
        matchedTopics: response.matchedTopics,
        latencyMs: response.latencyMs,
        cached: response.cached,
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err) {
      const isTimeout =
        typeof err === 'object' &&
        err !== null &&
        'code' in err &&
        err.code === 'ECONNABORTED';
      setError(
        isTimeout
          ? 'The AI model is still warming up and took too long to respond. Please try sending your question again.'
          : 'Could not reach the CompareX AI endpoint. Make sure the backend server is running on port 3000.',
      );
    } finally {
      setAsking(false);
    }
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    void sendQuestion(input);
  };

  const handleAskFromFaq = (prompt: string) => {
    chatSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    void sendQuestion(prompt);
  };

  const isOllamaLive = Boolean(status?.ollamaAvailable);

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <Navbar />

      <main className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6">
        <section className="relative overflow-hidden rounded-[24px] bg-[#0f172a] p-6 text-white shadow-xl sm:p-8">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-[#2563eb]/25 blur-3xl"
          />

          <div className="relative z-10 grid items-center gap-6 sm:grid-cols-[1fr_auto]">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <CompareXLogo theme="dark" size="md" />
                <span
                  className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1 text-xs font-semibold ${
                    isOllamaLive
                      ? 'border-emerald-400/30 bg-emerald-500/15 text-emerald-200'
                      : 'border-amber-400/30 bg-amber-500/15 text-amber-200'
                  }`}
                >
                  <span
                    className={`h-2 w-2 rounded-full ${
                      isOllamaLive ? 'bg-emerald-400' : 'bg-amber-400'
                    }`}
                  />
                  {isOllamaLive
                    ? `${status?.model ?? 'comparex-qwen'} · Ollama Live`
                    : 'Grounded Knowledge Mode (Ollama offline)'}
                </span>
              </div>

              <h1 className="mt-5 text-2xl font-bold tracking-tight text-white sm:text-3xl">
                CompareX AI Assistant
              </h1>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-300">
                Trained on CompareX project modules for fast, uncluttered answers
                on Fixed Deposits, Savings Banks, Loans &amp; EMI, Gold LTV, Credit
                Cards, and RBI protections.
              </p>

              {!isOllamaLive && status !== null && (
                <p className="mt-3 rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2 text-xs text-slate-300">
                  Answering from structured CompareX knowledge &amp; live DB
                  rates. To enable local Qwen responses, run{' '}
                  <code className="text-blue-300">ollama pull qwen2.5:3b</code>{' '}
                  and <code className="text-blue-300">npm run ai:train</code>.
                </p>
              )}
            </div>

            <div className="mx-auto w-28 shrink-0 sm:w-36 md:w-40">
              <AiCompanionIllustration className="h-auto w-full rounded-2xl shadow-lg" />
            </div>
          </div>
        </section>

        <section
          ref={chatSectionRef}
          aria-label="CompareX AI chat"
          className="overflow-hidden rounded-[22px] border border-slate-200/90 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-3.5 sm:px-6 dark:border-slate-800">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Ask CompareX AI
            </p>
            {messages.length > 1 && (
              <button
                type="button"
                onClick={() => {
                  setMessages([WELCOME_MESSAGE]);
                  setError(null);
                }}
                className="text-xs font-semibold text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
              >
                Clear chat
              </button>
            )}
          </div>

          <div className="max-h-[420px] space-y-4 overflow-y-auto p-5 sm:p-6">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${
                  msg.role === 'user' ? 'justify-end' : 'justify-start'
                }`}
              >
                <div
                  className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm leading-relaxed sm:max-w-[82%] ${
                    msg.role === 'user'
                      ? 'bg-[#155eef] text-white'
                      : 'border border-slate-200/80 bg-slate-50 text-slate-800 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200'
                  }`}
                >
                  {msg.role === 'user' ? (
                    <p className="whitespace-pre-line">{msg.content}</p>
                  ) : (
                    <FormattedAiText text={msg.content} />
                  )}

                  {msg.role === 'assistant' &&
                    (msg.source || (msg.matchedTopics?.length ?? 0) > 0) && (
                      <div className="mt-2.5 flex flex-wrap items-center gap-1.5 border-t border-slate-200/70 pt-2 text-[10px] dark:border-slate-700">
                        <span className="rounded-full bg-white px-2 py-0.5 font-semibold text-slate-600 ring-1 ring-slate-200 dark:bg-slate-900 dark:text-slate-300 dark:ring-slate-700">
                          {msg.source === 'ollama'
                            ? `${msg.model ?? 'comparex-qwen'} · Ollama`
                            : 'CompareX Knowledge'}
                        </span>
                        {msg.cached && (
                          <span className="rounded-full bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                            Instant cache
                          </span>
                        )}
                        {!msg.cached && msg.latencyMs !== undefined && (
                          <span className="rounded-full bg-slate-100 px-2 py-0.5 font-medium text-slate-500 dark:bg-slate-900 dark:text-slate-400">
                            {(msg.latencyMs / 1000).toFixed(1)}s
                          </span>
                        )}
                        {msg.matchedTopics?.map((topic) => (
                          <span
                            key={topic}
                            className="rounded-full bg-blue-50 px-2 py-0.5 font-medium text-[#155eef] dark:bg-blue-950/60 dark:text-blue-300"
                          >
                            {topic}
                          </span>
                        ))}
                      </div>
                    )}
                </div>
              </div>
            ))}

            {asking && (
              <div className="flex justify-start">
                <div className="rounded-2xl border border-slate-200/80 bg-slate-50 px-4 py-3 text-xs font-medium text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400">
                  Generating concise response...
                </div>
              </div>
            )}
          </div>

          {error && (
            <div className="mx-5 mb-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-700 sm:mx-6 dark:border-rose-500/30 dark:bg-rose-950/40 dark:text-rose-300">
              {error}
            </div>
          )}

          <div className="border-t border-slate-100 bg-slate-50/70 p-4 sm:p-5 dark:border-slate-800 dark:bg-slate-800/40">
            <div className="mb-3 flex flex-wrap gap-1.5">
              {STARTER_QUESTIONS.map((q) => (
                <button
                  key={q}
                  type="button"
                  disabled={asking}
                  onClick={() => sendQuestion(q)}
                  className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-600 transition hover:border-[#155eef]/40 hover:bg-blue-50/60 hover:text-[#155eef] disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-blue-500/40 dark:hover:bg-blue-950/50 dark:hover:text-blue-300"
                >
                  {q}
                </button>
              ))}
            </div>

            <form
              onSubmit={handleSubmit}
              className="flex flex-col gap-2.5 sm:flex-row"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                maxLength={400}
                placeholder="Ask about CompareX modules, FD & savings, EMIs, Gold LTV, or cards..."
                aria-label="Ask CompareX AI Assistant"
                className="flex-1 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 focus:border-[#155eef] focus:outline-none focus:ring-2 focus:ring-[#155eef]/15 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500"
              />
              <button
                type="submit"
                disabled={asking || input.trim().length < 2}
                className="inline-flex items-center justify-center rounded-xl bg-[#155eef] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#0940d1] disabled:cursor-not-allowed disabled:bg-blue-300"
              >
                {asking ? 'Sending...' : 'Ask AI'}
              </button>
            </form>
          </div>
        </section>

        {/* Structured CompareX FAQ Explorer */}
        <section
          aria-labelledby="structured-ai-faq-heading"
          className="rounded-[22px] border border-slate-200/90 bg-white p-5 shadow-sm sm:p-6 dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="flex flex-col justify-between gap-4 border-b border-slate-100 pb-4 sm:flex-row sm:items-end dark:border-slate-800">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#155eef]">
                Structured Knowledge Base
              </p>
              <h2
                id="structured-ai-faq-heading"
                className="mt-1 text-xl font-bold tracking-tight text-slate-900 dark:text-white"
              >
                CompareX Platform &amp; Banking FAQs
              </h2>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Clean breakdown of what CompareX does across Fixed Deposits,
                Savings Banks, EMIs, Gold Loans, Credit Cards, and RBI rules.
              </p>
            </div>
          </div>

          <div
            role="group"
            aria-label="Filter CompareX FAQs by topic"
            className="mt-4 flex flex-wrap gap-1.5"
          >
            {AI_FAQ_CATEGORIES.map((category) => {
              const active = faqCategory === category.value;
              return (
                <button
                  key={category.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setFaqCategory(category.value)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                    active
                      ? 'bg-[#155eef] text-white shadow-sm'
                      : 'border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                  }`}
                >
                  {category.label}
                </button>
              );
            })}
          </div>

          <div className="mt-4 divide-y divide-slate-100 rounded-2xl border border-slate-200/80 dark:divide-slate-800 dark:border-slate-800">
            {visibleFaqs.map((faq) => {
              const isOpen = expandedFaqId === faq.id;
              return (
                <div key={faq.id}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() =>
                      setExpandedFaqId((prev) => (prev === faq.id ? null : faq.id))
                    }
                    className="flex w-full items-center justify-between gap-4 px-4 py-3.5 text-left transition hover:bg-slate-50/80 dark:hover:bg-slate-800/50"
                  >
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#155eef] dark:text-blue-400">
                        {faq.categoryLabel}
                      </span>
                      <p className="mt-0.5 text-sm font-semibold text-slate-900 dark:text-white">
                        {faq.question}
                      </p>
                    </div>
                    <span className="shrink-0 text-base font-semibold text-slate-400">
                      {isOpen ? '−' : '+'}
                    </span>
                  </button>

                  {isOpen && (
                    <div className="space-y-3 bg-slate-50/60 px-4 pb-4 pt-1 dark:bg-slate-800/35">
                      <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-200">
                        {faq.summary}
                      </p>
                      <ul className="space-y-1.5">
                        {faq.points.map((point) => (
                          <li
                            key={point}
                            className="flex items-start gap-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300"
                          >
                            <span
                              aria-hidden="true"
                              className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#155eef] dark:bg-blue-400"
                            />
                            <span>{point}</span>
                          </li>
                        ))}
                      </ul>
                      <div className="flex flex-wrap items-center gap-2.5 pt-1">
                        <button
                          type="button"
                          onClick={() => handleAskFromFaq(faq.aiPrompt)}
                          className="rounded-xl bg-[#155eef] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#0940d1]"
                        >
                          Ask Qwen Details &rarr;
                        </button>
                        <Link
                          to={faq.routePath}
                          className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                        >
                          {faq.routeLabel} &rarr;
                        </Link>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
          <span>
            Sample rates and AI answers are for comparison guidance only.
          </span>
          <div className="flex items-center gap-3">
            <Link
              to="/fd-compare"
              className="font-semibold text-[#155eef] hover:underline dark:text-blue-400"
            >
              FD &amp; Savings
            </Link>
            <Link
              to="/loans"
              className="font-semibold text-[#155eef] hover:underline dark:text-blue-400"
            >
              Loans &amp; EMI
            </Link>
            <Link
              to="/cards"
              className="font-semibold text-[#155eef] hover:underline dark:text-blue-400"
            >
              Credit Cards
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
