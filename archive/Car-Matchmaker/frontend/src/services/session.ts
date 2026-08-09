import { LLMConfig } from '../types/chat';

const STORAGE_KEY = 'driveo_llm_settings';
const SESSION_KEY = 'driveo_session_id';

export const DEFAULT_LLM_CONFIG: LLMConfig = {
  provider: 'offline',
  modelId: 'gemini-3.6-flash',
  apiKey: '',
  customEndpoint: ''
};

export const getSavedLLMConfig = (): LLMConfig => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw);
    }
  } catch (e) {
    console.error('Failed to read LLM config from localStorage:', e);
  }
  return DEFAULT_LLM_CONFIG;
};

export const saveLLMConfig = (config: LLMConfig): void => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
  } catch (e) {
    console.error('Failed to write LLM config to localStorage:', e);
  }
};

export const getSessionId = (): string => {
  let id = localStorage.getItem(SESSION_KEY);
  if (!id) {
    id = 'sess_' + Math.random().toString(36).substring(2, 9);
    localStorage.setItem(SESSION_KEY, id);
  }
  return id;
};
