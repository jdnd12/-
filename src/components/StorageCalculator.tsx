import { useState, type FormEvent } from 'react';
import { AlertCircle, Calculator, ShieldCheck } from 'lucide-react';

interface CalculationResult {
  foundDate: string;
  baseDate: string;
  retentionDays: number;
  elapsedDays: number;
  remainingDays: number;
  isTransferTarget: boolean;
}

function formatLocalDateInput(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function parseDateAsUtcMs(dateString: string): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateString);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const utc = Date.UTC(year, month - 1, day);
  const check = new Date(utc);
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day
  ) {
    return null;
  }
  return utc;
}

export function StorageCalculator() {
  const today = new Date();
  const sevenDaysAgo = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 7);

  const [foundDate, setFoundDate] = useState(() => formatLocalDateInput(sevenDaysAgo));
  const [baseDate, setBaseDate] = useState(() => formatLocalDateInput(today));
  const [retentionDaysInput, setRetentionDaysInput] = useState('14');
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<CalculationResult | null>(null);

  const handleCalculate = (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const foundUtc = parseDateAsUtcMs(foundDate);
    const baseUtc = parseDateAsUtcMs(baseDate);

    if (foundUtc === null) {
      setError('올바른 습득일을 선택해 주세요.');
      setResult(null);
      return;
    }
    if (baseUtc === null) {
      setError('올바른 기준일을 선택해 주세요.');
      setResult(null);
      return;
    }

    const retentionDays = Number(retentionDaysInput);
    if (!Number.isInteger(retentionDays) || retentionDays < 1) {
      setError('보관 기한(일)은 1 이상의 정수를 입력해 주세요.');
      setResult(null);
      return;
    }

    const elapsedDays = Math.round((baseUtc - foundUtc) / 86_400_000);
    if (elapsedDays < 0) {
      setError('기준일은 습득일과 같거나 이후 날짜여야 합니다.');
      setResult(null);
      return;
    }

    const isTransferTarget = elapsedDays >= retentionDays;
    const remainingDays = retentionDays - elapsedDays;

    setResult({
      foundDate,
      baseDate,
      retentionDays,
      elapsedDays,
      remainingDays,
      isTransferTarget,
    });
  };

  return (
    <section
      id="calculator-section"
      aria-labelledby="calculator-heading"
      className="bg-white border border-slate-200 rounded-xl p-6"
    >
      <div className="mb-5">
        <h2
          id="calculator-heading"
          className="font-display text-lg font-semibold text-slate-900"
        >
          보관 기한 계산기
        </h2>
        <p className="text-sm text-slate-500 mt-1">
          습득일과 기준일 차이를 계산하여 이관 대상 여부를 판별합니다.
        </p>
      </div>

      <form onSubmit={handleCalculate} noValidate className="space-y-4">
        <div>
          <label
            htmlFor="calc-found-date"
            className="block text-sm font-medium text-slate-700 mb-1.5"
          >
            습득일
          </label>
          <input
            id="calc-found-date"
            type="date"
            value={foundDate}
            onChange={(e) => {
              setFoundDate(e.target.value);
              if (error) setError(null);
            }}
            className="w-full h-10 px-3 text-sm font-mono-tabular text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 transition-colors"
          />
        </div>

        <div>
          <label
            htmlFor="calc-base-date"
            className="block text-sm font-medium text-slate-700 mb-1.5"
          >
            기준일
          </label>
          <input
            id="calc-base-date"
            type="date"
            value={baseDate}
            onChange={(e) => {
              setBaseDate(e.target.value);
              if (error) setError(null);
            }}
            className="w-full h-10 px-3 text-sm font-mono-tabular text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 transition-colors"
          />
        </div>

        <div>
          <label
            htmlFor="calc-retention-days"
            className="block text-sm font-medium text-slate-700 mb-1.5"
          >
            보관 기한(일)
          </label>
          <input
            id="calc-retention-days"
            type="number"
            min={1}
            step={1}
            value={retentionDaysInput}
            onChange={(e) => {
              setRetentionDaysInput(e.target.value);
              if (error) setError(null);
            }}
            placeholder="예: 14"
            className="w-full h-10 px-3 text-sm font-mono-tabular text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 transition-colors"
          />
        </div>

        {error && (
          <p role="alert" className="text-sm text-red-700 font-medium">
            {error}
          </p>
        )}

        <button
          type="submit"
          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
        >
          <Calculator className="w-4 h-4" />
          계산하기
        </button>
      </form>

      <div className="mt-6 pt-6 border-t border-slate-200">
        {result ? (
          <div aria-live="polite" className="space-y-4">
            <div className="flex items-center justify-between gap-4">
              <span className="text-xs font-medium text-slate-500">판정 결과</span>
              {result.isTransferTarget ? (
                <span className="inline-flex items-center gap-1.5 text-base font-bold text-red-700">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  이관 대상
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-base font-bold text-emerald-700">
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                  보관 중
                </span>
              )}
            </div>

            <dl className="divide-y divide-slate-100 border border-slate-200 rounded-lg bg-slate-50/70 px-4">
              <div className="py-3 flex items-center justify-between text-sm">
                <dt className="text-slate-600">경과일 (기준일 − 습득일)</dt>
                <dd className="font-mono-tabular font-semibold text-slate-900">
                  {result.elapsedDays}일
                </dd>
              </div>

              <div className="py-3 flex items-center justify-between text-sm">
                <dt className="text-slate-600">보관 기한</dt>
                <dd className="font-mono-tabular font-medium text-slate-700">
                  {result.retentionDays}일
                </dd>
              </div>

              {!result.isTransferTarget && (
                <div className="py-3 flex items-center justify-between text-sm">
                  <dt className="text-slate-600">남은 일수 (보관 기한 − 경과일)</dt>
                  <dd className="font-mono-tabular font-semibold text-emerald-700">
                    {result.remainingDays}일
                  </dd>
                </div>
              )}
            </dl>

            <p className="text-xs text-slate-500 leading-relaxed">
              {result.isTransferTarget
                ? `경과일(${result.elapsedDays}일)이 보관 기한(${result.retentionDays}일) 이상이므로 이관 대상입니다.`
                : `보관 중 상태이며, 이관 기준일까지 ${result.remainingDays}일 남았습니다.`}
            </p>
          </div>
        ) : (
          <p className="text-sm text-slate-500 text-center py-4">
            습득일, 기준일, 보관 기한(일)을 입력하고 <span className="font-medium text-slate-700">계산하기</span>를 눌러 주세요.
          </p>
        )}
      </div>
    </section>
  );
}
