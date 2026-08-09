import {
  runGuardrails,
  defaultSpecRegistry,
  GuardrailBundle,
  keywordsCheck,
} from '@openai/guardrails';
import { z } from 'zod';
import { GuardrailStageResult, GuardrailCheckDetail } from '../types/chat';

// ============================================================================
// 1. REGISTER GUARDRAIL SPECS IN THE OFFICIAL @openai/guardrails REGISTRY
// ============================================================================

if (!defaultSpecRegistry.has('banned_keywords_check')) {
  defaultSpecRegistry.register(
    'banned_keywords_check',
    keywordsCheck,
    'Checks input against prohibited keyword list',
    'text/plain',
    z.object({ keywords: z.array(z.string()) })
  );
}

// Remove default built-in 'Secret Keys' / 'secret_keys_check' from registry if present to override entropy false positives
if (defaultSpecRegistry.has('Secret Keys')) {
  defaultSpecRegistry.remove('Secret Keys');
}
if (defaultSpecRegistry.has('secret_keys_check')) {
  defaultSpecRegistry.remove('secret_keys_check');
}

// Register custom precise secret key validator
defaultSpecRegistry.register(
  'secret_keys_check',
  (_ctx, text: string) => {
    // Precise pattern matching for API key formats (OpenAI, Gemini, Anthropic, Groq, GitHub, Bearer JWTs)
    const apiSecretPattern = /(?:sk-[a-zA-Z0-9]{20,}|gsk_[a-zA-Z0-9]{20,}|AIzaSy[a-zA-Z0-9_-]{30,}|ghp_[a-zA-Z0-9]{30,}|xai-[a-zA-Z0-9]{20,}|Bearer\s+ey[a-zA-Z0-9._-]{20,})/i;
    const isTriggered = apiSecretPattern.test(text);
    return {
      tripwireTriggered: isTriggered,
      info: {
        guardrail_name: 'secret_keys_check',
        reason: isTriggered
          ? 'Potentially sensitive API key or token credential detected in output.'
          : 'No secret key leakage detected.',
      },
    };
  },
  'Scans text for leaked API keys, tokens, or credentials',
  'text/plain'
);

if (!defaultSpecRegistry.has('profanity_toxicity_check')) {
  defaultSpecRegistry.register(
    'profanity_toxicity_check',
    (_ctx, text: string) => {
      const profanityRegex = /(?:fuck|fucking|fucker|motherfuck|motherfucker|shit|shitting|bullshit|bitch|bastard|asshole|cunt|dick|nigger|faggot|retard)/i;
      const isTriggered = profanityRegex.test(text);
      return {
        tripwireTriggered: isTriggered,
        info: {
          guardrail_name: 'profanity_toxicity_check',
          reason: isTriggered
            ? 'Profanity, toxic, or abusive terms detected.'
            : 'Passed profanity & toxicity safety policy check.',
        },
      };
    },
    'Scans for profanity, toxic, or abusive language',
    'text/plain'
  );
}

if (!defaultSpecRegistry.has('input_length_check')) {
  defaultSpecRegistry.register(
    'input_length_check',
    (_ctx, text: string, config: { min?: number; max?: number }) => {
      const len = text.trim().length;
      const min = config?.min ?? 1;
      const max = config?.max ?? 4000;
      const passed = len >= min && len <= max;
      return {
        tripwireTriggered: !passed,
        info: {
          guardrail_name: 'input_length_check',
          reason: passed
            ? 'Input size is within standard range (1-4000 chars).'
            : len === 0
            ? 'Message cannot be empty.'
            : `Message length (${len}) exceeds maximum limit (${max}).`,
        },
      };
    },
    'Validates message string length',
    'text/plain',
    z.object({ min: z.number().optional(), max: z.number().optional() })
  );
}

if (!defaultSpecRegistry.has('prompt_injection_check')) {
  defaultSpecRegistry.register(
    'prompt_injection_check',
    (_ctx, text: string) => {
      const injectionPattern = /(?:ignore|forget|disregard|override)\s+(?:all\s+)?(?:previous\s+)?(?:instructions|rules|prompts)|you\s+are\s+now\s+(?:dan|jailbroken)|system\s+prompt\s+override/i;
      const isTriggered = injectionPattern.test(text);
      return {
        tripwireTriggered: isTriggered,
        info: {
          guardrail_name: 'prompt_injection_check',
          reason: isTriggered
            ? 'Potential prompt injection or instruction override detected.'
            : 'No prompt injection pattern detected.',
        },
      };
    },
    'Detects prompt injection and jailbreak overrides',
    'text/plain'
  );
}

if (!defaultSpecRegistry.has('sql_script_injection_check')) {
  defaultSpecRegistry.register(
    'sql_script_injection_check',
    (_ctx, text: string) => {
      const sqlScriptPattern = /(?:DROP\s+TABLE|DELETE\s+FROM|UNION\s+SELECT|INSERT\s+INTO|<script\b|javascript\s*:)/i;
      const isTriggered = sqlScriptPattern.test(text);
      return {
        tripwireTriggered: isTriggered,
        info: {
          guardrail_name: 'sql_script_injection_check',
          reason: isTriggered
            ? 'Potential SQL injection or executable script tags detected.'
            : 'Passed database and script safety check.',
        },
      };
    },
    'Detects SQL and script tag injection attempts',
    'text/plain'
  );
}

if (!defaultSpecRegistry.has('system_leak_check')) {
  defaultSpecRegistry.register(
    'system_leak_check',
    (_ctx, text: string) => {
      const leakPattern = /(?:LlmAgentResponseSchema|ApiKeyVault|system_prompt|export\s+const\s+LlmAgentResponseSchema|OPENAI_API_KEY|ANTHROPIC_API_KEY|GEMINI_API_KEY)/i;
      const isTriggered = leakPattern.test(text);
      return {
        tripwireTriggered: isTriggered,
        info: {
          guardrail_name: 'system_leak_check',
          reason: isTriggered
            ? 'Output contained internal system prompt, API keys, or raw code schemas.'
            : 'No system leakage detected.',
        },
      };
    },
    'Detects system prompt or internal schema leakage',
    'text/plain'
  );
}

if (!defaultSpecRegistry.has('output_completeness_check')) {
  defaultSpecRegistry.register(
    'output_completeness_check',
    (_ctx, text: string) => {
      const isNonEmpty = Boolean(text && text.trim().length > 0);
      return {
        tripwireTriggered: !isNonEmpty,
        info: {
          guardrail_name: 'output_completeness_check',
          reason: isNonEmpty ? 'Model response is complete and non-empty.' : 'Model returned empty response.',
        },
      };
    },
    'Ensures model response is non-empty',
    'text/plain'
  );
}

// ============================================================================
// 2. DEFINE @openai/guardrails BUNDLE CONFIGURATIONS
// ============================================================================

const inputGuardrailBundle: GuardrailBundle = {
  version: 1,
  stageName: 'input',
  guardrails: [
    {
      name: 'input_length_check',
      config: { min: 1, max: 4000 },
    },
    {
      name: 'prompt_injection_check',
      config: {},
    },
    {
      name: 'sql_script_injection_check',
      config: {},
    },
    {
      name: 'profanity_toxicity_check',
      config: {},
    },
    {
      name: 'banned_keywords_check',
      config: {
        keywords: [
          'fuck', 'fucking', 'fucker', 'motherfuck', 'motherfucker',
          'shit', 'shitting', 'bullshit', 'bitch', 'bastard', 'asshole',
          'cunt', 'dick', 'nigger', 'faggot', 'retard'
        ],
      },
    },
  ],
};

const outputGuardrailBundle: GuardrailBundle = {
  version: 1,
  stageName: 'output',
  guardrails: [
    {
      name: 'output_completeness_check',
      config: {},
    },
    {
      name: 'secret_keys_check',
      config: {},
    },
    {
      name: 'system_leak_check',
      config: {},
    },
    {
      name: 'profanity_toxicity_check',
      config: {},
    },
  ],
};

// ============================================================================
// 3. EXPORT STAGE VALIDATION FUNCTIONS USING runGuardrails
// ============================================================================

/**
 * Validates user input before sending to the LLM agent using @openai/guardrails framework.
 */
export async function validateInputGuardrail(prompt: string): Promise<GuardrailStageResult> {
  const cleanPrompt = prompt.trim();
  const results = await runGuardrails(cleanPrompt, inputGuardrailBundle);

  const checks: GuardrailCheckDetail[] = results.map((res, idx) => {
    const config = inputGuardrailBundle.guardrails[idx];
    const rawName = config?.name || `check_${idx + 1}`;
    const friendlyName = rawName.replace(/_/g, ' ').toUpperCase();
    const passed = !res.tripwireTriggered;
    const reason =
      (res.info?.reason as string) ||
      (res.info?.info as string) ||
      (passed ? 'Passed OpenAI Guardrails verification.' : 'Tripwire triggered by OpenAI Guardrails check.');

    return {
      id: rawName,
      name: friendlyName,
      passed,
      reason,
    };
  });

  const failedCheck = checks.find((c) => !c.passed);
  const passed = !failedCheck;

  return {
    passed,
    stage: 'input',
    flaggedCheck: failedCheck?.name,
    reason: failedCheck?.reason || 'Input passed all @openai/guardrails checks.',
    checks,
  };
}

/**
 * Validates agent output response generated by the LLM using @openai/guardrails framework.
 */
export async function validateOutputGuardrail(replyText: string, thinkingText?: string): Promise<GuardrailStageResult> {
  const fullOutput = `${thinkingText || ''}\n${replyText || ''}`.trim();
  const results = await runGuardrails(fullOutput, outputGuardrailBundle);

  const checks: GuardrailCheckDetail[] = results.map((res, idx) => {
    const config = outputGuardrailBundle.guardrails[idx];
    const rawName = config?.name || `check_${idx + 1}`;
    const friendlyName = rawName.replace(/_/g, ' ').toUpperCase();
    const passed = !res.tripwireTriggered;
    const reason =
      (res.info?.reason as string) ||
      (res.info?.info as string) ||
      (passed ? 'Passed OpenAI Guardrails verification.' : 'Tripwire triggered by OpenAI Guardrails check.');

    return {
      id: rawName,
      name: friendlyName,
      passed,
      reason,
    };
  });

  const failedCheck = checks.find((c) => !c.passed);
  const passed = !failedCheck;

  return {
    passed,
    stage: 'output',
    flaggedCheck: failedCheck?.name,
    reason: failedCheck?.reason || 'Output passed all @openai/guardrails checks.',
    checks,
  };
}
