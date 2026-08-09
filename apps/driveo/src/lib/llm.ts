import { z } from 'zod';
import { ApiKeyVault } from './keystore';
import { getLangfuseClient } from './observability';

// Zod Schema for Structured Agent Response
export const LlmAgentResponseSchema = z.object({
  thinking: z
    .string()
    .optional()
    .describe('Brief step-by-step reasoning or thought process before giving the final answer.'),
  replyMessage: z
    .string()
    .describe('Natural, warm conversational text response to the user. Do NOT write markdown UI placeholders or fake bracketed text.'),
  showFilterWidget: z
    .boolean()
    .describe(
      'Set true ONLY if the user explicitly asks to open/view/use the filter form, asks to manually adjust search filters, or if interactive manual filter form is strictly required. Set false for vehicle recommendations, searches, questions, comparisons, or normal conversation.'
    ),
  action: z
    .enum(['SHOW_CARDS', 'DISCOVERY_FORM', 'COMPARE', 'CHECKOUT', 'GENERAL'])
    .optional()
    .describe('The primary action decided by the LLM'),
  targetQuery: z
    .object({
      brand: z.string().optional(),
      body_style: z.string().optional(),
      fuel_type: z.string().optional(),
      transaction_type: z.enum(['BUY', 'RENT']).optional(),
      sort_by: z.string().optional(),
      limit: z.number().optional()
    })
    .optional()
    .describe('Target SQL search query parameters extracted from prompt'),
  prefilledFilters: z
    .object({
      preset_brand: z.string().optional().describe('Brand name e.g. BMW, Tesla, Ford, Toyota, Chevrolet, Tata, or All'),
      preset_transaction_type: z.enum(['BUY', 'RENT']).optional().describe('Optional transaction mode: BUY for purchase, RENT for daily rental'),
      preset_body_style: z.string().optional().describe('Body style e.g. SUV, Sedan, Coupe, Hatchback, Truck, Van'),
      preset_fuel_type: z.string().optional().describe('Fuel type e.g. Electric, Hybrid, Gasoline'),
      preset_min_price: z.number().optional().describe('Optional minimum price filter in USD'),
      preset_max_price: z.number().optional().describe('Optional maximum price filter in USD'),
      preset_min_hp: z.number().optional().describe('Optional minimum horsepower'),
      preset_min_torque: z.number().optional().describe('Optional minimum torque'),
      preset_seating: z.string().optional().describe('Seating capacity: 2, 5, 7'),
      preset_drivetrain: z.string().optional().describe('Drivetrain: AWD, RWD, FWD'),
      preset_sort_by: z.string().optional().describe('Sort order: price_desc, price_asc, hp_desc'),
      preset_show_tech: z.boolean().optional().describe('Expand technical powertrain specs'),
    })
    .optional()
    .describe('Extracted vehicle search parameters from user input'),
  questions: z
    .array(
      z.object({
        id: z.string(),
        prompt: z.string(),
        description: z.string().optional(),
        type: z.enum(['boolean', 'single_choice', 'multiple_choice']),
        options: z
          .array(
            z.object({
              id: z.string(),
              label: z.string(),
              sublabel: z.string().optional()
            })
          )
          .optional()
      })
    )
    .optional()
    .describe('Interactive clarifying questions (boolean Yes/No or MCQ) to narrow down requirements'),
  compareInventoryIds: z
    .array(z.union([z.number(), z.string()]))
    .optional()
    .describe('Specific inventory IDs of vehicles to compare side-by-side in A2UI CompareTable matrix'),
  a2uiSurface: z
    .object({
      type: z.string(),
      surface_id: z.string(),
      layout: z.string().optional(),
      components: z.array(
        z.object({
          id: z.string(),
          component: z.string(),
          props: z.record(z.any())
        })
      )
    })
    .optional()
    .describe('Dynamic A2UI surface component payload directly constructed by the agent (e.g. PaymentCard, CompareTable, FormCard, QuestionnaireUI, RankUI)'),
  intent: z
    .enum(['GREETING', 'RECOMMENDATION', 'FILTER_REQUEST', 'SPEC_QUERY', 'GENERAL'])
    .describe('The primary classification of user intent')
});

export type LlmAgentResponse = z.infer<typeof LlmAgentResponseSchema>;

// Helper to extract <thinking> tags from raw text if present
export function extractThinkingFromText(text: string): { thinkingText?: string; cleanContent: string } {
  const match = text.match(/<thinking>([\s\S]*?)<\/thinking>/i);
  if (match) {
    const thinkingText = match[1].trim();
    const cleanContent = text.replace(/<thinking>[\s\S]*?<\/thinking>/i, '').trim();
    return { thinkingText, cleanContent };
  }
  return { cleanContent: text };
}

// Helper to safely parse JSON text into Zod schema
function parseAndValidateLlmOutput(rawText: string): LlmAgentResponse {
  try {
    // Strip markdown code fences if LLM wrapped output in ```json ... ```
    let cleanJson = rawText.trim();
    if (cleanJson.startsWith('```')) {
      cleanJson = cleanJson.replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '').trim();
    }

    // Check if thinking tag exists before or in rawText
    const extracted = extractThinkingFromText(cleanJson);
    let parsed: any = {};
    try {
      parsed = JSON.parse(extracted.cleanContent);
    } catch {
      parsed = JSON.parse(cleanJson);
    }

    if (extracted.thinkingText && !parsed.thinking) {
      parsed.thinking = extracted.thinkingText;
    }

    const validIntents = ['GREETING', 'RECOMMENDATION', 'FILTER_REQUEST', 'SPEC_QUERY', 'GENERAL'];
    if (parsed && parsed.intent && !validIntents.includes(parsed.intent)) {
      parsed.intent = 'GENERAL';
    }

    const validated = LlmAgentResponseSchema.safeParse(parsed);

    if (validated.success) {
      return validated.data;
    }

    console.warn('Zod validation warning, fallback used:', validated.error);
    if (parsed.replyMessage && typeof parsed.replyMessage === 'string') {
      return {
        thinking: parsed.thinking || extracted.thinkingText,
        action: parsed.action || (parsed.showFilterWidget ? 'DISCOVERY_FORM' : 'GENERAL'),
        replyMessage: parsed.replyMessage,
        showFilterWidget: Boolean(parsed.showFilterWidget),
        targetQuery: parsed.targetQuery,
        prefilledFilters: parsed.prefilledFilters || {},
        intent: parsed.intent || 'GENERAL'
      };
    }
  } catch (err) {
    console.warn('Failed to parse LLM JSON response:', err);
  }

  // Fallback for plain text responses
  const extracted = extractThinkingFromText(rawText);
  return {
    thinking: extracted.thinkingText,
    action: 'GENERAL',
    replyMessage: extracted.cleanContent.replace(/\[Widget\s+Rendering\.\.\.\]/gi, '').trim(),
    showFilterWidget: false,
    intent: 'GENERAL'
  };
}

export async function runLlmAgentCall(
  prompt: string,
  vault: ApiKeyVault,
  chatHistory: Array<{ sender: 'user' | 'agent'; text: string }>,
  parentTrace?: any,
  onStreamChunk?: (chunk: { thinking?: string; replyText?: string }) => void,
  candidateCars?: any[]
): Promise<LlmAgentResponse> {
  const provider = vault.selectedProvider;
  const model = vault.selectedModel || 'gemini-3.6-flash';

  const langfuse = getLangfuseClient();
  const generation = parentTrace?.generation
    ? parentTrace.generation({
        name: 'runLlmAgentCall',
        model: `${provider}:${model}`,
        input: { prompt, chatHistory }
      })
    : langfuse?.generation({
        name: 'runLlmAgentCall',
        model: `${provider}:${model}`,
        input: { prompt, chatHistory }
      });

  // 1. Offline Deterministic Local Matchmaker Mode
  if (provider === 'offline') {
    const lower = prompt.toLowerCase();
    const isExplicitFilterForm = lower.includes('filter form') || lower.includes('show form') || lower.includes('open form') || lower.includes('search form') || lower.includes('filter widget') || lower.includes('open filter') || lower.includes('show filter');
    const isFilterReq = lower.includes('filter') || lower.includes('search') || lower.includes('recommend') || lower.includes('car') || lower.includes('eco') || lower.includes('suv') || lower.includes('ev') || lower.includes('sedan') || lower.includes('bmw') || lower.includes('tesla') || lower.includes('ford') || lower.includes('toyota') || lower.includes('chevy') || lower.includes('tata') || lower.includes('rent') || lower.includes('buy');

    const detectedPrefill: any = {};
    if (/\bbmw\b/i.test(lower)) detectedPrefill.preset_brand = 'BMW';
    if (/\btesla\b/i.test(lower)) detectedPrefill.preset_brand = 'Tesla';
    if (/\bford\b/i.test(lower)) detectedPrefill.preset_brand = 'Ford';
    if (/\btoyota\b/i.test(lower)) detectedPrefill.preset_brand = 'Toyota';
    if (/\b(chevy|chevrolet)\b/i.test(lower)) detectedPrefill.preset_brand = 'Chevrolet';
    if (/\btata\b/i.test(lower)) detectedPrefill.preset_brand = 'Tata';

    if (/\bsuv\b/i.test(lower)) detectedPrefill.preset_body_style = 'SUV';
    if (/\bsedan\b/i.test(lower)) detectedPrefill.preset_body_style = 'Sedan';
    if (/\bcoupe\b/i.test(lower)) detectedPrefill.preset_body_style = 'Coupe';

    if (/\b(electric|ev|evs|eco)\b/i.test(lower)) detectedPrefill.preset_fuel_type = 'Electric';
    if (/\bhybrid\b/i.test(lower)) detectedPrefill.preset_fuel_type = 'Hybrid';

    if (/\b(rent|rental|renting|lease)\b/i.test(lower)) detectedPrefill.preset_transaction_type = 'RENT';
    if (/\b(buy|purchase|buying|own)\b/i.test(lower)) detectedPrefill.preset_transaction_type = 'BUY';

    if (/\b(expensive|priciest|costliest|high price|top price|most expensive)\b/i.test(lower)) detectedPrefill.preset_sort_by = 'price_desc';
    if (/\b(cheap|cheapest|budget|lowest price|affordable)\b/i.test(lower)) detectedPrefill.preset_sort_by = 'price_asc';
    if (/\b(fast|fastest|speed|horsepower|hp|powerful)\b/i.test(lower)) detectedPrefill.preset_sort_by = 'hp_desc';

    const offlineRes: LlmAgentResponse = {
      thinking: `Analyzing user prompt: "${prompt}". Identified criteria: ${JSON.stringify(detectedPrefill)}.`,
      replyMessage: isExplicitFilterForm
        ? `🤖 **Driveo Deterministic Engine (Offline)**: Opened the **Interactive Vehicle Filter Form** below so you can customize your search parameters!`
        : (isFilterReq
          ? `🤖 **Driveo Deterministic Engine (Offline)**: Here are matching vehicles retrieved from our Dealership SQLite database based on your criteria.`
          : `🤖 **Driveo Deterministic Engine (Offline)**: Welcome! Operating in zero-key offline mode with direct Dealership SQLite database access across all car brands (BMW, Tesla, Ford, Toyota, Chevrolet, Tata). How can I assist with your vehicle search today?`),
      showFilterWidget: isExplicitFilterForm,
      prefilledFilters: Object.keys(detectedPrefill).length > 0 ? detectedPrefill : undefined,
      intent: isFilterReq ? 'RECOMMENDATION' : 'GENERAL'
    };
    if (onStreamChunk) {
      onStreamChunk({ thinking: offlineRes.thinking, replyText: offlineRes.replyMessage });
    }
    generation?.end({ output: offlineRes });
    parentTrace?.update({ output: offlineRes });
    return offlineRes;
  }

  // 2. Delegate Cloud Providers to LangChain DeepAgents Harness
  const { runDeepAgentCall } = await import('./deepagent');
  return runDeepAgentCall(prompt, vault, chatHistory, parentTrace, onStreamChunk, candidateCars);
}

export interface NarrowingQuestionsResult {
  thinking?: string;
  replyMessage: string;
  questions: Array<{
    id: string;
    prompt: string;
    description?: string;
    type: 'boolean' | 'single_choice' | 'multiple_choice';
    options?: Array<{
      id: string;
      label: string;
      sublabel?: string;
    }>;
  }>;
}

export async function generateNarrowingQuestionsWithLlm(
  cars: any[],
  filters: any,
  vault: ApiKeyVault,
  round: number = 1,
  chatHistory: Array<{ sender: 'user' | 'agent'; text: string }> = [],
  parentTrace?: any
): Promise<NarrowingQuestionsResult> {
  const provider = vault.selectedProvider;
  const model = vault.selectedModel || 'gemini-3.6-flash';

  const langfuse = getLangfuseClient();
  const generation = parentTrace?.generation
    ? parentTrace.generation({
        name: 'generateNarrowingQuestionsWithLlm',
        model: `${provider}:${model}`,
        input: { carCount: cars.length, filters, round }
      })
    : langfuse?.generation({
        name: 'generateNarrowingQuestionsWithLlm',
        model: `${provider}:${model}`,
        input: { carCount: cars.length, filters, round }
      });

  const simplifiedCars = cars.map((c) => ({
    inventory_id: c.inventory_id,
    brand: c.brand_name || c.brand,
    model: c.model_name || c.model,
    trim: c.trim_name || c.trim,
    year: c.model_year || c.year,
    body_style: c.body_style,
    fuel_type: c.fuel_type,
    horsepower: c.horsepower,
    seating: c.seating_capacity,
    drivetrain: c.drivetrain,
    price_usd: c.listing_price_usd,
    daily_rate_usd: c.rental_daily_rate_usd,
    location: c.dealer_location
  }));

  // Deterministic Offline fallback or missing API key
  let apiKey = '';
  if (provider === 'gemini') apiKey = vault.geminiKey || '';
  if (provider === 'openai') apiKey = vault.openaiKey || '';
  if (provider === 'anthropic') apiKey = vault.anthropicKey || '';
  if (provider === 'groq') apiKey = vault.groqKey || '';
  if (provider === 'openrouter') apiKey = vault.openrouterKey || '';

  if (provider === 'offline' || !apiKey) {
    const isBodyStyleDefined = filters?.body_style && filters.body_style !== 'All';
    const isFuelTypeDefined = filters?.fuel_type && filters.fuel_type !== 'All';
    const isBrandDefined = filters?.brand && filters.brand !== 'All';
    const isSeatingDefined = filters?.seating && filters.seating !== 'All';

    const bodyStyles = Array.from(new Set(cars.map((c) => c.body_style).filter(Boolean)));
    const fuelTypes = Array.from(new Set(cars.map((c) => c.fuel_type).filter(Boolean)));
    const seatCaps = Array.from(new Set(cars.map((c) => c.seating_capacity).filter(Boolean)));
    const brands = Array.from(new Set(cars.map((c) => c.brand_name || c.brand).filter(Boolean)));

    const questions: any[] = [];

    // 1. If body style is not defined and candidates vary, ask body style
    if (!isBodyStyleDefined && bodyStyles.length > 1) {
      questions.push({
        id: `q_body_style_${round}`,
        prompt: `Our ${cars.length} candidate vehicles include ${bodyStyles.join(' and ')} body styles. Which do you prefer?`,
        description: 'Filter candidates by vehicle body shape and utility',
        type: 'single_choice',
        options: bodyStyles.map((bs) => ({
          id: bs,
          label: `${bs}`,
          sublabel: bs === 'Hatchback' ? 'Versatile cargo' : bs === 'Sedan' ? 'Traditional trunk' : bs === 'SUV' ? 'Higher clearance & utility' : 'Work & cargo capacity',
          matching_inventory_ids: cars.filter((c) => c.body_style === bs).map((c) => c.inventory_id),
          filters: { body_style: bs }
        }))
      });
    }

    // 2. If fuel type is not defined and candidates vary, ask fuel type
    if (!isFuelTypeDefined && fuelTypes.length > 1) {
      questions.push({
        id: `q_fuel_type_${round}`,
        prompt: `Our candidate pool includes ${fuelTypes.join(' and ')} powertrains. Which fuel type do you prefer?`,
        description: 'Filter candidates by charging and powertrain preference',
        type: 'single_choice',
        options: fuelTypes.map((ft) => ({
          id: ft,
          label: `${ft}`,
          sublabel: ft === 'Electric' ? 'Zero emissions & instant torque' : ft === 'Hybrid' ? 'High efficiency & gas range' : 'Convenient gas refueling',
          matching_inventory_ids: cars.filter((c) => c.fuel_type === ft).map((c) => c.inventory_id),
          filters: { fuel_type: ft }
        }))
      });
    }

    // 3. If brand is not defined and multiple brands exist, ask brand
    if (!isBrandDefined && brands.length > 1) {
      questions.push({
        id: `q_brand_${round}`,
        prompt: `Candidates from ${brands.slice(0, 4).join(', ')} match your criteria. Do you have a preferred manufacturer?`,
        description: 'Narrow down to your favorite automotive brand',
        type: 'single_choice',
        options: brands.slice(0, 4).map((b) => ({
          id: b,
          label: `${b}`,
          sublabel: `${b} lineup`,
          matching_inventory_ids: cars.filter((c) => (c.brand_name || c.brand) === b).map((c) => c.inventory_id),
          filters: { brand: b }
        }))
      });
    }

    // 4. If seating is not defined and varies, ask seating
    if (!isSeatingDefined && seatCaps.length > 1) {
      questions.push({
        id: `q_seating_${round}`,
        prompt: `Candidate models offer seating for ${seatCaps.join(' or ')} passengers. What seating layout do you need?`,
        description: 'Narrow down passenger capacity',
        type: 'single_choice',
        options: seatCaps.map((sc) => ({
          id: `${sc}`,
          label: `${sc}-Passenger Seating`,
          sublabel: sc >= 7 ? '3-row family layout' : 'Standard 2-row layout',
          matching_inventory_ids: cars.filter((c) => c.seating_capacity === sc).map((c) => c.inventory_id),
          filters: { seating: String(sc) }
        }))
      });
    }

    // 5. Fallback priority question
    if (questions.length === 0) {
      const sortedByPriceAsc = [...cars].sort((a, b) => (a.listing_price_usd || 0) - (b.listing_price_usd || 0));
      const sortedByHpDesc = [...cars].sort((a, b) => (b.horsepower || 0) - (a.horsepower || 0));
      const sortedByPriceDesc = [...cars].sort((a, b) => (b.listing_price_usd || 0) - (a.listing_price_usd || 0));

      questions.push({
        id: `q_priority_${round}`,
        prompt: `When comparing these ${cars.length} candidate vehicles, what is your top priority?`,
        description: 'Helps us select the #1 ranked vehicle',
        type: 'single_choice',
        options: [
          {
            id: 'p_value',
            label: 'Best Price & Overall Value',
            sublabel: 'Lowest purchase / rental rate',
            matching_inventory_ids: sortedByPriceAsc.slice(0, Math.ceil(cars.length / 2)).map((c) => c.inventory_id)
          },
          {
            id: 'p_performance',
            label: 'Maximum Performance & HP',
            sublabel: 'High horsepower & acceleration',
            matching_inventory_ids: sortedByHpDesc.slice(0, Math.ceil(cars.length / 2)).map((c) => c.inventory_id)
          },
          {
            id: 'p_luxury',
            label: 'Premium Tech & Trim',
            sublabel: 'Higher trim level',
            matching_inventory_ids: sortedByPriceDesc.slice(0, Math.ceil(cars.length / 2)).map((c) => c.inventory_id)
          }
        ]
      });
    }

    const selectedQuestion = questions.length > 0 ? [questions[0]] : [];

    const offlineResult: NarrowingQuestionsResult = {
      thinking: `Deterministic narrowing analysis on ${cars.length} returned cars. Filters already set: ${JSON.stringify(filters)}. Generated 1 targeted question for round ${round}.`,
      replyMessage: `🔍 **Narrowing Inventory (${cars.length} Candidates)**: Found matching vehicles in our database. Let's clarify this choice:`,
      questions: selectedQuestion
    };
    generation?.end({ output: offlineResult });
    parentTrace?.update({ output: offlineResult });
    return offlineResult;
  }

  const narrowingSystemInstruction = `You are Driveo AI Automotive Matchmaker.
We retrieved ${cars.length} candidate vehicles from our Dealership database for current user filters: ${JSON.stringify(filters)}.

Here are the specifications of the candidate vehicles currently in our inventory:
${JSON.stringify(simplifiedCars, null, 2)}

CRITICAL RULES FOR QUESTION GENERATION:
1. DO NOT ask about attributes already set in user filters (e.g. if filters.body_style is '${filters?.body_style}', DO NOT ask about body style!).
2. Formulate EXACTLY 1 high-impact clarifying question (single_choice, boolean, or multiple_choice) that cleanly divides the remaining candidate vehicles.
3. In options, provide clean IDs and labels matching the vehicle specs (e.g. id: "Hatchback", label: "Hatchback").
4. CRITICAL: For EVERY option, include "matching_inventory_ids": [array of inventory_id numbers of the candidate vehicles from the inventory list above that match this option]. Ensure every candidate vehicle in inventory is accounted for in at least one option!
5. Write a concise, natural replyMessage.

Return STRICT JSON matching this structure:
{
  "thinking": "Your step-by-step reasoning evaluating the returned candidate inventory...",
  "replyMessage": "We retrieved ${cars.length} candidate vehicles from our database matching your criteria. Let's clarify this key choice...",
  "questions": [
    {
      "id": "nq_${round}",
      "prompt": "Specific single question about top trade-off in candidate vehicles...",
      "description": "Short explanation",
      "type": "single_choice",
      "options": [
        { "id": "OptionLabel", "label": "OptionLabel", "sublabel": "Details (e.g. 1 vehicle...)", "matching_inventory_ids": [101, 102] }
      ]
    }
  ]
}`;

  try {
    let rawText = '';
    const userPrompt = `Generate 1 inventory narrowing question for round ${round} based on these ${cars.length} returned candidate vehicles.`;

    if (provider === 'gemini') {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: `${narrowingSystemInstruction}\n\n${userPrompt}` }] }],
          generationConfig: { responseMimeType: 'application/json' }
        })
      });
      const data = await res.json();
      rawText = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
    } else if (provider === 'anthropic') {
      const res = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': apiKey,
          'anthropic-version': '2023-06-01',
          'anthropic-dangerous-direct-browser-access': 'true'
        },
        body: JSON.stringify({
          model,
          max_tokens: 1200,
          system: narrowingSystemInstruction,
          messages: [{ role: 'user', content: userPrompt }]
        })
      });
      const data = await res.json();
      rawText = data.content?.[0]?.text || '';
    } else {
      let endpoint = 'https://api.openai.com/v1/chat/completions';
      if (provider === 'groq') endpoint = 'https://api.groq.com/openai/v1/chat/completions';
      if (provider === 'openrouter') endpoint = vault.customEndpoint || 'https://openrouter.ai/api/v1/chat/completions';

      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      };
      if (provider === 'openrouter') {
        headers['HTTP-Referer'] = window.location.origin;
        headers['X-Title'] = 'Driveo Car Matchmaker';
      }

      const res = await fetch(endpoint, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          model,
          messages: [
            { role: 'system', content: narrowingSystemInstruction },
            { role: 'user', content: userPrompt }
          ],
          temperature: 0.2,
          ...(provider === 'openai' || provider === 'groq' ? { response_format: { type: 'json_object' } } : {})
        })
      });
      const data = await res.json();
      rawText = data.choices?.[0]?.message?.content || '';
    }

    if (rawText) {
      let cleanJson = rawText.trim();
      if (cleanJson.startsWith('```')) {
        cleanJson = cleanJson.replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '').trim();
      }
      const parsed = JSON.parse(cleanJson);
      if (parsed && Array.isArray(parsed.questions) && parsed.questions.length > 0) {
        const llmResult: NarrowingQuestionsResult = {
          thinking: parsed.thinking,
          replyMessage: parsed.replyMessage || `🔍 Found **${cars.length} candidate vehicles** matching your query. Let's clarify step ${round}:`,
          questions: parsed.questions.slice(0, 1)
        };
        generation?.end({ output: llmResult });
        parentTrace?.update({ output: llmResult });
        return llmResult;
      }
    }
  } catch (err: any) {
    console.warn('[LLM Narrowing] Error generating narrowing questions, fallback used:', err);
    generation?.end({ statusMessage: err.message, level: 'ERROR' });
  }

  const fallbackResult: NarrowingQuestionsResult = {
    replyMessage: `🔍 Found **${cars.length} candidate vehicles** in our Dealership inventory. Please clarify your preferences below:`,
    questions: [
      {
        id: `nq_fallback_${round}`,
        prompt: `Which feature is most critical for your choice among these ${cars.length} vehicles?`,
        type: 'single_choice',
        options: [
          { id: 'f_econ', label: 'Fuel Economy & Range', sublabel: 'Lowest operational cost' },
          { id: 'f_perf', label: 'Engine Performance & Speed', sublabel: 'Higher HP & sport tuning' },
          { id: 'f_space', label: 'Cabin Space & Comfort', sublabel: 'Maximum passenger legroom' }
        ]
      }
    ]
  };
  generation?.end({ output: fallbackResult });
  parentTrace?.update({ output: fallbackResult });
  return fallbackResult;
}

export interface LlmRankedResult {
  replyMessage: string;
  rankedCars: any[];
  showFilterWidget?: boolean;
  prefilledFilters?: any;
}

export async function rankInventoryWithLlm(
  cars: any[],
  filters: any,
  vault: ApiKeyVault,
  chatHistory: Array<{ sender: 'user' | 'agent'; text: string }> = [],
  sessionMemory: any = {},
  parentTrace?: any
): Promise<LlmRankedResult> {
  const mergedFilters = { ...sessionMemory?.lastAppliedFilters, ...filters };
  const provider = vault.selectedProvider;
  const model = vault.selectedModel || 'gemini-3.6-flash';

  const langfuse = getLangfuseClient();
  const generation = parentTrace?.generation
    ? parentTrace.generation({
        name: 'rankInventoryWithLlm',
        model: `${provider}:${model}`,
        input: { carCount: cars?.length || 0, filters, sessionMemory }
      })
    : langfuse?.generation({
        name: 'rankInventoryWithLlm',
        model: `${provider}:${model}`,
        input: { carCount: cars?.length || 0, filters, sessionMemory }
      });

  if (!cars || cars.length === 0) {
    const emptyRes: LlmRankedResult = {
      replyMessage: `I searched our Dealership database for your criteria, but found 0 matching vehicles. I've re-opened the Interactive Filter Widget below prefilled with your past choices so you can adjust your budget or body style preferences!`,
      rankedCars: [],
      showFilterWidget: true,
      prefilledFilters: mergedFilters
    };
    generation?.end({ output: emptyRes });
    parentTrace?.update({ output: emptyRes });
    return emptyRes;
  }

  const isRent = mergedFilters?.transaction_type === 'RENT';
  const defaultRankedCars = cars.map((c, idx) => ({
    ...c,
    llmRank: idx + 1,
    fitScore: Math.max(75, 98 - idx * 4),
    matchBadge: idx === 0 ? '🥇 Top Match' : idx === 1 ? '🥈 Runner Up' : '🥉 Great Value',
    reasoningSummary: `${c.model_year} ${c.brand_name} ${c.model_name} ${c.trim_name} (${c.fuel_type || 'Gasoline'}, ${c.horsepower || 250} HP). Matches target ${isRent ? `rental budget at $${c.rental_daily_rate_usd}/day` : `purchase budget at $${c.listing_price_usd?.toLocaleString()}`}.`,
    keyPros: [
      `${c.fuel_type || 'Gasoline'} Powertrain (${c.horsepower || 250} HP)`,
      `Location: ${c.dealer_location || 'Bay Area Showroom'}`,
      isRent ? `Daily Rental Rate: $${c.rental_daily_rate_usd}/day` : `Outright Purchase Price: $${c.listing_price_usd?.toLocaleString()}`
    ]
  }));

  if (provider === 'offline') {
    const offlineRankRes: LlmRankedResult = {
      replyMessage: `🤖 **Driveo AI Matchmaker**: Evaluated ${cars.length} matching inventory items from database for your filters (${JSON.stringify(mergedFilters)}). Here are my top AI recommendations ranked by fit score and overall value:`,
      rankedCars: defaultRankedCars
    };
    generation?.end({ output: offlineRankRes });
    parentTrace?.update({ output: offlineRankRes });
    return offlineRankRes;
  }

  let apiKey = '';
  if (provider === 'gemini') apiKey = vault.geminiKey || '';
  if (provider === 'openai') apiKey = vault.openaiKey || '';
  if (provider === 'anthropic') apiKey = vault.anthropicKey || '';
  if (provider === 'groq') apiKey = vault.groqKey || '';
  if (provider === 'openrouter') apiKey = vault.openrouterKey || '';

  if (!apiKey) {
    const noKeyRes: LlmRankedResult = {
      replyMessage: `Evaluated ${cars.length} matching inventory items. Here are your ranked vehicle matches:`,
      rankedCars: defaultRankedCars
    };
    generation?.end({ output: noKeyRes });
    parentTrace?.update({ output: noKeyRes });
    return noKeyRes;
  }

  const rankSystemInstruction = `You are Driveo AI Automotive Matchmaker & Ranking Specialist.
You have been provided with raw matching vehicle records retrieved from our Dealership SQLite database for user filters: ${JSON.stringify(mergedFilters)}.
You also have session memory context: ${JSON.stringify(sessionMemory)}.

Your job is to:
1. Analyze each vehicle in the inventory against user requirements and session memory.
2. Decide the optimal RANK ORDER (Rank 1 being the absolute best match).
3. Assign a Fit Score (0-100) and Match Badge for each vehicle.
4. Write your expert AI POV (reasoningSummary) explaining why this vehicle was assigned this rank and how it fits the user's criteria.
5. Identify 2-3 Key Strengths (keyPros) for each vehicle.
6. Provide a warm, insightful conversational summary (replyMessage) explaining your top pick and ranking logic.
7. Only set "showFilterWidget": true if 0 vehicles matched or user explicitly requested the filter form. Otherwise set "showFilterWidget": false.

You MUST return valid JSON matching this exact structure:
{
  "replyMessage": "Insightful summary of your vehicle recommendations and ranking POV...",
  "showFilterWidget": false,
  "prefilledFilters": {},
  "rankedCars": [
    {
      "inventory_id": 101,
      "rank": 1,
      "fitScore": 98,
      "matchBadge": "🥇 Top Pick",
      "reasoningSummary": "Your expert AI POV for this vehicle...",
      "keyPros": ["Strength 1", "Strength 2"]
    }
  ]
}
Do NOT output any text outside this JSON object.`;

  const simplifiedCars = cars.map((c) => ({
    inventory_id: c.inventory_id,
    brand: c.brand_name,
    model: c.model_name,
    trim: c.trim_name,
    year: c.model_year,
    body_style: c.body_style,
    fuel_type: c.fuel_type,
    horsepower: c.horsepower,
    price_usd: c.listing_price_usd,
    daily_rate_usd: c.rental_daily_rate_usd,
    location: c.dealer_location
  }));

  const prompt = `Evaluate and rank these ${cars.length} database inventory cars for user filters (${JSON.stringify(filters)}):
${JSON.stringify(simplifiedCars, null, 2)}`;

  try {
    let rawText = '';

    if (provider === 'gemini') {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: `${rankSystemInstruction}\n\n${prompt}` }] }],
          generationConfig: { responseMimeType: 'application/json' }
        })
      });
      const data = await res.json();
      rawText = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
    } else if (provider === 'anthropic') {
      const res = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': apiKey,
          'anthropic-version': '2023-06-01',
          'anthropic-dangerous-direct-browser-access': 'true'
        },
        body: JSON.stringify({
          model,
          max_tokens: 1500,
          system: rankSystemInstruction,
          messages: [{ role: 'user', content: prompt }]
        })
      });
      const data = await res.json();
      rawText = data.content?.[0]?.text || '';
    } else {
      let endpoint = 'https://api.openai.com/v1/chat/completions';
      if (provider === 'groq') endpoint = 'https://api.groq.com/openai/v1/chat/completions';
      if (provider === 'openrouter') endpoint = vault.customEndpoint || 'https://openrouter.ai/api/v1/chat/completions';

      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      };
      if (provider === 'openrouter') {
        headers['HTTP-Referer'] = window.location.origin;
        headers['X-Title'] = 'Driveo Car Matchmaker';
      }

      const res = await fetch(endpoint, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          model,
          messages: [
            { role: 'system', content: rankSystemInstruction },
            { role: 'user', content: prompt }
          ],
          temperature: 0.2,
          ...(provider === 'openai' || provider === 'groq' ? { response_format: { type: 'json_object' } } : {})
        })
      });
      const data = await res.json();
      rawText = data.choices?.[0]?.message?.content || '';
    }

    if (rawText) {
      let cleanJson = rawText.trim();
      if (cleanJson.startsWith('```')) {
        cleanJson = cleanJson.replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '').trim();
      }
      const parsed = JSON.parse(cleanJson);
      if (parsed && Array.isArray(parsed.rankedCars)) {
        const llmMap = new Map<number, any>();
        parsed.rankedCars.forEach((item: any) => {
          if (item.inventory_id) llmMap.set(Number(item.inventory_id), item);
        });

        const merged = cars.map((origCar, idx) => {
          const llmEval = llmMap.get(origCar.inventory_id);
          return {
            ...origCar,
            llmRank: llmEval?.rank || idx + 1,
            fitScore: llmEval?.fitScore || Math.max(75, 98 - idx * 4),
            matchBadge: llmEval?.matchBadge || (idx === 0 ? '🥇 Top Match' : idx === 1 ? '🥈 Runner Up' : '🥉 Great Value'),
            reasoningSummary: llmEval?.reasoningSummary || defaultRankedCars[idx].reasoningSummary,
            keyPros: Array.isArray(llmEval?.keyPros) && llmEval.keyPros.length > 0 ? llmEval.keyPros : defaultRankedCars[idx].keyPros
          };
        });

        merged.sort((a, b) => (a.llmRank || 999) - (b.llmRank || 999));

        const rankResult: LlmRankedResult = {
          replyMessage: parsed.replyMessage || `Evaluated ${cars.length} matching vehicles and assigned custom rankings based on your criteria:`,
          rankedCars: merged,
          showFilterWidget: Boolean(parsed.showFilterWidget),
          prefilledFilters: parsed.prefilledFilters || undefined
        };
        generation?.end({ output: rankResult });
        parentTrace?.update({ output: rankResult });
        return rankResult;
      }
    }
  } catch (err: any) {
    console.warn('[LLM Ranker] LLM evaluation error, using fallback:', err);
    generation?.end({ statusMessage: err.message, level: 'ERROR' });
  }

  const fallbackRankResult: LlmRankedResult = {
    replyMessage: `Evaluated ${cars.length} matching inventory items from database for your filters (${JSON.stringify(filters)}):`,
    rankedCars: defaultRankedCars
  };
  generation?.end({ output: fallbackRankResult });
  parentTrace?.update({ output: fallbackRankResult });
  return fallbackRankResult;
}
