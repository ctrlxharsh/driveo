import React from 'react';
import { Sliders, Tag, DollarSign, Zap, Car, Users, Calendar } from 'lucide-react';
import { PreferenceSummaryProps } from '../../types/a2ui';

export const PreferenceSummary: React.FC<PreferenceSummaryProps> = ({
  brand,
  modelYear,
  budgetMaxUsd,
  dailyRateMaxUsd,
  fuelType,
  bodyStyle,
  minSeating,
  mode = 'BUY',
}) => {
  return (
    <div className="my-2 p-3.5 rounded-xl border border-blue-100 bg-blue-50/60 shadow-xs max-w-xl">
      <div className="flex items-center justify-between gap-2 mb-2">
        <div className="flex items-center gap-1.5 text-xs font-bold text-blue-900 font-display">
          <Sliders className="w-3.5 h-3.5 text-blue-600" />
          <span>Active Matchmaker Preferences</span>
        </div>
        <span
          className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider ${
            mode === 'RENT'
              ? 'bg-amber-100 text-amber-800 border border-amber-200'
              : 'bg-emerald-100 text-emerald-800 border border-emerald-200'
          }`}
        >
          {mode === 'RENT' ? '🔑 Rental Mode' : '🛒 Purchase Mode'}
        </span>
      </div>

      <div className="flex flex-wrap gap-1.5 text-xs">
        {brand && brand !== 'All Brands' && (
          <span className="px-2.5 py-1 rounded-lg bg-white border border-blue-200 text-slate-800 font-semibold flex items-center gap-1 text-[11px] shadow-2xs">
            <Tag className="w-3 h-3 text-blue-600" />
            {brand}
          </span>
        )}
        {modelYear && (
          <span className="px-2.5 py-1 rounded-lg bg-white border border-blue-200 text-slate-800 font-semibold flex items-center gap-1 text-[11px] shadow-2xs">
            <Calendar className="w-3 h-3 text-purple-600" />
            {modelYear} Model
          </span>
        )}
        {mode === 'BUY' && budgetMaxUsd && (
          <span className="px-2.5 py-1 rounded-lg bg-white border border-blue-200 text-slate-800 font-semibold flex items-center gap-1 text-[11px] shadow-2xs">
            <DollarSign className="w-3 h-3 text-emerald-600" />
            Max ${budgetMaxUsd.toLocaleString()}
          </span>
        )}
        {mode === 'RENT' && dailyRateMaxUsd && (
          <span className="px-2.5 py-1 rounded-lg bg-white border border-blue-200 text-slate-800 font-semibold flex items-center gap-1 text-[11px] shadow-2xs">
            <DollarSign className="w-3 h-3 text-amber-600" />
            Max ${dailyRateMaxUsd}/day
          </span>
        )}
        {fuelType && (
          <span className="px-2.5 py-1 rounded-lg bg-white border border-blue-200 text-slate-800 font-semibold flex items-center gap-1 text-[11px] shadow-2xs">
            <Zap className="w-3 h-3 text-indigo-600" />
            {fuelType}
          </span>
        )}
        {bodyStyle && (
          <span className="px-2.5 py-1 rounded-lg bg-white border border-blue-200 text-slate-800 font-semibold flex items-center gap-1 text-[11px] shadow-2xs">
            <Car className="w-3 h-3 text-blue-600" />
            {bodyStyle}
          </span>
        )}
        {minSeating && (
          <span className="px-2.5 py-1 rounded-lg bg-white border border-blue-200 text-slate-800 font-semibold flex items-center gap-1 text-[11px] shadow-2xs">
            <Users className="w-3 h-3 text-slate-600" />
            {minSeating}+ Seats
          </span>
        )}
      </div>
    </div>
  );
};
