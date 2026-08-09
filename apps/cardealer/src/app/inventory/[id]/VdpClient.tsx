'use client';

import React, { useState } from 'react';
import { CarTrim } from '@/types/car';
import { useCompare } from '@/context/CompareContext';
import { getCarImageUrl } from '@/lib/image-utils';
import BuyModal from '@/components/inventory/BuyModal';
import { 
  ShieldCheck, 
  Zap, 
  Scale, 
  ShoppingCart, 
  Maximize2, 
  Check, 
  Minus,
  MapPin,
  Award
} from 'lucide-react';

interface VdpClientProps {
  car: CarTrim;
}

export default function VdpClient({ car }: VdpClientProps) {
  const { addToCompare, removeFromCompare, isInCompare } = useCompare();
  const [selectedPhotoIndex, setSelectedPhotoIndex] = useState(0);
  const [isBuyModalOpen, setIsBuyModalOpen] = useState(false);

  const compared = isInCompare(car.id);
  const price = car.listing_price_usd || car.price_usd || 0;
  const isSold = car.status === 'SOLD';

  const defaultImg = getCarImageUrl(car);
  const galleryImages = [
    defaultImg,
    'https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=1200&auto=format&fit=crop&q=80',
    'https://images.unsplash.com/photo-1555215695-3004980ad54e?w=1200&auto=format&fit=crop&q=80',
    'https://images.unsplash.com/photo-1617814076367-b759c7d7e738?w=1200&auto=format&fit=crop&q=80',
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-12">
      
      {/* Top Header & Breadcrumbs */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono text-slate-500 mb-1.5">
            <a href="/inventory" className="hover:text-blue-600">Showroom Inventory</a>
            <span>/</span>
            <a href={`/inventory?brand=${car.brand}`} className="hover:text-blue-600">{car.brand}</a>
            <span>/</span>
            <span className="text-slate-800">{car.model}</span>
          </div>

          <h1 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
            {car.model_year} {car.brand} {car.model}
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            {car.trim_name} · {car.body_style || 'Sedan'} · VIN: <span className="font-mono text-slate-800">{car.vin || '1HGBMW2024'}</span>
          </p>
        </div>

        {/* Top Actions */}
        <div className="flex items-center gap-3 self-start md:self-auto">
          <button
            onClick={() => (compared ? removeFromCompare(car.id) : addToCompare(car))}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-colors flex items-center gap-2 border ${
              compared
                ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                : 'bg-white text-slate-700 hover:text-slate-900 border-slate-200 hover:bg-slate-50 shadow-sm'
            }`}
          >
            <Scale className="w-4 h-4" />
            <span>{compared ? 'In Comparison Tray' : 'Compare Side-by-Side'}</span>
          </button>

          {!isSold ? (
            <button
              onClick={() => setIsBuyModalOpen(true)}
              className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-colors flex items-center gap-2 shadow-sm"
            >
              <ShoppingCart className="w-4 h-4" />
              <span>Buy Online</span>
            </button>
          ) : (
            <span className="px-4 py-2.5 rounded-xl bg-rose-50 text-rose-700 font-mono font-bold text-xs border border-rose-200">
              Vehicle Sold
            </span>
          )}
        </div>
      </div>

      {/* Main Gallery + Pricing Buy Box */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* Left 7 Cols: Photography Suite */}
        <div className="lg:col-span-7 space-y-4">
          <div className="relative w-full h-80 sm:h-[450px] rounded-3xl overflow-hidden bg-slate-100 border border-slate-200 shadow-sm">
            <img
              src={galleryImages[selectedPhotoIndex]}
              alt={`${car.brand} ${car.model}`}
              className="w-full h-full object-cover"
            />

            <div className="absolute top-4 left-4 flex items-center gap-2">
              <span className="px-3 py-1 rounded-full text-xs font-mono font-bold uppercase bg-white/95 text-slate-900 border border-slate-200 shadow-sm">
                {car.condition}
              </span>
              {car.fuel_type === 'Electric' && (
                <span className="px-3 py-1 rounded-full text-xs font-mono font-bold bg-cyan-50 text-cyan-800 border border-cyan-200 flex items-center gap-1 shadow-sm">
                  <Zap className="w-3 h-3 text-cyan-600" /> EV
                </span>
              )}
            </div>

            <div className="absolute bottom-4 right-4 text-xs font-mono text-slate-600 px-3 py-1 rounded-full bg-white/95 border border-slate-200 shadow-sm">
              Stock: {car.stock_number || 'STK-FLAGSHIP'}
            </div>
          </div>

          {/* Thumbnails */}
          <div className="grid grid-cols-4 gap-3">
            {galleryImages.map((src, i) => (
              <button
                key={i}
                onClick={() => setSelectedPhotoIndex(i)}
                className={`relative h-20 rounded-xl overflow-hidden border-2 transition-all ${
                  selectedPhotoIndex === i ? 'border-blue-600 scale-[0.98] shadow-sm' : 'border-slate-200 opacity-70 hover:opacity-100'
                }`}
              >
                <img src={src} alt="Thumbnail" className="w-full h-full object-cover" />
              </button>
            ))}
          </div>
        </div>

        {/* Right 5 Cols: Pricing & Purchase Dossier */}
        <div className="lg:col-span-5 space-y-6">
          
          <div className="rounded-3xl bg-white p-6 sm:p-7 border border-slate-200 shadow-sm space-y-6">
            
            <div>
              <span className="text-xs uppercase font-mono text-slate-500 font-semibold block">
                Direct Purchase Price
              </span>
              <div className="text-3xl sm:text-4xl font-black text-slate-900 font-mono mt-1">
                ${price.toLocaleString()} USD
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Estimated ${Math.round(price / 60)}/mo · Transparent Upfront Pricing
              </p>
            </div>

            {/* Quick Specs Highlights */}
            <div className="grid grid-cols-2 gap-3 py-4 border-y border-slate-100 text-xs">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                <span className="text-slate-500 font-medium block">Horsepower</span>
                <span className="font-bold text-slate-900 font-mono text-sm mt-0.5 block">
                  {car.power_hp ? `${car.power_hp} HP` : 'Standard'}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                <span className="text-slate-500 font-medium block">Combined MPG</span>
                <span className="font-bold text-amber-700 font-mono text-sm mt-0.5 block">
                  {car.mpg_combined ? `${car.mpg_combined} MPG` : car.fuel_type || 'Gasoline'}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                <span className="text-slate-500 font-medium block">0-60 MPH</span>
                <span className="font-bold text-emerald-700 font-mono text-sm mt-0.5 block">
                  {car.zero_to_sixty_mph ? `${car.zero_to_sixty_mph}s` : '5.4s'}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                <span className="text-slate-500 font-medium block">Mileage</span>
                <span className="font-bold text-slate-900 font-mono text-sm mt-0.5 block">
                  {car.mileage ? `${car.mileage.toLocaleString()} mi` : 'Brand New'}
                </span>
              </div>
            </div>

            {/* Location & Dealer Tag */}
            <div className="flex items-center gap-2.5 text-xs text-slate-600">
              <MapPin className="w-4 h-4 text-blue-600 shrink-0" />
              <span>Location: <strong>{car.dealer_location || 'Main Flagship Lot - Bay Area'}</strong></span>
            </div>

            {/* Primary Buy Action */}
            {!isSold ? (
              <button
                onClick={() => setIsBuyModalOpen(true)}
                className="w-full py-4 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm transition-colors flex items-center justify-center gap-2 shadow-sm active:scale-98"
              >
                <ShoppingCart className="w-4 h-4" />
                <span>Buy Online with Direct Delivery</span>
              </button>
            ) : (
              <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-center font-mono font-bold text-xs">
                This unit has been acquired and assigned to a customer garage.
              </div>
            )}

            <div className="flex items-center justify-center gap-2 text-[11px] text-slate-500">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              <span>150-Point Certified Inspection · Clean Title Guaranteed</span>
            </div>

          </div>

          {/* Vehicle Highlights & Suitability Index */}
          {car.lifestyle_tags && (
            <div className="rounded-3xl bg-white p-6 border border-slate-200 shadow-sm space-y-4">
              <div className="flex items-center gap-2">
                <Award className="w-4 h-4 text-blue-600" />
                <h3 className="font-bold text-slate-900 text-sm">Vehicle Suitability Ratings</h3>
              </div>

              <div className="space-y-3 text-xs">
                <div>
                  <div className="flex justify-between mb-1">
                    <span className="text-slate-600">Family & Practicality</span>
                    <span className="font-bold font-mono text-slate-900">{car.practicality_score || 8.5}/10</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div className="h-full bg-blue-600 rounded-full" style={{ width: `${(car.practicality_score || 8.5) * 10}%` }} />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between mb-1">
                    <span className="text-slate-600">Sport Performance</span>
                    <span className="font-bold font-mono text-slate-900">{car.performance_score || 9.0}/10</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div className="h-full bg-rose-600 rounded-full" style={{ width: `${(car.performance_score || 9.0) * 10}%` }} />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between mb-1">
                    <span className="text-slate-600">Luxury & Comfort</span>
                    <span className="font-bold font-mono text-slate-900">{car.luxury_score || 8.8}/10</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div className="h-full bg-amber-600 rounded-full" style={{ width: `${(car.luxury_score || 8.8) * 10}%` }} />
                  </div>
                </div>
              </div>
            </div>
          )}

        </div>

      </div>

      {/* Engineering Specification Grid */}
      <div className="rounded-3xl bg-white p-8 border border-slate-200 shadow-sm space-y-8">
        <div>
          <h2 className="text-2xl font-black text-slate-900 tracking-tight">
            Complete Vehicle Specifications & Features
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Factory-certified specifications, dimensions, and standard equipment
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-xs">
          
          {/* Powertrain */}
          <div className="space-y-3">
            <h3 className="font-bold text-slate-900 text-sm uppercase tracking-wider border-b border-slate-100 pb-2 flex items-center gap-2">
              <Zap className="w-4 h-4 text-blue-600" /> Powertrain & Transmission
            </h3>
            <ul className="space-y-2">
              <li className="flex justify-between py-1 border-b border-slate-50">
                <span className="text-slate-500">Fuel Type</span>
                <span className="font-semibold text-slate-900">{car.fuel_type || 'Gasoline'}</span>
              </li>
              <li className="flex justify-between py-1 border-b border-slate-50">
                <span className="text-slate-500">Horsepower</span>
                <span className="font-bold text-slate-900 font-mono">{car.power_hp ? `${car.power_hp} HP` : 'Standard'}</span>
              </li>
              <li className="flex justify-between py-1 border-b border-slate-50">
                <span className="text-slate-500">Torque</span>
                <span className="font-bold text-slate-900 font-mono">{car.torque_nm ? `${car.torque_nm} Nm` : 'N/A'}</span>
              </li>
              <li className="flex justify-between py-1 border-b border-slate-50">
                <span className="text-slate-500">Drivetrain</span>
                <span className="font-semibold text-slate-900">{car.drivetrain || 'FWD'}</span>
              </li>
              <li className="flex justify-between py-1">
                <span className="text-slate-500">Top Speed</span>
                <span className="font-bold text-slate-900 font-mono">{car.top_speed_mph ? `${car.top_speed_mph} MPH` : '155 MPH'}</span>
              </li>
            </ul>
          </div>

          {/* Dimensions & Cargo */}
          <div className="space-y-3">
            <h3 className="font-bold text-slate-900 text-sm uppercase tracking-wider border-b border-slate-100 pb-2 flex items-center gap-2">
              <Maximize2 className="w-4 h-4 text-amber-600" /> Dimensions & Cargo
            </h3>
            <ul className="space-y-2">
              <li className="flex justify-between py-1 border-b border-slate-50">
                <span className="text-slate-500">Seating Capacity</span>
                <span className="font-semibold text-slate-900">{car.seating_capacity || 5} Passengers</span>
              </li>
              <li className="flex justify-between py-1 border-b border-slate-50">
                <span className="text-slate-500">Boot Cargo Space</span>
                <span className="font-bold text-slate-900 font-mono">{car.cargo_capacity_liters ? `${car.cargo_capacity_liters} Liters` : '480 Liters'}</span>
              </li>
              <li className="flex justify-between py-1 border-b border-slate-50">
                <span className="text-slate-500">Curb Weight</span>
                <span className="font-bold text-slate-900 font-mono">{car.curb_weight_kg ? `${car.curb_weight_kg} kg` : '1,620 kg'}</span>
              </li>
              <li className="flex justify-between py-1 border-b border-slate-50">
                <span className="text-slate-500">Doors</span>
                <span className="font-semibold text-slate-900">{car.doors || 4} Doors</span>
              </li>
              <li className="flex justify-between py-1">
                <span className="text-slate-500">Body Class</span>
                <span className="font-semibold text-slate-900">{car.body_style || 'Sedan'}</span>
              </li>
            </ul>
          </div>

          {/* Equipment Suite */}
          <div className="space-y-3">
            <h3 className="font-bold text-slate-900 text-sm uppercase tracking-wider border-b border-slate-100 pb-2 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-600" /> Standard Equipment
            </h3>
            <ul className="space-y-2">
              <li className="flex items-center justify-between py-1 border-b border-slate-50">
                <span className="text-slate-600">Apple CarPlay & Android Auto</span>
                <Check className="w-4 h-4 text-emerald-600" />
              </li>
              <li className="flex items-center justify-between py-1 border-b border-slate-50">
                <span className="text-slate-600">Leather / Premium Seating</span>
                {car.has_leather_seats ? <Check className="w-4 h-4 text-emerald-600" /> : <Minus className="w-4 h-4 text-slate-300" />}
              </li>
              <li className="flex items-center justify-between py-1 border-b border-slate-50">
                <span className="text-slate-600">Panoramic Moonroof</span>
                {car.has_sunroof_moonroof ? <Check className="w-4 h-4 text-emerald-600" /> : <Minus className="w-4 h-4 text-slate-300" />}
              </li>
              <li className="flex items-center justify-between py-1 border-b border-slate-50">
                <span className="text-slate-600">360-Degree Camera Suite</span>
                {car.has_360_camera ? <Check className="w-4 h-4 text-emerald-600" /> : <Minus className="w-4 h-4 text-slate-300" />}
              </li>
              <li className="flex items-center justify-between py-1">
                <span className="text-slate-600">Safety Rating</span>
                <span className="font-bold text-amber-600 font-mono">★★★★★ 5-Star</span>
              </li>
            </ul>
          </div>

        </div>
      </div>

      {/* 1-Click Buy Modal */}
      <BuyModal
        car={car}
        isOpen={isBuyModalOpen}
        onClose={() => setIsBuyModalOpen(false)}
      />

    </div>
  );
}
