'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { useCompare } from '@/context/CompareContext';
import { 
  Car, 
  ShieldCheck, 
  User, 
  Scale, 
  Compass, 
  ChevronDown, 
  LogOut, 
  LayoutDashboard,
  KeyRound,
  LayoutGrid
} from 'lucide-react';

export default function Navbar() {
  const pathname = usePathname();
  const { user, openAuthModal, logout } = useAuth();
  const { compareCars, setIsDrawerOpen } = useCompare();
  const [garageCount, setGarageCount] = useState(0);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);

  useEffect(() => {
    if (user?.id) {
      fetch(`/api/garage?userId=${user.id}`)
        .then((res) => res.json())
        .then((data) => {
          if (data.garage) {
            setGarageCount(data.garage.length);
          }
        })
        .catch(() => {});
    }
  }, [user]);

  const isDealer = user?.role === 'dealer';

  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-18 flex items-center justify-between gap-4">
        
        {/* Brand Logo & Navigation */}
        <div className="flex items-center gap-8">
          <a href="/" className="flex items-center group py-1" title="cardealer.com">
            <Image 
              src="/logo.png" 
              alt="cardealer.com" 
              width={220} 
              height={44} 
              className="h-10 sm:h-11 w-auto object-contain transition-opacity group-hover:opacity-90"
              style={{ height: 'auto' }}
              priority
            />
          </a>

          {/* Primary Navigation Links */}
          <nav className="hidden md:flex items-center gap-1 text-sm font-medium">
            <a
              href="/inventory"
              className={`px-3.5 py-2 rounded-xl transition-colors flex items-center gap-2 ${
                pathname === '/inventory'
                  ? 'text-blue-700 bg-blue-50 font-semibold'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <Car className="w-4 h-4 text-blue-600" />
              Showroom Catalog
            </a>

            <a
              href="/#categories"
              className="px-3.5 py-2 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors flex items-center gap-1.5"
            >
              <LayoutGrid className="w-4 h-4 text-blue-600" />
              Shop by Category
            </a>

            <a
              href="/#lifestyle"
              className="px-3.5 py-2 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors flex items-center gap-1.5"
            >
              <Compass className="w-4 h-4 text-blue-600" />
              Shop by Lifestyle
            </a>

            {user && (
              isDealer ? (
                <a
                  href="/dealer"
                  className={`px-3.5 py-2 rounded-xl transition-colors flex items-center gap-2 ${
                    pathname === '/dealer'
                      ? 'text-emerald-800 bg-emerald-50 font-semibold'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                  }`}
                >
                  <LayoutDashboard className="w-4 h-4 text-emerald-600" />
                  Dealer Command
                </a>
              ) : (
                <a
                  href="/garage"
                  className={`px-3.5 py-2 rounded-xl transition-colors flex items-center gap-2 ${
                    pathname === '/garage'
                      ? 'text-blue-700 bg-blue-50 font-semibold'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                  }`}
                >
                  <ShieldCheck className="w-4 h-4 text-blue-600" />
                  My Garage
                  {garageCount > 0 && (
                    <span className="px-2 py-0.5 text-xs font-mono font-bold bg-blue-100 text-blue-700 rounded-full border border-blue-200">
                      {garageCount}
                    </span>
                  )}
                </a>
              )
            )}
          </nav>
        </div>

        {/* Right Section: Comparison Dock & Proper Auth Controls */}
        <div className="flex items-center gap-3">
          
          {/* Comparison Dock Pill */}
          {compareCars.length > 0 && (
            <button
              onClick={() => setIsDrawerOpen(true)}
              className="px-3.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-200 text-xs font-semibold text-slate-800 transition-colors flex items-center gap-2 cursor-pointer"
            >
              <Scale className="w-3.5 h-3.5 text-blue-600" />
              <span>Compare ({compareCars.length})</span>
            </button>
          )}

          {/* Proper Auth Flow */}
          {user ? (
            <div className="relative">
              <button
                onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                className="flex items-center gap-2.5 p-1 pl-2.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-left transition-colors shadow-xs cursor-pointer"
              >
                <div className="hidden lg:flex flex-col items-end">
                  <span className="text-xs font-bold text-slate-900 truncate max-w-[130px]">
                    {user.name}
                  </span>
                  <span className={`text-[10px] font-mono font-semibold uppercase tracking-wider ${isDealer ? 'text-emerald-700' : 'text-blue-700'}`}>
                    {isDealer ? 'Dealer Principal' : 'Verified Buyer'}
                  </span>
                </div>
                <div className="w-8 h-8 rounded-lg overflow-hidden border border-slate-200 bg-slate-100 flex items-center justify-center text-xs font-bold text-slate-700">
                  {user.image ? (
                    <img src={user.image} alt={user.name} className="w-full h-full object-cover" />
                  ) : (
                    <User className="w-4 h-4 text-slate-600" />
                  )}
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              </button>

              {/* User Dropdown */}
              {isUserMenuOpen && (
                <div 
                  className="absolute right-0 mt-2 w-64 rounded-2xl bg-white border border-slate-200 p-2 text-sm z-50 shadow-xl"
                  onMouseLeave={() => setIsUserMenuOpen(false)}
                >
                  <div className="p-3 border-b border-slate-100 mb-1">
                    <p className="font-bold text-slate-900 text-sm">{user.name}</p>
                    <p className="text-xs text-slate-500 font-mono">{user.email}</p>
                    <div className="mt-2 inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-slate-100 text-slate-700 border border-slate-200">
                      <span className={`w-1.5 h-1.5 rounded-full ${isDealer ? 'bg-emerald-500' : 'bg-blue-500'}`} />
                      {isDealer ? 'DEALERSHIP STAFF' : 'CUSTOMER / BUYER'}
                    </div>
                  </div>

                  <div className="space-y-1">
                    {isDealer ? (
                      <a
                        href="/dealer"
                        onClick={() => setIsUserMenuOpen(false)}
                        className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-slate-700 hover:text-slate-900 hover:bg-slate-50 transition-colors font-medium text-xs"
                      >
                        <LayoutDashboard className="w-4 h-4 text-emerald-600" />
                        Dealer Command Center
                      </a>
                    ) : (
                      <a
                        href="/garage"
                        onClick={() => setIsUserMenuOpen(false)}
                        className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-slate-700 hover:text-slate-900 hover:bg-slate-50 transition-colors font-medium text-xs"
                      >
                        <ShieldCheck className="w-4 h-4 text-blue-600" />
                        My Garage ({garageCount})
                      </a>
                    )}

                    <button
                      onClick={() => {
                        openAuthModal();
                        setIsUserMenuOpen(false);
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-slate-700 hover:text-slate-900 hover:bg-slate-50 transition-colors font-medium text-xs text-left cursor-pointer"
                    >
                      <KeyRound className="w-4 h-4 text-amber-500" />
                      Switch Account / Role
                    </button>

                    <button
                      onClick={() => {
                        logout();
                        setIsUserMenuOpen(false);
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-rose-600 hover:bg-rose-50 transition-colors font-medium text-xs text-left cursor-pointer"
                    >
                      <LogOut className="w-4 h-4 text-rose-500" />
                      Sign Out
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <button
                onClick={openAuthModal}
                className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition-colors cursor-pointer"
              >
                Sign In
              </button>
              <button
                onClick={openAuthModal}
                className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold transition-colors shadow-sm cursor-pointer"
              >
                Get Started
              </button>
            </div>
          )}

        </div>

      </div>
    </header>
  );
}
