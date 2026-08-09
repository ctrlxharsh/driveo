'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { CarTrim } from '@/types/car';
import { useCompare } from '@/context/CompareContext';
import { getCarImageUrl } from '@/lib/image-utils';
import BuyModal from '@/components/inventory/BuyModal';
import { 
  Scale, 
  X, 
  Check, 
  Minus, 
  ShoppingCart, 
  Gauge, 
  Fuel, 
  Maximize2, 
  ShieldCheck,
  ArrowLeft,
  Trash2
} from 'lucide-react';

export default function CompareClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { compareCars, removeFromCompare, clearCompare } = useCompare();
  const [cars, setCars] = useState<CarTrim[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedCarForBuy, setSelectedCarForBuy] = useState<CarTrim | null>(null);

  const fetchCarsByIds = useCallback((ids: number[]) => {
    if (ids.length === 0) {
      setCars([]);
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    fetch(`/api/cars/compare?ids=${ids.join(',')}`)
      .then((res) => res.json())
      .then((data) => {
        if (data.cars) {
          setCars(data.cars);
        }
      })
      .catch(() => {})
      .finally(() => setIsLoading(false));
  }, []);

  useEffect(() => {
    const idsFromUrl = searchParams.get('ids');
    let ids: number[] = [];
    if (idsFromUrl) {
      ids = idsFromUrl.split(',').map((id) => Number(id)).filter((id) => !isNaN(id) && id > 0);
    } else if (compareCars.length > 0) {
      ids = compareCars.map((c) => c.id);
    }
    fetchCarsByIds(ids);
  }, [searchParams, fetchCarsByIds]);

  const handleClearAll = () => {
    clearCompare();
    setCars([]);
    router.replace('/compare');
  };

  const handleRemoveCar = (carId: number) => {
    removeFromCompare(carId);
    const updated = cars.filter((c) => c.id !== carId);
    setCars(updated);
    if (updated.length > 0) {
      const remainingIds = updated.map((c) => c.id).join(',');
      router.replace(`/compare?ids=${remainingIds}`);
    } else {
      router.replace('/compare');
    }
  };

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-20 text-center text-slate-500">
        <p className="text-xs font-mono">Loading side-by-side comparison matrix...</p>
      </div>
    );
  }

  if (cars.length === 0) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-24 text-center space-y-4">
        <div className="w-16 h-16 rounded-3xl bg-white border border-slate-200 mx-auto flex items-center justify-center text-blue-600 shadow-sm">
          <Scale className="w-8 h-8" />
        </div>
        <h1 className="text-2xl sm:text-3xl font-black text-slate-900">No Vehicles Selected for Comparison</h1>
        <p className="text-sm text-slate-600 max-w-sm mx-auto">
          Browse the live showroom and click &quot;Compare&quot; on any car to evaluate horsepower, boot space, MPG, and pricing side-by-side.
        </p>
        <a
          href="/inventory"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-colors shadow-sm"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Browse Showroom Inventory</span>
        </a>
      </div>
    );
  }

  const formatPrice = (val: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: 0,
    }).format(val || 0);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      
      {/* Header */}
      <div className="flex items-center justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <h1 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight flex items-center gap-3">
            <Scale className="w-8 h-8 text-blue-600" />
            Side-by-Side Spec Matrix
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Comparative analysis across horsepower, boot capacity, fuel economy, and direct pricing ({cars.length} vehicles)
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleClearAll}
            className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-100 text-xs font-semibold text-slate-700 hover:text-slate-900 border border-slate-200 transition-colors shadow-sm flex items-center gap-1.5 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5 text-slate-500" />
            <span>Clear All</span>
          </button>
          <a
            href="/inventory"
            className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-colors shadow-sm"
          >
            Add More Cars
          </a>
        </div>
      </div>

      {/* Comparison Grid Table */}
      <div className="overflow-x-auto rounded-2xl bg-white border border-slate-200 p-4 shadow-sm">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-slate-200">
              <th className="p-4 w-48 text-slate-500 font-mono font-bold uppercase tracking-wider text-[10px]">
                Vehicle Trim
              </th>
              {cars.map((car) => (
                <th key={car.id} className="p-4 min-w-[220px] align-top">
                  <div className="relative space-y-2">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        handleRemoveCar(car.id);
                      }}
                      className="absolute top-2 right-2 p-1.5 rounded-full bg-white text-slate-600 hover:text-rose-600 hover:bg-slate-100 transition-all z-20 border border-slate-200 shadow-md cursor-pointer group"
                      title={`Remove ${car.brand} ${car.model} from comparison`}
                      aria-label="Remove vehicle"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>

                    <div className="relative w-full h-32 rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
                      <img
                        src={getCarImageUrl(car)}
                        alt={car.trim_name}
                        className="w-full h-full object-cover"
                      />
                    </div>

                    <div>
                      <span className="text-xs font-bold text-blue-600">{car.brand}</span>
                      <h4 className="font-extrabold text-slate-900 text-sm line-clamp-1">{car.model}</h4>
                      <p className="text-[11px] text-slate-500 line-clamp-1">{car.trim_name}</p>
                      <div className="text-base font-black text-slate-900 font-mono mt-1">
                        {formatPrice(car.listing_price_usd || car.price_usd)}
                      </div>
                    </div>

                    {car.status !== 'SOLD' ? (
                      <button
                        type="button"
                        onClick={() => setSelectedCarForBuy(car)}
                        className="w-full py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-colors shadow-sm cursor-pointer"
                      >
                        <ShoppingCart className="w-3.5 h-3.5" />
                        Buy Online
                      </button>
                    ) : (
                      <span className="block text-center py-2 rounded-xl bg-slate-100 text-rose-700 font-mono font-bold text-xs border border-slate-200">
                        Sold
                      </span>
                    )}
                  </div>
                </th>
              ))}
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100">
            
            {/* Powertrain & Engine */}
            <tr className="bg-slate-50">
              <td colSpan={cars.length + 1} className="p-3 text-blue-800 font-mono font-bold uppercase tracking-wider text-[10px] flex items-center gap-1.5">
                <Gauge className="w-3.5 h-3.5" /> Powertrain & Performance
              </td>
            </tr>
            <tr>
              <td className="p-3 font-semibold text-slate-600">Fuel Type</td>
              {cars.map((car) => (
                <td key={car.id} className="p-3 text-slate-900 font-medium">{car.fuel_type || 'Gasoline'}</td>
              ))}
            </tr>
            <tr>
              <td className="p-3 font-semibold text-slate-600">Horsepower</td>
              {cars.map((car) => (
                <td key={car.id} className="p-3 font-mono font-bold text-slate-900">
                  {car.power_hp ? `${car.power_hp} HP` : 'N/A'}
                </td>
              ))}
            </tr>
            <tr>
              <td className="p-3 font-semibold text-slate-600">Torque</td>
              {cars.map((car) => (
                <td key={car.id} className="p-3 font-mono font-bold text-slate-800">
                  {car.torque_nm ? `${car.torque_nm} Nm` : 'N/A'}
                </td>
              ))}
            </tr>
            <tr>
              <td className="p-3 font-semibold text-slate-600">0-60 MPH Acceleration</td>
              {cars.map((car) => (
                <td key={car.id} className="p-3 font-mono font-bold text-emerald-700">
                  {car.zero_to_sixty_mph ? `${car.zero_to_sixty_mph}s` : '—'}
                </td>
              ))}
            </tr>
            <tr>
              <td className="p-3 font-semibold text-slate-600">Drivetrain</td>
              {cars.map((car) => (
                <td key={car.id} className="p-3 text-slate-900 font-medium">{car.drivetrain || 'FWD'}</td>
              ))}
            </tr>

            {/* Efficiency */}
            <tr className="bg-slate-50">
              <td colSpan={cars.length + 1} className="p-3 text-amber-800 font-mono font-bold uppercase tracking-wider text-[10px] flex items-center gap-1.5">
                <Fuel className="w-3.5 h-3.5" /> Efficiency & Range
              </td>
            </tr>
            <tr>
              <td className="p-3 font-semibold text-slate-600">Combined MPG</td>
              {cars.map((car) => (
                <td key={car.id} className="p-3 font-mono font-bold text-amber-700">
                  {car.mpg_combined ? `${car.mpg_combined} MPG` : 'N/A'}
                </td>
              ))}
            </tr>
            <tr>
              <td className="p-3 font-semibold text-slate-600">Liters / 100km</td>
              {cars.map((car) => (
                <td key={car.id} className="p-3 font-mono text-slate-700">
                  {car.liters_per_100km ? `${car.liters_per_100km} L` : '—'}
                </td>
              ))}
            </tr>

            {/* Space & Capacity */}
            <tr className="bg-slate-50">
              <td colSpan={cars.length + 1} className="p-3 text-blue-800 font-mono font-bold uppercase tracking-wider text-[10px] flex items-center gap-1.5">
                <Maximize2 className="w-3.5 h-3.5" /> Dimensions & Cargo
              </td>
            </tr>
            <tr>
              <td className="p-3 font-semibold text-slate-600">Seating Capacity</td>
              {cars.map((car) => (
                <td key={car.id} className="p-3 text-slate-900">{car.seating_capacity || 5} Passengers</td>
              ))}
            </tr>
            <tr>
              <td className="p-3 font-semibold text-slate-600">Cargo Boot Space</td>
              {cars.map((car) => (
                <td key={car.id} className="p-3 font-mono font-bold text-blue-700">
                  {car.cargo_capacity_liters ? `${car.cargo_capacity_liters} Liters` : '480 Liters'}
                </td>
              ))}
            </tr>
            <tr>
              <td className="p-3 font-semibold text-slate-600">Curb Weight</td>
              {cars.map((car) => (
                <td key={car.id} className="p-3 font-mono text-slate-700">
                  {car.curb_weight_kg ? `${car.curb_weight_kg} kg` : '1,620 kg'}
                </td>
              ))}
            </tr>

            {/* Key Features */}
            <tr className="bg-slate-50">
              <td colSpan={cars.length + 1} className="p-3 text-emerald-800 font-mono font-bold uppercase tracking-wider text-[10px] flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5" /> Key Equipment
              </td>
            </tr>
            <tr>
              <td className="p-3 font-semibold text-slate-600">Apple CarPlay / Android Auto</td>
              {cars.map((car) => (
                <td key={car.id} className="p-3">
                  <Check className="w-4 h-4 text-emerald-600" />
                </td>
              ))}
            </tr>
            <tr>
              <td className="p-3 font-semibold text-slate-600">Leather / Premium Seating</td>
              {cars.map((car) => (
                <td key={car.id} className="p-3">
                  {car.has_leather_seats ? <Check className="w-4 h-4 text-emerald-600" /> : <Minus className="w-4 h-4 text-slate-300" />}
                </td>
              ))}
            </tr>
            <tr>
              <td className="p-3 font-semibold text-slate-600">Panoramic Sunroof / Moonroof</td>
              {cars.map((car) => (
                <td key={car.id} className="p-3">
                  {car.has_sunroof_moonroof ? <Check className="w-4 h-4 text-emerald-600" /> : <Minus className="w-4 h-4 text-slate-300" />}
                </td>
              ))}
            </tr>
            <tr>
              <td className="p-3 font-semibold text-slate-600">360-Degree Vision Suite</td>
              {cars.map((car) => (
                <td key={car.id} className="p-3">
                  {car.has_360_camera ? <Check className="w-4 h-4 text-emerald-600" /> : <Minus className="w-4 h-4 text-slate-300" />}
                </td>
              ))}
            </tr>

          </tbody>
        </table>
      </div>

      {/* Buy Modal */}
      <BuyModal
        car={selectedCarForBuy}
        isOpen={!!selectedCarForBuy}
        onClose={() => setSelectedCarForBuy(null)}
      />

    </div>
  );
}
