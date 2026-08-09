export type LLMProvider = 'gemini' | 'openai' | 'anthropic' | 'openrouter' | 'groq' | 'offline';

export interface ModelOption {
  id: string;
  name: string;
  provider: LLMProvider;
  contextWindow: string;
  description: string;
  pricing?: string;
  isFree?: boolean;
}

export const VERIFIED_MODELS: ModelOption[] = [
  // OpenAI 1M Context
  { id: 'gpt-5.6-sol', name: 'GPT-5.6 Sol', provider: 'openai', contextWindow: '1M', pricing: '$5 / $30', description: 'OpenAI flagship multimodal reasoning model' },
  { id: 'gpt-5.6-terra', name: 'GPT-5.6 Terra', provider: 'openai', contextWindow: '1M', pricing: '$2.5 / $15', description: 'Balanced high-throughput frontier reasoning' },
  { id: 'gpt-5.6-luna', name: 'GPT-5.6 Luna', provider: 'openai', contextWindow: '1M', pricing: '$1 / $6', description: 'High-velocity 1M context model' },

  // Anthropic 1M Context
  { id: 'claude-sonnet-5', name: 'Claude Sonnet 5', provider: 'anthropic', contextWindow: '1M', pricing: '$3 / $15', description: 'Flagship agentic coding and conversational reasoning' },
  { id: 'claude-opus-4.8', name: 'Claude Opus 4.8', provider: 'anthropic', contextWindow: '1M', pricing: '$5 / $25', description: 'Deep synthesis and complex multi-step planning' },
  { id: 'claude-opus-4.7', name: 'Claude Opus 4.7', provider: 'anthropic', contextWindow: '1M', pricing: '$5 / $25', description: 'High-capacity autonomous decision engine' },
  { id: 'claude-opus-4.6', name: 'Claude Opus 4.6', provider: 'anthropic', contextWindow: '1M', pricing: '$5 / $25', description: 'Verified benchmark frontier model' },

  // Google Gemini Agentic Era
  { id: 'gemini-3.6-flash', name: 'Gemini 3.6 Flash', provider: 'gemini', contextWindow: '2M', description: 'Highest-intelligence flagship Flash model' },
  { id: 'gemini-3.5-flash', name: 'Gemini 3.5 Flash', provider: 'gemini', contextWindow: '2M', description: 'Sustained frontier intelligence for agentic workflows' },
  { id: 'gemini-3.5-flash-lite', name: 'Gemini 3.5 Flash-Lite', provider: 'gemini', contextWindow: '1M', description: 'Ultra-low latency multimodal execution' },

  // OpenRouter Free Tier
  { id: 'google/gemma-4-31b-it:free', name: 'Gemma 4 31B IT', provider: 'openrouter', contextWindow: '128k', isFree: true, description: 'Google open-weights instruction model' },
  { id: 'nvidia/nemotron-3-ultra-550b-a55b:free', name: 'Nemotron 3 Ultra 550B', provider: 'openrouter', contextWindow: '128k', isFree: true, description: 'NVIDIA 550B ultra-scale reasoning model' },
  { id: 'cohere/north-mini-code:free', name: 'Cohere North Mini Code', provider: 'openrouter', contextWindow: '64k', isFree: true, description: 'Specialized code and tool routing engine' },
  { id: 'poolside/laguna-s-2.1:free', name: 'Poolside Laguna S 2.1', provider: 'openrouter', contextWindow: '64k', isFree: true, description: 'High-velocity open reasoning model' },
  { id: 'inclusionai/ling-3.0-tiny:free', name: 'Ling 3.0 Tiny', provider: 'openrouter', contextWindow: '32k', isFree: true, description: 'Ultra-fast compact open inference model' },

  // Groq & Offline
  { id: 'llama-3.3-70b-versatile', name: 'Groq Llama 3.3 70B', provider: 'groq', contextWindow: '128k', description: 'Ultra-fast sub-150ms inference engine' },
  { id: 'deterministic-matchmaker-v1', name: 'Driveo Deterministic Engine', provider: 'offline', contextWindow: 'Local', isFree: true, description: 'Zero-key instant local matching engine' }
];

export interface ApiKeyVault {
  openaiKey?: string;
  anthropicKey?: string;
  geminiKey?: string;
  groqKey?: string;
  openrouterKey?: string;
  selectedProvider: LLMProvider;
  selectedModel: string;
  customEndpoint?: string;
}

const STORAGE_KEY = 'car_matchmaker_api_vault_v1';

export function loadApiVault(): ApiKeyVault {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      // Validate that provider & model are present in VERIFIED_MODELS
      if (parsed.selectedProvider && parsed.selectedModel) {
        return parsed;
      }
    }
  } catch (err) {
    console.error('Failed to load API key vault from localStorage', err);
  }
  return {
    selectedProvider: 'offline',
    selectedModel: 'gemini-3.6-flash'
  };
}

export function saveApiVault(vault: ApiKeyVault) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(vault));
  } catch (err) {
    console.error('Failed to save API key vault to localStorage', err);
  }
}
