import { A2UISurfacePayload } from './a2ui';

export interface GuardrailCheckDetail {
  id: string;
  name: string;
  passed: boolean;
  reason?: string;
}

export interface GuardrailStageResult {
  passed: boolean;
  stage: 'input' | 'output';
  flaggedCheck?: string;
  reason?: string;
  checks: GuardrailCheckDetail[];
}

export interface ChatMessageGuardrails {
  input?: GuardrailStageResult;
  output?: GuardrailStageResult;
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'agent';
  text: string;
  thinking?: string;
  timestamp: string;
  isWarning?: boolean;
  widgetType?: 'filter_form' | 'car_list' | 'payment_gateway' | 'brand_grid';
  widgetData?: any;
  a2uiSurface?: A2UISurfacePayload;
  guardrails?: ChatMessageGuardrails;
  isPaymentSuccess?: boolean;
}
