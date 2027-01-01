import { useState } from 'react';
import { askCompareXAi } from '../api/ai';
import { FaqAssistantAnswer } from '../utils/faqAssistant';
import { AiCompanionIllustration } from './illustrations/FlowStateIllustrations';
import { FormattedAiText } from './ui/FormattedAiText';

export interface FaqItem {
  question: string;
  answer: string;
}

interface AiFaqSectionProps {
  title?: string;
  contextSummary: string;
  placeholder: string;
  faqs: readonly FaqItem[];
  onAskQuestion?: (question: string) => FaqAssistantAnswer;
  quickPrompts?: readonly string[];
}

export function AiFaqSection({
  title = 'CompareX FAQ Assistant',
  contextSummary,
  placeholder,
  faqs,
  onAskQuestion,
  quickPrompts = [],
}: AiFaqSectionProps) {
  const [openIndices, setOpenIndices] = useState<number[]>([0]);
  const [draftQuestion, setDraftQuestion] = useState('');
  const [faqHighlighted, setFaqHighlighted] = useState(false);
  const [askingAi, setAskingAi] = useState(false);
  const [reply, setReply] = useState<{
    question: string;
    answered: boolean;
    message: string;
    sourceLabel?: string;
  } | null>(null);

  const toggleFaqIndex = (idx: number) => {
    setFaqHighlighted(false);
    setOpenIndices((prev) =>
      prev.includes(idx) ? prev.filter((item) => item !== idx) : [...prev, idx],
    );
  };

  const handleAsk = async (rawQuestion: string) => {
    const trimmed = rawQuestion.trim();
    if (!trimmed || askingAi) {
      return;
    }

    if (onAskQuestion) {
      const result = onAskQuestion(trimmed);
      if (result.answered) {
        setReply({
          question: trimmed,
          answered: true,
          message: result.message,
          sourceLabel: 'Live Comparison Rules',
        });
        setFaqHighlighted(false);
        return;
      }
    }

    setAskingAi(true);
    try {
      const aiResult = await askCompareXAi({
        question: trimmed,
        pageContext: contextSummary,
      });
      const speedTag = aiResult.cached
        ? 'Instant cache'
        : aiResult.latencyMs !== undefined
          ? `${(aiResult.latencyMs / 1000).toFixed(1)}s`
          : null;
      setReply({
        question: trimmed,
        answered: true,
        message: aiResult.answer,
        sourceLabel:
          aiResult.source === 'ollama'
            ? `${aiResult.model} · Ollama${speedTag ? ` · ${speedTag}` : ''}`
            : `CompareX Knowledge${speedTag ? ` · ${speedTag}` : ''}`,
      });
      setFaqHighlighted(false);
    } catch {
      const fallbackMessage = onAskQuestion
        ? onAskQuestion(trimmed).message
        : 'Could not reach the AI assistant right now. Please review the FAQs below:';
      setReply({
        question: trimmed,
        answered: false,
        message: fallbackMessage,
      });
      setOpenIndices(faqs.map((_, idx) => idx));
      setFaqHighlighted(true);
    } finally {
      setAskingAi(false);
    }
  };

  return (
    <section
      id="ai-faq"
      aria-label="CompareX FAQ Assistant and FAQs"
      className="mt-10 overflow-hidden rounded-[22px] border border-slate-200/90 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 bg-[#0f172a] px-6 py-4 text-white">
        <div className="flex items-center gap-3.5">
          <div className="group h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-white/15 bg-white p-0.5 shadow-sm">
            <AiCompanionIllustration className="h-full w-full" />
          </div>
          <div>
            <h2 className="text-base font-bold text-white">{title}</h2>
            <p className="text-xs font-medium text-emerald-400">
              {contextSummary}
            </p>
          </div>
        </div>

        <span className="rounded-full border border-emerald-400/30 bg-emerald-500/15 px-3 py-1 text-[11px] font-semibold text-emerald-200">
          Qwen 2.5 AI + Rules
        </span>
      </div>

      <div className="p-6">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleAsk(draftQuestion);
          }}
          className="flex flex-col gap-2.5 sm:flex-row"
        >
          <input
            type="text"
            value={draftQuestion}
            onChange={(e) => setDraftQuestion(e.target.value)}
            placeholder={placeholder}
            aria-label="Ask CompareX FAQ Assistant"
            className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 focus:border-[#155eef] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#155eef]/15 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:bg-slate-900"
          />
          <button
            type="submit"
            disabled={!draftQuestion.trim() || askingAi}
            className="inline-flex items-center justify-center rounded-xl bg-[#155eef] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#0940d1] disabled:cursor-not-allowed disabled:bg-blue-300"
          >
            {askingAi ? 'Asking...' : 'Ask'}
          </button>
        </form>

        {quickPrompts.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-medium text-slate-400">
              Try asking:
            </span>
            {quickPrompts.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => {
                  setDraftQuestion(prompt);
                  handleAsk(prompt);
                }}
                className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-600 transition hover:border-[#155eef]/40 hover:bg-blue-50/50 hover:text-[#155eef] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-blue-500/40 dark:hover:bg-blue-950/50 dark:hover:text-blue-300"
              >
                {prompt}
              </button>
            ))}
          </div>
        )}

        {reply && (
          <div
            role="status"
            className={`mt-4 rounded-2xl border p-4 ${
              reply.answered
                ? 'border-blue-200 bg-blue-50/50 text-slate-800 dark:border-blue-500/30 dark:bg-blue-950/35 dark:text-slate-200'
                : 'border-amber-200 bg-amber-50/60 text-amber-950 dark:border-amber-500/30 dark:bg-amber-950/35 dark:text-amber-200'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  {reply.question && (
                    <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      Q: {reply.question}
                    </p>
                  )}
                  {reply.sourceLabel && (
                    <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold text-[#155eef] ring-1 ring-blue-200 dark:bg-slate-800 dark:text-blue-300 dark:ring-blue-500/30">
                      {reply.sourceLabel}
                    </span>
                  )}
                </div>
                <FormattedAiText text={reply.message} className="mt-1.5" />
              </div>
              <button
                type="button"
                onClick={() => {
                  setDraftQuestion('');
                  setReply(null);
                  setFaqHighlighted(false);
                }}
                className="shrink-0 rounded-lg px-2 py-1 text-xs font-semibold text-slate-500 hover:bg-white/80 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              >
                Clear
              </button>
            </div>
          </div>
        )}

        <div className="mt-6 flex items-center justify-between gap-2">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Frequently asked questions
          </p>
          {openIndices.length < faqs.length && (
            <button
              type="button"
              onClick={() => setOpenIndices(faqs.map((_, idx) => idx))}
              className="text-xs font-semibold text-[#155eef] hover:underline dark:text-blue-400"
            >
              Show all FAQs
            </button>
          )}
        </div>

        <div
          className={`mt-3 divide-y divide-slate-100 rounded-2xl border transition dark:divide-slate-800 ${
            faqHighlighted
              ? 'border-amber-300 ring-2 ring-amber-200/70 dark:border-amber-500/50 dark:ring-amber-500/20'
              : 'border-slate-200/80 dark:border-slate-800'
          }`}
        >
          {faqs.map((faq, idx) => {
            const isOpen = openIndices.includes(idx);
            return (
              <div key={faq.question}>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => toggleFaqIndex(idx)}
                  className="flex w-full items-center justify-between gap-4 px-4 py-3.5 text-left text-sm font-semibold text-slate-800 transition hover:bg-slate-50/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#155eef] dark:text-slate-100 dark:hover:bg-slate-800/50"
                >
                  <span>{faq.question}</span>
                  <span className="shrink-0 text-base text-slate-400">
                    {isOpen ? '−' : '+'}
                  </span>
                </button>
                {isOpen && (
                  <p className="px-4 pb-4 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                    {faq.answer}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
