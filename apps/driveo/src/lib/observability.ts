import { Langfuse } from 'langfuse';

const metaEnv = (import.meta as any).env || {};

const publicKey =
  metaEnv.VITE_LANGFUSE_PUBLIC_KEY ||
  metaEnv.LANGFUSE_PUBLIC_KEY ||
  'pk-lf-5cf4ca70-c1cc-404b-bffd-034a972a4cd8';

const secretKey =
  metaEnv.VITE_LANGFUSE_SECRET_KEY ||
  metaEnv.LANGFUSE_SECRET_KEY ||
  'sk-lf-c25def7b-99f2-445c-8b82-6b955fd0e703';

const baseUrl =
  metaEnv.VITE_LANGFUSE_BASE_URL ||
  metaEnv.LANGFUSE_BASE_URL ||
  'https://cloud.langfuse.com';

let langfuseInstance: Langfuse | null = null;

try {
  langfuseInstance = new Langfuse({
    publicKey,
    secretKey,
    baseUrl,
    flushAt: 1,
    flushInterval: 500
  });
} catch (err) {
  console.warn('[Observability] Langfuse initialization warning:', err);
}

export function getLangfuseClient(): Langfuse | null {
  return langfuseInstance;
}

export interface TraceParams {
  id?: string;
  name: string;
  sessionId?: string;
  userId?: string;
  input?: any;
  metadata?: Record<string, any>;
  tags?: string[];
}

export function createLangfuseTrace(params: TraceParams) {
  if (!langfuseInstance) return null;
  try {
    return langfuseInstance.trace({
      id: params.id,
      name: params.name,
      sessionId: params.sessionId,
      userId: params.userId,
      input: params.input,
      metadata: params.metadata,
      tags: params.tags
    });
  } catch (err) {
    console.warn('[Observability] Failed to create trace:', err);
    return null;
  }
}

export function recordScore(
  traceOrId: any,
  name: string,
  value: number,
  comment?: string
) {
  if (!langfuseInstance) return;
  try {
    if (typeof traceOrId === 'string') {
      langfuseInstance.score({
        traceId: traceOrId,
        name,
        value,
        comment
      });
    } else if (traceOrId && typeof traceOrId.score === 'function') {
      traceOrId.score({
        name,
        value,
        comment
      });
    } else {
      langfuseInstance.score({
        name,
        value,
        comment
      });
    }
  } catch (err) {
    console.warn('[Observability] Failed to record score:', err);
  }
}

export async function flushObservability() {
  if (langfuseInstance) {
    try {
      await langfuseInstance.flushAsync();
    } catch (err) {
      console.warn('[Observability] Flush warning:', err);
    }
  }
}
