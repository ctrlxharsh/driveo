import React, { useState, useEffect } from 'react';
import { Sliders, Sparkles, DollarSign, Gauge, Globe, Car, Zap, Check, Search, Users, ShieldCheck, ChevronDown, ChevronUp, Cpu, Flame, Weight, Package, Truck } from 'lucide-react';
import { BrandLogo } from './common/BrandLogo';

export interface FilterFormWidgetProps {
  initialTransactionType?: 'BUY' | 'RENT';
  initialMinPrice?: number;
  initialMaxPrice?: number;
  initialBodyStyle?: string;
  initialFuelType?: string;
  initialBrand?: string;
  initialSeating?: string | number;
  initialMinHp?: number;
  initialMinTorque?: number;
  initialDrivetrain?: string;
  initialMinCargo?: number;
  initialMinTowing?: number;
  initialMaxZeroToSixty?: number;
  initialHasAppleCarplay?: boolean;
  initialHasSunroof?: boolean;
  initialHasHeatedSeats?: boolean;
  initialHas360Camera?: boolean;
  initialShowTech?: boolean;
  isPrefilledByAgent?: boolean;
  onSubmitFilters: (filters: any) => void;
}

export const FilterFormWidget: React.FC<FilterFormWidgetProps> = ({
  initialTransactionType = 'BUY',
  initialMinPrice,
  initialMaxPrice,
  initialBodyStyle = 'All',
  initialFuelType = 'All',
  initialBrand = 'All',
  initialSeating = 'All',
  initialMinHp = 0,
  initialMinTorque = 0,
  initialDrivetrain = 'All',
  initialMinCargo = 0,
  initialMinTowing = 0,
  initialMaxZeroToSixty = 10,
  initialHasAppleCarplay = false,
  initialHasSunroof = false,
  initialHasHeatedSeats = false,
  initialHas360Camera = false,
  initialShowTech = false,
  isPrefilledByAgent = true,
  onSubmitFilters
}) => {
  // Mode state
  const [transactionType, setTransactionType] = useState<'BUY' | 'RENT'>(initialTransactionType);

  // Consumer state with dynamic defaults based on transactionType
  const defaultMin = transactionType === 'RENT' ? 20 : 15000;
  const defaultMax = transactionType === 'RENT' ? 180 : 85000;

  const [minPrice, setMinPrice] = useState<number>(initialMinPrice ?? defaultMin);
  const [maxPrice, setMaxPrice] = useState<number>(initialMaxPrice ?? defaultMax);
  const [bodyStyle, setBodyStyle] = useState<string>(initialBodyStyle);
  const [fuelType, setFuelType] = useState<string>(initialFuelType);
  const [brand, setBrand] = useState<string>(initialBrand);
  const [seating, setSeating] = useState<string>(String(initialSeating));
  const [hasCarPlay, setHasCarPlay] = useState<boolean>(initialHasAppleCarplay);
  const [hasSunroof, setHasSunroof] = useState<boolean>(initialHasSunroof);
  const [hasHeatedSeats, setHasHeatedSeats] = useState<boolean>(initialHasHeatedSeats);
  const [has360Cam, setHas360Cam] = useState<boolean>(initialHas360Camera);

  // Technical State (Collapsible)
  const [showTechSpecs, setShowTechSpecs] = useState<boolean>(initialShowTech || initialMinHp > 0 || initialMinTorque > 0);
  const [minHp, setMinHp] = useState<number>(initialMinHp);
  const [minTorque, setMinTorque] = useState<number>(initialMinTorque);
  const [drivetrain, setDrivetrain] = useState<string>(initialDrivetrain);
  const [maxZeroToSixty, setMaxZeroToSixty] = useState<number>(initialMaxZeroToSixty);
  const [minCargo, setMinCargo] = useState<number>(initialMinCargo);
  const [minTowing, setMinTowing] = useState<number>(initialMinTowing);

  const [isSubmitting, setIsSubmitting] = useState(false);

  // Switch modes and adjust slider boundaries
  const handleModeChange = (newMode: 'BUY' | 'RENT') => {
    if (newMode === transactionType) return;
    setTransactionType(newMode);
    if (newMode === 'RENT') {
      if (maxPrice > 1000) {
        setMinPrice(20);
        setMaxPrice(180);
      }
    } else {
      if (maxPrice <= 1000) {
        setMinPrice(15000);
        setMaxPrice(85000);
      }
    }
  };

  // Sync state if props change
  useEffect(() => {
    if (initialTransactionType) setTransactionType(initialTransactionType);
    if (initialMinPrice !== undefined) setMinPrice(initialMinPrice);
    if (initialMaxPrice !== undefined) setMaxPrice(initialMaxPrice);
    if (initialBodyStyle) setBodyStyle(initialBodyStyle);
    if (initialFuelType) setFuelType(initialFuelType);
    if (initialBrand) setBrand(initialBrand);
    if (initialSeating) setSeating(String(initialSeating));
    if (initialShowTech) setShowTechSpecs(true);
  }, [initialTransactionType, initialMinPrice, initialMaxPrice, initialBodyStyle, initialFuelType, initialBrand, initialSeating, initialShowTech]);

  const [hasBeenSubmitted, setHasBeenSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (hasBeenSubmitted) return;
    setHasBeenSubmitted(true);
    setIsSubmitting(true);

    const filterPayload: any = {
      transaction_type: transactionType,
      min_price: minPrice,
      max_price: maxPrice,
      body_style: bodyStyle,
      fuel_type: fuelType,
      brand: brand,
      seating_capacity: seating === 'All' ? undefined : seating
    };

    if (hasCarPlay) filterPayload.has_apple_carplay = 1;
    if (hasSunroof) filterPayload.has_sunroof = 1;
    if (hasHeatedSeats) filterPayload.has_heated_seats = 1;
    if (has360Cam) filterPayload.has_360_camera = 1;

    // Technical options if set or expanded
    if (minHp > 0) filterPayload.min_horsepower = minHp;
    if (minTorque > 0) filterPayload.min_torque = minTorque;
    if (drivetrain !== 'All') filterPayload.drivetrain = drivetrain;
    if (maxZeroToSixty < 10) filterPayload.max_zero_to_sixty = maxZeroToSixty;
    if (minCargo > 0) filterPayload.min_cargo_capacity = minCargo;
    if (minTowing > 0) filterPayload.min_towing_capacity = minTowing;

    onSubmitFilters(filterPayload);
    setTimeout(() => setIsSubmitting(false), 500);
  };

  const brands = [
    { name: 'All', label: 'All Brands' },
    { name: 'BMW', label: 'BMW' },
    { name: 'Tesla', label: 'Tesla' },
    { name: 'Ford', label: 'Ford' },
    { name: 'Toyota', label: 'Toyota' },
    { name: 'Chevrolet', label: 'Chevrolet' },
    { name: 'Tata', label: 'Tata' }
  ];

  const bodyStyles = ['All', 'SUV', 'Sedan', 'Coupe', 'Hatchback'];
  const fuelTypes = ['All', 'Electric', 'Hybrid', 'Gasoline'];
  const seatingOptions = [
    { value: 'All', label: 'Any Capacity' },
    { value: '2', label: '2 Seats (Sport)' },
    { value: '5', label: '5+ Seats (Standard)' }
  ];
  const drivetrainOptions = ['All', 'AWD', 'RWD', 'FWD'];

  return (
    <div className="my-3 rounded-2xl border border-blue-200 bg-white p-5 sm:p-6 shadow-card w-full max-w-full animate-fade-in text-slate-900">
      
      {/* Header Banner */}
      <div className="flex items-center justify-between gap-3 mb-3 pb-3 border-b border-slate-100">
        <img
          src="/dealership-logo.png"
          alt="cardealer.com"
          className="h-8 w-auto object-contain"
        />

        <div className="flex items-center space-x-1 px-2.5 py-1 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-[10px] font-bold">
          <Sparkles className="w-3 h-3 text-blue-600" />
          <span>Dealership MCP Application</span>
        </div>
      </div>

      {/* Prefill Notice Banner */}
      {isPrefilledByAgent && (
        <div className="mb-4 p-2.5 rounded-xl bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200/80 flex items-center justify-between text-xs text-blue-900">
          <div className="flex items-center space-x-2">
            <Sparkles className="w-4 h-4 text-blue-600 shrink-0 animate-pulse" />
            <span className="font-medium">
              Filters pre-filled from your chat preferences. <span className="font-semibold text-blue-700">Feel free to edit any field!</span>
            </span>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4 text-xs">
        
        {/* Transaction Mode Switcher (Buy vs Rent) */}
        <div>
          <label className="block text-slate-600 font-semibold mb-1.5 flex items-center space-x-1">
            <DollarSign className="w-3.5 h-3.5 text-blue-600" />
            <span>Transaction Type</span>
          </label>
          <div className="flex bg-slate-100 p-1 rounded-xl gap-1 border border-slate-200">
            <button
              type="button"
              onClick={() => handleModeChange('BUY')}
              className={`flex-1 py-2 px-3 rounded-lg font-bold text-xs transition flex items-center justify-center space-x-2 btn-tactile ${
                transactionType === 'BUY'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
              }`}
            >
              <span>🏷️ Outright Purchase</span>
            </button>
            <button
              type="button"
              onClick={() => handleModeChange('RENT')}
              className={`flex-1 py-2 px-3 rounded-lg font-bold text-xs transition flex items-center justify-center space-x-2 btn-tactile ${
                transactionType === 'RENT'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
              }`}
            >
              <span>🔑 Daily Rental</span>
            </button>
          </div>
        </div>

        {/* Manufacturer Brand Pills */}
        <div>
          <label className="block text-slate-600 font-semibold mb-1.5 flex items-center space-x-1">
            <Globe className="w-3.5 h-3.5 text-emerald-600" />
            <span>Select Manufacturer</span>
          </label>
          <div className="flex flex-wrap gap-2">
            {brands.map((b) => {
              const isSelected = brand === b.name;
              return (
                <button
                  key={b.name}
                  type="button"
                  onClick={() => setBrand(b.name)}
                  className={`px-3 py-2 rounded-xl font-bold border transition text-xs flex items-center space-x-2 btn-tactile ${
                    isSelected
                      ? 'bg-blue-600 text-white border-blue-600 shadow-md shadow-blue-500/20'
                      : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100 hover:border-slate-300'
                  }`}
                >
                  {b.name !== 'All' ? (
                    <div className="w-5 h-5 rounded-md bg-white/90 p-0.5 flex items-center justify-center border border-slate-200/60 shrink-0">
                      <BrandLogo brandName={b.name} size="sm" />
                    </div>
                  ) : (
                    <Car className="w-4 h-4 text-blue-500" />
                  )}
                  <span>{b.label}</span>
                  {isSelected && <Check className="w-3.5 h-3.5 text-white" />}
                </button>
              );
            })}
          </div>
        </div>

        {/* Combined Dual-Handle Budget Slider */}
        <div>
          <div className="flex justify-between items-center mb-1.5 font-semibold text-slate-700">
            <span className="flex items-center space-x-1">
              <DollarSign className="w-3.5 h-3.5 text-emerald-600" />
              <span>{transactionType === 'RENT' ? 'Target Rental Rate ($ USD / day)' : 'Target Price Range ($ USD)'}</span>
            </span>
            <span className="font-bold text-emerald-600 text-sm font-['Outfit']">
              {transactionType === 'RENT'
                ? `$${minPrice}/day – $${maxPrice}/day`
                : `$${minPrice.toLocaleString()} – $${maxPrice.toLocaleString()}`}
            </span>
          </div>

          {(() => {
            const maxLimit = transactionType === 'RENT' ? 300 : 200000;
            const stepVal = transactionType === 'RENT' ? 5 : 5000;
            return (
              <>
                <div className="relative w-full h-7 flex items-center">
                  {/* Background Track */}
                  <div className="h-2 w-full bg-slate-100 rounded-lg absolute"></div>

                  {/* Active Highlight Range */}
                  <div
                    className="h-2 bg-gradient-to-r from-blue-500 to-emerald-500 rounded-lg absolute"
                    style={{
                      left: `${(minPrice / maxLimit) * 100}%`,
                      width: `${((maxPrice - minPrice) / maxLimit) * 100}%`
                    }}
                  ></div>

                  {/* Min Price Slider Handle */}
                  <input
                    type="range"
                    min="0"
                    max={maxLimit}
                    step={stepVal}
                    value={minPrice}
                    onChange={(e) => {
                      const val = Math.min(Number(e.target.value), maxPrice - stepVal);
                      setMinPrice(val);
                    }}
                    className="absolute w-full appearance-none bg-transparent pointer-events-none z-20 focus:outline-none [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:w-5 [&::-webkit-slider-thumb]:h-5 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-blue-600 [&::-webkit-slider-thumb]:shadow-md [&::-webkit-slider-thumb]:cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:w-5 [&::-moz-range-thumb]:h-5 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:bg-white [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-blue-600 [&::-moz-range-thumb]:shadow-md [&::-moz-range-thumb]:cursor-pointer"
                  />

                  {/* Max Price Slider Handle */}
                  <input
                    type="range"
                    min="0"
                    max={maxLimit}
                    step={stepVal}
                    value={maxPrice}
                    onChange={(e) => {
                      const val = Math.max(Number(e.target.value), minPrice + stepVal);
                      setMaxPrice(val);
                    }}
                    className="absolute w-full appearance-none bg-transparent pointer-events-none z-30 focus:outline-none [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:w-5 [&::-webkit-slider-thumb]:h-5 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-emerald-600 [&::-webkit-slider-thumb]:shadow-md [&::-webkit-slider-thumb]:cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:w-5 [&::-moz-range-thumb]:h-5 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:bg-white [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-emerald-600 [&::-moz-range-thumb]:shadow-md [&::-moz-range-thumb]:cursor-pointer"
                  />
                </div>

                <div className="flex justify-between text-[10px] text-slate-400 font-medium px-0.5">
                  {transactionType === 'RENT' ? (
                    <>
                      <span>$0/day</span>
                      <span>$75/day</span>
                      <span>$150/day</span>
                      <span>$225/day</span>
                      <span>$300/day</span>
                    </>
                  ) : (
                    <>
                      <span>$0</span>
                      <span>$50k</span>
                      <span>$100k</span>
                      <span>$150k</span>
                      <span>$200k</span>
                    </>
                  )}
                </div>
              </>
            );
          })()}
        </div>

        {/* Body Category Pills */}
        <div>
          <label className="block text-slate-600 font-semibold mb-1.5 flex items-center space-x-1">
            <Car className="w-3.5 h-3.5 text-blue-600" />
            <span>Body Category</span>
          </label>
          <div className="flex flex-wrap gap-1.5">
            {bodyStyles.map((style) => (
              <button
                key={style}
                type="button"
                onClick={() => setBodyStyle(style)}
                className={`px-3 py-1.5 rounded-xl font-semibold border transition text-xs flex items-center space-x-1 btn-tactile ${
                  bodyStyle === style
                    ? 'bg-blue-600 text-white border-blue-600 shadow-sm shadow-blue-500/20'
                    : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <span>{style}</span>
                {bodyStyle === style && <Check className="w-3 h-3 text-white" />}
              </button>
            ))}
          </div>
        </div>

        {/* Powertrain & Fuel Pills */}
        <div>
          <label className="block text-slate-600 font-semibold mb-1.5 flex items-center space-x-1">
            <Zap className="w-3.5 h-3.5 text-cyan-600" />
            <span>Powertrain & Fuel Type</span>
          </label>
          <div className="flex flex-wrap gap-1.5">
            {fuelTypes.map((fuel) => (
              <button
                key={fuel}
                type="button"
                onClick={() => setFuelType(fuel)}
                className={`px-3 py-1.5 rounded-xl font-semibold border transition text-xs flex items-center space-x-1 btn-tactile ${
                  fuelType === fuel
                    ? 'bg-blue-600 text-white border-blue-600 shadow-sm shadow-blue-500/20'
                    : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <span>{fuel}</span>
                {fuelType === fuel && <Check className="w-3 h-3 text-white" />}
              </button>
            ))}
          </div>
        </div>

        {/* Seating Capacity Selector */}
        <div>
          <label className="block text-slate-600 font-semibold mb-1.5 flex items-center space-x-1">
            <Users className="w-3.5 h-3.5 text-indigo-600" />
            <span>Seating Capacity</span>
          </label>
          <div className="grid grid-cols-3 gap-1.5">
            {seatingOptions.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setSeating(opt.value)}
                className={`px-2.5 py-1.5 rounded-xl font-medium border text-center transition text-xs btn-tactile ${
                  seating === opt.value
                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm shadow-indigo-500/20 font-semibold'
                    : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Comfort & Safety Features Chips */}
        <div>
          <label className="block text-slate-600 font-semibold mb-1.5 flex items-center space-x-1">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            <span>Key Desired Features</span>
          </label>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setHasCarPlay(!hasCarPlay)}
              className={`px-3 py-1.5 rounded-xl font-semibold border transition text-xs flex items-center space-x-1 btn-tactile ${
                hasCarPlay
                  ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                  : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
              }`}
            >
              <span>Apple CarPlay</span>
              {hasCarPlay && <Check className="w-3 h-3" />}
            </button>

            <button
              type="button"
              onClick={() => setHasSunroof(!hasSunroof)}
              className={`px-3 py-1.5 rounded-xl font-semibold border transition text-xs flex items-center space-x-1 btn-tactile ${
                hasSunroof
                  ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                  : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
              }`}
            >
              <span>Sunroof / Moonroof</span>
              {hasSunroof && <Check className="w-3 h-3" />}
            </button>

            <button
              type="button"
              onClick={() => setHasHeatedSeats(!hasHeatedSeats)}
              className={`px-3 py-1.5 rounded-xl font-semibold border transition text-xs flex items-center space-x-1 btn-tactile ${
                hasHeatedSeats
                  ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                  : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
              }`}
            >
              <span>Heated Seats</span>
              {hasHeatedSeats && <Check className="w-3 h-3" />}
            </button>

            <button
              type="button"
              onClick={() => setHas360Cam(!has360Cam)}
              className={`px-3 py-1.5 rounded-xl font-semibold border transition text-xs flex items-center space-x-1 btn-tactile ${
                has360Cam
                  ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                  : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
              }`}
            >
              <span>360° Camera</span>
              {has360Cam && <Check className="w-3 h-3" />}
            </button>
          </div>
        </div>

        {/* Collapsible Technical Specs Section */}
        <div className="pt-2 border-t border-slate-100">
          <button
            type="button"
            onClick={() => setShowTechSpecs(!showTechSpecs)}
            className="w-full py-2 px-3 rounded-xl bg-slate-100/90 hover:bg-slate-200/80 border border-slate-200 text-slate-700 font-bold text-xs flex items-center justify-between transition"
          >
            <span className="flex items-center space-x-2">
              <Cpu className="w-4 h-4 text-purple-600" />
              <span>⚙️ Advanced Technical & Engineering Filters</span>
            </span>
            <div className="flex items-center space-x-1 text-slate-500">
              <span className="text-[10px] font-normal">{showTechSpecs ? 'Hide' : 'Expand'}</span>
              {showTechSpecs ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </div>
          </button>

          {showTechSpecs && (
            <div className="mt-3 p-3.5 rounded-xl bg-purple-50/50 border border-purple-100 space-y-3 animate-fade-in text-xs">
              <p className="text-[11px] text-purple-800 font-medium">
                Engine & engineering parameters for technical buyers & vehicle spec analysis:
              </p>

              {/* 0-60 mph acceleration */}
              <div>
                <div className="flex justify-between items-center mb-1 font-semibold text-slate-700">
                  <span className="flex items-center space-x-1">
                    <Flame className="w-3.5 h-3.5 text-amber-600" />
                    <span>Max 0-60 MPH Acceleration</span>
                  </span>
                  <span className="font-bold text-slate-900 font-['Outfit']">{maxZeroToSixty < 10 ? `≤ ${maxZeroToSixty}s` : 'Any Speed'}</span>
                </div>
                <input
                  type="range"
                  min="3.0"
                  max="10.0"
                  step="0.5"
                  value={maxZeroToSixty}
                  onChange={(e) => setMaxZeroToSixty(Number(e.target.value))}
                  className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-purple-600"
                />
              </div>

              {/* Horsepower HP */}
              <div>
                <div className="flex justify-between items-center mb-1 font-semibold text-slate-700">
                  <span className="flex items-center space-x-1">
                    <Gauge className="w-3.5 h-3.5 text-purple-600" />
                    <span>Minimum Power (Horsepower HP)</span>
                  </span>
                  <span className="font-bold text-slate-900 font-['Outfit']">{minHp > 0 ? `≥ ${minHp} HP` : 'Any'}</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="700"
                  step="25"
                  value={minHp}
                  onChange={(e) => setMinHp(Number(e.target.value))}
                  className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-purple-600"
                />
              </div>

              {/* Torque Nm */}
              <div>
                <div className="flex justify-between items-center mb-1 font-semibold text-slate-700">
                  <span className="flex items-center space-x-1">
                    <Weight className="w-3.5 h-3.5 text-indigo-600" />
                    <span>Minimum Torque (Nm)</span>
                  </span>
                  <span className="font-bold text-slate-900 font-['Outfit']">{minTorque > 0 ? `≥ ${minTorque} Nm` : 'Any'}</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="800"
                  step="50"
                  value={minTorque}
                  onChange={(e) => setMinTorque(Number(e.target.value))}
                  className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-purple-600"
                />
              </div>

              {/* Drivetrain & Towing */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Drivetrain</label>
                  <select
                    value={drivetrain}
                    onChange={(e) => setDrivetrain(e.target.value)}
                    className="w-full p-2 bg-white border border-slate-200 rounded-lg font-medium text-xs focus:outline-none"
                  >
                    {drivetrainOptions.map((d) => (
                      <option key={d} value={d}>{d === 'All' ? 'Any Drivetrain' : d}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1 flex items-center space-x-1">
                    <Truck className="w-3.5 h-3.5 text-slate-600" />
                    <span>Min Towing (lbs)</span>
                  </label>
                  <input
                    type="number"
                    placeholder="e.g. 3500"
                    value={minTowing || ''}
                    onChange={(e) => setMinTowing(Number(e.target.value))}
                    className="w-full p-2 bg-white border border-slate-200 rounded-lg text-xs focus:outline-none"
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        <button
          type="submit"
          disabled={isSubmitting || hasBeenSubmitted}
          className={`w-full mt-3 py-3 rounded-xl font-bold text-xs flex items-center justify-center space-x-2 transition ${
            hasBeenSubmitted
              ? 'bg-slate-300 text-slate-600 border border-slate-300 shadow-none cursor-not-allowed'
              : 'bg-gradient-to-r from-blue-600 to-indigo-700 hover:from-blue-700 hover:to-indigo-800 text-white shadow-md shadow-blue-500/20 btn-tactile cursor-pointer'
          }`}
        >
          {hasBeenSubmitted ? (
            <>
              <Check className="w-4 h-4 text-emerald-700" />
              <span>✓ Filters Applied</span>
            </>
          ) : (
            <>
              <Search className="w-4 h-4" />
              <span>{isSubmitting ? 'Querying Dealership Database...' : 'Apply Filters & Search Cars'}</span>
            </>
          )}
        </button>

      </form>
    </div>
  );
};
