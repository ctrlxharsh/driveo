import React from 'react';
import { Trophy, Award, Sparkles, CheckCircle2, AlertCircle, ShoppingCart, Key, Target, Scale, Car } from 'lucide-react';
import { RankUIProps, RankItem } from '../../types/a2ui';
import { BrandLogo } from '../common/BrandLogo';

interface RankUIComponentProps extends RankUIProps {
  onInstantBuy?: (inventoryId: number) => void;
  onQuickRent?: (inventoryId: number) => void;
  onCompare?: (vehicleName?: string) => void;
}

export const RankUI: React.FC<RankUIComponentProps> = ({
  title = 'Autonomous Marketplace Ranking & Fit Analysis',
  subtitle = 'Vehicles evaluated and ranked across connected FastMCP brand microservices',
  interviewSummary,
  items = [],
  onInstantBuy,
  onQuickRent,
  onCompare,
}) => {
  if (!items || items.length === 0) return null;

  return (
    <div className="my-3 rounded-2xl border border-indigo-200 bg-white p-5 shadow-card max-w-2xl">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 mb-4 border-b border-slate-100">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-gradient-to-br from-amber-500 to-amber-600 text-white shadow-md shadow-amber-500/20">
            <Trophy className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-amber-600 font-mono flex items-center gap-1">
              <Sparkles className="w-3 h-3" />
              FastMCP AI Matchmaker Ranking
            </div>
            <h4 className="text-base font-bold text-slate-900 font-display">{title}</h4>
            <p className="text-xs text-slate-500">{subtitle}</p>
          </div>
        </div>

        {/* Compare Navigation Button on Header */}
        <button
          type="button"
          onClick={() => onCompare?.()}
          className="btn-tactile px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200/80 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-2xs shrink-0"
        >
          <Scale className="w-3.5 h-3.5 text-indigo-600" />
          <span>Compare Matrix Chart</span>
        </button>
      </div>

      {/* Conversational Interview Criteria Drawer */}
      {interviewSummary && (
        <div className="mb-4 p-3 rounded-xl bg-slate-50 border border-slate-200/80 text-xs">
          <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-1">
            <Target className="w-3 h-3 text-indigo-600" />
            <span>Captured Conversational Profile</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-[11px]">
            {interviewSummary.useCase && (
              <div className="bg-white p-2 rounded-lg border border-slate-200 shadow-2xs">
                <span className="text-slate-400 block text-[9px] font-bold uppercase">Use Case</span>
                <span className="font-bold text-slate-800">{interviewSummary.useCase}</span>
              </div>
            )}
            {interviewSummary.category && (
              <div className="bg-white p-2 rounded-lg border border-slate-200 shadow-2xs">
                <span className="text-slate-400 block text-[9px] font-bold uppercase">Category</span>
                <span className="font-bold text-slate-800">{interviewSummary.category}</span>
              </div>
            )}
            {interviewSummary.budget && (
              <div className="bg-white p-2 rounded-lg border border-slate-200 shadow-2xs">
                <span className="text-slate-400 block text-[9px] font-bold uppercase">Budget</span>
                <span className="font-bold text-emerald-700">{interviewSummary.budget}</span>
              </div>
            )}
            {interviewSummary.mode && (
              <div className="bg-white p-2 rounded-lg border border-slate-200 shadow-2xs">
                <span className="text-slate-400 block text-[9px] font-bold uppercase">Acquisition</span>
                <span className="font-bold text-blue-700">{interviewSummary.mode}</span>
              </div>
            )}
            {interviewSummary.targetDate && (
              <div className="bg-white p-2 rounded-lg border border-slate-200 shadow-2xs col-span-2 sm:col-span-1">
                <span className="text-slate-400 block text-[9px] font-bold uppercase">Target Date</span>
                <span className="font-bold text-indigo-700">{interviewSummary.targetDate}</span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Ranked Items Cards */}
      <div className="space-y-4">
        {items.map((item) => {
          const isGold = item.rank === 1;
          const isSilver = item.rank === 2;
          const isBronze = item.rank === 3;

          const rankBg = isGold
            ? 'from-amber-500 to-yellow-600 text-white'
            : isSilver
            ? 'from-slate-400 to-slate-600 text-white'
            : isBronze
            ? 'from-amber-700 to-amber-900 text-white'
            : 'bg-slate-200 text-slate-700';

          const cardBorder = isGold
            ? 'border-amber-300 ring-2 ring-amber-400/20 bg-amber-50/20'
            : isSilver
            ? 'border-slate-300 bg-slate-50/30'
            : 'border-slate-200 bg-white';

          return (
            <div
              key={item.inventoryId}
              className={`rounded-xl border ${cardBorder} p-4 transition-all hover:shadow-md relative overflow-hidden`}
            >
              {/* Top Row: Rank Badge & Fit Score */}
              <div className="flex items-center justify-between mb-3 gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className={`px-2.5 py-1 rounded-lg bg-gradient-to-r ${rankBg} font-mono font-bold text-xs shadow-xs flex items-center gap-1`}
                  >
                    {isGold && <Award className="w-3.5 h-3.5" />}
                    <span>#{item.rank} {isGold ? 'TOP MATCH' : isSilver ? 'RUNNER UP' : 'OPTION'}</span>
                  </span>
                  <div className="flex items-center gap-1.5">
                    <BrandLogo brandName={item.brand} className="w-4 h-4" />
                    <span className="text-xs font-bold text-slate-900 font-display">
                      {item.brand} {item.model}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <div className="text-right">
                    <div className="text-[10px] font-bold text-slate-400 uppercase">Fit Match</div>
                    <div className="text-xs font-bold font-mono text-emerald-600">{item.fitScore}%</div>
                  </div>
                  <div className="w-12 h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-emerald-500 to-teal-600 rounded-full"
                      style={{ width: `${Math.min(100, item.fitScore)}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* Main Content Layout */}
              <div className="flex flex-col sm:flex-row gap-4 mb-3">
                {/* Vehicle Image Container with Guaranteed High-End Fallback */}
                <div className="w-full sm:w-36 h-28 rounded-lg bg-gradient-to-br from-slate-900 via-slate-800 to-indigo-950 text-white overflow-hidden shrink-0 border border-slate-700/80 relative flex flex-col items-center justify-center p-2 group shadow-xs">
                  {item.primaryImageUrl && item.primaryImageUrl !== '/images/cars/placeholder.webp' ? (
                    <img
                      src={item.primaryImageUrl}
                      alt={`${item.brand} ${item.model}`}
                      className="w-full h-full object-cover object-center absolute inset-0 z-10"
                      onError={(e) => {
                        (e.target as HTMLElement).style.display = 'none';
                      }}
                    />
                  ) : null}

                  {/* High-end Styled Fallback Vehicle Banner */}
                  <div className="flex flex-col items-center justify-center text-center space-y-1 z-0">
                    <div className="p-2 rounded-xl bg-white/10 backdrop-blur-xs border border-white/15 shadow-2xs">
                      <BrandLogo brandName={item.brand} className="w-6 h-6 text-white" />
                    </div>
                    <div className="text-[10px] font-bold text-amber-300 font-mono tracking-wider">
                      {item.modelYear || 2026}
                    </div>
                    <div className="text-[9px] text-slate-300 font-semibold truncate max-w-[120px]">
                      {item.brand} {item.model}
                    </div>
                  </div>
                </div>

                {/* Details & Reasoning */}
                <div className="flex-1 space-y-2">
                  <div className="flex items-baseline justify-between gap-2">
                    <h5 className="text-sm font-bold text-slate-900 font-display">
                      {item.trimName}
                    </h5>
                    <div className="text-right shrink-0">
                      {item.rentalDailyRateUsd ? (
                        <div>
                          <span className="text-sm font-bold text-amber-700 font-mono">${item.rentalDailyRateUsd}</span>
                          <span className="text-[10px] text-slate-500 font-sans">/day</span>
                        </div>
                      ) : (
                        <div className="text-sm font-bold text-emerald-700 font-mono">
                          ${item.priceUsd?.toLocaleString()}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Agent Ranking Reasoning */}
                  <div className="p-2.5 rounded-lg bg-slate-900 text-slate-100 text-xs space-y-1.5 border border-slate-800">
                    <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1">
                      <Sparkles className="w-3 h-3" />
                      Agent Reasoning
                    </div>
                    <p className="text-[11px] leading-relaxed text-slate-300">
                      {item.reasoningSummary}
                    </p>
                  </div>
                </div>
              </div>

              {/* Key Pros & Tradeoffs */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-slate-100 text-xs">
                {item.keyPros && item.keyPros.length > 0 && (
                  <div>
                    <div className="text-[10px] font-bold text-emerald-700 uppercase mb-1 flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" /> Key Strengths
                    </div>
                    <ul className="space-y-0.5">
                      {item.keyPros.map((pro, i) => (
                        <li key={i} className="text-[11px] text-slate-600 flex items-start gap-1">
                          <span className="text-emerald-500">•</span> {pro}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {item.keyTradeoffs && item.keyTradeoffs.length > 0 && (
                  <div>
                    <div className="text-[10px] font-bold text-amber-700 uppercase mb-1 flex items-center gap-1">
                      <AlertCircle className="w-3 h-3" /> Tradeoffs to Consider
                    </div>
                    <ul className="space-y-0.5">
                      {item.keyTradeoffs.map((tradeoff, i) => (
                        <li key={i} className="text-[11px] text-slate-600 flex items-start gap-1">
                          <span className="text-amber-500">•</span> {tradeoff}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2">
                {/* Compare Specs Button */}
                <button
                  type="button"
                  onClick={() => onCompare?.(`${item.brand} ${item.model}`)}
                  className="btn-tactile px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs flex items-center gap-1.5 transition-all cursor-pointer"
                >
                  <Scale className="w-3.5 h-3.5 text-slate-500" />
                  <span>Compare Specs</span>
                </button>

                <div className="flex items-center gap-2">
                  {item.rentalDailyRateUsd ? (
                    <button
                      type="button"
                      onClick={() => onQuickRent?.(item.inventoryId)}
                      className="btn-tactile px-3.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-xs cursor-pointer"
                    >
                      <Key className="w-3.5 h-3.5" />
                      <span>Reserve Quick Rent (${item.rentalDailyRateUsd}/day)</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onInstantBuy?.(item.inventoryId)}
                      className="btn-tactile px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-xs cursor-pointer"
                    >
                      <ShoppingCart className="w-3.5 h-3.5" />
                      <span>Proceed to 1-Click Buy</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
