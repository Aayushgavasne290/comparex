import { FormEvent, useCallback, useEffect, useState } from 'react';
import { compareFds } from '../api/fd';
import { Navbar } from '../components/Navbar';
import { Alert } from '../components/ui/Alert';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { EmptyState } from '../components/ui/EmptyState';
import { Input } from '../components/ui/Input';
import { Spinner } from '../components/ui/Spinner';
import { CustomerCategory, FdCompareResponse } from '../types/fd';
import {
  extractApiErrorMessage,
  formatInr,
  formatMemberDate,
  validateFdAmount,
  validateFdTenure,
} from '../utils/validation';

interface FieldErrors {
  amount?: string;
  tenureMonths?: string;
}

export function FdComparePage() {
  const [amount, setAmount] = useState('100000');
  const [tenureMonths, setTenureMonths] = useState('12');
  const [category, setCategory] = useState<CustomerCategory>('REGULAR');
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [apiError, setApiError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [data, setData] = useState<FdCompareResponse | null>(null);

  const runCompare = useCallback(
    async (
      depositAmount: number,
      months: number,
      customerCategory: CustomerCategory,
    ) => {
      setApiError(null);
      setIsLoading(true);
      try {
        const result = await compareFds({
          amount: depositAmount,
          tenureMonths: months,
          category: customerCategory,
        });
        setData(result);
      } catch (err) {
        setApiError(
          extractApiErrorMessage(err, 'Unable to load FD comparison results.'),
        );
      } finally {
        setIsLoading(false);
      }
    },
    [],
  );

  useEffect(() => {
    runCompare(100000, 12, 'REGULAR');
  }, [runCompare]);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const nextErrors: FieldErrors = {};
    const amountError = validateFdAmount(amount);
    const tenureError = validateFdTenure(tenureMonths);

    if (amountError) nextErrors.amount = amountError;
    if (tenureError) nextErrors.tenureMonths = tenureError;

    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    await runCompare(Number(amount), Number(tenureMonths), category);
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />

      <main className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Fixed Deposit Comparison
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Compare maturity returns across banks ranked by highest payout.
            </p>
          </div>
          {data && (
            <span className="inline-flex w-fit items-center rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
              Ranked by: {data.optimizationMetric}
            </span>
          )}
        </div>

        <Card className="p-5 sm:p-6">
          <form
            onSubmit={handleSubmit}
            noValidate
            className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:items-end"
          >
            <Input
              id="fd-amount"
              label="Deposit Amount (₹)"
              type="number"
              min={1000}
              max={100000000}
              step={1000}
              value={amount}
              error={fieldErrors.amount}
              onChange={(e) => {
                setAmount(e.target.value);
                if (fieldErrors.amount) {
                  setFieldErrors((prev) => ({ ...prev, amount: undefined }));
                }
              }}
            />

            <Input
              id="fd-tenure"
              label="Tenure (Months)"
              type="number"
              min={1}
              max={120}
              step={1}
              value={tenureMonths}
              error={fieldErrors.tenureMonths}
              onChange={(e) => {
                setTenureMonths(e.target.value);
                if (fieldErrors.tenureMonths) {
                  setFieldErrors((prev) => ({ ...prev, tenureMonths: undefined }));
                }
              }}
            />

            <div>
              <label
                htmlFor="fd-category"
                className="block text-sm font-medium text-slate-700"
              >
                Customer Category
              </label>
              <select
                id="fd-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as CustomerCategory)}
                className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
              >
                <option value="REGULAR">Regular Citizen</option>
                <option value="SENIOR">Senior Citizen (60+)</option>
              </select>
            </div>

            <Button
              type="submit"
              fullWidth
              loading={isLoading}
              loadingText="Calculating..."
            >
              Compare FDs
            </Button>
          </form>
        </Card>

        {apiError && <Alert variant="error">{apiError}</Alert>}

        {data?.disclaimer && (
          <Alert variant="info">{data.disclaimer}</Alert>
        )}

        {isLoading && !data ? (
          <Card className="flex justify-center py-12">
            <Spinner label="Fetching FD offers..." />
          </Card>
        ) : data && data.results.length === 0 ? (
          <EmptyState
            title="No FD slabs match this tenure"
            description="Try a tenure between 6 and 120 months to see available sample FD offers."
            action={
              <Button
                variant="secondary"
                onClick={() => {
                  setTenureMonths('12');
                  setFieldErrors({});
                  runCompare(Number(amount) || 100000, 12, category);
                }}
              >
                Reset to 12 Months
              </Button>
            }
          />
        ) : data ? (
          <Card className="overflow-hidden p-0">
            <div className="max-h-[480px] overflow-auto">
              <table className="w-full min-w-[760px] border-collapse text-left text-sm">
                <thead className="sticky top-0 z-10 border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-600">
                  <tr>
                    <th className="px-4 py-3.5">Rank</th>
                    <th className="px-4 py-3.5">Bank</th>
                    <th className="px-4 py-3.5">Rate</th>
                    <th className="px-4 py-3.5">Interest Earned</th>
                    <th className="px-4 py-3.5">Maturity Amount</th>
                    <th className="px-4 py-3.5">Why This Rank</th>
                    <th className="px-4 py-3.5">Updated</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 bg-white">
                  {data.results.map((item) => (
                    <tr
                      key={item.productId}
                      className={
                        item.rank === 1
                          ? 'bg-emerald-50/40 transition hover:bg-emerald-50/70'
                          : 'transition hover:bg-slate-50'
                      }
                    >
                      <td className="px-4 py-4 font-semibold text-slate-900">
                        <span
                          className={
                            item.rank === 1
                              ? 'inline-flex items-center rounded-full bg-emerald-600 px-2.5 py-0.5 text-xs font-semibold text-white'
                              : 'inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700'
                          }
                        >
                          #{item.rank}
                        </span>
                      </td>
                      <td className="px-4 py-4">
                        <p className="font-semibold text-slate-900">
                          {item.bankName}
                        </p>
                        <p className="text-xs text-slate-500">
                          {item.minTenureMonths}–{item.maxTenureMonths} mo ·{' '}
                          {item.compoundingPerYear}x/yr
                        </p>
                      </td>
                      <td className="px-4 py-4 font-semibold text-emerald-700">
                        {item.interestRate.toFixed(2)}%
                      </td>
                      <td className="px-4 py-4 text-slate-700">
                        {formatInr(item.interestEarned)}
                      </td>
                      <td className="px-4 py-4 font-bold text-slate-900">
                        {formatInr(item.maturityAmount)}
                      </td>
                      <td className="max-w-xs px-4 py-4 text-xs text-slate-600">
                        {item.explanation}
                      </td>
                      <td className="whitespace-nowrap px-4 py-4 text-xs text-slate-500">
                        {formatMemberDate(
                          item.lastVerified ?? item.lastUpdated,
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        ) : null}
      </main>
    </div>
  );
}
