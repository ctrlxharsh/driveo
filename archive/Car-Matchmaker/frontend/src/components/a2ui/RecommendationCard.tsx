import React from 'react';
import { Sparkles, CheckCircle, AlertTriangle, Compass } from 'lucide-react';
import { RecommendationCardProps } from '../../types/a2ui';

export const RecommendationCard: React.FC<RecommendationCardProps> = ({
  vehicleName,
  fitScore,
  personaCategory,
  matchingReasons,
  tradeoffs,
}) => {
  return (
    <div className="my-3 rounded-2xl border border-blue-200/90 bg-gradient-to-br from-blue-50/80 via-white to-indigo-50/40 p-5 shadow-card max-w-xl">
      <div className="flex items-center justify-between gap-3 mb-3">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-blue-600 text-white shadow-sm">
            <Compass className="w-4 h-4" />
          </div>
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-blue-600 font-mono">
              AI Match Synthesis
            </div>
            <h4 className="text-sm font-bold text-slate-900 font-display">{personaCategory}</h4>
          </div>
        </div>

        <div className="px-3 py-1 rounded-full bg-blue-600 text-white font-extrabold text-xs font-mono shadow-sm">
          {fitScore}% Match Score
        </div>
      </div>

      <div className="text-xs font-bold text-slate-800 mb-2">
        Why {vehicleName} fits your preferences:
      </div>

      <ul className="space-y-1.5 mb-3.5 text-xs text-slate-700">
        {matchingReasons.map((reason, idx) => (
          <li key={idx} className="flex items-start gap-2">
            <CheckCircle className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
            <span>{reason}</span>
          </li>
        ))}
      </ul>

      {tradeoffs && tradeoffs.length > 0 && (
        <div className="pt-2.5 border-t border-blue-100 text-xs">
          <div className="flex items-center gap-1.5 text-amber-800 font-semibold mb-1">
            <AlertTriangle className="w-3 h-3 text-amber-600" />
            <span>Engineering Trade-off Note</span>
          </div>
          <p className="text-slate-600 text-[11px] leading-relaxed">
            {tradeoffs.join(' ')}
          </p>
        </div>
      )}
    </div>
  );
};
