import React from 'react';
import { ThumbsUp, ThumbsDown } from 'lucide-react';
import { ProsConsTableProps } from '../../types/a2ui';

export const ProsConsTable: React.FC<ProsConsTableProps> = ({
  vehicleName,
  pros,
  cons,
}) => {
  return (
    <div className="my-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-card max-w-xl">
      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 font-mono mb-3">
        Comprehensive Trade-off Assessment • {vehicleName}
      </h4>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Pros */}
        <div className="rounded-xl bg-emerald-50/60 border border-emerald-100 p-3.5">
          <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-800 mb-2">
            <ThumbsUp className="w-3.5 h-3.5 text-emerald-600" />
            <span>Key Strengths</span>
          </div>
          <ul className="space-y-1.5 text-xs text-emerald-950">
            {pros.map((pro, idx) => (
              <li key={idx} className="flex items-start gap-1.5">
                <span className="text-emerald-500 font-bold">+</span>
                <span>{pro}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Cons */}
        <div className="rounded-xl bg-rose-50/60 border border-rose-100 p-3.5">
          <div className="flex items-center gap-1.5 text-xs font-bold text-rose-800 mb-2">
            <ThumbsDown className="w-3.5 h-3.5 text-rose-600" />
            <span>Considerations</span>
          </div>
          <ul className="space-y-1.5 text-xs text-rose-950">
            {cons.map((con, idx) => (
              <li key={idx} className="flex items-start gap-1.5">
                <span className="text-rose-500 font-bold">-</span>
                <span>{con}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
};
