import React, { useState } from 'react';
import { Calculator, DollarSign, Percent, ArrowRight } from 'lucide-react';
import { FinanceCardProps } from '../../types/a2ui';

export const FinanceCard: React.FC<FinanceCardProps> = ({
  priceUsd,
  downPaymentUsd = 5000,
  termMonths = 48,
  interestRatePercent = 4.9,
  estimatedMonthlyUsd = 649,
}) => {
  const [downPay, setDownPay] = useState(downPaymentUsd);
  const [term, setTerm] = useState(termMonths);

  // Recalculate monthly payment dynamically
  const loanAmount = Math.max(0, priceUsd - downPay);
  const monthlyRate = interestRatePercent / 100 / 12;
  const computedMonthly =
    loanAmount > 0
      ? Math.round(
          (loanAmount * monthlyRate * Math.pow(1 + monthlyRate, term)) /
            (Math.pow(1 + monthlyRate, term) - 1)
        )
      : 0;

  return (
    <div className="my-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-card max-w-xl">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-blue-50 text-blue-600 border border-blue-200">
            <Calculator className="w-4 h-4" />
          </div>
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900 font-display">
              Autonomous Financial Simulator
            </h4>
            <p className="text-[11px] text-slate-500">Live loan & lease payment estimation</p>
          </div>
        </div>

        <div className="text-right">
          <div className="text-xl font-extrabold text-blue-600 font-display">
            ${computedMonthly || estimatedMonthlyUsd}/mo
          </div>
          <div className="text-[10px] font-mono text-slate-400">@ {interestRatePercent}% APR • {term} Mos</div>
        </div>
      </div>

      {/* Down Payment Slider */}
      <div className="space-y-2 mb-3">
        <div className="flex items-center justify-between text-xs">
          <span className="text-slate-600 font-medium">Down Payment</span>
          <span className="font-mono font-bold text-slate-900">${downPay.toLocaleString()}</span>
        </div>
        <input
          type="range"
          min="0"
          max={priceUsd}
          step="1000"
          value={downPay}
          onChange={(e) => setDownPay(Number(e.target.value))}
          className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
        />
      </div>

      {/* Term Selector Pills */}
      <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
        <span className="text-slate-500 font-medium">Loan Duration:</span>
        <div className="flex gap-1.5">
          {[24, 36, 48, 60, 72].map((t) => (
            <button
              key={t}
              onClick={() => setTerm(t)}
              className={`px-2.5 py-1 rounded-lg font-mono text-[11px] font-semibold transition-all ${
                term === t
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
              }`}
            >
              {t}m
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
