'use client';

import React, { useState } from 'react';
import { CarTrim } from '@/types/car';
import { useCompare } from '@/context/CompareContext';
import { getCarImageUrl, getCarFallbackImage } from '@/lib/image-utils';
import { 
  Zap, 
  Gauge, 
  Fuel, 
  Scale, 
  Check, 
  ShieldCheck, 
  ChevronRight,
  ShoppingCart
} from 'lucide-react';

interface CarCardProps {
  car: CarTrim;
  onQuickBuy?: (car: CarTrim) => void;
  onRent?: (car: CarTrim) => void;
}

export default function CarCard({ car, onQuickBuy, onRent }: CarCardProps) {
  const { addToCompare, removeFromCompare, isInCompare } = useCompare();
  const [mounted, setMounted] = React.useState(false);
  const [imgSrc, setImgSrc] = useState(getCarImageUrl(car));

  React.useEffect(() => {
    setMounted(true);
  }, []);

  const compared = mounted ? isInCompare(car.id) : false;

  const formatPrice = (price: number) => {
    return `$${Math.round(price || 0).toLocaleString('en-US')}`;
  };

  const getConditionColor = (cond: string) => {
    switch (cond) {
      case 'NEW':
        return 'bg-emerald-50 text-emerald-800 border-emerald-200';
      case 'CERTIFIED_PRE_OWNED':
        return 'bg-sky-50 text-sky-800 border-sky-200';
      default:
        return 'bg-amber-50 text-amber-800 border-amber-200';
    }
  };

  const isSold = car.status === 'SOLD';
  const isRentable = Boolean(car.is_rentable);
  const dailyRate = car.rental_daily_rate_usd || 85;

  return (
    <div className="rounded-2xl bg-white p-4 flex flex-col justify-between border border-slate-200 shadow-sm hover:border-blue-400 hover:shadow-md transition-all">
      
      {/* Top Banner: Condition & Comparison Toggle */}
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className={`px-2.5 py-0.5 rounded text-[10px] font-mono font-bold uppercase tracking-wider border ${getConditionColor(car.condition)}`}>
            {car.condition === 'CERTIFIED_PRE_OWNED' ? 'CPO' : car.condition}
          </span>
          {isRentable && (
            <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 flex items-center gap-1">
              RENT ${dailyRate}/day
            </span>
          )}
          {car.fuel_type === 'Electric' && (
            <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-cyan-50 text-cyan-800 border border-cyan-200 flex items-center gap-1">
              <Zap className="w-2.5 h-2.5 text-cyan-600" /> EV
            </span>
          )}
          {isSold && (
            <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase bg-rose-50 text-rose-700 border border-rose-200">
              SOLD
            </span>
          )}
        </div>

        <button
          onClick={() => (compared ? removeFromCompare(car.id) : addToCompare(car))}
          className={`p-1.5 px-2.5 rounded-lg text-xs font-medium transition-colors flex items-center gap-1.5 border ${
            compared
              ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
              : 'bg-slate-50 text-slate-700 hover:text-slate-900 border-slate-200 hover:bg-slate-100'
          }`}
          title={compared ? 'Remove from compare' : 'Add to side-by-side comparison'}
        >
          {compared ? <Check className="w-3.5 h-3.5" /> : <Scale className="w-3.5 h-3.5 text-slate-500" />}
          <span className="text-[11px] font-semibold">{compared ? 'Comparing' : 'Compare'}</span>
        </button>
      </div>

      {/* Vehicle Photography Viewport */}
      <a href={`/inventory/${car.id}`} className="block relative w-full h-44 rounded-xl overflow-hidden bg-slate-100 mb-4 border border-slate-100 group">
        <img
          src={imgSrc}
          alt={`${car.model_year} ${car.brand} ${car.model}`}
          className={`w-full h-full object-cover ${isSold ? 'opacity-40 grayscale' : 'opacity-95'}`}
          onError={() => {
            setImgSrc(getCarFallbackImage(car.brand, car.body_style));
          }}
        />

        {/* Bottom Tag Bar with Flex Justify-Between to Prevent Any Overlap */}
        <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between gap-1.5 pointer-events-none">
          {/* Brand & Year Pill */}
          <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-white/95 backdrop-blur-sm border border-slate-200 shadow-xs min-w-0">
            {car.brand_logo_url && (
              <img src={car.brand_logo_url} alt={car.brand} className="w-3.5 h-3.5 object-contain shrink-0" />
            )}
            <span className="text-[11px] font-bold text-slate-900 truncate">{car.brand}</span>
            <span className="text-[10px] font-mono text-slate-500 shrink-0">· {car.model_year}</span>
          </div>

          {/* Stock Unit Pill */}
          <div className="text-[10px] font-mono font-medium text-slate-600 px-1.5 py-0.5 rounded-md bg-white/95 backdrop-blur-sm border border-slate-200 shadow-xs shrink-0 truncate max-w-[110px]">
            {car.stock_number || 'LOT-AVAIL'}
          </div>
        </div>
      </a>

      {/* Model & Trim Title with Explicit Year */}
      <div className="mb-3.5">
        <a href={`/inventory/${car.id}`} className="hover:text-blue-600 transition-colors">
          <div className="flex items-center gap-1.5 text-xs font-bold text-blue-600">
            <span>{car.model_year}</span>
            <span>·</span>
            <span>{car.brand}</span>
          </div>
          <h3 className="text-base font-extrabold text-slate-900 line-clamp-1 mt-0.5">
            {car.model} {car.trim_name ? `(${car.trim_name})` : ''}
          </h3>
          <p className="text-xs text-slate-500 line-clamp-1 mt-0.5">
            {car.body_style || 'Sedan'} · {car.drivetrain || 'FWD'} · {car.fuel_type || 'Gasoline'}
          </p>
        </a>
      </div>

      {/* High-Precision Specs Grid */}
      <div className="grid grid-cols-3 gap-2 py-2.5 px-3 rounded-xl bg-slate-50 border border-slate-100 mb-4 text-xs">
        <div className="flex flex-col">
          <span className="text-[10px] text-slate-500 uppercase tracking-wider flex items-center gap-1 font-medium">
            <Gauge className="w-2.5 h-2.5 text-blue-600" /> Power
          </span>
          <span className="font-bold text-slate-900 font-mono mt-0.5">
            {car.power_hp ? `${car.power_hp} HP` : 'Standard'}
          </span>
        </div>

        <div className="flex flex-col">
          <span className="text-[10px] text-slate-500 uppercase tracking-wider flex items-center gap-1 font-medium">
            <Fuel className="w-2.5 h-2.5 text-amber-600" /> Fuel
          </span>
          <span className="font-bold text-slate-900 font-mono mt-0.5 truncate">
            {car.mpg_combined ? `${car.mpg_combined} MPG` : car.fuel_type || 'Gas'}
          </span>
        </div>

        <div className="flex flex-col">
          <span className="text-[10px] text-slate-500 uppercase tracking-wider flex items-center gap-1 font-medium">
            <ShieldCheck className="w-2.5 h-2.5 text-emerald-600" /> Drive
          </span>
          <span className="font-bold text-slate-900 font-mono mt-0.5">
            {car.drivetrain || 'FWD'}
          </span>
        </div>
      </div>

      {/* Pricing & Buy / Rent Online Action Bar */}
      <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
        <div>
          <div className="text-base font-black text-slate-900 font-mono tracking-tight">
            {formatPrice(car.listing_price_usd || car.price_usd)}
          </div>
          {isRentable && (
            <span className="text-[10px] font-mono text-emerald-600 font-bold block -mt-0.5">
              Rent: ${dailyRate}/day
            </span>
          )}
        </div>

        <div className="flex items-center gap-1">
          {isRentable && !isSold && (
            <button
              onClick={() => onRent && onRent(car)}
              className="px-2.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold transition-colors flex items-center gap-1 cursor-pointer"
            >
              Rent
            </button>
          )}

          {!isSold ? (
            <button
              onClick={() => onQuickBuy && onQuickBuy(car)}
              className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-bold transition-colors flex items-center gap-1 cursor-pointer"
            >
              <ShoppingCart className="w-3 h-3" />
              Buy
            </button>
          ) : (
            <span className="px-2.5 py-1.5 rounded-xl bg-slate-100 text-slate-400 text-xs font-bold font-mono cursor-not-allowed">
              Sold
            </span>
          )}
        </div>
      </div>

    </div>
  );
}
