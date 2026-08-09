'use client';

import React from 'react';
import { useCompare } from '@/context/CompareContext';
import { getCarImageUrl } from '@/lib/image-utils';
import { Scale, X, ArrowRight, Trash2 } from 'lucide-react';

export default function CompareDrawer() {
  const { compareCars, removeFromCompare, clearCompare, isDrawerOpen, setIsDrawerOpen } = useCompare();

  if (compareCars.length === 0 || !isDrawerOpen) {
    return null;
  }

  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 w-[95%] max-w-4xl rounded-2xl bg-white p-3 sm:p-4 border border-slate-300 shadow-2xl">
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
        
        {/* Left: Summary */}
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-blue-600 text-white shadow-sm">
            <Scale className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-slate-900 text-sm">Vehicle Comparison Tray</span>
              <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-blue-50 text-blue-700 border border-blue-200">
                {compareCars.length} of 4 selected
              </span>
            </div>
            <p className="text-[11px] text-slate-500 hidden sm:block">
              Comparing engine output, fuel economy, boot capacity & pricing.
            </p>
          </div>
        </div>

        {/* Center: Selected Car Thumbnails */}
        <div className="flex items-center gap-2 overflow-x-auto max-w-md py-1">
          {compareCars.map((car) => (
            <div
              key={car.id}
              className="relative flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-slate-50 border border-slate-200 shrink-0"
            >
              <img
                src={getCarImageUrl(car)}
                alt={car.trim_name}
                className="w-8 h-8 rounded-lg object-cover border border-slate-200"
              />
              <div className="text-left">
                <p className="text-xs font-bold text-slate-900 leading-tight truncate max-w-[100px]">
                  {car.brand} {car.model}
                </p>
                <p className="text-[10px] text-slate-500 font-mono">
                  ${Math.round((car.listing_price_usd || car.price_usd || 0) / 1000)}k
                </p>
              </div>
              <button
                onClick={() => removeFromCompare(car.id)}
                className="text-slate-400 hover:text-rose-600 p-0.5 transition-colors"
                title="Remove from comparison"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>

        {/* Right: Actions */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={clearCompare}
            className="px-2.5 py-2 rounded-xl text-slate-600 hover:text-slate-900 text-xs font-medium transition-colors flex items-center gap-1"
            title="Clear comparison"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Clear</span>
          </button>

          <a
            href={`/compare?ids=${compareCars.map((c) => c.id).join(',')}`}
            className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-colors flex items-center gap-1.5 shadow-sm"
          >
            <span>Compare Specs</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </a>

          <button
            onClick={() => setIsDrawerOpen(false)}
            className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900 transition-colors"
            title="Minimize drawer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

      </div>
    </div>
  );
}
