import { FormEvent, useCallback, useEffect, useState } from 'react';
import { compareLoans } from '../api/loans';
import { Navbar } from '../components/Navbar';
import { Alert } from '../components/ui/Alert';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { EmptyState } from '../components/ui/EmptyState';
import { Input } from '../components/ui/Input';
import { Spinner } from '../components/ui/Spinner';
import { LoanCompareResponse, LoanType } from '../types/loan';
import {
  extractApiErrorMessage,
  formatInr,
  formatMemberDate,
  validateLoanAmount,
  validateLoanTenure,
} from '../utils/validation';

interface FieldErrors {
  amount?: string;
  tenureMonths?: string;
}

export function LoanComparePage() {
  const [loanType, setLoanType] = useState<LoanType>('HOME');
  const [amount, setAmount] = useState('1000000');
  const [tenureMonths, setTenureMonths] = useState('12');
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [apiError, setApiError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [data, setData] = useState<LoanCompareResponse | null>(null);

  const runCompare = useCallback(
    async (
      loanAmount: number,
      months: number,
      selectedType: LoanType,
    ) => {
      setApiError(null);
      setIsLoading(true);
      try {
        const result = await compareLoans({
          amount: loanAmount,
          tenureMonths: months,
          loanType: selectedType,
        });
        setData(result);
      } catch (err) {
        setApiError(
          extractApiErrorMessage(err, 'Unable to load loan comparison results.'),
        );
      } finally {
        setIsLoading(false);
      }
    },
    [],
  );

  useEffect(() => {
    runCompare(1000000, 12, 'HOME');
  }, [runCompare]);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const nextErrors: FieldErrors = {};
    const amountError = validateLoanAmount(amount);
    const tenureError = validateLoanTenure(tenureMonths);

    if (amountError) nextErrors.amount = amountError;
    if (tenureError) nextErrors.tenureMonths = tenureError;

    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    await runCompare(Number(amount), Number(tenureMonths), loanType);
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />

      <main className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Loan &amp; EMI Comparison
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Compare monthly EMI, interest, and processing fees ranked by lowest total cost.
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
            <div>
              <label
                htmlFor="loan-type"
                className="block text-sm font-medium text-slate-700"
              >
                Loan Type
              </label>
              <select
                id="loan-type"
                value={loanType}
                onChange={(e) => setLoanType(e.target.value as LoanType)}
                className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
              >
                <option value="HOME">Home Loan</option>
                <option value="PERSONAL">Personal Loan</option>
                <option value="CAR">Car Loan</option>
                <option value="EDUCATION">Education Loan</option>
              </select>
            </div>

            <Input
              id="loan-amount"
              label="Loan Amount (₹)"
              type="number"
              min={10000}
              max={100000000}
              step={10000}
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
              id="loan-tenure"
              label="Tenure (Months)"
              type="number"
              min={1}
              max={360}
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

            <Button
              type="submit"
              fullWidth
              loading={isLoading}
              loadingText="Calculating..."
            >
              Compare Loans
            </Button>
          </form>
        </Card>

        {apiError && <Alert variant="error">{apiError}</Alert>}

        {data?.lowestEmiNote && (
          <Alert variant="success">{data.lowestEmiNote}</Alert>
        )}

        {data?.disclaimer && <Alert variant="info">{data.disclaimer}</Alert>}

        {isLoading && !data ? (
          <Card className="flex justify-center py-12">
            <Spinner label="Fetching loan offers..." />
          </Card>
        ) : data && data.results.length === 0 ? (
          <EmptyState
            title="No loan offers match these criteria"
            description="Try adjusting the loan amount or tenure to see available sample offers."
            action={
              <Button
                variant="secondary"
                onClick={() => {
                  setLoanType('HOME');
                  setAmount('1000000');
                  setTenureMonths('12');
                  setFieldErrors({});
                  runCompare(1000000, 12, 'HOME');
                }}
              >
                Reset to Sample Home Loan
              </Button>
            }
          />
        ) : data ? (
          <Card className="overflow-hidden p-0">
            <div className="max-h-[480px] overflow-auto">
              <table className="w-full min-w-[820px] border-collapse text-left text-sm">
                <thead className="sticky top-0 z-10 border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-600">
                  <tr>
                    <th className="px-4 py-3.5">Rank</th>
                    <th className="px-4 py-3.5">Bank</th>
                    <th className="px-4 py-3.5">Rate &amp; Fee</th>
                    <th className="px-4 py-3.5">Monthly EMI</th>
                    <th className="px-4 py-3.5">Total Interest</th>
                    <th className="px-4 py-3.5">Total Cost</th>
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
                        {item.officialUrl && (
                          <a
                            href={item.officialUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="mt-0.5 inline-block text-xs font-medium text-emerald-700 hover:underline"
                          >
                            Official site
                          </a>
                        )}
                      </td>
                      <td className="px-4 py-4">
                        <p className="font-semibold text-emerald-700">
                          {item.interestRate.toFixed(2)}% p.a.
                        </p>
                        <p className="text-xs text-slate-500">
                          Fee: {item.processingFeePercent}% ({formatInr(item.processingFee)})
                        </p>
                      </td>
                      <td className="px-4 py-4 font-medium text-slate-800">
                        {formatInr(item.emi)}
                      </td>
                      <td className="px-4 py-4 text-slate-700">
                        {formatInr(item.totalInterest)}
                      </td>
                      <td className="px-4 py-4 font-bold text-slate-900">
                        {formatInr(item.totalCost)}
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
