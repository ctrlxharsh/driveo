import React, { useState } from 'react';
import { Sliders, Sparkles, DollarSign, Globe, Car, Zap, ShoppingCart, Key, ShieldCheck, Calendar, Check, PenTool, Gauge, Heart, Users } from 'lucide-react';
import { FormCardProps, DynamicFormField } from '../../types/a2ui';
import { BrandLogo } from '../common/BrandLogo';

interface FormCardComponentProps extends FormCardProps {
  onSubmitFilters?: (filters: any) => void;
}

const getOptionIcon = (opt: string, isBig: boolean = false) => {
  const o = opt.toLowerCase();
  const iconClass = isBig ? "w-6 h-6" : "w-3.5 h-3.5";

  if (o === 'bmw' || o === 'tesla' || o === 'ford' || o === 'toyota' || o === 'chevrolet' || o === 'tata') {
    return (
      <div className="w-5 h-5 rounded-md bg-white/90 p-0.5 flex items-center justify-center border border-slate-200/60 shrink-0">
        <BrandLogo brandName={opt} size="sm" />
      </div>
    );
  }

  if (o.includes('performance') || o.includes('technical') || o.includes('hp') || o.includes('track') || o.includes('beast') || o.includes('supercar')) {
    return <Gauge className={`${iconClass} text-amber-500 shrink-0`} />;
  }
  if (o.includes('lifestyle') || o.includes('practicality') || o.includes('comfort') || o.includes('luxury')) {
    return <Heart className={`${iconClass} text-rose-500 shrink-0`} />;
  }
  if (o.includes('electric') || o.includes('ev') || o.includes('powertrain') || o.includes('hybrid')) {
    return <Zap className={`${iconClass} text-indigo-500 shrink-0`} />;
  }
  if (o.includes('family') || o.includes('seating') || o.includes('seat')) {
    return <Users className={`${iconClass} text-blue-500 shrink-0`} />;
  }
  if (o.includes('commute') || o.includes('city') || o.includes('suv') || o.includes('sedan') || o.includes('hatchback') || o.includes('truck') || o.includes('category')) {
    return <Car className={`${iconClass} text-slate-600 shrink-0`} />;
  }
  if (o.includes('german') || o.includes('american') || o.includes('japanese') || o.includes('indian') || o.includes('country') || o.includes('origin')) {
    return <Globe className={`${iconClass} text-emerald-500 shrink-0`} />;
  }
  if (o.includes('awd') || o.includes('rwd') || o.includes('fwd') || o.includes('drivetrain') || o.includes('wheel')) {
    return <ShieldCheck className={`${iconClass} text-cyan-500 shrink-0`} />;
  }
  if (o.includes('immediate') || o.includes('week') || o.includes('month') || o.includes('timeline') || o.includes('date') || o.includes('year') || o.includes('202')) {
    return <Calendar className={`${iconClass} text-purple-500 shrink-0`} />;
  }
  if (o.includes('buy') || o.includes('purchase')) {
    return <ShoppingCart className={`${iconClass} text-emerald-500 shrink-0`} />;
  }
  if (o.includes('rent') || o.includes('rental') || o.includes('fleet')) {
    return <Key className={`${iconClass} text-amber-500 shrink-0`} />;
  }
  return <Sparkles className={`${iconClass} text-blue-500 shrink-0`} />;
};

export const FormCard: React.FC<FormCardComponentProps> = ({
  title = 'Interactive Preference Tuning',
  subtitle,
  fields,
  submitLabel = 'Save & Continue',
  brand = 'All Brands',
  budgetMaxUsd = 65000,
  dailyRateMaxUsd = 140,
  fuelType = 'Electric',
  bodyStyle = 'SUV',
  minSeating = 5,
  mode = 'BUY',
  onSubmitFilters,
}) => {
  // Initialize dynamic form state if fields are provided, else fallback to defaults
  const initialValues: Record<string, any> = {};
  if (fields && fields.length > 0) {
    fields.forEach((f) => {
      initialValues[f.name] = f.defaultValue ?? (f.options ? f.options[0] : f.type === 'range' ? (f.min ?? 0) : '');
    });
  } else {
    initialValues['brand'] = brand;
    initialValues['budget_max_usd'] = budgetMaxUsd;
    initialValues['daily_rate_max_usd'] = dailyRateMaxUsd;
    initialValues['fuel_type'] = fuelType;
    initialValues['body_style'] = bodyStyle;
    initialValues['min_seating'] = minSeating;
    initialValues['mode'] = mode;
  }

  const [formState, setFormState] = useState<Record<string, any>>(initialValues);
  const [customInputs, setCustomInputs] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);

  const updateField = (fieldName: string, value: any) => {
    setFormState((prev) => ({ ...prev, [fieldName]: value }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    onSubmitFilters?.(formState);
    setTimeout(() => setSubmitted(false), 800);
  };

  // Default fallback field set matching FilterFormWidget
  const effectiveFields: DynamicFormField[] = fields && fields.length > 0
    ? fields
    : [
        {
          name: 'mode',
          label: 'Acquisition Mode',
          type: 'mode_toggle',
          options: ['BUY', 'RENT'],
          defaultValue: mode,
        },
        {
          name: 'brand',
          label: 'Manufacturer / Brand',
          type: 'pills',
          options: ['All Brands', 'BMW', 'Tesla', 'Ford', 'Toyota', 'Chevrolet', 'Tata'],
          defaultValue: brand,
        },
        {
          name: formState['mode'] === 'RENT' ? 'daily_rate_max_usd' : 'budget_max_usd',
          label: formState['mode'] === 'RENT' ? 'Max Daily Rental Rate' : 'Max Purchase Budget',
          type: 'range',
          min: formState['mode'] === 'RENT' ? 40 : 20000,
          max: formState['mode'] === 'RENT' ? 400 : 150000,
          step: formState['mode'] === 'RENT' ? 10 : 2500,
          defaultValue: formState['mode'] === 'RENT' ? dailyRateMaxUsd : budgetMaxUsd,
        },
        {
          name: 'fuel_type',
          label: 'Powertrain & Fuel Efficiency',
          type: 'pills',
          options: ['Electric', 'Hybrid', 'Plug-in Hybrid', 'Gasoline', 'Diesel'],
          defaultValue: fuelType,
        },
        {
          name: 'body_style',
          label: 'Body Category',
          type: 'pills',
          options: ['SUV', 'Sedan', 'Hatchback', 'Pickup Truck'],
          defaultValue: bodyStyle,
        },
        {
          name: 'min_seating',
          label: 'Minimum Seating',
          type: 'pills',
          options: ['2', '4', '5', '7'],
          defaultValue: String(minSeating),
        },
      ];

  return (
    <div className="my-3 rounded-2xl border border-blue-200 bg-white p-5 sm:p-6 shadow-card w-full max-w-xl animate-fade-in text-slate-900">
      {/* Header Banner matching FilterFormWidget */}
      <div className="flex items-center justify-between gap-3 mb-3 pb-3 border-b border-slate-100">
        <img
          src="/dealership-logo.png"
          alt="cardealer.com"
          className="h-8 w-auto object-contain"
        />

        <div className="flex items-center space-x-1 px-2.5 py-1 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-[10px] font-bold shrink-0">
          <Sparkles className="w-3 h-3 text-blue-600" />
          <span>Dealership MCP Application</span>
        </div>
      </div>

      {/* Prefill Notice Banner */}
      <div className="mb-4 p-2.5 rounded-xl bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200/80 flex items-center justify-between text-xs text-blue-900">
        <div className="flex items-center space-x-2">
          <Sparkles className="w-4 h-4 text-blue-600 shrink-0 animate-pulse" />
          <span className="font-medium">
            Filters pre-filled from your chat preferences. <span className="font-semibold text-blue-700">Feel free to edit any field!</span>
          </span>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4 text-xs">
        {effectiveFields.map((field) => {
          const val = formState[field.name] ?? field.defaultValue ?? '';

          if (field.type === 'mode_toggle') {
            return (
              <div key={field.name}>
                <label className="block text-slate-600 font-semibold mb-1.5 flex items-center space-x-1">
                  <DollarSign className="w-3.5 h-3.5 text-blue-600" />
                  <span>{field.label}</span>
                </label>
                <div className="flex bg-slate-100 p-1 rounded-xl gap-1 border border-slate-200">
                  <button
                    type="button"
                    onClick={() => updateField(field.name, 'BUY')}
                    className={`flex-1 py-2 px-3 rounded-lg font-bold text-xs transition flex items-center justify-center space-x-2 cursor-pointer ${
                      val === 'BUY' || val === 'PURCHASE'
                        ? 'bg-blue-600 text-white shadow-sm'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
                    }`}
                  >
                    <span>🏷️ Outright Purchase</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => updateField(field.name, 'RENT')}
                    className={`flex-1 py-2 px-3 rounded-lg font-bold text-xs transition flex items-center justify-center space-x-2 cursor-pointer ${
                      val === 'RENT' || val === 'RENTAL'
                        ? 'bg-emerald-600 text-white shadow-sm'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
                    }`}
                  >
                    <span>🔑 Daily Rental</span>
                  </button>
                </div>
              </div>
            );
          }

          if (field.type === 'pills') {
            const isCardLayout = field.name === 'buyer_profile' || (field.options && field.options.some((o) => o.length > 22));

            return (
              <div key={field.name}>
                <label className="block text-slate-600 font-semibold mb-1.5 flex items-center space-x-1">
                  <Globe className="w-3.5 h-3.5 text-emerald-600" />
                  <span>{field.label}</span>
                </label>

                {isCardLayout ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 my-1">
                    {(field.options || []).map((opt) => {
                      const isSelected = String(val).toLowerCase() === String(opt).toLowerCase();
                      const isTech = opt.toLowerCase().includes('technical') || opt.toLowerCase().includes('performance');

                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => updateField(field.name, opt)}
                          className={`p-4 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between relative overflow-hidden group ${
                            isSelected
                              ? 'border-blue-600 bg-gradient-to-br from-blue-50/90 via-indigo-50/40 to-white ring-2 ring-blue-500/30 shadow-md'
                              : 'border-slate-200 bg-slate-50/60 hover:bg-white hover:border-blue-300 hover:shadow-xs'
                          }`}
                        >
                          <div className="flex items-center justify-between w-full mb-3">
                            <div
                              className={`p-3 rounded-2xl ${
                                isTech
                                  ? 'bg-amber-500/10 text-amber-600 border border-amber-500/20'
                                  : 'bg-rose-500/10 text-rose-600 border border-rose-500/20'
                              }`}
                            >
                              {getOptionIcon(opt, true)}
                            </div>

                            {isSelected && (
                              <div className="w-6 h-6 rounded-full bg-blue-600 text-white flex items-center justify-center shadow-xs">
                                <Check className="w-3.5 h-3.5 stroke-[3]" />
                              </div>
                            )}
                          </div>

                          <div>
                            <h5 className="text-sm font-bold text-slate-900 font-display mb-1">
                              {opt}
                            </h5>
                            <p className="text-[11px] text-slate-500 leading-relaxed">
                              {isTech
                                ? 'Engineering focus: Horsepower (HP), torque (Nm), 0–60 mph acceleration, AWD/RWD drivetrain & battery capacity (kWh).'
                                : 'Lifestyle focus: Country of origin, seating capacity, family space, comfort & fuel efficiency (MPG).'}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {(field.options || []).map((opt) => {
                      const isSelected = String(val).toLowerCase() === String(opt).toLowerCase();
                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => updateField(field.name, opt)}
                          className={`px-3 py-2 rounded-xl font-bold border transition text-xs flex items-center space-x-2 cursor-pointer ${
                            isSelected
                              ? 'bg-blue-600 text-white border-blue-600 shadow-md shadow-blue-500/20'
                              : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100 hover:border-slate-300'
                          }`}
                        >
                          {getOptionIcon(opt, false)}
                          <span>{opt}</span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* Custom input box */}
                <div className="mt-2.5 flex items-center gap-2">
                  <div className="p-2 rounded-lg bg-slate-100 text-slate-500 shrink-0">
                    <PenTool className="w-3.5 h-3.5" />
                  </div>
                  <input
                    type="text"
                    placeholder={`Or type your own custom preference for ${field.label.toLowerCase()}...`}
                    value={customInputs[field.name] || ''}
                    onChange={(e) => {
                      const txt = e.target.value;
                      setCustomInputs((prev) => ({ ...prev, [field.name]: txt }));
                      if (txt.trim()) {
                        updateField(field.name, txt);
                      }
                    }}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-medium text-slate-800 placeholder-slate-400 focus:bg-white focus:border-blue-600 focus:outline-none transition-all shadow-xs"
                  />
                </div>
              </div>
            );
          }

          if (field.type === 'range') {
            const minV = field.min ?? 0;
            const maxV = field.max ?? 100000;
            const stepV = field.step ?? 1000;
            const numVal = Number(val) || minV;

            return (
              <div key={field.name}>
                <div className="flex justify-between items-center mb-1.5">
                  <span className="font-semibold text-slate-700">{field.label}</span>
                  <span className="font-mono font-bold text-blue-600 text-sm">
                    {field.name.includes('daily') ? `$${numVal}/day` : `$${numVal.toLocaleString()}`}
                  </span>
                </div>
                <input
                  type="range"
                  min={minV}
                  max={maxV}
                  step={stepV}
                  value={numVal}
                  onChange={(e) => updateField(field.name, Number(e.target.value))}
                  className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
                />
                <div className="flex justify-between text-[10px] text-slate-400 font-mono mt-1">
                  <span>${minV.toLocaleString()}</span>
                  <span>${maxV.toLocaleString()}</span>
                </div>
              </div>
            );
          }

          if (field.type === 'select') {
            return (
              <div key={field.name}>
                <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                  {field.label}
                </label>
                <select
                  value={val}
                  onChange={(e) => updateField(field.name, e.target.value)}
                  className="w-full p-2.5 rounded-lg border border-slate-200 bg-white text-xs text-slate-800 font-medium focus:border-blue-600 focus:outline-none"
                >
                  {(field.options || []).map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
            );
          }

          if (field.type === 'text') {
            return (
              <div key={field.name}>
                <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                  {field.label}
                </label>
                <input
                  type="text"
                  value={val}
                  placeholder={field.placeholder || ''}
                  onChange={(e) => updateField(field.name, e.target.value)}
                  className="w-full p-2.5 rounded-lg border border-slate-200 bg-white text-xs text-slate-800 font-medium focus:border-blue-600 focus:outline-none"
                />
              </div>
            );
          }

          return null;
        })}

        <button
          type="submit"
          className="w-full py-3 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold text-xs shadow-md shadow-blue-500/20 flex items-center justify-center gap-2 cursor-pointer transition-all mt-3"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>{submitted ? 'Updating Preferences...' : submitLabel}</span>
        </button>
      </form>
    </div>
  );
};
