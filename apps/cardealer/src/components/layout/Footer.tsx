import React from 'react';
import Image from 'next/image';
import { ShieldCheck, Truck, CheckCircle2, Globe2, CreditCard, Award } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white text-slate-600 text-sm mt-24">
      {/* Dealership Assurance Banner */}
      <div className="border-b border-slate-200 bg-slate-50 py-6 px-4">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-blue-50 border border-blue-200 text-blue-600 shadow-sm">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-slate-900 text-base">Certified Dealership Standards</span>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                  VERIFIED INVENTORY
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Every vehicle listed in our showroom includes full CarFax history, 150-point inspection certification, and digital title transfer.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 text-xs font-medium text-slate-700">
            <span className="flex items-center gap-1.5 bg-white px-3 py-1.5 rounded-xl border border-slate-200 shadow-sm">
              <Truck className="w-3.5 h-3.5 text-blue-600" />
              Nationwide Delivery
            </span>
            <span className="flex items-center gap-1.5 bg-white px-3 py-1.5 rounded-xl border border-slate-200 shadow-sm">
              <CreditCard className="w-3.5 h-3.5 text-emerald-600" />
              Upfront Pricing
            </span>
          </div>
        </div>
      </div>

      {/* Main Footer Links */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 md:grid-cols-4 gap-8">
        
        {/* Brand Bio */}
        <div className="space-y-4 md:col-span-1">
          <a href="/" className="inline-block py-1">
            <Image 
              src="/logo.png" 
              alt="cardealer.com" 
              width={220} 
              height={48} 
              className="h-10 sm:h-11 w-auto object-contain" 
              style={{ height: 'auto' }}
            />
          </a>
          <p className="text-xs text-slate-500 leading-relaxed">
            Premier automotive marketplace connecting drivers with verified manufacturer trims, certified dealer inventory, and transparent online buying.
          </p>
          <div className="flex items-center gap-2 text-xs text-emerald-700 font-mono">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>3,300+ Certified Vehicles Available</span>
          </div>
        </div>

        {/* Global Brands */}
        <div>
          <h4 className="text-slate-900 font-bold text-xs uppercase tracking-wider mb-3">Featured Brands</h4>
          <ul className="space-y-2 text-xs">
            <li><a href="/inventory?brand=BMW" className="hover:text-blue-600 transition-colors">BMW (Germany)</a></li>
            <li><a href="/inventory?brand=Tesla" className="hover:text-blue-600 transition-colors">Tesla (USA)</a></li>
            <li><a href="/inventory?brand=Ford" className="hover:text-blue-600 transition-colors">Ford (USA)</a></li>
            <li><a href="/inventory?brand=Toyota" className="hover:text-blue-600 transition-colors">Toyota (Japan)</a></li>
            <li><a href="/inventory?brand=Chevrolet" className="hover:text-blue-600 transition-colors">Chevrolet (USA)</a></li>
            <li><a href="/inventory?brand=Tata" className="hover:text-blue-600 transition-colors">Tata (India)</a></li>
          </ul>
        </div>

        {/* Categories */}
        <div>
          <h4 className="text-slate-900 font-bold text-xs uppercase tracking-wider mb-3">Shop by Category</h4>
          <ul className="space-y-1.5 text-xs">
            <li><a href="/inventory?category=suvs" className="hover:text-blue-600 transition-colors">SUVs & Crossovers</a></li>
            <li><a href="/inventory?category=sedans" className="hover:text-blue-600 transition-colors">Sedans</a></li>
            <li><a href="/inventory?category=sports" className="hover:text-blue-600 transition-colors">Sports & Coupes</a></li>
            <li><a href="/inventory?category=electric" className="hover:text-blue-600 transition-colors">Electric Vehicles</a></li>
            <li><a href="/inventory?category=eco-hybrid" className="hover:text-blue-600 transition-colors">Eco & Hybrid</a></li>
            <li><a href="/inventory?category=luxury" className="hover:text-blue-600 transition-colors">Luxury & Premium</a></li>
            <li><a href="/inventory?category=trucks" className="hover:text-blue-600 transition-colors">Pickup Trucks</a></li>
            <li><a href="/inventory?category=performance" className="hover:text-blue-600 transition-colors">High Performance</a></li>
          </ul>
        </div>

        {/* Customer Guarantees */}
        <div>
          <h4 className="text-slate-900 font-bold text-xs uppercase tracking-wider mb-3">Buyer Guarantees</h4>
          <ul className="space-y-2 text-xs">
            <li className="flex items-center gap-1.5"><Globe2 className="w-3.5 h-3.5 text-blue-600" /> Transparent Online Purchasing</li>
            <li className="flex items-center gap-1.5"><ShieldCheck className="w-3.5 h-3.5 text-emerald-600" /> 150-Point Certified Inspection</li>
            <li className="flex items-center gap-1.5"><Award className="w-3.5 h-3.5 text-amber-600" /> Digital Title & Ownership Vault</li>
            <li className="flex items-center gap-1.5"><Truck className="w-3.5 h-3.5 text-cyan-600" /> Direct Home Delivery</li>
          </ul>
        </div>

      </div>

      <div className="border-t border-slate-200 py-6 text-center text-xs text-slate-500 font-mono bg-slate-50">
        © {new Date().getFullYear()} cardealer.com. The modern online automotive dealership experience.
      </div>
    </footer>
  );
}
