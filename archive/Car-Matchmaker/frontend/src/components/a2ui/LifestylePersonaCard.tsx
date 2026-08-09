import React from 'react';
import { Target, Users, Zap, Leaf, Award } from 'lucide-react';

export interface LifestylePersonaCardProps {
  scores?: {
    family?: number;
    track?: number;
    eco?: number;
    luxury?: number;
  };
}

export const LifestylePersonaCard: React.FC<LifestylePersonaCardProps> = ({
  scores = { family: 92, track: 74, eco: 96, luxury: 88 }
}) => {
  return (
    <div className="my-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-card max-w-xl">
      <div className="flex items-center gap-2 mb-3">
        <Target className="w-4 h-4 text-blue-600" />
        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900 font-display">
          AI Lifestyle Compatibility Matrix
        </h4>
      </div>

      <div className="space-y-2.5">
        {/* Family */}
        <div>
          <div className="flex justify-between text-xs mb-1">
            <span className="font-semibold text-slate-700 flex items-center gap-1">
              <Users className="w-3 h-3 text-blue-600" /> Family & Practicality
            </span>
            <span className="font-mono font-bold text-slate-900">{scores.family}%</span>
          </div>
          <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
            <div className="h-full bg-blue-600 rounded-full" style={{ width: `${scores.family}%` }} />
          </div>
        </div>

        {/* Eco & EV */}
        <div>
          <div className="flex justify-between text-xs mb-1">
            <span className="font-semibold text-slate-700 flex items-center gap-1">
              <Leaf className="w-3 h-3 text-emerald-600" /> Eco & Efficiency
            </span>
            <span className="font-mono font-bold text-slate-900">{scores.eco}%</span>
          </div>
          <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
            <div className="h-full bg-emerald-600 rounded-full" style={{ width: `${scores.eco}%` }} />
          </div>
        </div>

        {/* Track Performance */}
        <div>
          <div className="flex justify-between text-xs mb-1">
            <span className="font-semibold text-slate-700 flex items-center gap-1">
              <Zap className="w-3 h-3 text-amber-600" /> Track & Dynamics
            </span>
            <span className="font-mono font-bold text-slate-900">{scores.track}%</span>
          </div>
          <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
            <div className="h-full bg-amber-500 rounded-full" style={{ width: `${scores.track}%` }} />
          </div>
        </div>

        {/* Executive Luxury */}
        <div>
          <div className="flex justify-between text-xs mb-1">
            <span className="font-semibold text-slate-700 flex items-center gap-1">
              <Award className="w-3 h-3 text-indigo-600" /> Executive Luxury
            </span>
            <span className="font-mono font-bold text-slate-900">{scores.luxury}%</span>
          </div>
          <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
            <div className="h-full bg-indigo-600 rounded-full" style={{ width: `${scores.luxury}%` }} />
          </div>
        </div>
      </div>
    </div>
  );
};
