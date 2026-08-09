import React, { useState, useEffect } from 'react';
import { X, Check, Key, Cpu, Sparkles, Shield, Zap } from 'lucide-react';
import { RiOpenaiFill, RiAnthropicFill, RiGeminiFill } from 'react-icons/ri';
import { SiOpenrouter } from 'react-icons/si';
import { ApiKeyVault, LLMProvider, VERIFIED_MODELS, saveApiVault } from '../lib/keystore';

interface SettingsDrawerProps {
  isOpen: boolean;
  vault: ApiKeyVault;
  onClose: () => void;
  onSaveVault: (newVault: ApiKeyVault) => void;
}

export const SettingsDrawer: React.FC<SettingsDrawerProps> = ({
  isOpen,
  vault,
  onClose,
  onSaveVault,
}) => {
  const [provider, setProvider] = useState<LLMProvider>(vault.selectedProvider);
  const [modelId, setModelId] = useState<string>(vault.selectedModel);
  const [openaiKey, setOpenaiKey] = useState<string>(vault.openaiKey || '');
  const [anthropicKey, setAnthropicKey] = useState<string>(vault.anthropicKey || '');
  const [geminiKey, setGeminiKey] = useState<string>(vault.geminiKey || '');
  const [groqKey, setGroqKey] = useState<string>(vault.groqKey || '');
  const [openrouterKey, setOpenrouterKey] = useState<string>(vault.openrouterKey || '');
  const [customEndpoint, setCustomEndpoint] = useState<string>(vault.customEndpoint || '');
  const [savedSuccess, setSavedSuccess] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setProvider(vault.selectedProvider);
      setModelId(vault.selectedModel);
      setOpenaiKey(vault.openaiKey || '');
      setAnthropicKey(vault.anthropicKey || '');
      setGeminiKey(vault.geminiKey || '');
      setGroqKey(vault.groqKey || '');
      setOpenrouterKey(vault.openrouterKey || '');
      setCustomEndpoint(vault.customEndpoint || '');
    }
  }, [isOpen, vault]);

  if (!isOpen) return null;

  const filteredModels = VERIFIED_MODELS.filter((m) => m.provider === provider);

  const handleProviderSelect = (p: LLMProvider) => {
    setProvider(p);
    const firstModel = VERIFIED_MODELS.find((m) => m.provider === p);
    if (firstModel) {
      setModelId(firstModel.id);
    }
  };

  const getActiveApiKey = (): string => {
    switch (provider) {
      case 'openai': return openaiKey;
      case 'anthropic': return anthropicKey;
      case 'gemini': return geminiKey;
      case 'groq': return groqKey;
      case 'openrouter': return openrouterKey;
      default: return '';
    }
  };

  const setActiveApiKey = (val: string) => {
    switch (provider) {
      case 'openai': setOpenaiKey(val); break;
      case 'anthropic': setAnthropicKey(val); break;
      case 'gemini': setGeminiKey(val); break;
      case 'groq': setGroqKey(val); break;
      case 'openrouter': setOpenrouterKey(val); break;
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const updatedVault: ApiKeyVault = {
      selectedProvider: provider,
      selectedModel: modelId,
      openaiKey: openaiKey.trim(),
      anthropicKey: anthropicKey.trim(),
      geminiKey: geminiKey.trim(),
      groqKey: groqKey.trim(),
      openrouterKey: openrouterKey.trim(),
      customEndpoint: customEndpoint.trim(),
    };

    saveApiVault(updatedVault);
    onSaveVault(updatedVault);
    setSavedSuccess(true);
    setTimeout(() => {
      setSavedSuccess(false);
      onClose();
    }, 400);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-blue-50 text-blue-600 rounded-lg border border-blue-200">
              <Cpu className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 font-display">
                Frontier LLM & API Key Manager
              </h2>
              <p className="text-xs text-slate-500">
                Configure OpenAI, Anthropic, Gemini, OpenRouter, or Groq
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-700 p-1.5 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSave} className="p-6 space-y-5 overflow-y-auto">
          {/* Provider Selector Grid */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
              Select Provider
            </label>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
              {[
                { id: 'openai', label: 'OpenAI', icon: <RiOpenaiFill className="w-4 h-4 text-emerald-600 mx-auto" /> },
                { id: 'anthropic', label: 'Anthropic', icon: <RiAnthropicFill className="w-4 h-4 text-amber-700 mx-auto" /> },
                { id: 'gemini', label: 'Gemini', icon: <RiGeminiFill className="w-4 h-4 text-blue-600 mx-auto" /> },
                { id: 'openrouter', label: 'OpenRouter', icon: <SiOpenrouter className="w-4 h-4 text-purple-600 mx-auto" /> },
                { id: 'groq', label: 'Groq', icon: <Zap className="w-4 h-4 text-orange-600 mx-auto" /> },
                { id: 'offline', label: 'Offline', icon: <Shield className="w-4 h-4 text-slate-600 mx-auto" /> },
              ].map((p) => (
                <button
                  type="button"
                  key={p.id}
                  onClick={() => handleProviderSelect(p.id as LLMProvider)}
                  className={`p-2 rounded-xl border text-center transition-all cursor-pointer ${
                    provider === p.id
                      ? 'border-blue-600 bg-blue-50/70 text-blue-900 font-bold shadow-xs ring-1 ring-blue-500'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <div className="mb-1 flex items-center justify-center">{p.icon}</div>
                  <div className="text-[11px] truncate">{p.label}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Model Specific Selection */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2 flex items-center justify-between">
              <span>Select Model from {provider.toUpperCase()}</span>
              <span className="text-[10px] text-blue-600 font-normal">
                {filteredModels.length} verified models
              </span>
            </label>
            <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
              {filteredModels.map((m) => (
                <button
                  type="button"
                  key={m.id}
                  onClick={() => setModelId(m.id)}
                  className={`w-full p-3 rounded-xl border text-left transition-all flex items-center justify-between cursor-pointer ${
                    modelId === m.id
                      ? 'border-blue-600 bg-blue-50 text-blue-950 font-bold shadow-xs ring-1 ring-blue-500'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold font-display">{m.name}</span>
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                        {m.contextWindow}
                      </span>
                      {m.isFree && (
                        <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800">
                          Free
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500 font-normal font-sans mt-0.5">
                      {m.description}
                    </p>
                  </div>
                  {m.pricing && (
                    <div className="text-[10px] font-mono text-slate-400 shrink-0 ml-2">
                      {m.pricing}
                    </div>
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* Custom Model ID Override */}
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
              Selected Model Identifier
            </label>
            <input
              type="text"
              value={modelId}
              onChange={(e) => setModelId(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50/50 text-slate-900 text-xs font-mono focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Enter or override model ID..."
              required
            />
          </div>

          {/* API Key Input (if not offline) */}
          {provider !== 'offline' && (
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5 flex items-center justify-between">
                <span>{provider.toUpperCase()} API Key</span>
                <span className="text-[10px] text-slate-400 font-normal">
                  Persisted in local browser storage
                </span>
              </label>
              <div className="relative">
                <input
                  type="password"
                  value={getActiveApiKey()}
                  onChange={(e) => setActiveApiKey(e.target.value)}
                  className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-900 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder={`Enter your ${provider} API key...`}
                />
                <Key className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              </div>
            </div>
          )}

          {/* Custom Endpoint Base URL for OpenRouter */}
          {provider === 'openrouter' && (
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                Custom Endpoint Base URL (Optional)
              </label>
              <input
                type="text"
                value={customEndpoint}
                onChange={(e) => setCustomEndpoint(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-slate-900 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="https://openrouter.ai/api/v1"
              />
            </div>
          )}

          {/* Offline Notice */}
          {provider === 'offline' && (
            <div className="p-3.5 rounded-xl bg-blue-50/70 border border-blue-200 flex items-start gap-2.5">
              <Shield className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
              <div className="text-xs text-blue-900">
                <span className="font-semibold">Deterministic Zero-Key Mode:</span> Runs local intent matching and catalog vehicle recommendations without external API keys.
              </div>
            </div>
          )}

          {/* Footer Actions */}
          <div className="pt-2 flex items-center justify-end gap-2.5 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn-tactile px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-md shadow-blue-500/20 flex items-center gap-1.5 cursor-pointer"
            >
              {savedSuccess ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  Saved!
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5" />
                  Save & Apply Model
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
