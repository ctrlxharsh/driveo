'use client';

import React from 'react';
import { FilterParams } from '@/types/car';
import CategoryIcon from '@/components/categories/CategoryIcon';
import { Filter, RotateCcw, Gauge, Check, LayoutGrid } from 'lucide-react';
import FuzzySearchBox from './FuzzySearchBox';

interface FilterSidebarProps {
  filters: FilterParams;
  onFilterChange: (newFilters: Partial<FilterParams>) => void;
  onReset: () => void;
  brands: { name: string; total_cars?: number; available_cars?: number; logo_url?: string }[];
  categories?: { id: number; slug: string; name: string; icon: string; vehicle_count: number }[];
}

const BODY_STYLES = ['ALL', 'Sedan', 'SUV', 'Hatchback', 'Pickup Truck'];
const FUEL_TYPES = ['ALL', 'Gasoline', 'Electric', 'Hybrid', 'Plug-in Hybrid', 'Diesel'];

export default function FilterSidebar({
  filters,
  onFilterChange,
  onReset,
  brands,
  categories = [],
}: FilterSidebarProps) {
  return (
    <aside className="w-full lg:w-72 bg-white rounded-2xl p-5 space-y-6 border border-slate-200 shadow-sm">
      {/* Header */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-100">
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-blue-600" />
          <h2 className="font-bold text-slate-900 text-sm">Filters & Specs</h2>
        </div>
        <button
          onClick={onReset}
          className="text-xs text-slate-500 hover:text-slate-900 flex items-center gap-1 transition-colors"
          title="Reset all filters"
        >
          <RotateCcw className="w-3 h-3" /> Reset
        </button>
      </div>

      {/* Fleet Mode Selector (Buy / Rent) */}
      <div className="space-y-1.5">
        <label className="text-xs font-semibold text-slate-700">Marketplace Listing Mode</label>
        <div className="grid grid-cols-3 gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200 text-xs">
          <button
            onClick={() => onFilterChange({ mode: 'all', page: 1 })}
            className={`py-1.5 rounded-lg font-bold transition-all ${
              !filters.mode || filters.mode === 'all'
                ? 'bg-white text-slate-900 shadow-xs border border-slate-200'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            All Fleet
          </button>
          <button
            onClick={() => onFilterChange({ mode: 'buy', page: 1 })}
            className={`py-1.5 rounded-lg font-bold transition-all ${
              filters.mode === 'buy'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            For Buy
          </button>
          <button
            onClick={() => onFilterChange({ mode: 'rent', page: 1 })}
            className={`py-1.5 rounded-lg font-bold transition-all ${
              filters.mode === 'rent'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            For Rent
          </button>
        </div>
      </div>

      {/* Fuzzy Keyword Search */}
      <div className="space-y-1.5">
        <label className="text-xs font-semibold text-slate-700">Search Make, Model or Trim</label>
        <FuzzySearchBox
          value={filters.search || ''}
          onChange={(val) => onFilterChange({ search: val || undefined, page: 1 })}
          placeholder="BMW M3, Model S, Mustang…"
        />
      </div>

      {/* Categories Filter */}
      {categories.length > 0 && (
        <div className="space-y-2">
          <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
            <LayoutGrid className="w-3.5 h-3.5 text-blue-600" />
            Marketplace Category
          </label>
          <select
            value={filters.category || 'ALL'}
            onChange={(e) => onFilterChange({ category: e.target.value === 'ALL' ? undefined : e.target.value, page: 1 })}
            className="w-full px-3 py-2 rounded-xl text-xs bg-slate-50 border border-slate-200 text-slate-800 font-semibold focus:outline-none focus:border-blue-600 focus:bg-white transition-colors"
          >
            <option value="ALL">All 10 Categories</option>
            {categories.map((cat) => (
              <option key={cat.slug} value={cat.slug}>
                {cat.name} ({cat.vehicle_count})
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Manufacturers */}
      <div className="space-y-2">
        <label className="text-xs font-semibold text-slate-700">Manufacturer</label>
        <div className="grid grid-cols-2 gap-1.5">
          <button
            onClick={() => onFilterChange({ brand: 'ALL', page: 1 })}
            className={`px-3 py-2 rounded-xl text-xs font-medium transition-colors text-left flex items-center justify-between border ${
              !filters.brand || filters.brand === 'ALL'
                ? 'bg-blue-600 text-white border-blue-600 font-bold shadow-sm'
                : 'bg-slate-50 text-slate-600 hover:text-slate-900 border-slate-200 hover:bg-slate-100'
            }`}
          >
            <span>All Brands</span>
            {(!filters.brand || filters.brand === 'ALL') && <Check className="w-3.5 h-3.5 text-white" />}
          </button>

          {brands.map((b) => {
            const isSelected = filters.brand?.toLowerCase() === b.name.toLowerCase();
            return (
              <button
                key={b.name}
                onClick={() => onFilterChange({ brand: b.name, page: 1 })}
                className={`px-3 py-2 rounded-xl text-xs font-medium transition-colors text-left flex items-center justify-between border ${
                  isSelected
                    ? 'bg-blue-600 text-white border-blue-600 font-bold shadow-sm'
                    : 'bg-slate-50 text-slate-600 hover:text-slate-900 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <div className="flex items-center gap-1.5 truncate">
                  {b.logo_url && (
                    <img src={b.logo_url} alt={b.name} className="w-3.5 h-3.5 object-contain" />
                  )}
                  <span className="truncate">{b.name}</span>
                </div>
                {isSelected && <Check className="w-3.5 h-3.5 text-white shrink-0" />}
              </button>
            );
          })}
        </div>
      </div>

      {/* Price Range */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold text-slate-700">Max Budget</span>
          <span className="font-mono font-bold text-blue-600">
            {filters.maxPrice ? `$${filters.maxPrice.toLocaleString()}` : '$150,000+'}
          </span>
        </div>
        <input
          type="range"
          min="15000"
          max="160000"
          step="5000"
          value={filters.maxPrice || 160000}
          onChange={(e) => onFilterChange({ maxPrice: Number(e.target.value), page: 1 })}
          className="w-full accent-blue-600 bg-slate-200 rounded-lg cursor-pointer"
        />
        <div className="flex justify-between text-[10px] text-slate-500 font-mono">
          <span>$15k</span>
          <span>$80k</span>
          <span>$160k+</span>
        </div>
      </div>

      {/* Fuel & Powertrain */}
      <div className="space-y-2">
        <label className="text-xs font-semibold text-slate-700">Powertrain / Fuel</label>
        <div className="flex flex-wrap gap-1.5">
          {FUEL_TYPES.map((fuel) => {
            const currentFuel = filters.fuelType?.toLowerCase();
            const currentCat = filters.category?.toLowerCase();

            let isSelected = false;
            if (fuel === 'ALL') {
              isSelected = (!currentFuel || currentFuel === 'all') && !['electric', 'eco-hybrid'].includes(currentCat || '');
            } else {
              isSelected = currentFuel === fuel.toLowerCase() ||
                (fuel === 'Electric' && currentCat === 'electric') ||
                ((fuel === 'Hybrid' || fuel === 'Plug-in Hybrid') && currentCat === 'eco-hybrid');
            }

            return (
              <button
                key={fuel}
                onClick={() => onFilterChange({
                  fuelType: fuel === 'ALL' ? undefined : fuel,
                  category: ['electric', 'eco-hybrid'].includes(currentCat || '') ? undefined : filters.category,
                  page: 1
                })}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors border ${
                  isSelected
                    ? 'bg-blue-600 text-white border-blue-600 font-bold shadow-sm'
                    : 'bg-slate-50 text-slate-600 hover:text-slate-900 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {fuel}
              </button>
            );
          })}
        </div>
      </div>

      {/* Body Style */}
      <div className="space-y-2">
        <label className="text-xs font-semibold text-slate-700">Body Class</label>
        <div className="flex flex-wrap gap-1.5">
          {BODY_STYLES.map((style) => {
            const currentBody = filters.bodyStyle?.toLowerCase();
            const currentCat = filters.category?.toLowerCase();

            let isSelected = false;
            if (style === 'ALL') {
              isSelected = (!currentBody || currentBody === 'all') && !['trucks', 'suvs', 'sedans', 'sports', 'family'].includes(currentCat || '');
            } else {
              isSelected = currentBody === style.toLowerCase() ||
                (style === 'Pickup Truck' && currentCat === 'trucks') ||
                (style === 'SUV' && currentCat === 'suvs') ||
                (style === 'Sedan' && currentCat === 'sedans') ||
                (style === 'Hatchback' && currentCat === 'family');
            }

            return (
              <button
                key={style}
                onClick={() => onFilterChange({
                  bodyStyle: style === 'ALL' ? undefined : style,
                  category: ['trucks', 'suvs', 'sedans', 'sports', 'family'].includes(currentCat || '') ? undefined : filters.category,
                  page: 1
                })}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors border ${
                  isSelected
                    ? 'bg-blue-600 text-white border-blue-600 font-bold shadow-sm'
                    : 'bg-slate-50 text-slate-600 hover:text-slate-900 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {style}
              </button>
            );
          })}
        </div>
      </div>

      {/* Minimum Horsepower */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold text-slate-700 flex items-center gap-1">
            <Gauge className="w-3.5 h-3.5 text-amber-600" /> Min Horsepower
          </span>
          <span className="font-mono font-bold text-amber-600">
            {filters.minHp ? `${filters.minHp} HP` : 'Any HP'}
          </span>
        </div>
        <input
          type="range"
          min="80"
          max="650"
          step="25"
          value={filters.minHp || 80}
          onChange={(e) => onFilterChange({ minHp: Number(e.target.value) > 80 ? Number(e.target.value) : undefined, page: 1 })}
          className="w-full accent-amber-600 bg-slate-200 rounded-lg cursor-pointer"
        />
      </div>

      {/* Sort By */}
      <div className="space-y-1.5 pt-2 border-t border-slate-100">
        <label className="text-xs font-semibold text-slate-700">Sort Ordering</label>
        <select
          value={filters.sortBy || 'price_asc'}
          onChange={(e) => onFilterChange({ sortBy: e.target.value as any, page: 1 })}
          className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200 text-slate-900 focus:outline-none focus:border-blue-600 focus:bg-white"
        >
          <option value="price_asc">Price: Low to High</option>
          <option value="price_desc">Price: High to Low</option>
          <option value="year_desc">Year: Newest First</option>
          <option value="hp_desc">Performance: Highest HP</option>
          <option value="mpg_desc">Efficiency: Best MPG</option>
        </select>
      </div>

    </aside>
  );
}
