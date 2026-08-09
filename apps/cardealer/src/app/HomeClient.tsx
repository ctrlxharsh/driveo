'use client';

import React, { useState } from 'react';
import { CarTrim } from '@/types/car';
import CarCard from '@/components/inventory/CarCard';
import BuyModal from '@/components/inventory/BuyModal';
import { Users, Gauge, Zap, Sparkles } from 'lucide-react';

interface HomeClientProps {
  familyCars: CarTrim[];
  perfCars: CarTrim[];
  ecoCars: CarTrim[];
  luxuryCars: CarTrim[];
}

export default function HomeClient({
  familyCars,
  perfCars,
  ecoCars,
  luxuryCars,
}: HomeClientProps) {
  const [activePersona, setActivePersona] = useState<'family' | 'performance' | 'eco' | 'luxury'>('family');
  const [selectedCarForBuy, setSelectedCarForBuy] = useState<CarTrim | null>(null);
  const [selectedCarForRent, setSelectedCarForRent] = useState<CarTrim | null>(null);

  const getActiveCars = () => {
    switch (activePersona) {
      case 'performance':
        return perfCars;
      case 'eco':
        return ecoCars;
      case 'luxury':
        return luxuryCars;
      default:
        return familyCars;
    }
  };

  const personaMeta = {
    family: {
      title: 'Family & Practicality',
      desc: 'Spacious 5+ passenger seating, generous boot cargo volume, and comprehensive 5-star safety ratings.',
      icon: Users,
    },
    performance: {
      title: 'Performance & Track Masters',
      desc: 'High-output turbocharged and electric powertrains, dynamic handling, and sub-5.0s 0-60 acceleration.',
      icon: Gauge,
    },
    eco: {
      title: 'Eco, Hybrids & Electric',
      desc: 'Outstanding fuel efficiency, advanced plug-in hybrids, and long-range zero-emission electric vehicles.',
      icon: Zap,
    },
    luxury: {
      title: 'Executive Luxury & Comfort',
      desc: 'Premium leather interiors, panoramic moonroofs, whisper-quiet sound insulation, and state-of-the-art tech.',
      icon: Sparkles,
    },
  };

  const activeMeta = personaMeta[activePersona];

  return (
    <section id="lifestyle" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 scroll-mt-24">
      {/* Header & Category Selector */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
        <div>
          <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            Shop by Lifestyle & Driving Needs
          </h2>
          <p className="text-sm text-slate-600 mt-1 max-w-xl">
            {activeMeta.desc}
          </p>
        </div>

        {/* Category Tabs */}
        <div className="flex flex-wrap gap-1.5 p-1.5 rounded-2xl bg-white border border-slate-200 shadow-sm self-start md:self-auto">
          <button
            onClick={() => setActivePersona('family')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors flex items-center gap-2 cursor-pointer ${
              activePersona === 'family'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            <Users className="w-4 h-4" />
            Family & Practical
          </button>

          <button
            onClick={() => setActivePersona('performance')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors flex items-center gap-2 cursor-pointer ${
              activePersona === 'performance'
                ? 'bg-rose-600 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            <Gauge className="w-4 h-4" />
            Performance
          </button>

          <button
            onClick={() => setActivePersona('eco')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors flex items-center gap-2 cursor-pointer ${
              activePersona === 'eco'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            <Zap className="w-4 h-4" />
            Eco & Hybrid
          </button>

          <button
            onClick={() => setActivePersona('luxury')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors flex items-center gap-2 cursor-pointer ${
              activePersona === 'luxury'
                ? 'bg-amber-600 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            <Sparkles className="w-4 h-4" />
            Luxury
          </button>
        </div>
      </div>

      {/* Grid of Lifestyle Matched Cars */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {getActiveCars().map((car) => (
          <CarCard
            key={car.id}
            car={car}
            onQuickBuy={(c) => setSelectedCarForBuy(c)}
            onRent={(c) => setSelectedCarForRent(c)}
          />
        ))}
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
      />
    </section>
  );
}
