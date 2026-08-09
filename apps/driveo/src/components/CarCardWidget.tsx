import React, { useState } from 'react';
import { BrandLogo } from './common/BrandLogo';
import { Cpu, ShieldCheck, ChevronDown, ChevronUp, Users, Flame, Zap, Gauge, Truck, Package, Activity } from 'lucide-react';
import { getCarImageUrl } from '../lib/carImages';

export interface CarItem {
  inventory_id: number;
  trim_id: string;
  vin: string;
  stock_number?: string;
  brand_name: string;
  model_name: string;
  trim_name: string;
  model_year: number;
  body_style: string;
  doors?: number;
  seating_capacity?: number;
  listing_price_usd: number;
  is_rentable: number;
  rental_daily_rate_usd: number;
  security_deposit_usd: number;
  exterior_color: string;
  interior_color: string;
  primary_image_url?: string;
  horsepower?: number;
  power_kw?: number;
  torque_nm?: number;
  torque_ft_lb?: number;
  displacement_cc?: number;
  displacement_liters?: number;
  cylinders?: number;
  transmission_type?: string;
  drivetrain?: string;
  zero_to_sixty_mph?: number;
  top_speed_mph?: number;
  battery_capacity_kwh?: number;
  electric_range_miles?: number;
  cargo_capacity_liters?: number;
  towing_capacity_lbs?: number;
  mpg_combined?: number;
  safety_rating_stars?: number;
  has_apple_carplay?: number;
  has_sunroof_moonroof?: number;
  has_heated_seats?: number;
  has_360_camera?: number;
  fuel_type?: string;
}

interface CarCardWidgetProps {
  car: CarItem;
  transactionMode?: 'BUY' | 'RENT';
  onSelectCar: (car: CarItem, mode: 'RENT' | 'BUY') => void;
}

export const CarCardWidget: React.FC<CarCardWidgetProps> = ({ car, transactionMode, onSelectCar }) => {
  const [showFullSpecs, setShowFullSpecs] = useState(false);

  const isRentMode = (car as any).transaction_type === 'RENT' || transactionMode === 'RENT';
  const formattedPrice = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(car.listing_price_usd);
  const estMonthlyRent = car.rental_daily_rate_usd ? Math.round(car.rental_daily_rate_usd * 30) : Math.round(car.listing_price_usd * 0.015);
  const imageUrl = getCarImageUrl(car.brand_name, car.primary_image_url);

  return (
    <div className="bg-white border border-slate-200 hover:border-blue-300 rounded-2xl overflow-hidden transition-all duration-300 shadow-md hover:shadow-xl group card-hover-lift flex flex-col justify-between">
      
      <div>
        {/* Image Container */}
        <div className="relative h-44 w-full overflow-hidden bg-slate-950">
          <img
            src={imageUrl}
            alt={`${car.brand_name} ${car.model_name}`}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            onError={(e) => {
              const fallback = getCarImageUrl(car.brand_name, undefined);
              if (e.currentTarget.src !== fallback) {
                e.currentTarget.src = fallback;
              }
            }}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-900/60 via-transparent to-transparent" />
          
          {/* Brand Logo & Body Style Badges */}
          <div className="absolute top-3 left-3 flex items-center space-x-2">
            <div className="px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider bg-white/95 text-slate-900 rounded-lg shadow-md flex items-center space-x-1.5 border border-slate-200">
              <div className="w-4 h-4 flex items-center justify-center">
                <BrandLogo brandName={car.brand_name} size="sm" />
              </div>
              <span>{car.brand_name}</span>
            </div>

            <span className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider bg-slate-900/80 text-white rounded-lg border border-slate-700/80 backdrop-blur-sm">
              {car.body_style}
            </span>
          </div>

          <div className="absolute bottom-3 left-3 right-3 flex justify-between items-end">
            <div>
              <span className="text-[11px] font-medium text-slate-200">{car.model_year} Model</span>
              <h4 className="text-base font-extrabold text-white leading-tight font-['Outfit']">
                {car.model_name} <span className="text-blue-200 font-normal text-sm">{car.trim_name}</span>
              </h4>
            </div>
          </div>
        </div>

        {/* Primary Specs Row */}
        <div className="p-4 space-y-3">
          <div className="grid grid-cols-4 gap-1 text-center py-2 bg-slate-50 rounded-xl border border-slate-200 text-[11px]">
            <div>
              <span className="block text-[9px] text-slate-500 uppercase font-semibold">Fuel</span>
              <span className="font-bold text-blue-700 truncate block px-0.5">{car.fuel_type || 'Gasoline'}</span>
            </div>
            <div>
              <span className="block text-[9px] text-slate-500 uppercase font-semibold">Power</span>
              <span className="font-bold text-slate-800 block">{car.horsepower || 250} HP</span>
            </div>
            <div>
              <span className="block text-[9px] text-slate-500 uppercase font-semibold">Seats</span>
              <span className="font-bold text-indigo-700 block">{car.seating_capacity || 5} Seats</span>
            </div>
            <div>
              <span className="block text-[9px] text-slate-500 uppercase font-semibold">0-60mph</span>
              <span className="font-bold text-amber-700 block">{car.zero_to_sixty_mph ? `${car.zero_to_sixty_mph}s` : '5.8s'}</span>
            </div>
          </div>

          {/* Pricing Tailored to Selected Mode */}
          {isRentMode ? (
            <div className="flex items-center justify-between pt-1">
              <div>
                <span className="block text-[10px] text-slate-500 uppercase font-semibold">Daily Rental</span>
                <span className="text-lg font-black text-emerald-600 font-['Outfit']">
                  ${car.rental_daily_rate_usd || 89}<span className="text-xs font-medium text-slate-500">/day</span>
                </span>
              </div>
              <div className="text-right">
                <span className="block text-[10px] text-slate-500 uppercase font-semibold">Est. Monthly</span>
                <span className="text-sm font-extrabold text-slate-700">${estMonthlyRent.toLocaleString()}</span>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-between pt-1">
              <div>
                <span className="block text-[10px] text-slate-500 uppercase font-semibold">Outright Purchase</span>
                <span className="text-lg font-black text-slate-900 font-['Outfit']">{formattedPrice}</span>
              </div>
              <div className="text-right">
                <span className="block text-[10px] text-slate-500 uppercase font-semibold">Daily Rate</span>
                <span className="text-sm font-extrabold text-emerald-700">${car.rental_daily_rate_usd || 89}/day</span>
              </div>
            </div>
          )}

          {/* Full Technical Spec Drawer Toggle */}
          <div className="pt-1">
            <button
              type="button"
              onClick={() => setShowFullSpecs(!showFullSpecs)}
              className="w-full py-1.5 px-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-semibold flex items-center justify-center space-x-1 transition"
            >
              <Cpu className="w-3.5 h-3.5 text-purple-600" />
              <span>{showFullSpecs ? 'Hide Technical Spec Sheet' : '📊 View Full Tech Specs'}</span>
              {showFullSpecs ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>

            {showFullSpecs && (
              <div className="mt-2 p-3 bg-purple-50/70 border border-purple-200 rounded-xl space-y-2 text-[11px] animate-fade-in text-slate-800">
                <div className="grid grid-cols-2 gap-2 pb-2 border-b border-purple-200/60 font-medium">
                  <div>
                    <span className="text-[10px] text-slate-500 block uppercase">Torque</span>
                    <span className="font-bold text-slate-900">{car.torque_nm || 350} Nm ({car.torque_ft_lb || 258} lb-ft)</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 block uppercase">Drivetrain</span>
                    <span className="font-bold text-slate-900">{car.drivetrain || 'AWD'} ({car.transmission_type || 'Automatic'})</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 block uppercase">Cargo Capacity</span>
                    <span className="font-bold text-slate-900">{car.cargo_capacity_liters || 480} Liters</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 block uppercase">Towing Limit</span>
                    <span className="font-bold text-slate-900">{car.towing_capacity_lbs ? `${car.towing_capacity_lbs} lbs` : '3,500 lbs'}</span>
                  </div>
                </div>

                <div className="text-[10px] text-slate-600 font-mono space-y-0.5 pt-0.5">
                  <p><span className="font-semibold text-slate-800">VIN:</span> {car.vin}</p>
                  <p><span className="font-semibold text-slate-800">Stock #:</span> {car.stock_number || `STK-${car.inventory_id}`}</p>
                  <p><span className="font-semibold text-slate-800">Color:</span> Ext: {car.exterior_color} | Int: {car.interior_color}</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Selection Buttons */}
      <div className="p-4 pt-0">
        <div className="pt-2 border-t border-slate-100">
          {isRentMode ? (
            <button
              onClick={() => onSelectCar(car, 'RENT')}
              className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition shadow-sm shadow-emerald-500/20 flex items-center justify-center space-x-1 btn-tactile"
            >
              <span>🔑 Reserve Rental</span>
            </button>
          ) : (
            <button
              onClick={() => onSelectCar(car, 'BUY')}
              className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs transition shadow-sm shadow-blue-500/20 flex items-center justify-center space-x-1 btn-tactile"
            >
              <span>🏷️ Buy Vehicle</span>
            </button>
          )}
        </div>
      </div>

    </div>
  );
};
