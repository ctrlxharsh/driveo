import { LLMConfig, CatalogStats } from '../types/chat';
import { A2UISurfacePayload } from '../types/a2ui';

export async function fetchCatalogStats(): Promise<CatalogStats> {
  const res = await fetch('/api/catalog/stats');
  if (!res.ok) throw new Error('Failed to fetch catalog stats');
  return res.json();
}

export interface StreamCallbacks {
  onReasoningStep?: (data: any) => void;
  onTextChunk?: (chunk: string) => void;
  onA2UISurface?: (surface: A2UISurfacePayload) => void;
  onError?: (err: string) => void;
  onDone?: () => void;
}

export async function streamChatTurn(
  message: string,
  sessionId: string,
  llmConfig: LLMConfig,
  appliedFilters: any,
  sessionToken: string | null,
  callbacks: StreamCallbacks
): Promise<void> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (sessionToken) {
    headers['Authorization'] = `Bearer ${sessionToken}`;
  }

  const response = await fetch('/api/chat/stream', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      message,
      session_id: sessionId,
      session_token: sessionToken,
      llm_config: llmConfig,
      applied_filters: appliedFilters,
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    callbacks.onError?.(`HTTP ${response.status}: ${errText}`);
    return;
  }

  const reader = response.body?.getReader();
  if (!reader) {
    callbacks.onError?.('Failed to get stream reader.');
    return;
  }

  const decoder = new TextDecoder('utf-8');
  let buffer = '';

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const blocks = buffer.split(/\r?\n\r?\n/);
    buffer = blocks.pop() || '';

    for (const block of blocks) {
      if (!block.trim()) continue;

      const eventMatch = block.match(/event:\s*([^\r\n]+)/);
      const dataMatch = block.match(/data:\s*([\s\S]+)$/);

      if (dataMatch) {
        try {
          const rawData = dataMatch[1].trim();
          const parsed = JSON.parse(rawData);
          const eventType = eventMatch ? eventMatch[1].trim() : parsed.type;

          if (eventType === 'reasoning_step') {
            callbacks.onReasoningStep?.(parsed.data);
          } else if (eventType === 'text_chunk') {
            callbacks.onTextChunk?.(parsed.data);
          } else if (eventType === 'a2ui_surface') {
            callbacks.onA2UISurface?.(parsed.data);
          } else if (eventType === 'error') {
            callbacks.onError?.(parsed.data);
          } else if (eventType === 'done') {
            callbacks.onDone?.();
          }
        } catch (err) {
          console.error('Error parsing SSE block:', err, block);
        }
      }
    }
  }
}

export async function executeMCPAction(payload: {
  action: 'buy_brand_vehicle' | 'rent_brand_vehicle' | 'create_payment_session' | 'verify_payment' | 'schedule_test_drive';
  sessionId: string;
  sessionToken?: string | null;
  inventoryId?: number;
  paymentMethod?: string;
  paymentSessionId?: string;
  startDate?: string;
  endDate?: string;
  includeInsurance?: boolean;
}): Promise<any> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (payload.sessionToken) {
    headers['Authorization'] = `Bearer ${payload.sessionToken}`;
  }

  const res = await fetch('/api/mcp-apps/execute-action', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      action: payload.action,
      session_id: payload.sessionId,
      session_token: payload.sessionToken,
      inventory_id: payload.inventoryId,
      payment_method: payload.paymentMethod || 'CARD',
      payment_session_id: payload.paymentSessionId,
      start_date: payload.startDate,
      end_date: payload.endDate,
      include_insurance: payload.includeInsurance ?? true,
    }),
  });

  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.detail || 'MCP action failed');
  }

  return res.json();
}
