import React, { useEffect } from 'react';
import confetti from 'canvas-confetti';
import { Award, ShieldCheck, Key, Calendar } from 'lucide-react';
import { TitleCertificateProps } from '../../types/a2ui';

export const TitleCertificate: React.FC<TitleCertificateProps> = ({
  certificateId,
  vin,
  vehicle,
  primaryImageUrl,
  ownerName,
  purchasePriceUsd,
  timestamp,
  type = 'PURCHASE',
  startDate,
  endDate,
  totalDays,
  securityDepositUsd,
  depositStatus,
}) => {
  const isRental = type === 'RENTAL' || certificateId?.startsWith('RENT');

  useEffect(() => {
    // Fire celebratory confetti on certificate/keypass issuance
    try {
      confetti({
        particleCount: 80,
        spread: 70,
        origin: { y: 0.6 },
        colors: isRental
          ? ['#059669', '#10B981', '#34D399', '#0284C7', '#38BDF8']
          : ['#2563EB', '#059669', '#3B82F6', '#10B981', '#F59E0B'],
      });
    } catch (e) {
      console.error(e);
    }
  }, [certificateId, isRental]);

  return (
    <div className={`my-4 rounded-2xl border-2 bg-white p-6 shadow-2xl max-w-xl relative overflow-hidden ${isRental ? 'border-emerald-600' : 'border-emerald-500'}`}>
      {/* Decorative Ribbon */}
      <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-bl from-emerald-500/10 via-transparent to-transparent pointer-events-none" />

      {/* Header */}
      <div className="flex items-center justify-between border-b border-emerald-100 pb-4 mb-4">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 shadow-sm">
            {isRental ? <Key className="w-5 h-5" /> : <Award className="w-5 h-5" />}
          </div>
          <div>
            <div className="text-[10px] font-bold uppercase tracking-widest text-emerald-700 font-mono">
              {isRental ? 'Official Digital Rental Keypass' : 'Official Digital Certificate of Title'}
            </div>
            <h3 className="text-base font-extrabold text-slate-900 font-display">
              {isRental ? 'Autonomous Fleet Rental Pass' : 'Autonomous Vehicle Title'}
            </h3>
          </div>
        </div>

        <div className="text-right">
          <div className="text-xs font-mono font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-md border border-emerald-200">
            {certificateId}
          </div>
        </div>
      </div>

      {/* Certificate Details Body */}
      <div className="space-y-3 text-xs">
        <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between">
          <div>
            <span className="text-[10px] uppercase font-bold text-slate-400 font-mono">
              {isRental ? 'Registered Tenant / Lessee' : 'Registered Owner'}
            </span>
            <div className="text-sm font-bold text-slate-900 font-display">{ownerName}</div>
          </div>
          <div className="text-right">
            <span className="text-[10px] uppercase font-bold text-slate-400 font-mono">
              {isRental ? 'Total Paid (Rental + Deposit)' : 'Acquisition Price'}
            </span>
            <div className="text-sm font-extrabold text-emerald-600 font-mono">${purchasePriceUsd.toLocaleString()}</div>
          </div>
        </div>

        {isRental && (
          <div className="p-3.5 rounded-xl bg-emerald-50/60 border border-emerald-200/80 flex items-center justify-between font-mono">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-emerald-700 shrink-0" />
              <div>
                <span className="text-[10px] uppercase font-bold text-emerald-800 block">Rental Duration & Dates</span>
                <span className="font-bold text-slate-900">
                  {totalDays || 4} Days {startDate && endDate ? `(${startDate} to ${endDate})` : ''}
                </span>
              </div>
            </div>
            {securityDepositUsd && (
              <div className="text-right">
                <span className="text-[10px] uppercase font-bold text-emerald-800 block">Escrow Deposit</span>
                <span className="font-bold text-emerald-700">${securityDepositUsd} Held</span>
              </div>
            )}
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
            <span className="text-[10px] uppercase font-bold text-slate-400 font-mono">Vehicle Description</span>
            <div className="font-semibold text-slate-800 mt-0.5">{vehicle}</div>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
            <span className="text-[10px] uppercase font-bold text-slate-400 font-mono">VIN Identification</span>
            <div className="font-mono font-bold text-slate-900 mt-0.5">{vin}</div>
          </div>
        </div>

        <div className="flex items-center justify-between text-[11px] text-slate-500 pt-2 border-t border-slate-100 font-mono">
          <span>Timestamp: {timestamp}</span>
          <span className="flex items-center gap-1 text-emerald-700 font-semibold">
            <ShieldCheck className="w-3.5 h-3.5" />
            {isRental ? 'Driveo Digital Rental Keypass Verified' : 'Driveo Digital Title Verified'}
          </span>
        </div>
      </div>
    </div>
  );
};
