'use client';

import React, { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { CarTrim, FilterParams } from '@/types/car';
import CarCard from '@/components/inventory/CarCard';
import FilterSidebar from '@/components/inventory/FilterSidebar';
import BuyModal from '@/components/inventory/BuyModal';
import { 
  Car, 
  LayoutGrid, 
  List, 
  ChevronLeft, 
  ChevronRight, 
  ShieldAlert, 
  Loader2, 
  X 
} from 'lucide-react';

interface InventoryClientProps {
  initialBrands: any[];
  initialCategories?: any[];
}

export default function InventoryClient({ initialBrands, initialCategories = [] }: InventoryClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [cars, setCars] = useState<CarTrim[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [limit] = useState(12);
  const [isLoading, setIsLoading] = useState(true);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [selectedCarForBuy, setSelectedCarForBuy] = useState<CarTrim | null>(null);
  const [selectedCarForRent, setSelectedCarForRent] = useState<CarTrim | null>(null);

  // Parse filters from URL
  const [filters, setFilters] = useState<FilterParams>({
    category: searchParams.get('category') || undefined,
    brand: searchParams.get('brand') || undefined,
    model: searchParams.get('model') || undefined,
    bodyStyle: searchParams.get('bodyStyle') || undefined,
    fuelType: searchParams.get('fuelType') || undefined,
    mode: (searchParams.get('mode') as any) || undefined,
    minPrice: searchParams.get('minPrice') ? Number(searchParams.get('minPrice')) : undefined,
    maxPrice: searchParams.get('maxPrice') ? Number(searchParams.get('maxPrice')) : undefined,
    minHp: searchParams.get('minHp') ? Number(searchParams.get('minHp')) : undefined,
    search: searchParams.get('search') || undefined,
    persona: searchParams.get('persona') || undefined,
    sortBy: (searchParams.get('sortBy') as any) || 'price_asc',
    page: 1,
    limit: 12,
  });

  const fetchCars = async () => {
    setIsLoading(true);
    try {
      const q = new URLSearchParams();
      if (filters.mode && filters.mode !== 'all') q.set('mode', filters.mode);
      if (filters.category && filters.category !== 'ALL') q.set('category', filters.category);
      if (filters.brand && filters.brand !== 'ALL') q.set('brand', filters.brand);
      if (filters.model) q.set('model', filters.model);
      if (filters.bodyStyle && filters.bodyStyle !== 'ALL') q.set('bodyStyle', filters.bodyStyle);
      if (filters.fuelType && filters.fuelType !== 'ALL') q.set('fuelType', filters.fuelType);
      if (filters.minPrice) q.set('minPrice', String(filters.minPrice));
      if (filters.maxPrice) q.set('maxPrice', String(filters.maxPrice));
      if (filters.minHp) q.set('minHp', String(filters.minHp));
      if (filters.search) q.set('search', filters.search);
      if (filters.persona) q.set('persona', filters.persona);
      if (filters.sortBy) q.set('sortBy', filters.sortBy);
      q.set('page', String(page));
      q.set('limit', String(limit));

      const res = await fetch(`/api/cars?${q.toString()}`);
      const data = await res.json();
      if (data.cars) {
        setCars(data.cars);
        setTotal(data.total);
      }
    } catch (err) {
      console.error('Failed to fetch cars:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchCars();
  }, [filters, page]);

  const handleFilterChange = (newFilters: Partial<FilterParams>) => {
    setFilters((prev) => ({ ...prev, ...newFilters }));
    if (newFilters.page) {
      setPage(newFilters.page);
    } else {
      setPage(1);
    }
  };

  const handleResetFilters = () => {
    setFilters({
      category: undefined,
      brand: undefined,
      model: undefined,
      bodyStyle: undefined,
      fuelType: undefined,
      mode: undefined,
      minPrice: undefined,
      maxPrice: undefined,
      minHp: undefined,
      search: undefined,
      persona: undefined,
      sortBy: 'price_asc',
      page: 1,
      limit: 12,
    });
    setPage(1);
  };

  const totalPages = Math.ceil(total / limit) || 1;

  // Active filter pills list
  const activePills: { label: string; clear: () => void }[] = [];
  if (filters.mode && filters.mode !== 'all') {
    activePills.push({
      label: `Mode: ${filters.mode.toUpperCase()}`,
      clear: () => handleFilterChange({ mode: undefined })
    });
  }
  if (filters.category && filters.category !== 'ALL') {
    const matchedCat = initialCategories.find(c => c.slug?.toLowerCase() === filters.category?.toLowerCase());
    activePills.push({
      label: `Category: ${matchedCat ? matchedCat.name : filters.category}`,
      clear: () => handleFilterChange({ category: undefined })
    });
  }
  if (filters.brand && filters.brand !== 'ALL') {
    activePills.push({ label: `Make: ${filters.brand}`, clear: () => handleFilterChange({ brand: undefined }) });
  }
  if (filters.bodyStyle && filters.bodyStyle !== 'ALL') {
    activePills.push({ label: `Body: ${filters.bodyStyle}`, clear: () => handleFilterChange({ bodyStyle: undefined }) });
  }
  if (filters.fuelType && filters.fuelType !== 'ALL') {
    activePills.push({ label: `Fuel: ${filters.fuelType}`, clear: () => handleFilterChange({ fuelType: undefined }) });
  }
  if (filters.maxPrice && filters.maxPrice < 160000) {
    activePills.push({ label: `Max: $${filters.maxPrice.toLocaleString()}`, clear: () => handleFilterChange({ maxPrice: undefined }) });
  }
  if (filters.minHp) {
    activePills.push({ label: `HP >= ${filters.minHp}`, clear: () => handleFilterChange({ minHp: undefined }) });
  }
  if (filters.search) {
    activePills.push({ label: `"${filters.search}"`, clear: () => handleFilterChange({ search: undefined }) });
  }
  if (filters.persona) {
    activePills.push({ label: `Persona: ${filters.persona}`, clear: () => handleFilterChange({ persona: undefined }) });
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <h1 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight flex items-center gap-3">
            <Car className="w-8 h-8 text-blue-600" />
            Showroom Catalog Browser
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Normalized specifications across 3,301 units with instantaneous 1-Click acquisition & rental options
          </p>
        </div>

        {/* View Toggle */}
        <div className="flex items-center gap-3 self-start sm:self-auto">
          <div className="flex items-center p-1 rounded-xl bg-slate-100 border border-slate-200 text-xs shadow-sm">
            <button
              onClick={() => setViewMode('grid')}
              className={`p-2 rounded-lg transition-colors font-bold ${
                viewMode === 'grid' ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-700 hover:text-slate-950'
              }`}
              title="Grid View"
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`p-2 rounded-lg transition-colors font-bold ${
                viewMode === 'list' ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-700 hover:text-slate-950'
              }`}
              title="List View"
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Main Layout: Sidebar + Grid */}
      <div className="flex flex-col lg:flex-row gap-8 items-start">
        
        {/* Left Filter Sidebar */}
        <FilterSidebar
          filters={filters}
          onFilterChange={handleFilterChange}
          onReset={handleResetFilters}
          brands={initialBrands}
          categories={initialCategories}
        />

        {/* Right Content Area */}
        <div className="flex-1 w-full space-y-6">
          
          {/* Active Filter Pills Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-white border border-slate-200 text-xs shadow-sm">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-bold text-slate-900 font-mono">
                {total.toLocaleString()} {total === 1 ? 'Vehicle' : 'Vehicles'} Matched
              </span>

              {activePills.map((pill, idx) => (
                <span
                  key={idx}
                  className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-800 border border-slate-200 font-medium flex items-center gap-1.5"
                >
                  {pill.label}
                  <button onClick={pill.clear} className="text-slate-400 hover:text-slate-700">
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>

            <span className="text-xs text-slate-500 font-mono">
              Page {page} of {totalPages}
            </span>
          </div>

          {/* Loading State or Car Grid */}
          {isLoading ? (
            <div className="h-96 flex flex-col items-center justify-center gap-3 text-slate-500">
              <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
              <p className="text-xs font-mono">Querying SQLite relational catalog...</p>
            </div>
          ) : cars.length === 0 ? (
            <div className="h-80 flex flex-col items-center justify-center gap-3 p-8 rounded-3xl bg-white text-center border border-slate-200 shadow-sm">
              <ShieldAlert className="w-10 h-10 text-amber-500" />
              <h3 className="text-lg font-bold text-slate-900">No vehicles match these criteria</h3>
              <p className="text-xs text-slate-600 max-w-sm">
                Try widening your price range, clearing specific filters, or resetting to browse all 3,301 models.
              </p>
              <button
                onClick={handleResetFilters}
                className="mt-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-colors shadow-sm"
              >
                Reset All Filters
              </button>
            </div>
          ) : (
            <div
              className={`grid gap-6 ${
                viewMode === 'grid'
                  ? 'grid-cols-1 sm:grid-cols-2 xl:grid-cols-3'
                  : 'grid-cols-1'
              }`}
            >
              {cars.map((car) => (
                <CarCard
                  key={car.id}
                  car={car}
                  onQuickBuy={(c) => setSelectedCarForBuy(c)}
                  onRent={(c) => setSelectedCarForRent(c)}
                />
              ))}
            </div>
          )}

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between pt-6 border-t border-slate-200">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1}
                className="px-4 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 hover:text-slate-900 disabled:opacity-30 disabled:cursor-not-allowed flex items-center gap-1.5 transition-colors shadow-sm"
              >
                <ChevronLeft className="w-4 h-4" />
                Previous Page
              </button>

              <span className="text-xs font-mono text-slate-500">
                Page <strong className="text-slate-900">{page}</strong> of <strong className="text-slate-900">{totalPages}</strong>
              </span>

              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages}
                className="px-4 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 hover:text-slate-900 disabled:opacity-30 disabled:cursor-not-allowed flex items-center gap-1.5 transition-colors shadow-sm"
              >
                Next Page
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}

        </div>
      </div>

      {/* Unified Payment Gateway Modal */}
      <BuyModal
        car={selectedCarForBuy || selectedCarForRent}
        isOpen={!!selectedCarForBuy || !!selectedCarForRent}
        initialMode={selectedCarForRent ? 'RENTAL' : 'PURCHASE'}
        onClose={() => {
          setSelectedCarForBuy(null);
          setSelectedCarForRent(null);
        }}
        onSuccess={() => fetchCars()}
      />
    </div>
  );
}
