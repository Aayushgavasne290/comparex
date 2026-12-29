import { FormEvent, useCallback, useEffect, useState } from 'react';
import {
  fetchAdminSiteConfig,
  updateAdminSiteContent,
  updateAdminSiteVisibility,
} from '../../api/admin';
import {
  CompareToolKey,
  DEFAULT_SITE_CONFIG,
  SiteContentConfig,
  SiteVisibilityConfig,
} from '../../api/siteConfig';
import { notifySiteConfigUpdated } from '../../context/SiteConfigContext';
import { extractApiErrorMessage } from '../../utils/validation';
import { Alert } from '../ui/Alert';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';

const TOOL_LABELS: Array<{ key: CompareToolKey; name: string }> = [
  { key: 'FD', name: 'Fixed Deposit Comparison' },
  { key: 'LOANS', name: 'Loan & EMI Comparison' },
  { key: 'CARDS', name: 'Credit Card Matcher' },
  { key: 'AI_ASSISTANT', name: 'AI Financial Assistant' },
];

export function AdminSiteContentManager() {
  const [content, setContent] = useState<SiteContentConfig>(
    DEFAULT_SITE_CONFIG.content,
  );
  const [visibility, setVisibility] = useState<SiteVisibilityConfig>(
    DEFAULT_SITE_CONFIG.visibility,
  );
  const [loading, setLoading] = useState(true);
  const [savingContent, setSavingContent] = useState(false);
  const [savingVisibility, setSavingVisibility] = useState(false);
  const [contentError, setContentError] = useState<string | null>(null);
  const [contentSuccess, setContentSuccess] = useState<string | null>(null);
  const [visError, setVisError] = useState<string | null>(null);
  const [visSuccess, setVisSuccess] = useState<string | null>(null);

  const loadConfig = useCallback(async () => {
    setLoading(true);
    try {
      const cfg = await fetchAdminSiteConfig();
      setContent(cfg.content);
      setVisibility(cfg.visibility);
    } catch (err) {
      setContentError(
        extractApiErrorMessage(err, 'Failed to load website CMS settings.'),
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadConfig();
  }, [loadConfig]);

  const handleSaveContent = async (e: FormEvent) => {
    e.preventDefault();
    setContentError(null);
    setContentSuccess(null);
    setSavingContent(true);
    try {
      const next = await updateAdminSiteContent({
        heroHeading: content.heroHeading?.trim() || null,
        heroSubtext: content.heroSubtext?.trim() || null,
        ratesUpdatedLabel: content.ratesUpdatedLabel?.trim() || null,
        footerDisclaimer:
          content.footerDisclaimer.trim() ||
          DEFAULT_SITE_CONFIG.content.footerDisclaimer,
        faqs: content.faqs
          .map((f) => ({
            question: f.question.trim(),
            answer: f.answer.trim(),
          }))
          .filter((f) => f.question && f.answer),
      });
      setContent(next.content);
      notifySiteConfigUpdated();
      setContentSuccess(
        'Website content, FAQs, and footer disclaimer updated.',
      );
    } catch (err) {
      setContentError(extractApiErrorMessage(err, 'Could not save site copy.'));
    } finally {
      setSavingContent(false);
    }
  };

  const handleSaveVisibility = async (e: FormEvent) => {
    e.preventDefault();
    setVisError(null);
    setVisSuccess(null);
    setSavingVisibility(true);
    try {
      const next = await updateAdminSiteVisibility(visibility);
      setVisibility(next.visibility);
      notifySiteConfigUpdated();
      setVisSuccess(
        next.visibility.maintenanceMode
          ? 'Public maintenance mode is ON (admins still have portal access).'
          : 'Tool visibility and public site availability settings saved.',
      );
    } catch (err) {
      setVisError(
        extractApiErrorMessage(err, 'Could not save visibility settings.'),
      );
    } finally {
      setSavingVisibility(false);
    }
  };

  return (
    <div className="space-y-6">
      <Card className="p-6 sm:p-8">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#155eef]">
            Public Availability Controls
          </p>
          <h2 className="mt-1 text-xl font-bold tracking-tight text-slate-900">
            Maintenance Mode &amp; Tool Toggles
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Show or hide public comparison tools with a custom message, or pause the entire public website during maintenance while admins retain access.
          </p>
        </div>

        {visError && (
          <div className="mt-4">
            <Alert variant="error">{visError}</Alert>
          </div>
        )}
        {visSuccess && (
          <div className="mt-4">
            <Alert variant="success">{visSuccess}</Alert>
          </div>
        )}

        <form onSubmit={handleSaveVisibility} className="mt-5 space-y-4">
          <div className="rounded-2xl border border-amber-200/90 bg-amber-50/50 p-4">
            <label className="flex cursor-pointer items-center justify-between gap-4">
              <div>
                <p className="text-sm font-bold text-slate-900">
                  Public Site Maintenance Mode
                </p>
                <p className="text-xs text-slate-600">
                  Pauses public pages and comparison APIs with a maintenance screen; this hidden admin console remains accessible.
                </p>
              </div>
              <input
                type="checkbox"
                checked={visibility.maintenanceMode}
                disabled={loading}
                onChange={(e) =>
                  setVisibility((prev) => ({
                    ...prev,
                    maintenanceMode: e.target.checked,
                  }))
                }
                className="h-5 w-5 accent-[#0b4ef6]"
              />
            </label>

            <input
              type="text"
              maxLength={240}
              value={visibility.maintenanceMessage}
              onChange={(e) =>
                setVisibility((prev) => ({
                  ...prev,
                  maintenanceMessage: e.target.value,
                }))
              }
              placeholder="Maintenance screen message..."
              className="mt-3 block w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-900"
            />
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            {TOOL_LABELS.map(({ key, name }) => {
              const cfg = visibility.tools[key];
              return (
                <div
                  key={key}
                  className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4"
                >
                  <label className="flex cursor-pointer items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-900">
                      {name}
                    </span>
                    <span className="flex items-center gap-2 text-[11px] font-semibold text-slate-600">
                      <span>{cfg.enabled ? 'Visible' : 'Hidden'}</span>
                      <input
                        type="checkbox"
                        checked={cfg.enabled}
                        disabled={loading}
                        onChange={(e) =>
                          setVisibility((prev) => ({
                            ...prev,
                            tools: {
                              ...prev.tools,
                              [key]: { ...prev.tools[key], enabled: e.target.checked },
                            },
                          }))
                        }
                        className="h-4 w-4 accent-[#0b4ef6]"
                      />
                    </span>
                  </label>

                  <input
                    type="text"
                    maxLength={240}
                    value={cfg.message}
                    onChange={(e) =>
                      setVisibility((prev) => ({
                        ...prev,
                        tools: {
                          ...prev.tools,
                          [key]: { ...prev.tools[key], message: e.target.value },
                        },
                      }))
                    }
                    placeholder="Coming soon / maintenance notice..."
                    className="mt-2.5 block w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-800"
                  />
                </div>
              );
            })}
          </div>

          <Button
            type="submit"
            variant="brand"
            loading={savingVisibility}
            loadingText="Applying..."
          >
            Save Availability Settings
          </Button>
        </form>
      </Card>

      <Card className="p-6 sm:p-8">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#155eef]">
            Home Page CMS
          </p>
          <h2 className="mt-1 text-xl font-bold tracking-tight text-slate-900">
            Editable Website Content, FAQs &amp; Footer
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Customize the home hero headline, subtext, &ldquo;rates updated&rdquo; badge text, home FAQs, and footer disclaimer.
          </p>
        </div>

        {contentError && (
          <div className="mt-4">
            <Alert variant="error">{contentError}</Alert>
          </div>
        )}
        {contentSuccess && (
          <div className="mt-4">
            <Alert variant="success">{contentSuccess}</Alert>
          </div>
        )}

        <form onSubmit={handleSaveContent} className="mt-5 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Hero Heading (optional override)
              </label>
              <input
                type="text"
                maxLength={120}
                value={content.heroHeading ?? ''}
                onChange={(e) =>
                  setContent((prev) => ({
                    ...prev,
                    heroHeading: e.target.value || null,
                  }))
                }
                placeholder='Default: "Welcome back,"'
                className="mt-1.5 block w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Rates Updated / Last Verified Label
              </label>
              <input
                type="text"
                maxLength={120}
                value={content.ratesUpdatedLabel ?? ''}
                onChange={(e) =>
                  setContent((prev) => ({
                    ...prev,
                    ratesUpdatedLabel: e.target.value || null,
                  }))
                }
                placeholder="Blank = automatic product verified date"
                className="mt-1.5 block w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Hero Subtext
            </label>
            <textarea
              rows={2}
              maxLength={300}
              value={content.heroSubtext ?? ''}
              onChange={(e) =>
                setContent((prev) => ({
                  ...prev,
                  heroSubtext: e.target.value || null,
                }))
              }
              className="mt-1.5 block w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Footer Disclaimer *
            </label>
            <input
              type="text"
              required
              maxLength={300}
              value={content.footerDisclaimer}
              onChange={(e) =>
                setContent((prev) => ({
                  ...prev,
                  footerDisclaimer: e.target.value,
                }))
              }
              className="mt-1.5 block w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900"
            />
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Home FAQ Items ({content.faqs.length})
              </p>
              <button
                type="button"
                onClick={() =>
                  setContent((prev) => ({
                    ...prev,
                    faqs: [
                      ...prev.faqs,
                      { question: '', answer: '' },
                    ],
                  }))
                }
                className="rounded-lg border border-blue-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#0b4ef6] hover:bg-blue-50"
              >
                + Add FAQ
              </button>
            </div>

            <div className="mt-3 space-y-3">
              {content.faqs.map((faq, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-slate-200 bg-white p-3 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-slate-400">
                      FAQ #{idx + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setContent((prev) => ({
                          ...prev,
                          faqs: prev.faqs.filter((_, i) => i !== idx),
                        }))
                      }
                      className="text-[11px] font-semibold text-rose-600 hover:underline"
                    >
                      Remove
                    </button>
                  </div>
                  <input
                    type="text"
                    maxLength={200}
                    placeholder="FAQ question..."
                    value={faq.question}
                    onChange={(e) =>
                      setContent((prev) => ({
                        ...prev,
                        faqs: prev.faqs.map((item, i) =>
                          i === idx ? { ...item, question: e.target.value } : item,
                        ),
                      }))
                    }
                    className="block w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs text-slate-900"
                  />
                  <textarea
                    rows={2}
                    maxLength={800}
                    placeholder="FAQ answer..."
                    value={faq.answer}
                    onChange={(e) =>
                      setContent((prev) => ({
                        ...prev,
                        faqs: prev.faqs.map((item, i) =>
                          i === idx ? { ...item, answer: e.target.value } : item,
                        ),
                      }))
                    }
                    className="block w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs text-slate-900"
                  />
                </div>
              ))}
            </div>
          </div>

          <Button
            type="submit"
            variant="brand"
            loading={savingContent}
            loadingText="Saving Content..."
          >
            Save Home Content &amp; FAQs
          </Button>
        </form>
      </Card>
    </div>
  );
}
