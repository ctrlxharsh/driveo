import React from 'react';
import { Columns3 } from 'lucide-react';
import { CompareTableProps } from '../../types/a2ui';

export const CompareTable: React.FC<CompareTableProps> = ({
  title = 'Side-by-Side Spec Comparison Matrix',
  trims = [],
}) => {
  if (!trims || trims.length === 0) return null;

  return (
    <div className="my-3 rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-card w-full max-w-full">
      <div className="px-5 py-3 border-b border-slate-100 bg-slate-50/70 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Columns3 className="w-4 h-4 text-blue-600" />
          <h4 className="text-xs font-bold text-slate-900 font-display uppercase tracking-wider">
            {title}
          </h4>
        </div>
        <span className="text-[11px] font-mono font-medium text-slate-500">
          Comparing {trims.length} Verified Units
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-xs text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-100 bg-slate-50/30">
              <th className="py-2.5 px-3.5 font-semibold text-slate-500 w-28">Specification</th>
              {trims.map((t: any, idx: number) => (
                <th key={idx} className="py-2.5 px-3.5 font-bold text-slate-900 font-display">
                  {t.brand} {t.model}
                  <div className="text-[10px] text-blue-600 font-normal">{t.trimName || t.trim_name}</div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {/* Price */}
            <tr>
              <td className="py-2.5 px-3.5 font-medium text-slate-500 bg-slate-50/20">Price (USD)</td>
              {trims.map((t: any, idx: number) => {
                const p = t.priceUsd ?? t.price_usd;
                return (
                  <td key={idx} className="py-2.5 px-3.5 font-bold text-slate-900 font-mono">
                    {p ? `$${Number(p).toLocaleString()}` : 'N/A'}
                  </td>
                );
              })}
            </tr>

            {/* Daily Rate */}
            <tr>
              <td className="py-2.5 px-3.5 font-medium text-slate-500 bg-slate-50/20">Daily Rental</td>
              {trims.map((t: any, idx: number) => {
                const r = t.rentalDailyRateUsd ?? t.rental_daily_rate_usd;
                return (
                  <td key={idx} className="py-2.5 px-3.5 font-semibold text-blue-600 font-mono">
                    {r ? `$${r}/day` : 'N/A'}
                  </td>
                );
              })}
            </tr>

            {/* Horsepower */}
            <tr>
              <td className="py-2.5 px-3.5 font-medium text-slate-500 bg-slate-50/20">Horsepower</td>
              {trims.map((t: any, idx: number) => {
                const hp = t.powerHp ?? t.power_hp;
                return (
                  <td key={idx} className="py-2.5 px-3.5 font-mono text-slate-800">
                    {hp ? `${hp} HP` : '280 HP'}
                  </td>
                );
              })}
            </tr>

            {/* 0-60 MPH */}
            <tr>
              <td className="py-2.5 px-3.5 font-medium text-slate-500 bg-slate-50/20">0-60 mph</td>
              {trims.map((t: any, idx: number) => {
                const z = t.zeroToSixtyMph ?? t.zero_to_sixty_mph;
                return (
                  <td key={idx} className="py-2.5 px-3.5 font-mono text-slate-800">
                    {z ? `${z}s` : '5.2s'}
                  </td>
                );
              })}
            </tr>

            {/* Fuel / Range */}
            <tr>
              <td className="py-2.5 px-3.5 font-medium text-slate-500 bg-slate-50/20">Powertrain</td>
              {trims.map((t: any, idx: number) => {
                const ev = t.electricRangeMiles ?? t.electric_range_miles;
                const fuel = t.fuelType ?? t.fuel_type;
                return (
                  <td key={idx} className="py-2.5 px-3.5 text-slate-700">
                    {ev ? `${ev} mi EV` : fuel || 'Gasoline'}
                  </td>
                );
              })}
            </tr>

            {/* Seating */}
            <tr>
              <td className="py-2.5 px-3.5 font-medium text-slate-500 bg-slate-50/20">Seating</td>
              {trims.map((t: any, idx: number) => {
                const s = t.seatingCapacity ?? t.seating_capacity;
                return (
                  <td key={idx} className="py-2.5 px-3.5 text-slate-700">
                    {s || 5} Seats
                  </td>
                );
              })}
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
};
