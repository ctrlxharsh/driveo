import React from 'react';
import { RotateCcw, PanelLeft, Sparkles } from 'lucide-react';
import { ApiKeyVault, VERIFIED_MODELS } from '../lib/keystore';

interface HeaderProps {
  vault?: ApiKeyVault;
  isSidebarOpen?: boolean;
  onToggleSidebar?: () => void;
  onRestartSession?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  vault,
  isSidebarOpen,
  onToggleSidebar,
  onRestartSession,
}) => {
  const activeModel = vault ? (VERIFIED_MODELS.find((m) => m.id === vault.selectedModel) || {
    name: vault.selectedModel,
    provider: vault.selectedProvider,
  }) : null;

  return (
    <header className="sticky top-0 z-40 w-full glass-panel border-b border-slate-200/80 px-3 lg:px-6 py-2.5 bg-white/85 backdrop-blur-md shadow-xs">
      <div className="w-full mx-auto flex items-center justify-between gap-2">

        {/* Left: Sidebar Toggle + Brand Logo & Title */}
        <div className="flex items-center space-x-3 shrink-0">
          {onToggleSidebar && (
            <button
              onClick={onToggleSidebar}
              className={`p-2 rounded-xl border transition-all cursor-pointer shadow-2xs ${
                isSidebarOpen
                  ? 'bg-blue-600 text-white border-blue-600'
                  : 'bg-white hover:bg-slate-100 text-slate-700 border-slate-200'
              }`}
              title={isSidebarOpen ? "Collapse Left Sidebar" : "Expand Left Sidebar"}
            >
              <PanelLeft className="w-4 h-4" />
            </button>
          )}

          <img
            src="/driveo-logo.png"
            alt="Driveo Logo"
            className="h-8 lg:h-9 w-auto object-contain rounded-lg hover:scale-105 transition-transform cursor-pointer"
          />
          <div>
            <div className="flex items-center space-x-1.5">
              <h1 className="font-extrabold text-base lg:text-lg tracking-tight text-slate-900 font-['Outfit'] leading-tight">
                Driveo Matchmaker
              </h1>
              <span className="px-1.5 py-0.2 text-[9px] font-bold uppercase tracking-wider bg-blue-50 text-blue-700 border border-blue-200 rounded-full">
                AI
              </span>
            </div>
            <p className="text-[11px] text-slate-500 hidden sm:block leading-tight">
              Conversational Vehicle Discovery & Automated Checkout Engine
            </p>
          </div>
        </div>

        {/* Right: Active Model Badge & Restart Search Session Button */}
        <div className="flex items-center space-x-2">
          {activeModel && (
            <div className="hidden sm:flex items-center space-x-1 text-xs px-2.5 py-1 rounded-full bg-slate-100 border border-slate-200/80 text-slate-600 font-medium">
              <Sparkles className="w-3 h-3 text-blue-600 shrink-0" />
              <span className="font-semibold text-slate-800">{activeModel.name}</span>
            </div>
          )}

          {onRestartSession && (
            <button
              onClick={onRestartSession}
              className="flex items-center space-x-1.5 text-xs font-semibold px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-800 transition-all shadow-2xs btn-tactile cursor-pointer"
              title="Reset Search Session & Start Fresh"
            >
              <RotateCcw className="w-3.5 h-3.5 text-amber-700 shrink-0" />
              <span>Restart</span>
            </button>
          )}
        </div>

      </div>
    </header>
  );
};
