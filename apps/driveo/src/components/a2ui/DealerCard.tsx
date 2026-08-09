import React from 'react';
import { Building2, ShieldCheck, Phone, MapPin } from 'lucide-react';
import { DealerCardProps } from '../../types/a2ui';

export const DealerCard: React.FC<DealerCardProps> = ({
  dealershipName,
  dealerPrincipal,
  location,
  verifiedBadge,
  availableStockCount,
  supportPhone,
}) => {
  return (
    <div className="my-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-4.5 shadow-sm max-w-xl flex items-center justify-between gap-4">
      <div className="flex items-start gap-3">
        <div className="p-2.5 rounded-xl bg-white border border-slate-200 text-slate-800 shadow-sm">
          <Building2 className="w-5 h-5 text-blue-600" />
        </div>
        <div>
          <div className="flex items-center gap-1.5 mb-0.5">
            <h4 className="text-xs font-bold text-slate-900 font-display">{dealershipName}</h4>
            {verifiedBadge && (
              <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-emerald-700 bg-emerald-100/80 px-1.5 py-0.5 rounded">
                <ShieldCheck className="w-2.5 h-2.5" />
                Verified
              </span>
            )}
          </div>
          <div className="text-[11px] text-slate-600 flex items-center gap-1">
            <MapPin className="w-3 h-3 text-slate-400" />
            <span>{location}</span>
          </div>
          <div className="text-[10px] text-slate-500 mt-1 font-mono">
            {dealerPrincipal} • {availableStockCount} units available
          </div>
        </div>
      </div>

      <div className="text-right shrink-0">
        <a
          href={`tel:${supportPhone}`}
          className="btn-tactile inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-slate-800 hover:bg-slate-50 shadow-sm"
        >
          <Phone className="w-3 h-3 text-blue-600" />
          <span>Contact</span>
        </a>
      </div>
    </div>
  );
};
