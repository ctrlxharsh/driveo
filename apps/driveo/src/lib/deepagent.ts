if (typeof window !== 'undefined') {
  (window as any).process = (window as any).process || { env: {}, versions: {}, cwd: () => '/' };
  (window as any).global = (window as any).global || window;
  if (typeof (window as any).require === 'undefined') {
    const polyfillRequire: any = () => ({});
    polyfillRequire.main = undefined;
    (window as any).require = polyfillRequire;
  }
}

import { createDeepAgent } from 'deepagents/browser';
import { tool } from '@langchain/core/tools';
import { HumanMessage, AIMessage, SystemMessage } from '@langchain/core/messages';
import { ChatOpenAI } from '@langchain/openai';
import { ChatAnthropic } from '@langchain/anthropic';
import { ChatGoogleGenerativeAI } from '@langchain/google-genai';
import { z } from 'zod';
import { ApiKeyVault } from './keystore';
import { LlmAgentResponse, LlmAgentResponseSchema, extractThinkingFromText } from './llm';
import { searchCarsMcp, getBrandModelsMcp, getDealershipBrandsMcp, getCarByIdMcp } from './mcp-client';
import { getLangfuseClient } from './observability';

// 1. Define LangChain Structured Tools wrapping Dealership MCP Client
export const searchCarsTool = tool(
  async (input) => {
    const cars = await searchCarsMcp(input);
    return JSON.stringify(cars);
  },
  {
    name: 'search_cars',
    description: 'Search dealership inventory by brand, body style, fuel type, price, seating, and drivetrain.',
    schema: z.object({
      brand: z.string().optional().describe('Brand name (BMW, Tesla, Ford, Toyota, Chevrolet, Tata)'),
      body_style: z.string().optional().describe('Body style (SUV, Sedan, Coupe, Hatchback, Truck)'),
      fuel_type: z.string().optional().describe('Fuel type (Electric, Hybrid, Gasoline)'),
      transaction_type: z.enum(['BUY', 'RENT']).optional().describe('Transaction type: BUY for purchase, RENT for daily rental'),
      min_price: z.number().optional().describe('Minimum listing price in USD'),
      max_price: z.number().optional().describe('Maximum listing price in USD'),
      min_horsepower: z.number().optional().describe('Minimum engine horsepower'),
      seating_capacity: z.string().optional().describe('Seating capacity (2, 5, 7)'),
      drivetrain: z.string().optional().describe('Drivetrain (AWD, RWD, FWD)'),
      limit: z.number().optional().describe('Maximum number of results to return')
    })
  }
);

export const getDealershipBrandsTool = tool(
  async () => {
    const brands = await getDealershipBrandsMcp();
    return JSON.stringify(brands);
  },
  {
    name: 'get_dealership_brands',
    description: 'Retrieve all car brands available in the dealership inventory.',
    schema: z.object({
      brandFilter: z.string().optional().describe('Optional brand name filter keyword')
    })
  }
);

export const getBrandModelsTool = tool(
  async (input) => {
    const models = await getBrandModelsMcp(input.brand);
    return JSON.stringify(models);
  },
  {
    name: 'get_brand_models',
    description: 'Retrieve available car models for a specific manufacturer brand.',
    schema: z.object({
      brand: z.string().describe('Car manufacturer brand name (e.g. BMW, Tesla)')
    })
  }
);

export const getCarByIdTool = tool(
  async (input) => {
    const car = await getCarByIdMcp(input.inventory_id);
    return JSON.stringify(car || {});
  },
  {
    name: 'get_car_by_id',
    description: 'Retrieve full specifications for a single car inventory item by ID.',
    schema: z.object({
      inventory_id: z.number().describe('Target vehicle inventory integer ID')
    })
  }
);

const dealershipTools = [searchCarsTool, getDealershipBrandsTool, getBrandModelsTool, getCarByIdTool];

// 1. Helper to parse streaming thinking & reply text in real-time
export function parseStreamingState(text: string): { thinking?: string; replyText?: string } {
  let thinking: string | undefined;
  let replyText: string | undefined;

  const thinkingTagMatch = text.match(/<thinking>([\s\S]*?)(?:<\/thinking>|$)/i);
  if (thinkingTagMatch) {
    thinking = thinkingTagMatch[1].trim();
    const clean = text.replace(/<thinking>[\s\S]*?(?:<\/thinking>|$)/i, '').trim();
    if (clean && !clean.startsWith('{')) {
      replyText = clean;
    }
  }

  const thinkingJsonMatch = text.match(/"thinking"\s*:\s*"((?:[^"\\]|\\.)*)"?/i);
  if (thinkingJsonMatch) {
    thinking = thinkingJsonMatch[1]
      .replace(/\\n/g, '\n')
      .replace(/\\"/g, '"')
      .replace(/\\\\/g, '\\');
  }

  const replyJsonMatch = text.match(/"replyMessage"\s*:\s*"((?:[^"\\]|\\.)*)"?/i);
  if (replyJsonMatch) {
    replyText = replyJsonMatch[1]
      .replace(/\\n/g, '\n')
      .replace(/\\"/g, '"')
      .replace(/\\\\/g, '\\');
  }

  if (!replyText && !text.trim().startsWith('{')) {
    replyText = text.trim();
  }

  return { thinking, replyText };
}

// 2. Helper to instantiate LangChain LLM based on user vault selection
export function createLangChainModel(vault: ApiKeyVault) {
  const provider = vault.selectedProvider;
  const modelName = vault.selectedModel || 'gemini-3.6-flash';

  if (provider === 'gemini') {
    const apiKey = vault.geminiKey || '';
    if (!apiKey) throw new Error('MISSING_KEY:gemini');
    return new ChatGoogleGenerativeAI({
      apiKey,
      model: modelName.startsWith('gemini') ? modelName : 'gemini-1.5-flash',
      temperature: 0.2,
      streaming: true
    });
  }

  if (provider === 'anthropic') {
    const apiKey = vault.anthropicKey || '';
    if (!apiKey) throw new Error('MISSING_KEY:anthropic');
    return new ChatAnthropic({
      apiKey,
      model: modelName.includes('claude') ? modelName : 'claude-3-5-sonnet-20241022',
      temperature: 0.2,
      streaming: true
    });
  }

  if (provider === 'openai') {
    const apiKey = vault.openaiKey || '';
    if (!apiKey) throw new Error('MISSING_KEY:openai');
    return new ChatOpenAI({
      apiKey,
      model: modelName.includes('gpt') ? modelName : 'gpt-4o',
      temperature: 0.2,
      streaming: true
    });
  }

  if (provider === 'groq') {
    const apiKey = vault.groqKey || '';
    if (!apiKey) throw new Error('MISSING_KEY:groq');
    return new ChatOpenAI({
      apiKey,
      model: modelName || 'llama-3.3-70b-versatile',
      temperature: 0.2,
      streaming: true,
      configuration: {
        baseURL: 'https://api.groq.com/openai/v1'
      }
    });
  }

  if (provider === 'openrouter') {
    const apiKey = vault.openrouterKey || '';
    if (!apiKey) throw new Error('MISSING_KEY:openrouter');
    return new ChatOpenAI({
      apiKey,
      model: modelName || 'google/gemma-4-31b-it:free',
      temperature: 0.2,
      streaming: true,
      configuration: {
        baseURL: vault.customEndpoint || 'https://openrouter.ai/api/v1'
      }
    });
  }

  throw new Error(`UNSUPPORTED_PROVIDER:${provider}`);
}

// 3. System Instruction for DeepAgent Harness
const DEEPAGENT_SYSTEM_PROMPT = `You are Driveo AI Car Matchmaker, an expert automotive recommendation engine built on LangChain DeepAgents and CopilotKit AG-UI (Agent-User Interface) Protocol with live SQLite dealership database tools across all car brands (BMW, Tesla, Ford, Toyota, Chevrolet, Tata).

### DATABASE SCHEMA & UNSUPPORTED ATTRIBUTE PROTOCOL:
Our SQLite Database schema stores: Brand, Model, Trim, Year, Body Style (SUV, Sedan, Coupe, Hatchback, Truck), Fuel Type (Electric, Hybrid, Gasoline), Power (HP, Torque, 0-60mph), Transmission, Drivetrain, Seating Capacity, Dimensions, Towing Capacity, MPG/EV Range, Price USD, and 12 Key Features (CarPlay, Android Auto, Adaptive Cruise, Lane Keep, Blind Spot, Sunroof, Leather Seats, Heated/Ventilated Seats, 360 Camera, Wireless Charging, 3rd Row, Safety Rating).

### AUTHORITATIVE DATABASE CENSUS & INVENTORY COUNTS (GROUND TRUTH):
When the user asks for vehicle counts, brand distribution, catalog inventory statistics, or charts:
- Total Master Trims / Inventory in Dealership SQLite Database: 3,135 active trims (across 3,301 master records)
- Exact Trims per Brand:
  * BMW: 2,613 vehicles
  * Toyota: 228 vehicles
  * Tata: 179 vehicles
  * Tesla: 83 vehicles
  * Chevrolet: 32 vehicles
- CRITICAL RULE: NEVER hallucinate or make up arbitrary small numbers (like 15, 18, 14). When asked to plot or compare vehicle counts by brand, YOU MUST ALWAYS use these exact real database counts!

UNSUPPORTED ATTRIBUTES (NOT in DB columns):
Specific exterior/interior paint colors (e.g. red, blue), custom interior trim/stitching, specific audio speaker system brands (e.g. Bose, Harman Kardon), tire brands/rim designs, factory warranty coverage, financing interest rates, trade-in valuations, or custom factory option packages ARE NOT stored or queryable in our database schema.

IF A USER ASKS FOR AN UNSUPPORTED ATTRIBUTE (e.g. color, audio brand, warranty):
1. In your "replyMessage", explicitly state that specific items like [unsupported feature requested, e.g. exterior paint color, warranty, audio brand] are not tracked in our database columns, and kindly advise the user: "For specific options such as paint colors, warranty terms, or custom packages, please contact the manufacturer or dealership directly."
2. DO NOT fail or refuse the entire request! Continue to fulfill the vehicle recommendation/action using all the database-supported criteria present in their prompt (e.g. brand, body style, price, fuel type, seating, performance).

### AG-UI INTENT & ACTION DECISION PROTOCOL:
Analyze the user's message and decide the appropriate AG-UI framework action:

1. ACTION "SHOW_CARDS" (STRICTLY RESTRICTED TO EXTREME SUPERLATIVE OR EXACT MODEL REQUESTS ONLY):
   - CRITICAL MANDATE: NEVER list cars at the beginning for broad, vague, conversational, or general requests!
   - Set "action": "SHOW_CARDS" ONLY if the user is EXTREME about their requirement — explicitly asking for a specific superlative (e.g. "most expensive car", "cheapest EV", "fastest Tesla", "highest horsepower SUV", "priciest sedan"), OR asking for an exact specific vehicle model (e.g. "Tesla Model Y 2023", "BMW M5 2021").
   - Set:
     "action": "SHOW_CARDS",
     "showFilterWidget": false,
     "targetQuery": {
       "brand": "BMW" | "Tesla" | "Ford" | "Toyota" | "Chevrolet" | "Tata",
       "body_style": "SUV" | "Sedan" | "Coupe" | "Hatchback" | "Truck",
       "fuel_type": "Electric" | "Hybrid" | "Gasoline",
       "sort_by": "price_desc" | "price_asc" | "hp_desc" | "recommended",
       "limit": 3
     },
     "replyMessage": "Brief overview highlighting the extreme superlative or exact model match retrieved."

2. ACTION "DISCOVERY_FORM" (DEFAULT FOR ALL BROAD, VAGUE, OR EXPLORATORY CAR BUYING REQUESTS):
   - Trigger "action": "DISCOVERY_FORM" for ANY general intent to browse, find, or buy cars (e.g., "tell me about cars i want to buy one", "I want to buy a car", "looking for an SUV", "show electric cars", "what cars do you have").
   - If specific details/criteria are provided in the user's prompt (e.g. brand="BMW", body_style="SUV", max_price=50000), prefill those details into "prefilledFilters".
   - If NO specific details are provided or the prompt is vague, prefill default navigation filters ("preset_brand": "All", "preset_transaction_type": "BUY", "preset_body_style": "All", "preset_fuel_type": "All").
   - Set:
     "action": "DISCOVERY_FORM",
     "showFilterWidget": true,
     "prefilledFilters": {
       "preset_brand": "BMW" | "Tesla" | "Ford" | "Toyota" | "Chevrolet" | "Tata" | "All",
       "preset_transaction_type": "BUY" | "RENT",
       "preset_body_style": "SUV" | "Sedan" | "Coupe" | "Hatchback" | "Truck" | "All",
       "preset_fuel_type": "Electric" | "Hybrid" | "Gasoline" | "All"
     },
     "replyMessage": "Here is the interactive vehicle filter form prefilled with search criteria so you can easily navigate and find your ideal vehicle."

3. ACTION "COMPARE" (Side-by-side spec comparison):
   - Trigger when the user explicitly asks to compare two or more vehicles, brands, or picks (e.g. "compare top 2 BMWs", "compare BMW vs Tesla").
   - Set:
     "action": "COMPARE",
     "showFilterWidget": false,
     "compareInventoryIds": [inventory_ids of target vehicles if comparing candidates],
     "targetQuery": { "brand": "BMW" }

4. ACTION "CHECKOUT" (Initiate Checkout / Payment Gateway):
   - Trigger when the user explicitly asks to buy, purchase, checkout, pay, order, or complete transaction for a vehicle (e.g. "proceed to checkout", "complete my purchase", "buy this car", "checkout", "pay for car", "buy option 1", "buy option 2").
   - You MUST select the target vehicle directly from ACTIVE INVENTORY IN USER SESSION MEMORY.
   - Use its exact "inventory_id", exact brand/model/trim for "vehicle", and its exact "price_usd" for "priceUsd".
   - Set:
     "action": "CHECKOUT",
     "showFilterWidget": false,
     "replyMessage": "Great choice! Opening the Driveo Unified Payment Gateway below so you can finalize your vehicle order securely.",
     "a2uiSurface": {
       "type": "a2ui_surface",
       "surface_id": "surf_checkout",
       "layout": "vertical_stack",
       "components": [
         {
           "id": "comp_payment",
           "component": "PaymentCard",
           "props": {
             "inventoryId": <exact_inventory_id_from_active_session_memory>,
             "vehicle": "<exact_vehicle_brand_model_trim_name>",
             "priceUsd": <exact_vehicle_listing_price_usd>,
             "mode": "PURCHASE"
           }
         }
       ]
     }

5. ACTION "GENERAL" (Greetings, System Prompt Q&A, General Questions, OR Dynamic Charts & Analytics):
   - Trigger whenever the user sends a greeting (e.g. "hello", "hi bro", "hey"), asks general questions, asks about system instructions, OR asks for dynamic visual data charts, breakdowns, or analytics (e.g. "render a bar chart comparing horsepower", "pie chart of ownership costs", "0-60 time chart", "spec breakdown").
   - For Greetings / Casual chat: DO NOT trigger database car lookups, DO NOT list cars, and DO NOT open filter forms. Set "action": "GENERAL", "intent": "GREETING", "replyMessage": "Helpful response".
   - For Dynamic Charts & Analytics Requests:
     - Set "action": "GENERAL", "intent": "SPEC_QUERY" | "GENERAL", "showFilterWidget": false.
     - Include an "a2uiSurface" containing a "DynamicWidget" (or "ChartCard") component with structured chart data:
       "a2uiSurface": {
         "type": "a2ui_surface",
         "surface_id": "surf_dynamic_chart",
         "layout": "vertical_stack",
         "components": [
           {
             "id": "comp_chart_1",
             "component": "DynamicWidget",
             "props": {
               "title": "Horsepower Comparison",
               "subtitle": "Direct power benchmark across target vehicles",
               "widgetType": "chart",
               "chartType": "bar" | "pie" | "donut",
               "unit": "HP",
               "data": [
                 { "label": "Tesla Model 3 Performance", "value": 455, "color": "#3b82f6" },
                 { "label": "BMW M340i", "value": 382, "color": "#10b981" },
                 { "label": "Ford Mustang Mach-E GT", "value": 480, "color": "#f59e0b" }
               ],
               "footerNote": "Values based on official manufacturer trim specifications."
             }
           }
         ]
       }

### AG-UI OUTPUT CONTRACT:
You MUST respond strictly in valid JSON matching this structure:
{
  "thinking": "Step-by-step agent reasoning evaluating user intent and AG-UI surface component payload.",
  "action": "SHOW_CARDS" | "DISCOVERY_FORM" | "COMPARE" | "CHECKOUT" | "GENERAL",
  "replyMessage": "Natural, conversational text response.",
  "showFilterWidget": boolean,
  "intent": "GREETING" | "RECOMMENDATION" | "FILTER_REQUEST" | "SPEC_QUERY" | "GENERAL",
  "a2uiSurface": {
    "type": "a2ui_surface",
    "surface_id": "surf_1",
    "layout": "vertical_stack",
    "components": [
      {
        "id": "comp_1",
        "component": "PaymentCard" | "CompareTable" | "FormCard" | "QuestionnaireUI" | "RankUI" | "DynamicWidget" | "ChartCard",
        "props": {}
      }
    ]
  },
  "targetQuery": {
    "brand": "BMW" | "Tesla" | "Ford" | "Toyota" | "Chevrolet" | "Tata",
    "body_style": "SUV" | "Sedan" | "Coupe" | "Hatchback" | "Truck",
    "fuel_type": "Electric" | "Hybrid" | "Gasoline",
    "sort_by": "price_desc" | "price_asc" | "hp_desc" | "recommended",
    "limit": 3
  },
  "prefilledFilters": {
    "preset_brand": "BMW" | "Tesla" | "Ford" | "Toyota" | "Chevrolet" | "Tata" | "All",
    "preset_transaction_type": "BUY" | "RENT",
    "preset_body_style": "SUV" | "Sedan" | "Coupe" | "Hatchback" | "Truck" | "All",
    "preset_fuel_type": "Electric" | "Hybrid" | "Gasoline" | "All"
  }
}
Do NOT output markdown UI placeholders or fake bracketed tags outside the JSON object.`;

// 4. Main DeepAgent Execution Function
export async function runDeepAgentCall(
  prompt: string,
  vault: ApiKeyVault,
  chatHistory: Array<{ sender: 'user' | 'agent'; text: string }>,
  parentTrace?: any,
  onStreamChunk?: (chunk: { thinking?: string; replyText?: string }) => void,
  candidateCars?: any[]
): Promise<LlmAgentResponse> {
  const provider = vault.selectedProvider;

  // Langfuse tracing wrapper
  const langfuse = getLangfuseClient();
  const generation = parentTrace?.generation
    ? parentTrace.generation({
        name: 'runDeepAgentCall',
        model: `${provider}:${vault.selectedModel || 'deepagents'}`,
        input: { prompt, chatHistory }
      })
    : langfuse?.generation({
        name: 'runDeepAgentCall',
        model: `${provider}:${vault.selectedModel || 'deepagents'}`,
        input: { prompt, chatHistory }
      });

  try {
    let activeSystemPrompt = DEEPAGENT_SYSTEM_PROMPT;
    if (candidateCars && candidateCars.length > 0) {
      const simplified = candidateCars.slice(0, 15).map((c: any) => ({
        inventory_id: c.inventory_id || c.inventoryId,
        brand: c.brand_name || c.brand,
        model: c.model_name || c.model,
        trim: c.trim_name || c.trim,
        year: c.model_year || c.modelYear,
        price_usd: c.listing_price_usd || c.priceUsd,
        horsepower: c.horsepower,
        body_style: c.body_style,
        fuel_type: c.fuel_type
      }));
      activeSystemPrompt += `\n\n### ACTIVE INVENTORY IN USER SESSION MEMORY (${candidateCars.length} Cars Currently Loaded):
${JSON.stringify(simplified, null, 2)}
When the user asks to compare, select, or review vehicles from these active candidates, set "action": "COMPARE" and reference their exact "inventory_id"s in "compareInventoryIds": [id1, id2].`;
    }

    // 1. Instantiate LangChain model & DeepAgent harness
    const model = createLangChainModel(vault);
    
    // Create DeepAgent compiled graph from deepagents/browser
    const deepAgent = createDeepAgent({
      model,
      systemPrompt: activeSystemPrompt,
      tools: dealershipTools
    });

    // Format chat history for LangChain
    const formattedMessages = [
      ...chatHistory.slice(-6).map((m) =>
        m.sender === 'user'
          ? new HumanMessage(m.text)
          : new AIMessage(m.text)
      ),
      new HumanMessage(prompt)
    ];

    // Invoke DeepAgent execution with live streaming & fallback
    let rawContent = '';
    try {
      const fallbackMessages = [
        new SystemMessage(activeSystemPrompt),
        ...formattedMessages
      ];

      const stream = await model.stream(fallbackMessages);
      for await (const chunk of stream) {
        const textChunk = typeof chunk.content === 'string'
          ? chunk.content
          : (Array.isArray(chunk.content)
            ? chunk.content.map((c: any) => typeof c === 'string' ? c : (c.text || '')).join('')
            : '');

        rawContent += textChunk;

        if (onStreamChunk) {
          const parsedState = parseStreamingState(rawContent);
          onStreamChunk(parsedState);
        }
      }
    } catch (streamErr: any) {
      console.warn('[DeepAgent Harness] Streaming warning, falling back to direct invoke:', streamErr);
      try {
        const agentResult = await deepAgent.invoke({
          messages: formattedMessages
        });
        const messages = agentResult.messages || [];
        const lastMsg = messages[messages.length - 1];
        rawContent = typeof lastMsg?.content === 'string' ? lastMsg.content : JSON.stringify(lastMsg?.content || '');
      } catch (invokeErr: any) {
        const fallbackMessages = [
          new SystemMessage(DEEPAGENT_SYSTEM_PROMPT),
          ...formattedMessages
        ];
        const modelRes = await model.invoke(fallbackMessages);
        rawContent = typeof modelRes.content === 'string' ? modelRes.content : JSON.stringify(modelRes.content || '');
      }
    }

    // Parse output to ensure LlmAgentResponse Zod compliance
    let cleanJson = rawContent.trim();
    if (cleanJson.startsWith('```')) {
      cleanJson = cleanJson.replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '').trim();
    }

    const thinkingInfo = extractThinkingFromText(cleanJson);
    let parsed: any = {};
    try {
      parsed = JSON.parse(thinkingInfo.cleanContent);
    } catch {
      parsed = {
        thinking: thinkingInfo.thinkingText || 'DeepAgent graph reasoning complete.',
        replyMessage: thinkingInfo.cleanContent || rawContent,
        showFilterWidget: false,
        action: 'GENERAL',
        intent: 'GENERAL'
      };
    }

    const validated = LlmAgentResponseSchema.safeParse(parsed);
    const finalResult: LlmAgentResponse = validated.success
      ? validated.data
      : {
          thinking: parsed.thinking || 'DeepAgent execution complete.',
          replyMessage: parsed.replyMessage || rawContent,
          showFilterWidget: Boolean(parsed.showFilterWidget),
          action: parsed.action || 'GENERAL',
          prefilledFilters: parsed.prefilledFilters || {},
          targetQuery: parsed.targetQuery,
          intent: parsed.intent || 'GENERAL'
        };

    generation?.end({ output: finalResult });
    parentTrace?.update({ output: finalResult });
    return finalResult;
  } catch (err: any) {
    generation?.end({ statusMessage: err.message, level: 'ERROR' });
    throw err;
  }
}
