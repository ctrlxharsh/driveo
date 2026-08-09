import React, { useState } from 'react';
import { Trophy, Award, Sparkles, CheckCircle2, AlertCircle, ShoppingCart, Key, Target, Scale, Check, X, ChevronDown, ChevronUp } from 'lucide-react';
import { RankUIProps, RankItem, CarCardProps } from '../../types/a2ui';
import { BrandLogo } from '../common/BrandLogo';
import { CompareTable } from './CompareTable';
import { getCarImageUrl } from '../../lib/carImages';

interface RankUIComponentProps extends RankUIProps {
  onInstantBuy?: (inventoryId: number) => void;
  onQuickRent?: (inventoryId: number) => void;
  onCompare?: (vehicleName?: string) => void;
}

export const RankUI: React.FC<RankUIComponentProps> = ({
  title = 'Verified Dealership Inventory Catalogue',
  subtitle = 'Vehicles evaluated and ranked by LLM Matchmaker',
  interviewSummary,
  items = [],
  initialCompare = false,
  onInstantBuy,
  onQuickRent,
  onCompare,
}) => {
  const [selectedInventoryIds, setSelectedInventoryIds] = useState<number[]>(() =>
    initialCompare && items.length >= 2 ? items.slice(0, 3).map((it) => it.inventoryId) : []
  );
  const [showComparisonMatrix, setShowComparisonMatrix] = useState<boolean>(() =>
    Boolean(initialCompare && items.length >= 2)
  );
  const [expandedReasoning, setExpandedReasoning] = useState<Record<number, boolean>>({});

  if (!items || items.length === 0) return null;

  const toggleSelectForCompare = (inventoryId: number) => {
    setSelectedInventoryIds((prev) =>
      prev.includes(inventoryId)
        ? prev.filter((id) => id !== inventoryId)
        : [...prev, inventoryId]
    );
  };

  const clearSelection = () => {
    setSelectedInventoryIds([]);
    setShowComparisonMatrix(false);
  };

  const toggleReasoning = (id: number) => {
    setExpandedReasoning((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  // Trims mapped for the dynamic comparison matrix
  const selectedTrims: CarCardProps[] = items
    .filter((it) => selectedInventoryIds.includes(it.inventoryId))
    .map((it) => ({
      inventoryId: it.inventoryId,
      trimId: it.trimId ?? it.inventoryId,
      brand: it.brand,
      model: it.model,
      trimName: it.trimName,
      modelYear: it.modelYear,
      priceUsd: it.priceUsd,
      rentalDailyRateUsd: it.rentalDailyRateUsd,
      primaryImageUrl: it.primaryImageUrl,
      powerHp: it.powerHp,
      zeroToSixtyMph: 5.6,
      fuelType: it.fuelType,
      seatingCapacity: 5,
      bodyStyle: it.bodyStyle
    }));

  return (
    <div className="my-3 rounded-2xl border border-slate-200/90 bg-gradient-to-b from-white to-slate-50/50 p-5 sm:p-6 shadow-card w-full max-w-full text-slate-900 animate-fade-in">
      {/* Top Catalogue Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3.5 mb-4 border-b border-slate-100">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-gradient-to-br from-amber-500 to-amber-600 text-white shadow-md shadow-amber-500/20">
            <Trophy className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-amber-600 font-mono flex items-center gap-1">
              <Sparkles className="w-3 h-3" />
              Live Inventory Matches ({items.length} Vehicles)
            </div>
            <h4 className="text-base sm:text-lg font-bold text-slate-900 font-display">{title}</h4>
            <p className="text-xs text-slate-500">{subtitle}</p>
          </div>
        </div>

        {/* Selected Count Indicator / Multi-select Trigger */}
        {selectedInventoryIds.length > 0 && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowComparisonMatrix((prev) => !prev)}
              className="btn-tactile px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1.5 transition-all shadow-md shadow-blue-500/20"
            >
              <Scale className="w-4 h-4" />
              <span>{showComparisonMatrix ? 'Hide Comparison Table' : `Compare (${selectedInventoryIds.length}) Selected`}</span>
            </button>
            <button
              type="button"
              onClick={clearSelection}
              className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs transition"
              title="Clear selection"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {/* Active Search Parameters Ribbon (Spacious Single Row) */}
      {interviewSummary && (
        <div className="mb-5 p-3 sm:p-3.5 rounded-xl bg-slate-50/90 border border-slate-200/80 text-xs flex flex-wrap items-center gap-2 sm:gap-3">
          <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1 mr-1">
            <Target className="w-3.5 h-3.5 text-blue-600" />
            <span>Search Parameters:</span>
          </div>

          {interviewSummary.category && (
            <div className="bg-white px-3 py-1.5 rounded-lg border border-slate-200 shadow-2xs flex items-center gap-1.5">
              <span className="text-slate-400 text-[10px] font-bold uppercase">Body:</span>
              <span className="font-bold text-slate-800">{interviewSummary.category}</span>
            </div>
          )}
          {interviewSummary.budget && (
            <div className="bg-white px-3 py-1.5 rounded-lg border border-slate-200 shadow-2xs flex items-center gap-1.5">
              <span className="text-slate-400 text-[10px] font-bold uppercase">Budget:</span>
              <span className="font-bold text-emerald-700">{interviewSummary.budget}</span>
            </div>
          )}
          {interviewSummary.mode && (
            <div className="bg-white px-3 py-1.5 rounded-lg border border-slate-200 shadow-2xs flex items-center gap-1.5">
              <span className="text-slate-400 text-[10px] font-bold uppercase">Mode:</span>
              <span className="font-bold text-blue-700">{interviewSummary.mode}</span>
            </div>
          )}
          {interviewSummary.useCase && (
            <div className="bg-white px-3 py-1.5 rounded-lg border border-slate-200 shadow-2xs flex items-center gap-1.5">
              <span className="text-slate-400 text-[10px] font-bold uppercase">Target:</span>
              <span className="font-bold text-slate-800">{interviewSummary.useCase}</span>
            </div>
          )}
        </div>
      )}

      {/* Floating / Sticky Comparison Notice Banner */}
      {selectedInventoryIds.length >= 2 && !showComparisonMatrix && (
        <div className="mb-5 p-3.5 rounded-xl bg-blue-50 border border-blue-200 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs animate-fade-in shadow-xs">
          <div className="flex items-center gap-2.5 text-blue-950 font-semibold">
            <Scale className="w-4 h-4 text-blue-600 shrink-0" />
            <span>
              <strong>{selectedInventoryIds.length} Vehicles</strong> selected for detailed side-by-side spec comparison.
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowComparisonMatrix(true)}
              className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs transition shadow-sm"
            >
              Open Comparison Matrix
            </button>
            <button
              type="button"
              onClick={clearSelection}
              className="px-3 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-slate-600 text-xs font-semibold transition"
            >
              Clear
            </button>
          </div>
        </div>
      )}

      {/* In-Line Expanded Comparison Matrix (Only when user explicitly asks/clicks) */}
      {showComparisonMatrix && selectedTrims.length >= 2 && (
        <div className="mb-6 animate-fade-in">
          <div className="flex items-center justify-between mb-2 px-1">
            <h5 className="text-xs font-bold text-slate-800 uppercase tracking-wider font-mono">
              Selected Vehicles Spec Comparison Matrix
            </h5>
            <button
              type="button"
              onClick={() => setShowComparisonMatrix(false)}
              className="text-xs text-slate-500 hover:text-slate-800 font-semibold"
            >
              Close Table ✕
            </button>
          </div>
          <CompareTable trims={selectedTrims} title="Side-by-Side Comparison Matrix" />
        </div>
      )}

      {/* Dynamic Multi-Column Tile Grid (Spacious Full-Width 3-Column Layout) */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6 w-full">
        {items.map((item, idx) => {
          const isSelected = selectedInventoryIds.includes(item.inventoryId);
          const isGold = item.rank === 1;
          const isSilver = item.rank === 2;
          const isBronze = item.rank === 3;

          const rankBadgeText = isGold ? '🥇 #1 Top Match' : isSilver ? '🥈 #2 Runner Up' : isBronze ? '🥉 #3 Great Value' : `#${item.rank} Match`;
          const rankBadgeStyle = isGold
            ? 'bg-amber-100 text-amber-800 border-amber-300'
            : isSilver
            ? 'bg-slate-100 text-slate-800 border-slate-300'
            : isBronze
            ? 'bg-amber-50 text-amber-900 border-amber-200'
            : 'bg-slate-100 text-slate-600 border-slate-200';

          const cardSelectedBorder = isSelected
            ? 'border-blue-500 ring-2 ring-blue-500/20 bg-blue-50/10 shadow-md'
            : 'border-slate-200 hover:border-slate-300 bg-white shadow-2xs hover:shadow-md';

          const isExpanded = expandedReasoning[item.inventoryId];

          return (
            <div
              key={item.inventoryId}
              className={`rounded-2xl border ${cardSelectedBorder} p-4 sm:p-5 transition-all flex flex-col justify-between h-full relative overflow-hidden group`}
            >
              <div>
                {/* Top Tile Row: Rank Badge & Multi-select Checkbox */}
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border font-mono ${rankBadgeStyle}`}>
                    {rankBadgeText}
                  </span>

                  {/* Multi-Select to Compare Button */}
                  <button
                    type="button"
                    onClick={() => toggleSelectForCompare(item.inventoryId)}
                    className={`px-2.5 py-1 rounded-xl text-[10px] font-bold flex items-center gap-1 border transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                        : 'bg-slate-50 hover:bg-slate-100 text-slate-600 border-slate-200'
                    }`}
                    title="Select to compare specs"
                  >
                    {isSelected ? (
                      <>
                        <Check className="w-3 h-3 stroke-[3]" />
                        <span>Compared</span>
                      </>
                    ) : (
                      <>
                        <Scale className="w-3 h-3 text-slate-400" />
                        <span>Compare</span>
                      </>
                    )}
                  </button>
                </div>

                {/* Vehicle Image Tile Banner with 16:9 Aspect Ratio */}
                <div className="w-full h-40 sm:h-44 rounded-xl bg-slate-950 overflow-hidden relative mb-3.5 border border-slate-200/80 shadow-2xs group-hover:scale-[1.01] transition-transform">
                  <img
                    src={getCarImageUrl(item.brand, item.primaryImageUrl, idx)}
                    alt={`${item.brand} ${item.model}`}
                    className="w-full h-full object-cover object-center transition-opacity duration-300"
                    onError={(e) => {
                      const fallback = getCarImageUrl(item.brand, undefined, idx + 1);
                      if (e.currentTarget.src !== fallback) {
                        e.currentTarget.src = fallback;
                      }
                    }}
                  />

                  {/* Brand Pill Overlay */}
                  <div className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-lg bg-black/60 backdrop-blur-xs border border-white/20 flex items-center gap-1.5 text-white text-[11px] font-bold shadow-xs">
                    <BrandLogo brandName={item.brand} className="w-4 h-4 text-white" />
                    <span>{item.brand}</span>
                  </div>

                  {/* Fit Score Pill Overlay */}
                  <div className="absolute bottom-2.5 right-2.5 px-2.5 py-0.5 rounded-full bg-emerald-600/90 text-white text-[11px] font-mono font-bold shadow-sm">
                    {item.fitScore}% Fit
                  </div>
                </div>

                {/* Vehicle Model & Trim Info */}
                <div className="mb-2.5">
                  <h5 className="text-base font-bold text-slate-900 font-display leading-snug">
                    {item.modelYear || 2024} {item.brand} {item.model}
                  </h5>
                  <p className="text-xs text-slate-500 font-mono line-clamp-1">{item.trimName}</p>
                </div>

                {/* Price Display */}
                <div className="mb-3.5 p-2.5 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between">
                  <span className="text-[10px] text-slate-500 uppercase font-semibold">
                    {item.rentalDailyRateUsd ? 'Daily Rental' : 'Outright Price'}
                  </span>
                  {item.rentalDailyRateUsd ? (
                    <div>
                      <span className="text-base font-bold text-amber-700 font-mono">${item.rentalDailyRateUsd}</span>
                      <span className="text-[11px] text-slate-500 font-sans">/day</span>
                    </div>
                  ) : (
                    <span className="text-base font-bold text-emerald-700 font-mono">
                      ${item.priceUsd?.toLocaleString()}
                    </span>
                  )}
                </div>

                {/* Quick Specs Pills */}
                <div className="flex items-center flex-wrap gap-1.5 mb-3.5 text-[11px] font-medium text-slate-600">
                  <span className="px-2.5 py-0.5 rounded-lg bg-slate-100 border border-slate-200/60">
                    ⚡ {item.powerHp || 250} HP
                  </span>
                  <span className="px-2.5 py-0.5 rounded-lg bg-slate-100 border border-slate-200/60">
                    ⛽ {item.fuelType || 'Gasoline'}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-lg bg-slate-100 border border-slate-200/60">
                    🪑 5 Seats
                  </span>
                </div>

                {/* AI Reasoning POV */}
                {item.reasoningSummary && (
                  <div className="mb-3.5 p-3 rounded-xl bg-slate-900 text-slate-200 text-xs leading-relaxed border border-slate-800">
                    <div className="flex items-center justify-between text-[10px] font-mono text-amber-400 font-bold uppercase tracking-wider mb-1.5">
                      <span className="flex items-center gap-1">
                        <Sparkles className="w-3 h-3" /> AI Perspective
                      </span>
                      <button
                        type="button"
                        onClick={() => toggleReasoning(item.inventoryId)}
                        className="text-slate-400 hover:text-slate-200 transition"
                      >
                        {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                    <p className={isExpanded ? '' : 'line-clamp-2'}>
                      {item.reasoningSummary}
                    </p>
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="pt-3 border-t border-slate-100 mt-auto">
                {item.rentalDailyRateUsd ? (
                  <button
                    type="button"
                    onClick={() => onQuickRent?.(item.inventoryId)}
                    className="w-full py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-sm transition btn-tactile cursor-pointer"
                  >
                    <Key className="w-4 h-4" />
                    <span>Reserve Rental (${item.rentalDailyRateUsd}/day)</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onInstantBuy?.(item.inventoryId)}
                    className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-sm transition btn-tactile cursor-pointer"
                  >
                    <ShoppingCart className="w-4 h-4" />
                    <span>Buy Vehicle (${item.priceUsd?.toLocaleString()})</span>
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
