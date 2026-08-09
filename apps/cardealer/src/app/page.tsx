import React from 'react';
import { CatalogService } from '@/lib/services/catalog.service';
import CarCard from '@/components/inventory/CarCard';
import HomeClient from './HomeClient';
import CategoryIcon from '@/components/categories/CategoryIcon';
import { 
  ArrowRight,
  Search,
  Globe2,
  ShieldCheck,
  Truck,
  DollarSign,
  Award,
  LayoutGrid
} from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const brands = CatalogService.getBrands();
  const categories = CatalogService.getCategories();
  const featuredCars = CatalogService.getFeaturedCars(6);
  const familyCars = CatalogService.getPersonaRecommendations('family', undefined, 4);
  const perfCars = CatalogService.getPersonaRecommendations('performance', undefined, 4);
  const ecoCars = CatalogService.getPersonaRecommendations('eco', undefined, 4);
  const luxuryCars = CatalogService.getPersonaRecommendations('luxury', undefined, 4);


  return (
    <div className="space-y-24 pb-20">
      
      {/* Hero Section */}
      <section className="pt-16 pb-12 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <div className="text-center max-w-4xl mx-auto space-y-8">
          
          <h1 className="text-4xl sm:text-6xl lg:text-7xl font-black text-slate-900 tracking-tight leading-[1.08]">
            Find Your Next Certified Vehicle Online.
          </h1>

          <p className="text-base sm:text-lg text-slate-600 max-w-2xl mx-auto leading-relaxed">
            Browse verified showroom inventory from world-class automakers. Complete transparent pricing, detailed multi-point inspection reports, and seamless online purchasing delivered directly to your driveway.
          </p>

          {/* Search Widget */}
          <div className="pt-2 max-w-2xl mx-auto">
            <form action="/inventory" method="GET" className="p-2 rounded-2xl bg-white border border-slate-200 shadow-md flex flex-col sm:flex-row items-center gap-2">
              <div className="relative flex-1 w-full">
                <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  name="search"
                  placeholder="Search BMW M4, Tesla Model S, Ford Mustang, EV, Hybrid..."
                  className="w-full pl-10 pr-4 py-3 text-sm rounded-xl bg-slate-50 border border-slate-200 text-slate-900 placeholder-slate-400 focus:outline-none focus:border-blue-600 focus:bg-white"
                />
              </div>
              <button
                type="submit"
                className="w-full sm:w-auto px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm transition-colors flex items-center justify-center gap-2 shrink-0 shadow-sm"
              >
                <span>Search Inventory</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            {/* Quick Filter Pills */}
            <div className="flex flex-wrap items-center justify-center gap-2 pt-3 text-xs">
              <a href="/inventory?fuelType=Electric" className="px-3 py-1 rounded-lg bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 transition-colors shadow-sm">
                Electric Vehicles (EV)
              </a>
              <a href="/inventory?minHp=400" className="px-3 py-1 rounded-lg bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 transition-colors shadow-sm">
                High Performance (400+ HP)
              </a>
              <a href="/inventory?maxPrice=50000" className="px-3 py-1 rounded-lg bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 transition-colors shadow-sm">
                Vehicles Under $50,000
              </a>
              <a href="/inventory?bodyStyle=SUV" className="px-3 py-1 rounded-lg bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 transition-colors shadow-sm">
                SUVs & Crossovers
              </a>
            </div>
          </div>

          {/* Dealership Trust & Value Metrics */}
          <div className="pt-4 grid grid-cols-2 sm:grid-cols-4 gap-3 max-w-3xl mx-auto text-left">
            <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-sm">
              <span className="text-xs uppercase font-mono text-slate-500 block">Showroom Stock</span>
              <span className="text-xl font-black text-slate-900 font-mono mt-1 block">3,300+ Vehicles</span>
            </div>
            <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-sm">
              <span className="text-xs uppercase font-mono text-slate-500 block">Automakers</span>
              <span className="text-xl font-black text-blue-600 font-mono mt-1 block">6 Premier Makes</span>
            </div>
            <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-sm">
              <span className="text-xs uppercase font-mono text-slate-500 block">Transparent Pricing</span>
              <span className="text-xl font-black text-emerald-600 font-mono mt-1 block">No Hidden Fees</span>
            </div>
            <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-sm">
              <span className="text-xs uppercase font-mono text-slate-500 block">Certified Quality</span>
              <span className="text-xl font-black text-amber-600 font-mono mt-1 block">150-Pt Inspected</span>
            </div>
          </div>

        </div>
      </section>

      {/* Global Manufacturers Showcase */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight flex items-center gap-2.5">
              <Globe2 className="w-6 h-6 text-blue-600" />
              Explore by Manufacturer
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Direct access to showroom inventory filtered by automaker heritage
            </p>
          </div>
          <a
            href="/inventory"
            className="text-sm font-semibold text-blue-600 hover:text-blue-800 flex items-center gap-1.5 transition-colors"
          >
            Browse All Makes <ArrowRight className="w-4 h-4" />
          </a>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          {brands.map((b) => (
            <a
              key={b.name}
              href={`/inventory?brand=${b.name}`}
              className="p-6 rounded-2xl bg-white hover:bg-slate-50 border border-slate-200 hover:border-blue-500 text-center flex flex-col items-center justify-center gap-3.5 transition-all shadow-sm hover:shadow-md group"
            >
              <div className="w-16 h-16 rounded-2xl bg-slate-50 border border-slate-200 p-3 flex items-center justify-center group-hover:scale-105 transition-transform shadow-xs">
                <img 
                  src={b.logo_url || `/brands/${b.slug}.svg`} 
                  alt={b.name} 
                  className="w-full h-full object-contain" 
                />
              </div>
              <div>
                <h3 className="font-bold text-slate-900 text-sm group-hover:text-blue-600 transition-colors">
                  {b.name}
                </h3>
                <span className="text-xs text-slate-500 font-mono">
                  {b.total_cars || 0} in stock ({b.country_of_origin})
                </span>
              </div>
            </a>
          ))}
        </div>
      </section>

      {/* Shop by Category */}
      <section id="categories" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight flex items-center gap-2.5">
              <LayoutGrid className="w-6 h-6 text-blue-600" />
              Shop by Category
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Explore 10 master collections certified by body architecture, fuel technology, and performance grade
            </p>
          </div>
          <a
            href="/inventory"
            className="text-sm font-semibold text-blue-600 hover:text-blue-800 flex items-center gap-1.5 transition-colors"
          >
            Showroom Catalog <ArrowRight className="w-4 h-4" />
          </a>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
          {categories.map((cat) => (
            <a
              key={cat.slug}
              href={`/inventory?category=${cat.slug}`}
              className="group relative overflow-hidden rounded-2xl border border-slate-200 bg-white hover:border-slate-300 hover:shadow-md transition-all duration-200 p-4 flex flex-col items-center text-center gap-3"
            >
              <div
                className="absolute top-0 left-0 right-0 h-1 rounded-t-2xl group-hover:h-1.5 transition-all"
                style={{ backgroundColor: cat.color || '#2563eb' }}
              />
              <div
                className="w-11 h-11 rounded-xl flex items-center justify-center border shadow-xs transition-transform group-hover:scale-105"
                style={{
                  backgroundColor: `${cat.color || '#2563eb'}10`,
                  borderColor: `${cat.color || '#2563eb'}30`,
                  color: cat.color || '#2563eb'
                }}
              >
                <CategoryIcon iconName={cat.icon} className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-900 group-hover:text-blue-600 transition-colors leading-tight">
                  {cat.name}
                </p>
                <p className="text-[10px] font-mono font-medium text-slate-400 mt-1">
                  {cat.vehicle_count.toLocaleString()} trims
                </p>
              </div>
            </a>
          ))}
        </div>
      </section>

      {/* Lifestyle Explorer */}
      <HomeClient

        familyCars={familyCars}
        perfCars={perfCars}
        ecoCars={ecoCars}
        luxuryCars={luxuryCars}
      />

      {/* Featured Showroom Arrivals */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              Featured Showroom Arrivals
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Top curated vehicles ready for immediate delivery and online purchase
            </p>
          </div>
          <a
            href="/inventory"
            className="px-4 py-2.5 rounded-xl bg-white hover:bg-slate-100 text-xs font-semibold text-slate-800 transition-colors border border-slate-200 shadow-sm self-start sm:self-auto"
          >
            View Complete Showroom ({3301}+)
          </a>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {featuredCars.map((car) => (
            <CarCard key={car.id} car={car} />
          ))}
        </div>
      </section>

      {/* Dealership Guarantees & Why Buy With Us */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl bg-slate-900 text-white p-8 sm:p-12 relative overflow-hidden shadow-xl">
          <div className="max-w-3xl space-y-4 mb-8">
            <h3 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
              The Modern Dealership Experience.
            </h3>
            <p className="text-sm text-slate-300 leading-relaxed">
              We have redesigned the automotive buying process from the ground up. Enjoy upfront pricing, comprehensive vehicle inspections, flexible financing, and direct delivery straight to your door.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-5 rounded-2xl bg-slate-800/80 border border-slate-700 space-y-2">
              <div className="w-10 h-10 rounded-xl bg-blue-500/20 text-blue-400 flex items-center justify-center">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <h4 className="font-bold text-white text-sm">150-Point Certified Inspection</h4>
              <p className="text-xs text-slate-400 leading-relaxed">
                Every vehicle undergoes exhaustive mechanical, electrical, and cosmetic checks before listing.
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-slate-800/80 border border-slate-700 space-y-2">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
                <DollarSign className="w-5 h-5" />
              </div>
              <h4 className="font-bold text-white text-sm">Transparent Upfront Pricing</h4>
              <p className="text-xs text-slate-400 leading-relaxed">
                No surprises or unexpected dealership markup fees. What you see is exactly what you pay.
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-slate-800/80 border border-slate-700 space-y-2">
              <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center">
                <Truck className="w-5 h-5" />
              </div>
              <h4 className="font-bold text-white text-sm">Nationwide Direct Delivery</h4>
              <p className="text-xs text-slate-400 leading-relaxed">
                Complete your transaction online and have your vehicle delivered directly to your home.
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-slate-800/80 border border-slate-700 space-y-2">
              <div className="w-10 h-10 rounded-xl bg-cyan-500/20 text-cyan-400 flex items-center justify-center">
                <Award className="w-5 h-5" />
              </div>
              <h4 className="font-bold text-white text-sm">Digital Title & Registration</h4>
              <p className="text-xs text-slate-400 leading-relaxed">
                Seamless title transfer and digital ownership certificates stored securely in your garage.
              </p>
            </div>
          </div>
        </div>
      </section>

    </div>
  );
}
