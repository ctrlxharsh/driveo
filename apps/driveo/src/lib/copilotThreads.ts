export interface CopilotChatThread {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  messages: any[];
  sessionMemory?: {
    lastAppliedFilters?: any;
    candidateCars?: any[];
  };
}

const THREADS_STORAGE_KEY = 'copilotkit_driveo_threads';
const ACTIVE_THREAD_ID_KEY = 'copilotkit_active_thread_id';

export function loadStoredThreads(): CopilotChatThread[] {
  try {
    const raw = localStorage.getItem(THREADS_STORAGE_KEY);
    if (!raw) return [];
    const parsed: CopilotChatThread[] = JSON.parse(raw);
    
    // Deduplicate by ID
    const uniqueMap = new Map<string, CopilotChatThread>();
    for (const t of parsed) {
      if (t && t.id) {
        uniqueMap.set(t.id, t);
      }
    }
    return Array.from(uniqueMap.values());
  } catch (err) {
    console.error('Failed to load CopilotKit threads from localStorage', err);
    return [];
  }
}

export function saveStoredThreads(threads: CopilotChatThread[]): void {
  try {
    // Deduplicate before saving
    const uniqueMap = new Map<string, CopilotChatThread>();
    for (const t of threads) {
      if (t && t.id) {
        uniqueMap.set(t.id, t);
      }
    }
    localStorage.setItem(THREADS_STORAGE_KEY, JSON.stringify(Array.from(uniqueMap.values())));
  } catch (err) {
    console.error('Failed to save CopilotKit threads to localStorage', err);
  }
}

export function getActiveThreadId(): string | null {
  try {
    return localStorage.getItem(ACTIVE_THREAD_ID_KEY);
  } catch {
    return null;
  }
}

export function setActiveThreadId(id: string): void {
  try {
    localStorage.setItem(ACTIVE_THREAD_ID_KEY, id);
  } catch {}
}

export function generateThreadTitle(messages: any[], createdAt?: string): string {
  const userMsg = messages.find((m) => m.sender === 'user');
  if (!userMsg) {
    const timeStr = createdAt
      ? new Date(createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      : new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    return `New Search (${timeStr})`;
  }
  const clean = userMsg.text.trim().replace(/^['"\s]+|['"\s]+$/g, '');
  if (clean.length <= 26) return clean;
  return clean.substring(0, 26) + '…';
}
