'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { CarTrim, DealerMetrics } from '@/types/car';
import { getCarImageUrl } from '@/lib/image-utils';
import { 
  PlusCircle, 
  TrendingUp, 
  Car, 
  Search, 
  Edit3, 
  Trash2, 
  ShieldCheck, 
  CheckCircle2, 
  X, 
  Save
} from 'lucide-react';

interface DealerClientProps {
  initialBrands: any[];
}

export default function DealerClient({ initialBrands }: DealerClientProps) {
  const { user, isLoading: authLoading, switchRole } = useAuth();
  const router = useRouter();
  const [metrics, setMetrics] = useState<DealerMetrics | null>(null);
  const [inventory, setInventory] = useState<CarTrim[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  // Modals state
  const [editingCar, setEditingCar] = useState<CarTrim | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  // Add Car Form State
  const [addForm, setAddForm] = useState({
    brand_id: 1,
    model_name: '',
    trim_name: '',
    model_year: 2025,
    body_style: 'Sedan',
    fuel_type: 'Gasoline',
    power_hp: 300,
    drivetrain: 'AWD',
    price_usd: 55000,
    condition: 'NEW' as const,
    mileage: 10,
    exterior_color: 'Alpine White',
    interior_color: 'Cognac Leather',
    primary_image_url: 'https://images.unsplash.com/photo-1555215695-3004980ad54e?w=800',
    dealer_location: 'Main Flagship Showroom - Bay Area',
  });

  const fetchMetrics = async () => {
    try {
      const res = await fetch('/api/dealer/metrics');
      const data = await res.json();
      setMetrics(data);
    } catch (err) {
      console.error('Failed to fetch dealer metrics:', err);
    }
  };

  const fetchInventory = async () => {
    setIsLoading(true);
    try {
      const q = new URLSearchParams();
      if (statusFilter !== 'ALL') q.set('status', statusFilter);
      if (search.trim()) q.set('search', search.trim());
      q.set('page', String(page));
      q.set('limit', '15');

      const res = await fetch(`/api/dealer/inventory?${q.toString()}`);
      const data = await res.json();
      if (data.items) {
        setInventory(data.items);
        setTotal(data.total);
      }
    } catch (err) {
      console.error('Failed to fetch inventory:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (!authLoading) {
      if (!user || user.role !== 'dealer') {
        router.push(user ? '/garage' : '/');
      }
    }
  }, [user, authLoading, router]);

  useEffect(() => {
    if (user && user.role === 'dealer') {
      fetchMetrics();
      fetchInventory();
    }
  }, [page, statusFilter, search, user]);

  const handleUpdatePriceOrStatus = async (
    inventoryId: number,
    updates: { listing_price_usd?: number; mileage?: number; status?: 'AVAILABLE' | 'RESERVED' | 'SOLD' }
  ) => {
    try {
      const res = await fetch('/api/dealer/inventory', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: inventoryId, ...updates }),
      });
      if (res.ok) {
        setEditingCar(null);
        fetchInventory();
        fetchMetrics();
      }
    } catch (err) {
      console.error('Failed to update inventory item:', err);
    }
  };

  const handleDeleteItem = async (inventoryId: number) => {
    if (!confirm('Are you sure you want to remove this vehicle unit from the showroom lot?')) {
      return;
    }
    try {
      const res = await fetch(`/api/dealer/inventory?id=${inventoryId}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        fetchInventory();
        fetchMetrics();
      }
    } catch (err) {
      console.error('Failed to delete item:', err);
    }
  };

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/dealer/inventory', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(addForm),
      });
      if (res.ok) {
        setIsAddModalOpen(false);
        fetchInventory();
        fetchMetrics();
      }
    } catch (err) {
      console.error('Failed to add new car:', err);
    }
  };

  const formatPrice = (val: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: 0,
    }).format(val || 0);
  };

  if (authLoading || (!user || user.role !== 'dealer')) {
    return (
      <div className="max-w-md mx-auto my-20 p-8 rounded-3xl bg-white border border-slate-200 shadow-xl text-center space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 border border-amber-200 mx-auto flex items-center justify-center font-bold">
          <ShieldCheck className="w-6 h-6" />
        </div>
        <h2 className="text-xl font-bold text-slate-900">Dealer Privileges Required</h2>
        <p className="text-xs text-slate-600">
          Your current account is set to a <strong>{user?.role === 'user' ? 'Vehicle Buyer' : 'Visitor'}</strong>. Switch to a Dealership Staff account to access the command center.
        </p>
        <div className="flex gap-2 pt-2">
          <button
            onClick={() => switchRole('dealer')}
            className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors shadow-sm"
          >
            Switch to Dealer Account
          </button>
          <a
            href="/garage"
            className="flex-1 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors text-center border border-slate-200"
          >
            Go to My Garage
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <h1 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight flex items-center gap-3">
            <ShieldCheck className="w-8 h-8 text-emerald-600" />
            Dealer Principal Command Center
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Logged in as <strong>{user?.name || 'Alex Vance'}</strong> · Full administrative privileges over showroom lot stock
          </p>
        </div>

        <button
          onClick={() => setIsAddModalOpen(true)}
          className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors flex items-center gap-2 self-start sm:self-auto shadow-sm"
        >
          <PlusCircle className="w-4 h-4" />
          <span>Add New Vehicle Listing</span>
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        
        <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-1">
          <span className="text-xs font-mono uppercase text-slate-500 block">
            Total Active Fleet Value
          </span>
          <div className="text-2xl sm:text-3xl font-black text-slate-900 font-mono">
            {formatPrice(metrics?.totalFleetValueUsd || 0)}
          </div>
          <span className="text-[11px] text-blue-600 font-mono flex items-center gap-1 pt-1">
            <TrendingUp className="w-3.5 h-3.5" /> Live inventory valuation
          </span>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-1">
          <span className="text-xs font-mono uppercase text-slate-500 block">
            Gross Sales Revenue
          </span>
          <div className="text-2xl sm:text-3xl font-black text-emerald-600 font-mono">
            {formatPrice(metrics?.totalRevenueUsd || 0)}
          </div>
          <span className="text-[11px] text-emerald-600 font-mono flex items-center gap-1 pt-1">
            <CheckCircle2 className="w-3.5 h-3.5" /> 1-Click customer acquisitions
          </span>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-1">
          <span className="text-xs font-mono uppercase text-slate-500 block">
            Available Lot Units
          </span>
          <div className="text-2xl sm:text-3xl font-black text-blue-600 font-mono">
            {metrics?.availableCount || 0} Units
          </div>
          <span className="text-[11px] text-slate-500 font-mono block pt-1">
            Ready for instant customer acquisition
          </span>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-1">
          <span className="text-xs font-mono uppercase text-slate-500 block">
            Vehicles Sold / Archived
          </span>
          <div className="text-2xl sm:text-3xl font-black text-rose-600 font-mono">
            {metrics?.soldCount || 0} Sold
          </div>
          <span className="text-[11px] text-slate-500 font-mono block pt-1">
            Assigned to customer garages
          </span>
        </div>

      </div>

      {/* Main Inventory Management Table */}
      <div className="rounded-2xl bg-white border border-slate-200 p-6 space-y-6 shadow-sm">
        
        {/* Table Filters Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Car className="w-5 h-5 text-blue-600" />
            <h2 className="text-lg font-bold text-slate-900">Showroom Inventory ({total})</h2>
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            {/* Search */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Filter by Make, Model, VIN..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                className="pl-8 pr-3 py-1.5 text-xs rounded-xl bg-slate-50 border border-slate-200 text-slate-900 placeholder-slate-400 focus:outline-none focus:border-blue-600 focus:bg-white"
              />
            </div>

            {/* Status Filter */}
            <div className="flex items-center p-1 rounded-xl bg-slate-100 border border-slate-200 text-xs">
              {['ALL', 'AVAILABLE', 'SOLD'].map((st) => (
                <button
                  key={st}
                  onClick={() => {
                    setStatusFilter(st);
                    setPage(1);
                  }}
                  className={`px-3 py-1 rounded-lg transition-colors font-semibold ${
                    statusFilter === st
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-[10px] text-slate-500 font-mono uppercase tracking-wider">
                <th className="pb-3">Vehicle</th>
                <th className="pb-3">Stock & VIN</th>
                <th className="pb-3">Condition & Miles</th>
                <th className="pb-3">Listing Price</th>
                <th className="pb-3">Status</th>
                <th className="pb-3 text-right">Actions</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-500 font-mono">
                    Loading inventory records...
                  </td>
                </tr>
              ) : inventory.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-500">
                    No vehicles found matching search.
                  </td>
                </tr>
              ) : (
                inventory.map((car) => (
                  <tr key={car.inventory_id} className="hover:bg-slate-50 transition-colors">
                    
                    {/* Vehicle */}
                    <td className="py-3 pr-4">
                      <div className="flex items-center gap-3">
                        <img
                          src={getCarImageUrl(car)}
                          alt={car.trim_name}
                          className="w-12 h-9 rounded-lg object-cover border border-slate-200 shrink-0"
                        />
                        <div>
                          <div className="font-bold text-slate-900 flex items-center gap-1.5">
                            <span>{car.brand} {car.model}</span>
                            <span className="text-[10px] font-mono text-slate-500">· {car.model_year}</span>
                          </div>
                          <p className="text-[11px] text-slate-500 line-clamp-1 max-w-xs">{car.trim_name}</p>
                        </div>
                      </div>
                    </td>

                    {/* Stock & VIN */}
                    <td className="py-3 pr-4 font-mono">
                      <span className="text-blue-700 font-bold block">{car.stock_number || 'STK-UNIT'}</span>
                      <span className="text-[10px] text-slate-500 block">{car.vin || '1HGBMW2024'}</span>
                    </td>

                    {/* Condition & Miles */}
                    <td className="py-3 pr-4">
                      <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-slate-100 text-slate-800 border border-slate-200 block w-max mb-0.5">
                        {car.condition}
                      </span>
                      <span className="text-[11px] text-slate-500 font-mono">
                        {car.mileage ? `${car.mileage.toLocaleString()} mi` : 'Brand New'}
                      </span>
                    </td>

                    {/* Listing Price */}
                    <td className="py-3 pr-4 font-mono font-bold text-slate-900 text-sm">
                      {formatPrice(car.listing_price_usd || car.price_usd)}
                    </td>

                    {/* Status */}
                    <td className="py-3 pr-4">
                      <span
                        className={`px-2.5 py-1 rounded text-[10px] font-mono font-bold border ${
                          car.status === 'AVAILABLE'
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                            : car.status === 'SOLD'
                            ? 'bg-rose-50 text-rose-800 border-rose-200'
                            : 'bg-amber-50 text-amber-800 border-amber-200'
                        }`}
                      >
                        {car.status}
                      </span>
                    </td>

                    {/* Actions: Edit Price, Toggle Status, Delete */}
                    <td className="py-3 text-right space-x-1.5">
                      <button
                        onClick={() => setEditingCar(car)}
                        className="p-1.5 rounded-lg bg-white hover:bg-slate-100 text-slate-700 hover:text-slate-900 transition-colors border border-slate-200 shadow-sm"
                        title="Edit Price & Specs"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>

                      <button
                        onClick={() =>
                          handleUpdatePriceOrStatus(car.inventory_id, {
                            status: car.status === 'AVAILABLE' ? 'SOLD' : 'AVAILABLE',
                          })
                        }
                        className={`p-1.5 rounded-lg transition-colors border ${
                          car.status === 'AVAILABLE'
                            ? 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border-emerald-200'
                            : car.status === 'SOLD'
                            ? 'bg-amber-50 hover:bg-amber-100 text-amber-700 border-amber-200'
                            : 'bg-white hover:bg-slate-100 text-slate-700 border-slate-200'
                        }`}
                        title={car.status === 'AVAILABLE' ? 'Mark as Sold' : 'Mark as Available (Unsold)'}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      </button>

                      <button
                        onClick={() => handleDeleteItem(car.inventory_id)}
                        className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 hover:text-rose-900 transition-colors border border-rose-200"
                        title="Delete vehicle unit"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>

                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-between pt-4 border-t border-slate-200 text-xs text-slate-600 font-mono">
          <span>Showing page {page}</span>
          <div className="flex gap-2">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1}
              className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 disabled:opacity-30 hover:bg-slate-50 text-slate-700 shadow-sm"
            >
              Previous
            </button>
            <button
              onClick={() => setPage((p) => p + 1)}
              disabled={inventory.length < 15}
              className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 disabled:opacity-30 hover:bg-slate-50 text-slate-700 shadow-sm"
            >
              Next
            </button>
          </div>
        </div>

      </div>

      {/* Edit Vehicle Modal */}
      {editingCar && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="relative w-full max-w-md rounded-3xl bg-white p-6 border border-slate-200 text-left space-y-4 shadow-2xl">
            <button
              onClick={() => setEditingCar(null)}
              className="absolute top-5 right-5 p-1.5 rounded-full bg-slate-100 text-slate-500 hover:text-slate-900"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-2">
              <Edit3 className="w-5 h-5 text-blue-600" />
              <h3 className="text-lg font-bold text-slate-900">Edit Vehicle Listing</h3>
            </div>

            <p className="text-xs text-slate-500">
              {editingCar.brand} {editingCar.model} ({editingCar.trim_name})
            </p>

            <div className="space-y-3 text-xs">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Listing Purchase Price (USD $)</label>
                <input
                  type="number"
                  defaultValue={editingCar.listing_price_usd || editingCar.price_usd}
                  id="editPriceInput"
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 font-mono focus:outline-none focus:border-blue-600 focus:bg-white"
                />
              </div>

              <div className="p-3 rounded-xl bg-emerald-50/50 border border-emerald-200 space-y-2">
                <div className="flex items-center justify-between">
                  <label htmlFor="editRentableToggle" className="font-bold text-emerald-900 cursor-pointer">
                    Enable Rental Provision
                  </label>
                  <input
                    type="checkbox"
                    id="editRentableToggle"
                    defaultChecked={Boolean(editingCar.is_rentable)}
                    className="w-4 h-4 accent-emerald-600"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="font-medium text-slate-600 block mb-1">Daily Rate ($/day)</label>
                    <input
                      type="number"
                      defaultValue={editingCar.rental_daily_rate_usd || 85}
                      id="editRentalRateInput"
                      className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-900 font-mono"
                    />
                  </div>
                  <div>
                    <label className="font-medium text-slate-600 block mb-1">Security Deposit ($)</label>
                    <input
                      type="number"
                      defaultValue={editingCar.security_deposit_usd || 500}
                      id="editDepositInput"
                      className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-900 font-mono"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Mileage (Miles)</label>
                <input
                  type="number"
                  defaultValue={editingCar.mileage || 10}
                  id="editMileageInput"
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 font-mono focus:outline-none focus:border-blue-600 focus:bg-white"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Availability Status</label>
                <select
                  defaultValue={editingCar.status}
                  id="editStatusInput"
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 focus:outline-none focus:border-blue-600 focus:bg-white"
                >
                  <option value="AVAILABLE">AVAILABLE (In Showroom)</option>
                  <option value="RESERVED">RESERVED (Deposit Held)</option>
                  <option value="SOLD">SOLD (Archived to Garage)</option>
                </select>
              </div>
            </div>

            <div className="flex items-center gap-3 pt-2">
              <button
                onClick={() => setEditingCar(null)}
                className="w-1/3 py-2.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold border border-slate-200"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  const priceVal = Number((document.getElementById('editPriceInput') as HTMLInputElement).value);
                  const isRentableVal = (document.getElementById('editRentableToggle') as HTMLInputElement).checked ? 1 : 0;
                  const rentalRateVal = Number((document.getElementById('editRentalRateInput') as HTMLInputElement).value);
                  const depositVal = Number((document.getElementById('editDepositInput') as HTMLInputElement).value);
                  const mileageVal = Number((document.getElementById('editMileageInput') as HTMLInputElement).value);
                  const statusVal = (document.getElementById('editStatusInput') as HTMLSelectElement).value as any;
                  handleUpdatePriceOrStatus(editingCar.inventory_id, {
                    listing_price_usd: priceVal,
                    is_rentable: isRentableVal,
                    rental_daily_rate_usd: rentalRateVal,
                    security_deposit_usd: depositVal,
                    mileage: mileageVal,
                    status: statusVal,
                  } as any);
                }}
                className="w-2/3 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors shadow-sm"
              >
                <Save className="w-4 h-4" />
                <span>Save Changes</span>
              </button>
            </div>

          </div>
        </div>
      )}

      {/* Add New Vehicle Listing Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="relative w-full max-w-2xl rounded-3xl bg-white p-6 sm:p-8 border border-slate-200 text-left space-y-5 max-h-[90vh] overflow-y-auto shadow-2xl">
            <button
              onClick={() => setIsAddModalOpen(false)}
              className="absolute top-5 right-5 p-1.5 rounded-full bg-slate-100 text-slate-500 hover:text-slate-900"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-2.5">
              <PlusCircle className="w-6 h-6 text-emerald-600" />
              <div>
                <h3 className="text-xl font-extrabold text-slate-900">Add New Showroom Vehicle</h3>
                <p className="text-xs text-slate-500">Inserts master trim and allocates stock unit to dealer lot</p>
              </div>
            </div>

            <form onSubmit={handleAddSubmit} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Manufacturer / Brand</label>
                  <select
                    value={addForm.brand_id}
                    onChange={(e) => setAddForm({ ...addForm, brand_id: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900"
                  >
                    {initialBrands.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name} ({b.country_of_origin})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Model Name</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. M4 Competition, Model 3..."
                    value={addForm.model_name}
                    onChange={(e) => setAddForm({ ...addForm, model_name: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900"
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Trim Name & Specs</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. xDrive 3.0L Twin-Turbo 8A"
                    value={addForm.trim_name}
                    onChange={(e) => setAddForm({ ...addForm, trim_name: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900"
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Model Year</label>
                  <input
                    type="number"
                    required
                    value={addForm.model_year}
                    onChange={(e) => setAddForm({ ...addForm, model_year: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 font-mono"
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Body Style</label>
                  <select
                    value={addForm.body_style}
                    onChange={(e) => setAddForm({ ...addForm, body_style: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900"
                  >
                    <option value="Sedan">Sedan</option>
                    <option value="SUV">SUV</option>
                    <option value="Hatchback">Hatchback</option>
                    <option value="Pickup Truck">Pickup Truck</option>
                    <option value="Coupe">Coupe</option>
                  </select>
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Fuel Type</label>
                  <select
                    value={addForm.fuel_type}
                    onChange={(e) => setAddForm({ ...addForm, fuel_type: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900"
                  >
                    <option value="Gasoline">Gasoline</option>
                    <option value="Electric">Electric (EV)</option>
                    <option value="Hybrid">Hybrid</option>
                    <option value="Plug-in Hybrid">Plug-in Hybrid (PHEV)</option>
                    <option value="Diesel">Diesel</option>
                  </select>
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Horsepower (HP)</label>
                  <input
                    type="number"
                    value={addForm.power_hp}
                    onChange={(e) => setAddForm({ ...addForm, power_hp: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 font-mono"
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Listing Price (USD $)</label>
                  <input
                    type="number"
                    required
                    value={addForm.price_usd}
                    onChange={(e) => setAddForm({ ...addForm, price_usd: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 font-mono font-bold"
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Exterior Color</label>
                  <input
                    type="text"
                    value={addForm.exterior_color}
                    onChange={(e) => setAddForm({ ...addForm, exterior_color: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900"
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Condition</label>
                  <select
                    value={addForm.condition}
                    onChange={(e) => setAddForm({ ...addForm, condition: e.target.value as any })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900"
                  >
                    <option value="NEW">Brand New</option>
                    <option value="CERTIFIED_PRE_OWNED">Certified Pre-Owned</option>
                    <option value="USED">Pre-Owned</option>
                  </select>
                </div>

              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Vehicle Image URL</label>
                <input
                  type="url"
                  value={addForm.primary_image_url}
                  onChange={(e) => setAddForm({ ...addForm, primary_image_url: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900"
                />
              </div>

              <div className="flex items-center gap-3 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="w-1/3 py-3 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold border border-slate-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="w-2/3 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-2 transition-colors shadow-sm"
                >
                  <PlusCircle className="w-4 h-4" />
                  <span>Publish to Live Showroom</span>
                </button>
              </div>
            </form>

          </div>
        </div>
      )}

    </div>
  );
}
