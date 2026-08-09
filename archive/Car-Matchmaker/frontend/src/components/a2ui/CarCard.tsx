import React from 'react';
import { Zap, Gauge, Fuel, Users, ShieldCheck, ShoppingCart, Calendar, Award, Car } from 'lucide-react';
import { CarCardProps } from '../../types/a2ui';
import { BrandLogo } from '../common/BrandLogo';

interface CarCardComponentProps extends CarCardProps {
  onInstantBuy?: (inventoryId: number) => void;
  onQuickRent?: (inventoryId: number) => void;
  onToggleCompare?: (trimId: number) => void;
}

export const CarCard: React.FC<CarCardComponentProps> = ({
  inventoryId,
  trimId,
  brand,
  model,
  trimName,
  modelYear,
  priceUsd,
  rentalDailyRateUsd,
  isRentable,
  primaryImageUrl,
  powerHp,
  zeroToSixtyMph,
  fuelType,
  electricRangeMiles,
  mpgCombined,
  seatingCapacity,
  bodyStyle,
  drivetrain,
  personaScore,
  lifestyleTags,
  onInstantBuy,
  onQuickRent,
  onToggleCompare,
}) => {
  const getBrandLogoBadge = () => {
    switch (brand?.toLowerCase()) {
      case 'bmw':
        return 'bg-blue-600 text-white';
      case 'tesla':
        return 'bg-red-600 text-white';
      case 'ford':
        return 'bg-blue-900 text-white';
      case 'toyota':
        return 'bg-red-700 text-white';
      case 'chevrolet':
        return 'bg-amber-600 text-white';
      default:
        return 'bg-slate-800 text-white';
    }
  };

  const formattedPrice = priceUsd ? `$${Number(priceUsd).toLocaleString()}` : '$45,000';

  return (
    <div className="card-hover-lift rounded-2xl border border-slate-200/90 bg-white overflow-hidden shadow-card hover:shadow-elevated transition-all my-3 max-w-xl">
      {/* Top Banner Image with Badges */}
      <div className="relative h-52 sm:h-60 w-full bg-slate-100 overflow-hidden flex items-center justify-center">
        {primaryImageUrl && primaryImageUrl !== '/images/cars/placeholder.webp' ? (
          <img
            src={primaryImageUrl}
            alt={`${brand} ${model}`}
            className="w-full h-full object-cover object-center"
            onError={(e) => {
              (e.target as HTMLElement).style.display = 'none';
            }}
          />
        ) : null}

        {/* Fallback artistic vehicle avatar */}
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-gradient-to-tr from-slate-100 via-blue-50/40 to-slate-200 text-slate-400 p-6 text-center">
          <Car className="w-10 h-10 text-slate-400 mb-2" />
          <div className="text-sm font-bold text-slate-700 font-display">
            {modelYear || 2025} {brand || 'Vehicle'} {model || ''}
          </div>
          <div className="text-xs text-slate-500 font-sans">
            {trimName || 'Standard Edition'} • {bodyStyle || 'Sedan'}
          </div>
        </div>

        {/* Floating Brand Badge */}
        <div className="absolute top-3 left-3 flex items-center gap-2">
          <span className={`text-[11px] font-bold tracking-wider uppercase px-2.5 py-1 rounded-md shadow-sm flex items-center gap-1.5 ${getBrandLogoBadge()}`}>
            <BrandLogo brandName={brand} size="sm" />
            <span>{brand || 'Brand'}</span>
          </span>
          <span className="text-[11px] font-semibold px-2.5 py-1 rounded-md bg-white/90 backdrop-blur-md text-slate-800 border border-slate-200/80 shadow-sm flex items-center gap-1">
            <ShieldCheck className="w-3 h-3 text-emerald-600" />
            Verified Unit
          </span>
        </div>

        {/* AI Persona Compatibility Score Pill */}
        {personaScore ? (
          <div className="absolute top-3 right-3 flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-900/85 backdrop-blur-md text-white text-xs font-bold shadow-md">
            <Award className="w-3.5 h-3.5 text-amber-400" />
            <span>{personaScore > 10 ? personaScore : `${personaScore * 10}`}% Match</span>
          </div>
        ) : null}
      </div>

      {/* Vehicle Info Body */}
      <div className="p-5">
        <div className="flex items-start justify-between gap-2 mb-2.5">
          <div>
            <div className="text-xs font-semibold text-blue-600 uppercase tracking-wider font-mono">
              {modelYear || 2025} {brand}
            </div>
            <h3 className="text-lg font-bold text-slate-900 font-display leading-snug">
              {model} <span className="text-slate-600 font-normal text-base">{trimName}</span>
            </h3>
          </div>
          <div className="text-right">
            <div className="text-xl font-extrabold text-slate-900 font-display">
              {formattedPrice}
            </div>
            {rentalDailyRateUsd ? (
              <div className="text-xs text-slate-500 font-medium">
                or <span className="text-blue-600 font-bold">${rentalDailyRateUsd}/day</span>
              </div>
            ) : null}
          </div>
        </div>

        {/* Spec Pill Grid */}
        <div className="grid grid-cols-3 gap-2 py-3 border-y border-slate-100 my-3 text-center bg-slate-50/60 rounded-xl p-2.5">
          <div className="flex flex-col items-center">
            <div className="flex items-center gap-1 text-[11px] font-semibold text-slate-500 mb-0.5">
              <Zap className="w-3 h-3 text-amber-500" />
              <span>POWER</span>
            </div>
            <div className="text-xs font-mono font-bold text-slate-900">
              {powerHp ? `${powerHp} HP` : '280 HP'}
            </div>
          </div>

          <div className="flex flex-col items-center border-x border-slate-200">
            <div className="flex items-center gap-1 text-[11px] font-semibold text-slate-500 mb-0.5">
              <Gauge className="w-3 h-3 text-blue-500" />
              <span>0-60 MPH</span>
            </div>
            <div className="text-xs font-mono font-bold text-slate-900">
              {zeroToSixtyMph ? `${zeroToSixtyMph}s` : '5.2s'}
            </div>
          </div>

          <div className="flex flex-col items-center">
            <div className="flex items-center gap-1 text-[11px] font-semibold text-slate-500 mb-0.5">
              <Fuel className="w-3 h-3 text-emerald-500" />
              <span>FUEL / RANGE</span>
            </div>
            <div className="text-xs font-mono font-bold text-slate-900">
              {electricRangeMiles ? `${electricRangeMiles} mi EV` : fuelType || 'Gasoline'}
            </div>
          </div>
        </div>

        {/* Secondary Specs: Seating & Drivetrain */}
        <div className="flex items-center justify-between text-xs text-slate-600 mb-4 px-1">
          <div className="flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 text-slate-400" />
            <span>{seatingCapacity || 5} Passenger Seating</span>
          </div>
          <div className="font-mono text-slate-500 font-medium">
            {drivetrain || 'AWD'} • {bodyStyle || 'SUV'}
          </div>
        </div>

        {/* Action Button Row */}
        <div className="grid grid-cols-2 gap-2.5 pt-1">
          <button
            onClick={() => onInstantBuy?.(inventoryId)}
            className="btn-tactile w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-display text-xs font-bold shadow-md shadow-blue-500/20 flex items-center justify-center gap-1.5"
          >
            <ShoppingCart className="w-3.5 h-3.5" />
            Instant Buy ($1-Click)
          </button>

          <button
            onClick={() => onQuickRent?.(inventoryId)}
            className="btn-tactile w-full py-2.5 px-4 rounded-xl bg-white hover:bg-slate-50 text-blue-600 border border-blue-200 font-display text-xs font-bold shadow-sm flex items-center justify-center gap-1.5"
          >
            <Calendar className="w-3.5 h-3.5" />
            Quick Rent ({rentalDailyRateUsd ? `$${rentalDailyRateUsd}/d` : 'Reserve'})
          </button>
        </div>
      </div>
    </div>
  );
};
