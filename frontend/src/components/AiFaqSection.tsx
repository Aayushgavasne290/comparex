import { useState } from 'react';

export interface FaqItem {
  question: string;
  answer: string;
}

interface AiFaqSectionProps {
  title?: string;
  contextSummary: string;
  placeholder: string;
  faqs: readonly FaqItem[];
}

export function AiFaqSection({
  title = 'CompareX AI Assistant',
  contextSummary,
  placeholder,
  faqs,
}: AiFaqSectionProps) {
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  const [draftQuestion, setDraftQuestion] = useState('');
  const [previewNotice, setPreviewNotice] = useState(false);

  return (
    <section
      id="ai-faq"
      aria-label="CompareX AI Assistant and FAQs"
      className="mt-10 overflow-hidden rounded-[22px] border border-slate-200/90 bg-white shadow-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 bg-[#0f172a] px-6 py-4 text-white">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#155eef] text-white shadow-sm">
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-5 w-5"
            >
              <path d="M12 3l1.8 4.2L18 9l-4.2 1.8L12 15l-1.8-4.2L6 9l4.2-1.8L12 3z" />
              <path d="M5 18l.9 2.1L8 21l-2.1.9L5 24l-.9-2.1L2 21l2.1-.9L5 18z" />
            </svg>
          </div>
          <div>
            <h2 className="text-base font-bold text-white">{title}</h2>
            <p className="text-xs font-medium text-emerald-400">
              {contextSummary}
            </p>
          </div>
        </div>

        <span className="rounded-full border border-blue-400/30 bg-blue-500/15 px-3 py-1 text-[11px] font-semibold text-blue-200">
          Open-Source AI · Coming Soon
        </span>
      </div>

      <div className="p-6">
        <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
          Frequently asked questions
        </p>

        <div className="mt-3 divide-y divide-slate-100 rounded-2xl border border-slate-200/80">
          {faqs.map((faq, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div key={faq.question}>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenIndex(isOpen ? null : idx)}
                  className="flex w-full items-center justify-between gap-4 px-4 py-3.5 text-left text-sm font-semibold text-slate-800 transition hover:bg-slate-50/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#155eef]"
                >
                  <span>{faq.question}</span>
                  <span className="shrink-0 text-base text-slate-400">
                    {isOpen ? '−' : '+'}
                  </span>
                </button>
                {isOpen && (
                  <p className="px-4 pb-4 text-sm leading-relaxed text-slate-600">
                    {faq.answer}
                  </p>
                )}
              </div>
            );
          })}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            setPreviewNotice(true);
          }}
          className="mt-5 flex flex-col gap-2.5 sm:flex-row"
        >
          <input
            type="text"
            value={draftQuestion}
            onChange={(e) => {
              setDraftQuestion(e.target.value);
              if (previewNotice) setPreviewNotice(false);
            }}
            placeholder={placeholder}
            aria-label="Ask CompareX AI Assistant"
            className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 focus:border-[#155eef] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#155eef]/15"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center rounded-xl bg-[#155eef] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#0940d1]"
          >
            Ask AI (Soon)
          </button>
        </form>

        {previewNotice && (
          <p className="mt-2.5 text-xs text-slate-500">
            Live open-source AI chat will be connected here soon. Above FAQs
            answer the most common questions using your current inputs.
          </p>
        )}
      </div>
    </section>
  );
}
