import React, { useState } from 'react';
import { Calendar, Clock, Check, Sparkles, Navigation } from 'lucide-react';
import { TestDriveCardProps } from '../../types/a2ui';

export const TestDriveCard: React.FC<TestDriveCardProps> = ({
  inventoryId,
  vehicleName,
  deliveryOptions,
  availableSlots,
}) => {
  const [selectedMode, setSelectedMode] = useState(deliveryOptions[0] || 'Showroom Pavilion');
  const [selectedSlot, setSelectedSlot] = useState(availableSlots[0] || '10:00 AM');
  const [scheduled, setScheduled] = useState(false);

  return (
    <div className="my-3 rounded-2xl border border-blue-200 bg-white p-5 shadow-card max-w-xl">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-blue-50 text-blue-600 border border-blue-200">
            <Navigation className="w-4 h-4" />
          </div>
          <div>
            <h4 className="text-xs font-bold text-slate-900 font-display">Schedule VIP Test Drive</h4>
            <p className="text-[11px] text-slate-500">{vehicleName}</p>
          </div>
        </div>
      </div>

      {!scheduled ? (
        <div className="space-y-3">
          {/* Delivery Option Selector */}
          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
              Experience Mode
            </label>
            <div className="grid grid-cols-2 gap-2">
              {deliveryOptions.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setSelectedMode(opt)}
                  className={`p-2.5 rounded-xl border text-xs font-semibold text-left transition-all ${
                    selectedMode === opt
                      ? 'border-blue-600 bg-blue-50 text-blue-900'
                      : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>

          {/* Time Slot Selector */}
          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
              Available Priority Slots
            </label>
            <div className="flex flex-wrap gap-2">
              {availableSlots.map((slot) => (
                <button
                  key={slot}
                  type="button"
                  onClick={() => setSelectedSlot(slot)}
                  className={`px-3 py-1.5 rounded-lg border text-xs font-mono font-medium transition-all ${
                    selectedSlot === slot
                      ? 'border-blue-600 bg-blue-600 text-white'
                      : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <Clock className="w-3 h-3 inline mr-1" />
                  {slot}
                </button>
              ))}
            </div>
          </div>

          <button
            onClick={() => setScheduled(true)}
            className="btn-tactile w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-md shadow-blue-500/20 mt-2 flex items-center justify-center gap-1.5"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Confirm VIP Test Drive
          </button>
        </div>
      ) : (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 flex items-center gap-3">
          <Check className="w-5 h-5 text-emerald-600 shrink-0" />
          <div className="text-xs">
            <div className="font-bold">Test Drive Confirmed!</div>
            <div className="text-[11px] text-emerald-800">
              {selectedMode} on {selectedSlot}. An executive specialist is assigned.
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
