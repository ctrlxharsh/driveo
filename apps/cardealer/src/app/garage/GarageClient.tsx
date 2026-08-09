'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { UserPurchase, CarRental } from '@/types/car';
import { getCarImageUrl } from '@/lib/image-utils';
import { 
  ShieldCheck, 
  Car, 
  Calendar, 
  Download, 
  ArrowRight,
  CheckCircle2,
  Clock,
  RotateCcw,
  Key,
  Shield,
} from 'lucide-react';

export default function GarageClient() {
  const { user, isLoading: authLoading, switchRole } = useAuth();
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<'purchases' | 'rentals'>('purchases');
  const [garage, setGarage] = useState<UserPurchase[]>([]);
  const [rentals, setRentals] = useState<CarRental[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [returningId, setReturningId] = useState<number | null>(null);

  const fetchGarage = async () => {
    if (!user?.id) return;
    setIsLoading(true);
    try {
      const res = await fetch(`/api/garage?userId=${user.id}`);
      const data = await res.json();
      if (data.garage) {
        setGarage(data.garage);
      }
      if (data.rentals) {
        setRentals(data.rentals);
      }
    } catch (err) {
      console.error('Failed to fetch garage:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (!authLoading) {
      if (!user || user.role !== 'user') {
        router.push(user ? '/dealer' : '/');
      }
    }
  }, [user, authLoading, router]);

  useEffect(() => {
    if (user && user.role === 'user') {
      fetchGarage();
    }
  }, [user]);

  const handleReturnVehicle = async (rentalId: number) => {
    setReturningId(rentalId);
    try {
      const res = await fetch(`/api/rentals/${rentalId}/return`, {
        method: 'POST',
      });
      const data = await res.json();
      if (!res.ok || data.error) {
        alert(data.error || 'Failed to return vehicle');
      } else {
        alert(data.message || 'Vehicle returned and deposit refunded.');
        fetchGarage();
      }
    } catch (err: any) {
      alert(err.message || 'Error returning vehicle');
    } finally {
      setReturningId(null);
    }
  };

  const formatPrice = (val: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: 0,
    }).format(val || 0);
  };

  if (authLoading || (!user || user.role !== 'user')) {
    return (
      <div className="max-w-md mx-auto my-20 p-8 rounded-3xl bg-white border border-slate-200 shadow-xl text-center space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 border border-blue-200 mx-auto flex items-center justify-center font-bold">
          <ShieldCheck className="w-6 h-6" />
        </div>
        <h2 className="text-xl font-bold text-slate-900">Buyer Garage Access Only</h2>
        <p className="text-xs text-slate-600">
          Your current account is set to a <strong>{user?.role === 'dealer' ? 'Dealership Staff' : 'Visitor'}</strong>. Switch to a Buyer account to access your personal garage and vehicle titles.
        </p>
        <div className="flex gap-2 pt-2">
          <button
            onClick={() => switchRole('user')}
            className="flex-1 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-colors shadow-sm"
          >
            Switch to Buyer Account
          </button>
          <a
            href="/dealer"
            className="flex-1 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors text-center border border-slate-200"
          >
            Go to Dealer Command
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <h1 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight flex items-center gap-3">
            <ShieldCheck className="w-8 h-8 text-blue-600" />
            My Personal Garage & Digital Titles
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Registered to <strong>{user?.name || 'Sarah Chen'}</strong> · {garage.length} Purchased · {rentals.length} Rentals
          </p>
        </div>

        {/* Tab Switcher */}
        <div className="flex items-center p-1 rounded-2xl bg-slate-100 border border-slate-200 text-xs shadow-sm self-start sm:self-auto">
          <button
            onClick={() => setActiveTab('purchases')}
            className={`px-4 py-2 rounded-xl font-bold transition-all flex items-center gap-2 ${
              activeTab === 'purchases'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Car className="w-4 h-4 text-blue-600" />
            Purchased ({garage.length})
          </button>
          <button
            onClick={() => setActiveTab('rentals')}
            className={`px-4 py-2 rounded-xl font-bold transition-all flex items-center gap-2 ${
              activeTab === 'rentals'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Key className="w-4 h-4 text-emerald-300" />
            Active Rentals ({rentals.length})
          </button>
        </div>
      </div>

      {isLoading ? (
        <div className="h-64 flex items-center justify-center text-xs font-mono text-slate-500">
          Loading personal garage records...
        </div>
      ) : activeTab === 'purchases' ? (
        /* Purchases View */
        garage.length === 0 ? (
          <div className="p-12 rounded-3xl bg-white text-center space-y-4 max-w-xl mx-auto border border-slate-200 shadow-sm">
            <div className="w-16 h-16 rounded-3xl bg-slate-50 border border-slate-200 mx-auto flex items-center justify-center text-blue-600 shadow-sm">
              <Car className="w-8 h-8" />
            </div>
            <h2 className="text-xl font-bold text-slate-900">Your Personal Garage is Empty</h2>
            <p className="text-xs text-slate-600 max-w-md mx-auto">
              You haven&apos;t purchased any vehicles yet. Explore our 3,301+ catalog trims and click &quot;1-Click Buy&quot; to instantly add one to your garage!
            </p>
            <a
              href="/inventory"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-colors shadow-sm"
            >
              Browse Available Inventory <ArrowRight className="w-4 h-4" />
            </a>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {garage.map((item) => {
              const car = item.car;
              return (
                <div
                  key={item.id}
                  className="rounded-3xl bg-white p-6 border border-slate-200 shadow-sm space-y-5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="px-3 py-1 rounded text-xs font-mono font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        OWNED & VERIFIED
                      </span>
                      <span className="text-xs font-mono text-slate-500">
                        CERT-00{item.id}
                      </span>
                    </div>

                    <span className="text-xs text-slate-500 font-mono flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-blue-600" />
                      {new Date(item.purchase_date).toLocaleDateString()}
                    </span>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-4 items-start">
                    <img
                      src={getCarImageUrl(car)}
                      alt={car.trim_name}
                      className="w-full sm:w-44 h-32 rounded-2xl object-cover border border-slate-200 shrink-0"
                    />
                    <div className="space-y-1.5 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-blue-600">{car.brand}</span>
                        <span className="text-xs font-mono text-slate-500">· {car.model_year}</span>
                      </div>
                      <h3 className="text-lg font-black text-slate-900 leading-tight">
                        {car.model}
                      </h3>
                      <p className="text-xs text-slate-500 line-clamp-1">
                        {car.trim_name}
                      </p>
                      <div className="text-base font-black text-slate-900 font-mono pt-1">
                        Acquired for {formatPrice(item.purchase_price_usd)}
                      </div>
                    </div>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                    <div>
                      <span className="text-[10px] text-slate-500 uppercase font-mono block">Vehicle VIN</span>
                      <span className="font-mono font-bold text-slate-900 truncate block">{car.vin || '1HGBMW2024001928'}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-500 uppercase font-mono block">Powertrain</span>
                      <span className="font-mono font-bold text-blue-600 block">{car.power_hp ? `${car.power_hp} HP` : 'Standard'} ({car.fuel_type})</span>
                    </div>
                    <div className="col-span-2 sm:col-span-1">
                      <span className="text-[10px] text-slate-500 uppercase font-mono block">Settlement Method</span>
                      <span className="font-mono font-medium text-emerald-700 block">1-Click Direct</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                    <a
                      href={`/inventory/${car.id}`}
                      className="text-xs font-semibold text-blue-600 hover:text-blue-800 flex items-center gap-1"
                    >
                      <span>View Specification Sheet</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </a>

                    <button
                      onClick={() => alert(`Digital Certificate of Title generated for ${car.brand} ${car.model} (VIN: ${car.vin}). Ready for export.`)}
                      className="px-3 py-1.5 rounded-xl bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-800 border border-slate-200 flex items-center gap-1.5 transition-colors shadow-sm"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download Title</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )
      ) : (
        /* Rentals View */
        rentals.length === 0 ? (
          <div className="p-12 rounded-3xl bg-white text-center space-y-4 max-w-xl mx-auto border border-slate-200 shadow-sm">
            <div className="w-16 h-16 rounded-3xl bg-emerald-50 border border-emerald-200 mx-auto flex items-center justify-center text-emerald-600 shadow-sm">
              <Key className="w-8 h-8" />
            </div>
            <h2 className="text-xl font-bold text-slate-900">No Active Vehicle Rentals</h2>
            <p className="text-xs text-slate-600 max-w-md mx-auto">
              You haven&apos;t reserved any rental vehicles yet. Browse our rental fleet with flexible daily rates and instant digital keypass issuance.
            </p>
            <a
              href="/inventory?mode=rent"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors shadow-sm"
            >
              Explore Rent Fleet <ArrowRight className="w-4 h-4" />
            </a>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {rentals.map((rental) => {
              const car = rental.car;
              const isActive = rental.status === 'ACTIVE';

              return (
                <div
                  key={rental.id}
                  className="rounded-3xl bg-white p-6 border border-slate-200 shadow-sm space-y-5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className={`px-3 py-1 rounded text-xs font-mono font-bold border flex items-center gap-1.5 ${
                        isActive
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                          : 'bg-slate-100 text-slate-700 border-slate-200'
                      }`}>
                        <Key className="w-3.5 h-3.5" />
                        {rental.status} RENTAL
                      </span>
                      <span className="text-xs font-mono font-bold text-emerald-600">
                        {rental.rental_code}
                      </span>
                    </div>

                    <span className="text-xs text-slate-500 font-mono flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-emerald-600" />
                      {rental.start_date} → {rental.end_date}
                    </span>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-4 items-start">
                    <img
                      src={getCarImageUrl(car)}
                      alt={car.trim_name}
                      className="w-full sm:w-44 h-32 rounded-2xl object-cover border border-slate-200 shrink-0"
                    />
                    <div className="space-y-1.5 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-emerald-600">{car.brand}</span>
                        <span className="text-xs font-mono text-slate-500">· {car.model_year}</span>
                      </div>
                      <h3 className="text-lg font-black text-slate-900 leading-tight">
                        {car.model}
                      </h3>
                      <p className="text-xs text-slate-500 line-clamp-1">
                        {car.trim_name}
                      </p>
                      <div className="text-base font-black text-slate-900 font-mono pt-1">
                        ${rental.daily_rate_usd}/day · Total Paid: {formatPrice(rental.total_paid_usd)}
                      </div>
                    </div>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-emerald-50/50 border border-emerald-100 grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                    <div>
                      <span className="text-[10px] text-slate-500 uppercase font-mono block">Rental Duration</span>
                      <span className="font-mono font-bold text-slate-900 block">{rental.total_days} Days</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-500 uppercase font-mono block">Security Deposit</span>
                      <span className={`font-mono font-bold block ${
                        rental.deposit_status === 'HELD' ? 'text-amber-700' : 'text-emerald-700'
                      }`}>
                        ${rental.security_deposit_usd} ({rental.deposit_status})
                      </span>
                    </div>
                    <div className="col-span-2 sm:col-span-1">
                      <span className="text-[10px] text-slate-500 uppercase font-mono block">Digital Keypass</span>
                      <span className="font-mono font-bold text-emerald-700 block truncate">PASS-{rental.rental_code}</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                    <a
                      href={`/inventory/${car.id}`}
                      className="text-xs font-semibold text-blue-600 hover:text-blue-800 flex items-center gap-1"
                    >
                      <span>View Specifications</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </a>

                    {isActive && (
                      <button
                        disabled={returningId === rental.id}
                        onClick={() => handleReturnVehicle(rental.id)}
                        className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors flex items-center gap-1.5 shadow-sm disabled:opacity-50 cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>{returningId === rental.id ? 'Refunding...' : 'Return Vehicle & Refund Deposit'}</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )
      )}

    </div>
  );
}
