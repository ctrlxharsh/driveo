import React from 'react';
import { Sliders, ShieldCheck, Cpu, Server, Car, User, LogIn, LogOut } from 'lucide-react';
import { LLMConfig, CatalogStats, VERIFIED_MODELS } from '../../types/chat';
import { useAuth } from '../../context/AuthContext';

interface ChatHeaderProps {
  llmConfig: LLMConfig;
  catalogStats: CatalogStats | null;
  onOpenSettings: () => void;
  onOpenMCPRegistry: () => void;
}

export const ChatHeader: React.FC<ChatHeaderProps> = ({
  llmConfig,
  catalogStats,
  onOpenSettings,
  onOpenMCPRegistry,
}) => {
  const { user, openAuthModal, logout } = useAuth();
  const activeModel = VERIFIED_MODELS.find((m) => m.id === llmConfig.modelId) || {
    name: llmConfig.modelId,
    provider: llmConfig.provider,
  };

  const getProviderBadge = () => {
    switch (llmConfig.provider) {
      case 'gemini':
        return { color: 'bg-blue-50 text-blue-700 border-blue-200' };
      case 'openai':
        return { color: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
      case 'anthropic':
        return { color: 'bg-amber-50 text-amber-800 border-amber-200' };
      case 'openrouter':
        return { color: 'bg-purple-50 text-purple-700 border-purple-200' };
      case 'groq':
        return { color: 'bg-orange-50 text-orange-700 border-orange-200' };
      default:
        return { color: 'bg-slate-100 text-slate-700 border-slate-300' };
    }
  };

  const badge = getProviderBadge();

  return (
    <header className="sticky top-0 z-30 w-full bg-white/90 backdrop-blur-md border-b border-slate-200 px-4 sm:px-6 py-2.5 flex items-center justify-between shadow-sm">
      <div className="flex items-center">
        <img
          src="/driveo-logo.png"
          alt="Driveo"
          className="h-11 sm:h-12 w-auto object-contain shrink-0 cursor-pointer"
        />
      </div>

      <div className="flex items-center gap-2.5">
        {/* User Account State */}
        {user ? (
          <div className="flex items-center gap-2 px-2.5 py-1 rounded-xl bg-slate-50 border border-slate-200 text-xs">
            <img
              src={user.image || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80'}
              alt={user.name}
              className="w-6 h-6 rounded-full object-cover border border-slate-300"
            />
            <div className="hidden lg:block text-left">
              <div className="text-[11px] font-bold text-slate-900 leading-tight">{user.name}</div>
              <div className="text-[9px] font-mono text-emerald-700 font-semibold">{user.title}</div>
            </div>
            <button
              onClick={openAuthModal}
              className="text-[10px] text-blue-600 hover:text-blue-800 font-semibold ml-1 underline cursor-pointer"
              title="Switch Account"
            >
              Switch
            </button>
            <button
              onClick={logout}
              className="p-1 text-slate-400 hover:text-rose-600 rounded-md transition-colors cursor-pointer"
              title="Sign Out"
            >
              <LogOut className="w-3 h-3" />
            </button>
          </div>
        ) : (
          <button
            onClick={openAuthModal}
            className="btn-tactile inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-sm cursor-pointer"
          >
            <LogIn className="w-3.5 h-3.5" />
            <span>Sign In</span>
          </button>
        )}

        {/* Active Model Indicator */}
        <div className={`hidden md:flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-full border ${badge.color}`}>
          <Cpu className="w-3.5 h-3.5" />
          <span>{activeModel.name}</span>
        </div>

        {/* FastMCP Servers Registry Drawer Button */}
        <button
          onClick={onOpenMCPRegistry}
          className="btn-tactile inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-semibold shadow-sm cursor-pointer"
          title="View & Authenticate FastMCP Brand Endpoints"
        >
          <Server className="w-3.5 h-3.5 text-emerald-600" />
          <span>FastMCP Servers</span>
        </button>

        {/* Model & API Key Settings Drawer Button */}
        <button
          onClick={onOpenSettings}
          className="btn-tactile inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 text-xs font-semibold shadow-sm cursor-pointer"
          title="Configure API Keys & LLM Provider"
        >
          <Sliders className="w-3.5 h-3.5 text-blue-600" />
          <span>Model Settings</span>
        </button>
      </div>
    </header>
  );
};
