import React, { useState } from 'react';
import { Send, Sparkles, Sliders, Zap, Fuel, Compass, Users, Gauge, Calendar } from 'lucide-react';

interface ChatInputProps {
  onSendMessage: (message: string) => void;
  isLoading: boolean;
}

const QUICK_PROMPTS = [
  { label: 'Electric SUV under $60k', query: 'I want an all-wheel-drive Electric SUV with >300mi range under $60,000.', icon: Zap, iconColor: 'text-amber-500' },
  { label: 'Family 7-Seater Hybrid', query: 'Show me reliable 7-passenger Hybrid or Plug-in Hybrid SUVs under $50,000 for family trips.', icon: Users, iconColor: 'text-blue-500' },
  { label: 'Track Performance (>350 HP)', query: 'Looking for a rear-wheel or all-wheel drive performance vehicle with >350 HP and sub-5s 0-60mph.', icon: Gauge, iconColor: 'text-rose-500' },
  { label: 'Weekend Luxury Rental', query: 'I want to rent an executive luxury BMW or Tesla sedan for a 4-day weekend trip.', icon: Calendar, iconColor: 'text-indigo-500' },
];

export const ChatInput: React.FC<ChatInputProps> = ({ onSendMessage, isLoading }) => {
  const [input, setInput] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;
    onSendMessage(input.trim());
    setInput('');
  };

  const handleChipClick = (query: string) => {
    if (isLoading) return;
    onSendMessage(query);
  };

  return (
    <div className="sticky bottom-0 z-20 w-full bg-gradient-to-t from-[#FAFAFC] via-[#FAFAFC]/95 to-transparent pt-4 pb-5 px-4 sm:px-6">
      <div className="max-w-3xl mx-auto space-y-2.5">
        {/* Quick Suggestion Chips */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar text-xs">
          {QUICK_PROMPTS.map((chip, idx) => {
            const Icon = chip.icon;
            return (
              <button
                key={idx}
                type="button"
                onClick={() => handleChipClick(chip.query)}
                disabled={isLoading}
                className="btn-tactile shrink-0 px-3 py-1.5 rounded-full bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-[11px] font-medium shadow-xs disabled:opacity-50 flex items-center gap-1.5"
              >
                <Icon className={`w-3.5 h-3.5 ${chip.iconColor}`} />
                <span>{chip.label}</span>
              </button>
            );
          })}
        </div>

        {/* Text Input Form */}
        <form
          onSubmit={handleSubmit}
          className="relative flex items-center bg-white rounded-2xl border border-slate-200 shadow-card focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-500/20 transition-all p-1.5"
        >
          <div className="pl-3 text-slate-400">
            <Compass className="w-5 h-5 text-blue-600" />
          </div>

          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={isLoading}
            placeholder="Tell me your use case, budget, fuel type, or lease/buy preference..."
            className="w-full px-3 py-2.5 bg-transparent text-slate-900 text-xs sm:text-sm font-sans placeholder-slate-400 focus:outline-none"
          />

          <button
            type="submit"
            disabled={!input.trim() || isLoading}
            className="btn-tactile px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-slate-200 text-white font-display text-xs font-bold shadow-md shadow-blue-500/20 flex items-center gap-1.5 disabled:shadow-none disabled:text-slate-400 transition-all shrink-0"
          >
            <Send className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Ask Driveo</span>
          </button>
        </form>

        <div className="text-[10px] text-center text-slate-400 font-sans">
          Driveo autonomous vehicle matchmaker powered by Google A2UI declarative streaming & Dealership FastMCP catalog.
        </div>
      </div>
    </div>
  );
};
