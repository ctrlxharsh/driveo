import React, { useState, useEffect, useRef } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Header } from './components/Header';
import { SettingsDrawer } from './components/SettingsDrawer';
import { AuthModal } from './components/AuthModal';
import { PaymentVaultModal } from './components/PaymentVaultModal';
import { FilterFormWidget } from './components/FilterFormWidget';
import { CarCardWidget, CarItem } from './components/CarCardWidget';
import { PaymentGatewayWidget } from './components/PaymentGatewayWidget';
import { BrandGrid } from './components/mcp_apps/BrandGrid';
import { FormCard } from './components/mcp_apps/FormCard';
import { PaymentCard } from './components/mcp_apps/PaymentCard';
import { loadApiVault, saveApiVault, ApiKeyVault } from './lib/keystore';
import { getStoredUser, UserAccount } from './lib/auth';
import { loadPaymentVault, PaymentVault } from './lib/paymentVault';
import { runLlmAgentCall, rankInventoryWithLlm, generateNarrowingQuestionsWithLlm } from './lib/llm';
import { createLangfuseTrace, recordScore, flushObservability } from './lib/observability';
import { callDealershipTool, searchCarsMcp } from './lib/mcp-client';
import { Send, Bot, User, AlertTriangle, Lock, ShieldAlert, CheckCircle2 } from 'lucide-react';
import { A2UIRenderer } from './components/a2ui/A2UIRenderer';
import { ReasoningStepper } from './components/a2ui/ReasoningStepper';
import { A2UISurfacePayload, A2UIComponentNode, RankItem, CarCardProps, ChoiceQuestion } from './types/a2ui';
import { CopilotKit } from '@copilotkit/react-core';
import { CopilotChatSidebar } from './components/chat/CopilotChatSidebar';
import { CopilotActionHooks } from './components/chat/CopilotActionHooks';
import { validateInputGuardrail, validateOutputGuardrail } from './lib/guardrails';
import { GuardrailBadge } from './components/chat/GuardrailBadge';
import { ChatMessage } from './types/chat';
import {
  CopilotChatThread,
  loadStoredThreads,
  saveStoredThreads,
  getActiveThreadId,
  setActiveThreadId,
  generateThreadTitle,
} from './lib/copilotThreads';

const createAgUiCatalogueSurface = (cars: CarItem[], filters?: any, isComparisonRequested = false): A2UISurfacePayload => {
  const isRent = filters?.transaction_type === 'RENT';

  const rankItems: RankItem[] = cars.map((car: any, idx) => ({
    rank: car.llmRank || idx + 1,
    inventoryId: car.inventory_id,
    trimId: car.trim_id ? Number(car.trim_id) : car.inventory_id,
    brand: car.brand_name,
    model: car.model_name,
    trimName: car.trim_name,
    modelYear: car.model_year,
    priceUsd: isRent ? undefined : car.listing_price_usd,
    rentalDailyRateUsd: isRent ? car.rental_daily_rate_usd : undefined,
    fitScore: car.fitScore || Math.max(75, 98 - idx * 4),
    matchBadge: car.matchBadge || (idx === 0 ? '🥇 Top Match' : idx === 1 ? '🥈 Runner Up' : '🥉 Great Value'),
    primaryImageUrl: car.primary_image_url,
    fuelType: car.fuel_type,
    bodyStyle: car.body_style,
    powerHp: car.horsepower,
    reasoningSummary: car.reasoningSummary || `${car.model_year} ${car.brand_name} ${car.model_name} ${car.trim_name} in ${car.exterior_color} with ${car.horsepower} HP powertrain.`,
    keyPros: Array.isArray(car.keyPros) && car.keyPros.length > 0 ? car.keyPros : [
      `${car.fuel_type || 'Gasoline'} Powertrain (${car.horsepower || 250} HP)`,
      `Location: ${car.dealer_location || 'Bay Area Showroom'}`,
      isRent ? `Daily Rental Rate: $${car.rental_daily_rate_usd}/day` : `Outright Purchase Price: $${car.listing_price_usd?.toLocaleString()}`
    ]
  }));

  const components: A2UIComponentNode[] = [
    {
      id: `stepper_${Date.now()}`,
      component: 'ReasoningStepper',
      props: {
        title: 'Dealership Inventory Search Progress',
        status: 'completed',
        thought: `Executed search_cars MCP query with parameters: ${JSON.stringify(filters || {})}. Retrieved ${cars.length} matching vehicle records from car_database.sqlite.`,
        steps: [
          { label: 'Parsed conversational intent & preferences', done: true },
          { label: 'Tool Call: search_cars(filters)', done: true },
          { label: `Traversed SQLite database: ${cars.length} matching vehicles verified`, done: true }
        ]
      }
    },
    {
      id: `rank_${Date.now()}`,
      component: 'RankUI',
      props: {
        title: 'Verified Dealership Inventory Catalogue',
        subtitle: `Discovered ${cars.length} vehicles matching target criteria`,
        interviewSummary: {
          useCase: filters?.fuel_type === 'Electric' ? 'Eco-Friendly Commuting' : 'Daily Mobility',
          category: filters?.body_style || 'All Categories',
          budget: filters?.max_price ? (isRent ? `Under $${filters.max_price}/day` : `Under $${filters.max_price.toLocaleString()}`) : 'Flexible',
          mode: isRent ? 'Daily Rental' : 'Outright Purchase'
        },
        items: rankItems,
        initialCompare: isComparisonRequested
      }
    }
  ];

  return {
    type: 'a2ui_surface',
    surface_id: `surf_cat_${Date.now()}`,
    layout: 'vertical_stack',
    components
  };
};

// ChatMessage is imported from './types/chat'

const initialDefaultQuestions: ChoiceQuestion[] = [
  {
    id: 'q_use_case',
    prompt: 'What is your primary intended usage for this vehicle?',
    description: 'Helps us tailor horsepower, dimensions, and efficiency priorities',
    type: 'single_choice',
    options: [
      { id: 'commute', label: 'Daily City Commute', sublabel: 'Agile & high MPG/EV range' },
      { id: 'family', label: 'Family Road Trips & Hauling', sublabel: 'Spacious 5+ seats & cargo' },
      { id: 'luxury', label: 'Executive Luxury & Tech', sublabel: 'Heated seats & premium audio' }
    ]
  },
  {
    id: 'q_electric_charging',
    prompt: 'Do you require home/public EV charging or all-electric drivetrain?',
    description: 'True for EV/Hybrid priority, False for pure Gasoline/Diesel',
    type: 'boolean'
  }
];

const createWelcomeMessage = (vault: ApiKeyVault, user: UserAccount | null): ChatMessage => ({
  id: `msg_welcome_${Date.now()}`,
  sender: 'agent',
  text: `Hello ${user?.name ? user.name.split(' ')[0] : 'there'}! Welcome to **Driveo AI Car Matchmaker** 🚗✨\n\nI'm your AI recommendation consultant. Tell me what kind of vehicle you're looking for—or describe your lifestyle, budget, or preferred brand—and I'll help you find your perfect match!`,
  timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
});



function filterCandidatesByAnswers(
  cars: CarItem[],
  answers: Record<string, { answer: any; selectedOption?: any; questionPrompt?: string; customAnswer?: string }>
): CarItem[] {
  if (!cars || cars.length === 0) return [];
  let filtered = [...cars];

  for (const [, item] of Object.entries(answers)) {
    const opt = item.selectedOption;
    const matchingIds = opt?.matching_inventory_ids || opt?.matchingInventoryIds || opt?.inventory_ids;

    // 1. Precise match by inventory IDs specified on the chosen option
    if (Array.isArray(matchingIds) && matchingIds.length > 0) {
      const matchSet = new Set(matchingIds.map((id: any) => String(id)));
      const match = filtered.filter((c) => matchSet.has(String(c.inventory_id)));
      if (match.length > 0) {
        filtered = match;
        continue;
      }
    }

    // 2. Attribute / String matching fallback without arbitrary slicing
    const val = item.answer;
    const label = (opt?.label || String(val || '')).toLowerCase();
    const custom = (item.customAnswer || '').toLowerCase().trim();

    // Model or Trim match (e.g. "328i", "316i", "320i", "316d")
    const modelTrimMatch = filtered.filter((c) => {
      const model = (c.model_name || '').toLowerCase();
      const trim = (c.trim_name || '').toLowerCase();
      const optId = String(opt?.id || '').toLowerCase();
      return (
        (model && (label.includes(model) || optId === model)) ||
        (trim && (label.includes(trim) || optId === trim))
      );
    });
    if (modelTrimMatch.length > 0) {
      filtered = modelTrimMatch;
      continue;
    }

    // Body style match
    const bodyMatch = filtered.filter(
      (c) => c.body_style && (label.includes(c.body_style.toLowerCase()) || custom.includes(c.body_style.toLowerCase()))
    );
    if (bodyMatch.length > 0) {
      filtered = bodyMatch;
      continue;
    }

    // Fuel type match
    const fuelMatch = filtered.filter(
      (c) => c.fuel_type && (label.includes(c.fuel_type.toLowerCase()) || custom.includes(c.fuel_type.toLowerCase()))
    );
    if (fuelMatch.length > 0) {
      filtered = fuelMatch;
      continue;
    }

    // Brand match
    const brandMatch = filtered.filter((c) => {
      const b = (c.brand_name || (c as any).brand || '').toLowerCase();
      return b && (label.includes(b) || custom.includes(b));
    });
    if (brandMatch.length > 0) {
      filtered = brandMatch;
      continue;
    }

    // Seating capacity match
    if (label.includes('5') || custom.includes('5') || label.includes('7') || custom.includes('7')) {
      const seatMatch = filtered.filter((c) => (c.seating_capacity || 0) >= 5);
      if (seatMatch.length > 0) {
        filtered = seatMatch;
        continue;
      }
    }
  }

  return filtered;
}

export function App() {
  const [vault, setVault] = useState<ApiKeyVault>(loadApiVault());
  const [user, setUser] = useState<UserAccount>(getStoredUser());
  const [paymentVault, setPaymentVault] = useState<PaymentVault>(loadPaymentVault());
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isPaymentVaultOpen, setIsPaymentVaultOpen] = useState(false);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [inputQuery, setInputQuery] = useState('');
  const [isLlmLoading, setIsLlmLoading] = useState(false);
  const [hasPendingQuestions, setHasPendingQuestions] = useState(false);
  const [isChatBlocked, setIsChatBlocked] = useState(false);
  const [isPaymentCompleted, setIsPaymentCompleted] = useState<boolean>(() => {
    const stored = loadStoredThreads();
    const active = stored.find((t) => t && (t.id === getActiveThreadId() || t.id === stored[0]?.id));
    return !!active?.sessionMemory?.isPaymentCompleted || active?.messages?.some((m: any) => m.isPaymentSuccess) || false;
  });

  // CopilotKit Thread Sidebar & Persistent State (Default Uncollapsible / Open)
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [threads, setThreads] = useState<CopilotChatThread[]>(() => loadStoredThreads());
  const [activeThreadId, setActiveThreadIdState] = useState<string>(() => {
    const savedId = getActiveThreadId();
    const stored = loadStoredThreads();
    if (savedId && stored.some((t) => t && t.id === savedId)) return savedId;
    if (stored.length > 0 && stored[0]?.id) return stored[0].id;
    return `thread_${Date.now()}`;
  });

  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    const stored = loadStoredThreads();
    const active = stored.find((t) => t && (t.id === getActiveThreadId() || t.id === stored[0]?.id));
    if (active && active.messages && active.messages.length > 0) return active.messages;
    return [createWelcomeMessage(loadApiVault(), getStoredUser())];
  });

  const sessionMemoryRef = useRef<{
    sessionId?: string;
    lastAppliedFilters?: any;
    searchedBrands?: string[];
    userPreferences?: any;
    activeQuestions?: ChoiceQuestion[];
    questionnaireAnswers?: Record<string, { answer: any; customAnswer?: string }>;
    questionsCompleted?: boolean;
    pendingTasks?: { filterFormSubmitted: boolean; questionnaireSubmitted: boolean };
    candidateCars?: CarItem[];
    narrowingRound?: number;
    narrowingActive?: boolean;
    isPaymentCompleted?: boolean;
  }>({
    sessionId: `sess_${Date.now()}`,
    lastAppliedFilters: { transaction_type: 'BUY', brand: 'All', body_style: 'All', fuel_type: 'All' },
    activeQuestions: [],
    questionnaireAnswers: {},
    questionsCompleted: true,
    candidateCars: [],
    narrowingRound: 1,
    narrowingActive: false
  });

  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: isLlmLoading ? 'auto' : 'smooth' });
  }, [messages, isLlmLoading]);

  // Auto-sync active thread messages and session memory strictly by unique thread ID
  useEffect(() => {
    setThreads((prevThreads) => {
      const now = new Date().toISOString();
      const existingIdx = prevThreads.findIndex((t) => t && t.id === activeThreadId);
      const existingThread = existingIdx >= 0 ? prevThreads[existingIdx] : undefined;
      
      const hasUserMsg = messages.some((m) => m.sender === 'user');
      const generatedTitle = generateThreadTitle(messages, existingThread?.createdAt || now);
      
      // Keep custom user-renamed titles unless it's still a default placeholder
      let finalTitle = generatedTitle;
      if (existingThread && existingThread.title && !existingThread.title.startsWith('New Search') && !hasUserMsg) {
        finalTitle = existingThread.title;
      }

      let updated: CopilotChatThread[];
      if (existingIdx >= 0) {
        updated = [...prevThreads];
        updated[existingIdx] = {
          ...updated[existingIdx],
          title: finalTitle,
          updatedAt: now,
          messages,
          sessionMemory: {
            lastAppliedFilters: sessionMemoryRef.current.lastAppliedFilters,
            candidateCars: sessionMemoryRef.current.candidateCars,
            isPaymentCompleted
          }
        };
      } else {
        const newThread: CopilotChatThread = {
          id: activeThreadId,
          title: finalTitle,
          createdAt: now,
          updatedAt: now,
          messages,
          sessionMemory: {
            lastAppliedFilters: sessionMemoryRef.current.lastAppliedFilters,
            candidateCars: sessionMemoryRef.current.candidateCars,
            isPaymentCompleted
          }
        };
        updated = [newThread, ...prevThreads];
      }
      saveStoredThreads(updated);
      setActiveThreadId(activeThreadId);
      return updated;
    });
  }, [messages, activeThreadId, isPaymentCompleted]);

  const handleSelectThread = (threadId: string) => {
    const target = threads.find((t) => t && t.id === threadId);
    if (!target) return;
    setIsChatBlocked(false);
    const isPaid = !!target.sessionMemory?.isPaymentCompleted || target.messages?.some((m: any) => m.isPaymentSuccess) || false;
    setIsPaymentCompleted(isPaid);
    setActiveThreadIdState(threadId);
    setActiveThreadId(threadId);
    setMessages(target.messages || [createWelcomeMessage(vault, user)]);
    if (target.sessionMemory) {
      sessionMemoryRef.current.lastAppliedFilters = target.sessionMemory.lastAppliedFilters || {
        transaction_type: 'BUY',
        brand: 'All',
        body_style: 'All',
        fuel_type: 'All'
      };
      sessionMemoryRef.current.candidateCars = target.sessionMemory.candidateCars || [];
      sessionMemoryRef.current.isPaymentCompleted = isPaid;
    }
  };

  const handleNewThread = () => {
    setIsChatBlocked(false);
    setIsPaymentCompleted(false);
    const newId = `thread_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`;
    const nowStr = new Date().toISOString();
    const initialMsgs = [createWelcomeMessage(vault, user)];
    const defaultTitle = generateThreadTitle(initialMsgs, nowStr);

    const newThread: CopilotChatThread = {
      id: newId,
      title: defaultTitle,
      createdAt: nowStr,
      updatedAt: nowStr,
      messages: initialMsgs,
      sessionMemory: {
        lastAppliedFilters: { transaction_type: 'BUY', brand: 'All', body_style: 'All', fuel_type: 'All' },
        candidateCars: [],
        isPaymentCompleted: false
      }
    };

    const updated = [newThread, ...threads];
    setThreads(updated);
    saveStoredThreads(updated);
    setActiveThreadIdState(newId);
    setActiveThreadId(newId);
    setMessages(initialMsgs);
    sessionMemoryRef.current = {
      sessionId: `sess_${Date.now()}`,
      lastAppliedFilters: { transaction_type: 'BUY', brand: 'All', body_style: 'All', fuel_type: 'All' },
      activeQuestions: [],
      questionnaireAnswers: {},
      questionsCompleted: true,
      candidateCars: [],
      narrowingRound: 1,
      narrowingActive: false,
      isPaymentCompleted: false
    };
  };

  const handleDeleteThread = (threadId: string) => {
    const updated = threads.filter((t) => t.id !== threadId);
    setThreads(updated);
    saveStoredThreads(updated);
    if (threadId === activeThreadId) {
      if (updated.length > 0) {
        handleSelectThread(updated[0].id);
      } else {
        handleNewThread();
      }
    }
  };

  const handleRenameThread = (threadId: string, newTitle: string) => {
    const updated = threads.map((t) => (t.id === threadId ? { ...t, title: newTitle } : t));
    setThreads(updated);
    saveStoredThreads(updated);
  };

  // Saves config, selects model, and refreshes the chat thread
  const handleSaveConfig = (newVault: ApiKeyVault) => {
    setVault(newVault);
    saveApiVault(newVault);
    setMessages([createWelcomeMessage(newVault, user)]);
  };

  const handleSelectModel = (provider: ApiKeyVault['selectedProvider'], model: string) => {
    const updated = { ...vault, selectedProvider: provider, selectedModel: model };
    handleSaveConfig(updated);
  };

  const handlePaymentSuccess = (resData: any) => {
    setIsPaymentCompleted(true);
    if (sessionMemoryRef.current) {
      sessionMemoryRef.current.isPaymentCompleted = true;
    }
    const successMsg: ChatMessage = {
      id: `pay_success_${Date.now()}`,
      sender: 'agent',
      text: `🎉 **Payment Completed Successfully!**\n\n- **Order Reference**: \`${resData.order_id || 'ORD-COMPLETED'}\`\n- **Amount Paid**: $${resData.amount_paid?.toLocaleString() || 'N/A'}\n- **Transaction Mode**: ${resData.transaction_type || 'COMPLETED'}\n- **Confirmation Email**: ${resData.customer_email || user?.email || 'harsh.awasthik@gmail.com'}\n\n🔒 **Chat Finalized**: Payment for this vehicle transaction is complete. No further chats can be sent to the application for this order session.`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      isPaymentSuccess: true
    };
    setMessages((prev) => [...prev, successMsg]);
  };

  const handleSendMessage = async (text: string) => {
    if (!text.trim() || isLlmLoading || isChatBlocked || isPaymentCompleted) return;

    // Input Stage Guardrail Check (@openai/guardrails)
    const inputGuardrailRes = await validateInputGuardrail(text);

    const userMsg: ChatMessage = {
      id: `usr_${Date.now()}`,
      sender: 'user',
      text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      guardrails: {
        input: inputGuardrailRes
      }
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputQuery('');

    // If Input Guardrail is blocked, display error message, stop chat, and prompt user to contact dealer directly
    if (!inputGuardrailRes.passed) {
      setIsChatBlocked(true);
      const blockedMsg: ChatMessage = {
        id: `blocked_${Date.now()}`,
        sender: 'agent',
        text: `🛑 **Input Guardrail Blocked**\n\nYour message failed the safety check (**${inputGuardrailRes.flaggedCheck}**):\n> ${inputGuardrailRes.reason}\n\n**Chat Stopped**: Guardrails AI has suspended the interactive chat. Please contact the dealership directly for further assistance with your vehicle query.\n\n📞 **Dealership Contact**: +1 (800) 555-DRIVEO | ✉️ support@driveo.com`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        isWarning: true,
        guardrails: {
          input: inputGuardrailRes
        }
      };
      setMessages((prev) => [...prev, blockedMsg]);
      return;
    }

    // API Key Guard
    const provider = vault.selectedProvider;
    if (provider !== 'offline') {
      let apiKey = '';
      if (provider === 'gemini') apiKey = vault.geminiKey || '';
      if (provider === 'openai') apiKey = vault.openaiKey || '';
      if (provider === 'anthropic') apiKey = vault.anthropicKey || '';
      if (provider === 'groq') apiKey = vault.groqKey || '';
      if (provider === 'openrouter') apiKey = vault.openrouterKey || '';

      if (!apiKey || apiKey.trim() === '') {
        const warningMsg: ChatMessage = {
          id: `warn_${Date.now()}`,
          sender: 'agent',
          text: `⚠️ API Key Missing for ${provider.toUpperCase()}!\n\nPlease configure your ${provider.toUpperCase()} API Key in Model Settings before sending messages.`,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          isWarning: true
        };
        setMessages((prev) => [...prev, warningMsg]);
        setIsSettingsOpen(true);
        return;
      }
    }

    // Live LLM & MCP Execution
    setIsLlmLoading(true);

    const activeUser = user || getStoredUser();
    const activeSessionId = sessionMemoryRef.current.sessionId || `sess_${Date.now()}`;
    sessionMemoryRef.current.sessionId = activeSessionId;

    const turnTrace = createLangfuseTrace({
      name: 'user-chat-turn',
      sessionId: activeSessionId,
      userId: activeUser?.id || 'usr_buyer_sarah_chen',
      input: text,
      tags: [vault.selectedProvider, activeUser?.role || 'user']
    });

    const streamMsgId = `agt_${Date.now()}`;
    const initialStreamMsg: ChatMessage = {
      id: streamMsgId,
      sender: 'agent',
      text: '',
      thinking: '',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };
    setMessages((prev) => [...prev, initialStreamMsg]);

    let lastStreamUpdate = 0;
    try {
      const agentRes = await runLlmAgentCall(
        text,
        vault,
        messages,
        turnTrace,
        ({ thinking, replyText }) => {
          const now = Date.now();
          if (now - lastStreamUpdate > 35) {
            lastStreamUpdate = now;
            setMessages((prev) =>
              prev.map((msg) =>
                msg.id === streamMsgId
                  ? {
                      ...msg,
                      thinking: thinking !== undefined ? thinking : msg.thinking,
                      text: replyText !== undefined ? replyText : msg.text
                    }
                  : msg
              )
            );
          }
        },
        sessionMemoryRef.current.candidateCars
      );
      
      // Output Stage Guardrail Check (@openai/guardrails)
      const outputGuardrailRes = await validateOutputGuardrail(agentRes.replyMessage, agentRes.thinking);
      const isOutputBlocked = !outputGuardrailRes.passed;

      if (isOutputBlocked) {
        setIsChatBlocked(true);
      }

      const blockedOutputText = `🛑 **Output Guardrail Blocked**\n\nThe AI model output was flagged by output safety guardrails (**${outputGuardrailRes.flaggedCheck}**):\n> ${outputGuardrailRes.reason}\n\n**Chat Stopped**: Guardrails AI has suspended the interactive chat. Please contact the dealership directly for further assistance with your vehicle query.\n\n📞 **Dealership Contact**: +1 (800) 555-DRIVEO | ✉️ support@driveo.com`;

      const lower = text.toLowerCase().trim();
      const isBrandOnlyQuery = lower.includes('what brand') || lower.includes('which brand') || lower.includes('show brand') || lower.includes('list brand') || lower.includes('all brands');
      
      const action = agentRes.action || (agentRes.showFilterWidget ? 'DISCOVERY_FORM' : 'GENERAL');
      const isGeneralOrGreeting = (action === 'GENERAL' || agentRes.intent === 'GREETING') && !agentRes.a2uiSurface && !agentRes.showFilterWidget;

      // If LLM System Prompt classifies query as greeting or general conversation without A2UI surface, return reply without DB lookup
      if (isGeneralOrGreeting) {
        setMessages((prev) =>
          prev.map((msg) =>
            msg.id === streamMsgId
              ? {
                  ...msg,
                  text: isOutputBlocked ? blockedOutputText : agentRes.replyMessage,
                  thinking: agentRes.thinking,
                  isWarning: isOutputBlocked,
                  guardrails: {
                    input: inputGuardrailRes,
                    output: outputGuardrailRes
                  }
                }
              : msg
          )
        );
        setIsLlmLoading(false);
        return;
      }

      const mergedFilters: any = {
        ...sessionMemoryRef.current.lastAppliedFilters,
        ...(agentRes.prefilledFilters || {})
      };
      sessionMemoryRef.current.lastAppliedFilters = mergedFilters;

      const activeTxType = mergedFilters.preset_transaction_type || 'BUY';
      const searchParams: any = {
        transaction_type: activeTxType,
        brand: mergedFilters.preset_brand && mergedFilters.preset_brand !== 'All' ? mergedFilters.preset_brand : undefined,
        body_style: mergedFilters.preset_body_style && mergedFilters.preset_body_style !== 'All' ? mergedFilters.preset_body_style : undefined,
        fuel_type: mergedFilters.preset_fuel_type && mergedFilters.preset_fuel_type !== 'All' ? mergedFilters.preset_fuel_type : undefined,
        min_price: mergedFilters.preset_min_price,
        max_price: mergedFilters.preset_max_price,
        min_horsepower: mergedFilters.preset_min_hp,
        seating_capacity: mergedFilters.preset_seating && mergedFilters.preset_seating !== 'All' ? mergedFilters.preset_seating : undefined,
        drivetrain: mergedFilters.preset_drivetrain && mergedFilters.preset_drivetrain !== 'All' ? mergedFilters.preset_drivetrain : undefined,
        limit: 12
      };

      // Handle restart command
      if (lower.includes('restart') || lower.includes('reset') || lower.includes('start over') || lower.includes('from scratch')) {
        sessionMemoryRef.current = { lastAppliedFilters: undefined, activeQuestions: [] };
        const restartMsg: ChatMessage = {
          id: `agt_${Date.now()}`,
          sender: 'agent',
          text: `🔄 **Search Reset**: Restarting the vehicle search from scratch. Please use the Interactive Filter Form below to specify your fresh criteria.`,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          widgetType: 'filter_form',
          widgetData: { preset_transaction_type: 'BUY', preset_brand: 'All', preset_body_style: 'All', preset_fuel_type: 'All' },
          guardrails: {
            input: inputGuardrailRes,
            output: outputGuardrailRes
          }
        };
        setMessages((prev) => [...prev, restartMsg]);
        setIsLlmLoading(false);
        return;
      }

      let a2uiSurface: A2UISurfacePayload | undefined = undefined;

      // Handle COMPARE action driven by LLM decision
      if (action === 'COMPARE') {
        try {
          let carsToCompare: any[] = [];
          const candidateCars = sessionMemoryRef.current.candidateCars || [];

          const wantsTwo = /\b(top 2|top two| 2 |two|2 cars|2 vehicles|both|2 units)\b/i.test(lower);
          const targetCount = wantsTwo ? 2 : (Array.isArray((agentRes as any).compareInventoryIds) && (agentRes as any).compareInventoryIds.length > 0 ? (agentRes as any).compareInventoryIds.length : Math.min(3, Math.max(2, candidateCars.length)));

          // 1. Match specific inventory IDs explicitly returned by LLM agent
          if (Array.isArray((agentRes as any).compareInventoryIds) && (agentRes as any).compareInventoryIds.length >= 2) {
            const targetIds: string[] = (agentRes as any).compareInventoryIds.slice(0, targetCount).map((id: any) => String(id));
            const matchedFromMemory = candidateCars.filter((c: any) => targetIds.includes(String(c.inventory_id || c.inventoryId)));

            if (matchedFromMemory.length === targetIds.length) {
              carsToCompare = matchedFromMemory;
            } else {
              // Fetch missing inventory IDs directly from Dealership SQLite DB
              const fetchedCars: any[] = [];
              for (const invId of targetIds) {
                const existing = candidateCars.find((c: any) => String(c.inventory_id || c.inventoryId) === invId);
                if (existing) {
                  fetchedCars.push(existing);
                } else {
                  try {
                    const detailRes = await callDealershipTool<{ car: any }>('get_car_details', { inventory_id: Number(invId) }, turnTrace);
                    if (detailRes?.car) {
                      fetchedCars.push(detailRes.car);
                    }
                  } catch (e) {
                    console.warn('[Compare] Failed to fetch inventory ID:', invId, e);
                  }
                }
              }
              if (fetchedCars.length >= 2) {
                carsToCompare = fetchedCars;
              } else if (matchedFromMemory.length >= 2) {
                carsToCompare = matchedFromMemory;
              }
            }
          }

          // 2. Otherwise take active candidate cars loaded in session memory matching target count
          if (carsToCompare.length < 2 && candidateCars.length >= 2) {
            carsToCompare = candidateCars.slice(0, targetCount);
          }

          // 3. Fallback search DB using LLM's target query parameters
          if (carsToCompare.length < 2) {
            const queryBrand = agentRes.targetQuery?.brand || searchParams.brand || agentRes.prefilledFilters?.preset_brand;
            const queryBody = agentRes.targetQuery?.body_style || searchParams.body_style || agentRes.prefilledFilters?.preset_body_style;
            const queryFuel = agentRes.targetQuery?.fuel_type || searchParams.fuel_type || agentRes.prefilledFilters?.preset_fuel_type;

            const searchArgs: any = {
              brand: queryBrand && queryBrand !== 'All' ? queryBrand : undefined,
              body_style: queryBody && queryBody !== 'All' ? queryBody : undefined,
              fuel_type: queryFuel && queryFuel !== 'All' ? queryFuel : undefined,
              limit: 6
            };

            const compData = await callDealershipTool<{ count: number; cars: any[] }>(
              'search_cars',
              searchArgs,
              turnTrace
            );

            if (compData?.cars && Array.isArray(compData.cars) && compData.cars.length >= 2) {
              carsToCompare = compData.cars.slice(0, targetCount);
            }
          }

          // 4. Guaranteed DB fallback if still less than 2
          if (carsToCompare.length < 2) {
            const fallbackData = await callDealershipTool<{ count: number; cars: any[] }>(
              'search_cars',
              { limit: 2 },
              turnTrace
            );
            if (fallbackData?.cars && Array.isArray(fallbackData.cars) && fallbackData.cars.length >= 2) {
              carsToCompare = fallbackData.cars;
            }
          }

          if (carsToCompare.length >= 2) {
            const compTrims: CarCardProps[] = carsToCompare.map((c: any) => ({
              inventoryId: c.inventory_id || c.inventoryId,
              trimId: c.trim_id ? Number(c.trim_id) : (c.trimId ? Number(c.trimId) : (c.inventory_id || c.inventoryId)),
              brand: c.brand_name || c.brand,
              model: c.model_name || c.model,
              trimName: c.trim_name || c.trimName,
              modelYear: c.model_year || c.modelYear,
              priceUsd: c.listing_price_usd || c.priceUsd,
              rentalDailyRateUsd: c.rental_daily_rate_usd || c.rentalDailyRateUsd,
              primaryImageUrl: c.primary_image_url || c.primaryImageUrl,
              powerHp: c.horsepower || c.powerHp,
              zeroToSixtyMph: c.zero_to_sixty_mph || 5.6,
              fuelType: c.fuel_type || c.fuelType,
              seatingCapacity: c.seating_capacity || c.seatingCapacity || 5,
              bodyStyle: c.body_style || c.bodyStyle,
              drivetrain: c.drivetrain
            }));

            a2uiSurface = {
              type: 'a2ui_surface',
              surface_id: `surf_compare_${Date.now()}`,
              layout: 'vertical_stack',
              components: [
                {
                  id: `comp_table_${Date.now()}`,
                  component: 'CompareTable',
                  props: {
                    title: `Side-by-Side Spec Comparison Matrix`,
                    trims: compTrims
                  }
                }
              ]
            };
          }
        } catch (err) {
          console.warn('[MCP Server] Direct compare query error:', err);
        }
      }

      // 1. Direct Vehicle Lookup: Render A2UI catalogue surface on streamMsgId
      if (action === 'SHOW_CARDS') {
        try {
          const target = agentRes.targetQuery || {};
          const prefilled = agentRes.prefilledFilters || {};
          const queryBrand = target.brand || prefilled.preset_brand;
          const queryBody = target.body_style || prefilled.preset_body_style;
          const queryFuel = target.fuel_type || prefilled.preset_fuel_type;
          const queryTxType = target.transaction_type || prefilled.preset_transaction_type || activeTxType;
          const sortBy = target.sort_by || prefilled.preset_sort_by;

          const searchArgs: any = {
            brand: queryBrand && queryBrand !== 'All' ? queryBrand : undefined,
            body_style: queryBody && queryBody !== 'All' ? queryBody : undefined,
            fuel_type: queryFuel && queryFuel !== 'All' ? queryFuel : undefined,
            transaction_type: queryTxType,
            sort_by: sortBy,
            limit: 15
          };

          const cardResult = await callDealershipTool<{ count: number; cars: any[] }>(
            'search_cars',
            searchArgs,
            turnTrace
          );
          let cars: CarItem[] = cardResult?.cars || [];

          if (cars.length > 0) {
            if (sortBy === 'price_desc' || lower.includes('expensive') || lower.includes('highest price')) {
              cars.sort((a, b) => (b.listing_price_usd || 0) - (a.listing_price_usd || 0));
            } else if (sortBy === 'price_asc' || lower.includes('cheapest') || lower.includes('lowest price') || lower.includes('budget') || lower.includes('economy')) {
              cars.sort((a, b) => (a.listing_price_usd || 0) - (b.listing_price_usd || 0));
            } else if (sortBy === 'hp_desc' || lower.includes('fastest') || lower.includes('speed') || lower.includes('horsepower') || lower.includes('hp')) {
              cars.sort((a, b) => (b.horsepower || 0) - (a.horsepower || 0));
            }

            const topMatches = cars.slice(0, 3);
            sessionMemoryRef.current.candidateCars = topMatches;
            setHasPendingQuestions(false);

            a2uiSurface = createAgUiCatalogueSurface(topMatches, { ...searchParams, ...searchArgs });
          }
        } catch (err) {
          console.warn('[MCP Server] Direct vehicle query error:', err);
        }
      }

      // LLM-Driven A2UI Surface Payload (prefer agentRes.a2uiSurface directly if returned by LLM, or construct for action === 'CHECKOUT')
      if (agentRes.a2uiSurface && Array.isArray((agentRes.a2uiSurface as any).components) && (agentRes.a2uiSurface as any).components.length > 0) {
        a2uiSurface = agentRes.a2uiSurface as any;
        const candidates = sessionMemoryRef.current.candidateCars || [];
        for (const comp of (a2uiSurface.components || [])) {
          if (comp.component === 'PaymentCard') {
            let matched = candidates.find((c: any) => (c.inventory_id || c.inventoryId) === comp.props?.inventoryId);
            if (!matched && candidates.length > 0) {
              matched = candidates[0];
            }
            if (matched) {
              const carName = `${matched.model_year || ''} ${matched.brand_name || matched.brand || ''} ${matched.model_name || matched.model || ''} ${matched.trim_name || matched.trimName || ''}`.trim();
              comp.props = {
                ...comp.props,
                inventoryId: matched.inventory_id || matched.inventoryId || comp.props.inventoryId,
                vehicle: carName || comp.props.vehicle,
                primaryImageUrl: matched.primary_image_url || matched.primaryImageUrl || comp.props.primaryImageUrl,
                priceUsd: matched.listing_price_usd || matched.priceUsd || comp.props.priceUsd,
                rentalDailyRateUsd: matched.rental_daily_rate_usd || matched.rentalDailyRateUsd || comp.props.rentalDailyRateUsd,
                vin: matched.vin || comp.props.vin
              };
            }
          }
        }
      } else if (action === 'CHECKOUT') {
        try {
          let targetCar = (sessionMemoryRef.current.candidateCars || [])[0];
          if (!targetCar) {
            const searchRes = await callDealershipTool<{ count: number; cars: any[] }>(
              'search_cars',
              { limit: 1 },
              turnTrace
            );
            if (searchRes?.cars && searchRes.cars.length > 0) {
              targetCar = searchRes.cars[0];
            }
          }
          if (targetCar) {
            const carName = `${targetCar.model_year || ''} ${targetCar.brand_name || ''} ${targetCar.model_name || ''} ${targetCar.trim_name || ''}`.trim();
            a2uiSurface = {
              type: 'a2ui_surface',
              surface_id: `surf_pay_${Date.now()}`,
              layout: 'vertical_stack',
              components: [
                {
                  id: `comp_pay_${Date.now()}`,
                  component: 'PaymentCard',
                  props: {
                    inventoryId: targetCar.inventory_id || targetCar.inventoryId || 101,
                    vehicle: carName || 'BMW i4 eDrive40',
                    primaryImageUrl: targetCar.primary_image_url || targetCar.primaryImageUrl || getCarImageUrl(targetCar.brand_name, undefined),
                    priceUsd: targetCar.listing_price_usd || targetCar.priceUsd || 55000,
                    rentalDailyRateUsd: targetCar.rental_daily_rate_usd || targetCar.rentalDailyRateUsd || 85,
                    mode: (targetCar as any).transaction_type || activeTxType || 'PURCHASE'
                  }
                }
              ]
            };
          }
        } catch (err) {
          console.warn('[Checkout] Error building PaymentCard surface:', err);
        }
      }

      // 4. DISCOVERY_FORM Action: Build FormCard A2UI surface for preference tuning
      if (!a2uiSurface && action === 'DISCOVERY_FORM') {
        const prefilled = agentRes.prefilledFilters || {};
        a2uiSurface = {
          type: 'a2ui_surface',
          surface_id: `surf_form_${Date.now()}`,
          layout: 'vertical_stack',
          components: [
            {
              id: `comp_form_${Date.now()}`,
              component: 'FormCard',
              props: {
                title: 'Interactive Vehicle Preference & Spec Tuning',
                subtitle: 'Adjust criteria below to update inventory match recommendations.',
                brand: prefilled.preset_brand || searchParams.brand || 'All Brands',
                mode: prefilled.preset_transaction_type || activeTxType || 'BUY',
                bodyStyle: prefilled.preset_body_style || searchParams.body_style || 'SUV',
                fuelType: prefilled.preset_fuel_type || searchParams.fuel_type || 'Electric',
                budgetMaxUsd: prefilled.preset_max_price || searchParams.max_price || 65000,
                dailyRateMaxUsd: 140,
                minSeating: prefilled.preset_seating ? Number(prefilled.preset_seating) : (searchParams.seating_capacity ? Number(searchParams.seating_capacity) : 5)
              }
            }
          ]
        };
      }

      // Update streamMsgId in place with complete metadata and A2UI surface (single agent message per user turn)
      setMessages((prev) =>
        prev.map((msg) =>
          msg.id === streamMsgId
            ? {
                ...msg,
                text: isOutputBlocked ? blockedOutputText : agentRes.replyMessage,
                thinking: agentRes.thinking,
                isWarning: isOutputBlocked,
                a2uiSurface: isOutputBlocked ? undefined : a2uiSurface,
                widgetType: isOutputBlocked
                  ? undefined
                  : (action === 'DISCOVERY_FORM'
                    ? 'filter_form'
                    : (isBrandOnlyQuery ? 'brand_grid' : undefined)),
                widgetData: isOutputBlocked
                  ? undefined
                  : (action === 'DISCOVERY_FORM'
                    ? {
                        preset_brand: searchParams.brand || mergedFilters.preset_brand || 'All',
                        preset_transaction_type: activeTxType,
                        preset_body_style: searchParams.body_style || mergedFilters.preset_body_style || 'All',
                        preset_fuel_type: searchParams.fuel_type || mergedFilters.preset_fuel_type || 'All',
                        preset_min_price: searchParams.min_price || mergedFilters.preset_min_price,
                        preset_max_price: searchParams.max_price || mergedFilters.preset_max_price,
                        preset_seating: searchParams.seating_capacity || mergedFilters.preset_seating || 'All',
                        preset_min_hp: searchParams.min_horsepower || mergedFilters.preset_min_hp || 0,
                        preset_drivetrain: searchParams.drivetrain || mergedFilters.preset_drivetrain || 'All',
                        preset_show_tech: mergedFilters.preset_show_tech || false
                      }
                    : undefined),
                guardrails: {
                  input: inputGuardrailRes,
                  output: outputGuardrailRes
                }
              }
            : msg
        )
      );
    } catch (err: any) {
      const isKeyErr = err.message?.includes('MISSING_KEY');
      const errReply: ChatMessage = {
        id: `err_${Date.now()}`,
        sender: 'agent',
        text: isKeyErr
          ? `⚠️ Please enter your ${provider.toUpperCase()} API Key in Settings to execute LLM queries.`
          : `⚠️ LLM Provider Error: ${err.message}`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        isWarning: true
      };
      setMessages((prev) => [...prev, errReply]);
      if (isKeyErr) setIsSettingsOpen(true);
    } finally {
      setIsLlmLoading(false);
      await flushObservability();
    }
  };

  // Called when user submits the FilterFormWidget
function extractFilterUpdatesFromAnswers(
  answers: Record<string, { answer: any; selectedOption?: any; questionPrompt?: string; customAnswer?: string }>
): Record<string, any> {
  const updates: Record<string, any> = {};

  for (const [, item] of Object.entries(answers)) {
    const rawVal = item.answer;
    const opt = item.selectedOption;
    const label = (opt?.label || String(rawVal || '')).toLowerCase();
    const custom = (item.customAnswer || '').toLowerCase().trim();

    // Body style
    if (label.includes('hatchback') || custom.includes('hatchback')) updates.body_style = 'Hatchback';
    else if (label.includes('sedan') || custom.includes('sedan')) updates.body_style = 'Sedan';
    else if (label.includes('suv') || custom.includes('suv')) updates.body_style = 'SUV';
    else if (label.includes('truck') || label.includes('pickup') || custom.includes('truck')) updates.body_style = 'Truck';
    else if (label.includes('coupe') || custom.includes('coupe')) updates.body_style = 'Coupe';

    // Fuel type
    if (label.includes('electric') || label.includes('ev') || custom.includes('electric')) updates.fuel_type = 'Electric';
    else if (label.includes('hybrid') || custom.includes('hybrid')) updates.fuel_type = 'Hybrid';
    else if (label.includes('gasoline') || label.includes('gas') || custom.includes('gasoline')) updates.fuel_type = 'Gasoline';

    // Brand
    const brands = ['BMW', 'Tesla', 'Ford', 'Toyota', 'Chevrolet', 'Tata'];
    for (const b of brands) {
      if (label.includes(b.toLowerCase()) || custom.includes(b.toLowerCase())) {
        updates.brand = b;
      }
    }

    // Seating
    if (label.includes('5') || custom.includes('5') || label.includes('7') || custom.includes('7')) updates.seating = '5';
  }

  return updates;
}

  const handleApplyFilters = async (filters: any) => {
    if (isPaymentCompleted) return;
    try {
      sessionMemoryRef.current.lastAppliedFilters = {
        ...sessionMemoryRef.current.lastAppliedFilters,
        ...filters
      };
      setHasPendingQuestions(false);
      await executeVehicleSearchAndNarrowing(sessionMemoryRef.current.lastAppliedFilters);
    } catch (e: any) {
      console.error('Filter execution error:', e);
    }
  };

  const handleRestartSession = () => {
    setIsChatBlocked(false);
    setIsPaymentCompleted(false);
    sessionMemoryRef.current = {
      lastAppliedFilters: { transaction_type: 'BUY', brand: 'All', body_style: 'All', fuel_type: 'All' },
      activeQuestions: [],
      questionnaireAnswers: {},
      questionsCompleted: true,
      pendingTasks: { filterFormSubmitted: false, questionnaireSubmitted: false },
      candidateCars: [],
      narrowingRound: 1,
      narrowingActive: false,
      isPaymentCompleted: false
    };

    setHasPendingQuestions(false);
    setIsLlmLoading(false);

    const resetMsg: ChatMessage = {
      id: `agt_reset_${Date.now()}`,
      sender: 'agent',
      text: `🔄 **Search Session Restarted**: I've cleared your previous parameters and inventory memory. Let's start completely fresh! What kind of vehicle are you looking for today?`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      widgetType: 'filter_form',
      widgetData: sessionMemoryRef.current.lastAppliedFilters
    };

    setMessages((prev) => [...prev, resetMsg]);
  };

  const handleConfirmQuestionnaire = async (answers: Record<string, { answer: any; selectedOption?: any; questionPrompt?: string; customAnswer?: string }>) => {
    if (isPaymentCompleted) return;
    try {
      // Immediately unlock pending state
      setHasPendingQuestions(false);

      sessionMemoryRef.current.questionnaireAnswers = {
        ...sessionMemoryRef.current.questionnaireAnswers,
        ...answers
      };

      const currentCandidates = sessionMemoryRef.current.candidateCars || [];
      const narrowed = filterCandidatesByAnswers(currentCandidates, answers);

      // Extract updated criteria directly from chosen answer
      const answerFilterUpdates = extractFilterUpdatesFromAnswers(answers);
      const combinedFilters = {
        ...sessionMemoryRef.current.lastAppliedFilters,
        ...answerFilterUpdates
      };
      sessionMemoryRef.current.lastAppliedFilters = combinedFilters;
      sessionMemoryRef.current.narrowingRound = (sessionMemoryRef.current.narrowingRound || 1) + 1;

      // Pass narrowed candidate cars directly into the narrowing/ranking evaluator
      await processNarrowingOrRanking(narrowed.length > 0 ? narrowed : currentCandidates.slice(0, 6), combinedFilters);
    } catch (err: any) {
      console.error('Error confirming questionnaire answers:', err);
      if (sessionMemoryRef.current.candidateCars && sessionMemoryRef.current.candidateCars.length > 0) {
        await executeFinalVehicleRanking(sessionMemoryRef.current.candidateCars, sessionMemoryRef.current.lastAppliedFilters || {});
      }
    }
  };

  const handleSkipNarrowing = async () => {
    if (isPaymentCompleted) return;
    const candidates = sessionMemoryRef.current.candidateCars || [];
    const filters = sessionMemoryRef.current.lastAppliedFilters || {};
    setHasPendingQuestions(false);
    await executeFinalVehicleRanking(candidates, filters);
  };

  const executeVehicleSearchAndNarrowing = async (filters: any, parentTrace?: any) => {
    try {
      setIsLlmLoading(true);
      let cars: CarItem[] = [];
      let mcpSuccess = false;

      try {
        const data = await callDealershipTool<{ count: number; cars: any[] }>(
          'search_cars',
          { ...filters, limit: 15 },
          parentTrace
        );
        if (data?.cars) {
          cars = data.cars;
          mcpSuccess = true;
        }
      } catch (err) {
        console.warn('MCP server connection error:', err);
      }

      if (!mcpSuccess) {
        const serverErrorReply: ChatMessage = {
          id: `agt_${Date.now()}`,
          sender: 'agent',
          text: `⚠️ Could not connect to Dealership MCP Server (http://localhost:4000).\n\nPlease ensure the server is running by executing:\n\`python3 run_all_mcp_servers.py\` or \`npm run dev\` in \`Dealership/mcp-app-server\`.`,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          isWarning: true
        };
        setMessages((prev) => [...prev, serverErrorReply]);
        return;
      }

      sessionMemoryRef.current.narrowingRound = 1;
      await processNarrowingOrRanking(cars, filters);
    } catch (e: any) {
      console.error('Vehicle search and narrowing error:', e);
    } finally {
      setIsLlmLoading(false);
    }
  };

  const processNarrowingOrRanking = async (candidateCars: CarItem[], filters: any) => {
    sessionMemoryRef.current.candidateCars = candidateCars;
    const currentRound = sessionMemoryRef.current.narrowingRound || 1;

    // Strict Threshold Rule: If candidate count <= 6 OR max rounds (> 5) reached, render final ranking catalogue!
    if (candidateCars.length <= 6 || currentRound > 5) {
      sessionMemoryRef.current.narrowingActive = false;
      setHasPendingQuestions(false);
      await executeFinalVehicleRanking(candidateCars, filters);
      return;
    }

    // Candidate count > 6: Ask EXACTLY 1 single dynamic question
    sessionMemoryRef.current.narrowingActive = true;
    setIsLlmLoading(true);

    try {
      const narrowingRes = await generateNarrowingQuestionsWithLlm(
        candidateCars,
        filters,
        vault,
        currentRound,
        messages.map((m) => ({ sender: m.sender, text: m.text }))
      );

      if (!narrowingRes.questions || narrowingRes.questions.length === 0) {
        sessionMemoryRef.current.narrowingActive = false;
        setHasPendingQuestions(false);
        await executeFinalVehicleRanking(candidateCars, filters);
        return;
      }

      sessionMemoryRef.current.activeQuestions = narrowingRes.questions as any;
      setHasPendingQuestions(true);

      const agentReply: ChatMessage = {
        id: `agt_${Date.now()}`,
        sender: 'agent',
        thinking: narrowingRes.thinking,
        text: narrowingRes.replyMessage,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        a2uiSurface: {
          type: 'a2ui_surface',
          surface_id: `surf_narrow_${Date.now()}`,
          layout: 'vertical_stack',
          components: [
            {
              id: `quest_narrow_${Date.now()}`,
              component: 'QuestionnaireUI',
              props: {
                title: `Narrowing Candidates (${candidateCars.length} Cars in Database)`,
                subtitle: `Answer this 1 question to narrow down candidate vehicles (${candidateCars.length} remaining)`,
                questions: narrowingRes.questions,
                roundBadge: `🔍 Step ${currentRound}: ${candidateCars.length} Candidates Found`,
                submitButtonLabel: `Confirm & Filter (${candidateCars.length} Candidates)`,
                showSkipButton: true
              }
            }
          ]
        }
      };

      setMessages((prev) => [...prev, agentReply]);
    } catch (err) {
      console.warn('Narrowing question generation error, proceeding to final ranking:', err);
      await executeFinalVehicleRanking(candidateCars, filters);
    } finally {
      setIsLlmLoading(false);
    }
  };

  const executeFinalVehicleRanking = async (candidateCars: CarItem[], filters: any, parentTrace?: any) => {
    try {
      setIsLlmLoading(true);
      setHasPendingQuestions(false);
      sessionMemoryRef.current.narrowingActive = false;

      const topCandidates = candidateCars.slice(0, 6);
      const { replyMessage, rankedCars, showFilterWidget, prefilledFilters } = await rankInventoryWithLlm(
        topCandidates,
        filters,
        vault,
        messages.map((m) => ({ sender: m.sender, text: m.text })),
        sessionMemoryRef.current,
        parentTrace
      );

      const activeTxType = filters.transaction_type || sessionMemoryRef.current.lastAppliedFilters?.transaction_type || 'BUY';
      const carsWithMode = rankedCars.map((c) => ({ ...c, transaction_type: activeTxType }));
      sessionMemoryRef.current.candidateCars = carsWithMode;

      const isWidgetNeeded = Boolean((showFilterWidget && candidateCars.length === 0) || candidateCars.length === 0);

      const reply: ChatMessage = {
        id: `agt_${Date.now()}`,
        sender: 'agent',
        text: replyMessage,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        a2uiSurface: carsWithMode.length > 0 ? createAgUiCatalogueSurface(carsWithMode, filters) : undefined,
        widgetType: isWidgetNeeded ? 'filter_form' : undefined,
        widgetData: isWidgetNeeded ? (prefilledFilters || sessionMemoryRef.current.lastAppliedFilters) : carsWithMode
      };

      setMessages((prev) => [...prev, reply]);
    } catch (e: any) {
      console.error('Final vehicle ranking error:', e);
    } finally {
      setIsLlmLoading(false);
    }
  };

  // Called when user selects a car card to Rent or Buy
  const handleSelectCarForTransaction = (car: CarItem, mode: 'RENT' | 'BUY') => {
    if (isPaymentCompleted) return;
    const invId = car.inventory_id || car.inventoryId || 101;
    const carTitle = `${car.model_year || ''} ${car.brand_name || car.brand || ''} ${car.model_name || car.model || ''} ${car.trim_name || car.trimName || ''}`.trim();
    const carImage = car.primary_image_url || car.primaryImageUrl || getCarImageUrl(car.brand_name || car.brand, undefined);
    const carPrice = car.listing_price_usd || car.priceUsd || 55000;
    const carRentalRate = car.rental_daily_rate_usd || car.rentalDailyRateUsd || 85;

    const a2uiSurface: A2UISurfacePayload = {
      type: 'a2ui_surface',
      surface_id: `surf_pay_${Date.now()}`,
      layout: 'vertical_stack',
      components: [
        {
          id: `comp_pay_${Date.now()}`,
          component: 'PaymentCard',
          props: {
            inventoryId: invId,
            vehicle: carTitle,
            primaryImageUrl: carImage,
            priceUsd: carPrice,
            rentalDailyRateUsd: carRentalRate,
            mode: mode === 'RENT' ? 'RENTAL' : 'PURCHASE'
          }
        }
      ]
    };

    const reply: ChatMessage = {
      id: `agt_${Date.now()}`,
      sender: 'agent',
      text: `Selected **${carTitle}** for **${mode}**. I have opened the Driveo Unified Payment Gateway below to complete your order:`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      a2uiSurface,
      widgetType: 'payment_gateway',
      widgetData: { car, mode }
    };

    setMessages((prev) => [...prev, reply]);
  };

  const handleFindCarAndCheckout = (inventoryId: number, mode: 'RENT' | 'BUY') => {
    let foundCar: CarItem | undefined = undefined;

    for (const m of messages) {
      if (Array.isArray(m.widgetData)) {
        foundCar = m.widgetData.find((c: any) => c.inventory_id === inventoryId || c.inventoryId === inventoryId);
        if (foundCar) break;
      }
    }

    if (foundCar) {
      handleSelectCarForTransaction(foundCar, mode);
    } else {
      callDealershipTool<{ car: any }>('get_car_by_id', { inventory_id: inventoryId })
        .then((parsed) => {
          if (parsed?.car) {
            handleSelectCarForTransaction(parsed.car, mode);
          } else {
            return callDealershipTool<{ count: number; cars: any[] }>('search_cars', { limit: 100 })
              .then((p) => {
                const matched = p?.cars?.find((c: any) => c.inventory_id === inventoryId) || p?.cars?.[0];
                if (matched) handleSelectCarForTransaction(matched, mode);
              });
          }
        })
        .catch((err) => {
          console.warn('Failed to fetch car by ID:', err);
        });
    }
  };

  return (
    <CopilotKit runtimeUrl="/api/copilotkit" showDevConsole={false}>
      {/* CopilotKit Generative UI Action Hooks */}
      <CopilotActionHooks />

      <div className="h-screen w-screen flex flex-row bg-[#FAFAFC] text-slate-900 font-sans overflow-hidden">
        
        {/* CopilotKit Left Sidebar */}
        <CopilotChatSidebar
          isOpen={isSidebarOpen}
          onClose={() => setIsSidebarOpen(false)}
          threads={threads}
          activeThreadId={activeThreadId}
          onSelectThread={handleSelectThread}
          onNewThread={handleNewThread}
          onDeleteThread={handleDeleteThread}
          onRenameThread={handleRenameThread}
          vault={vault}
          paymentVault={paymentVault}
          user={user}
          onOpenSettings={() => setIsSettingsOpen(true)}
          onOpenPaymentVault={() => setIsPaymentVaultOpen(true)}
          onOpenAuth={() => setIsAuthOpen(true)}
          onSelectModel={handleSelectModel}
        />

        {/* Right Shell Container */}
        <div className="flex-1 flex flex-col h-full min-w-0 bg-[#FAFAFC] overflow-hidden relative">
          
          {/* Clean Top Header */}
          <Header
            vault={vault}
            isSidebarOpen={isSidebarOpen}
            onToggleSidebar={() => setIsSidebarOpen((prev) => !prev)}
            onRestartSession={handleRestartSession}
          />

          {/* Scrollable Main Chat Stream */}
          <div className="flex-1 overflow-y-auto p-4 md:p-6 pb-48 custom-scrollbar">
            <main className="max-w-5xl w-full mx-auto flex flex-col justify-between">
        
        {/* Messages List */}
        <div className="space-y-6 mb-32 w-full">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex items-start space-x-3 w-full ${
                msg.sender === 'user' ? 'flex-row-reverse space-x-reverse justify-start' : 'justify-start'
              }`}
            >
              {/* Avatar */}
              <div
                className={`w-8 h-8 rounded-xl flex items-center justify-center text-xs font-bold shrink-0 mt-1 ${
                  msg.sender === 'user'
                    ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20'
                    : msg.isWarning
                    ? 'bg-amber-100 border border-amber-300 text-amber-700'
                    : 'bg-slate-100 border border-slate-200 text-blue-600'
                }`}
              >
                {msg.sender === 'user' ? <User className="w-4 h-4" /> : msg.isWarning ? <AlertTriangle className="w-4 h-4 text-amber-600" /> : <Bot className="w-4 h-4" />}
              </div>

              {/* Message Bubble & Embedded MCP Widgets */}
              <div className="w-full flex-1 min-w-0">
                {/* Embedded Thinking / Reasoning Card */}
                {msg.thinking && (
                  <div className="max-w-2xl mb-2">
                    <ReasoningStepper
                      title="Agent Thinking Process"
                      status="completed"
                      thought={msg.thinking}
                      steps={
                        msg.thinking
                          .split('\n')
                          .map((l) => l.replace(/^[-*•\d.\s]+/, '').trim())
                          .filter((l) => l.length > 8 && !l.startsWith('{') && !l.startsWith('}'))
                          .slice(0, 3)
                          .map((label) => ({ label, done: true }))
                      }
                    />
                  </div>
                )}
                <div
                  className={`p-4 rounded-2xl text-xs md:text-sm leading-relaxed max-w-2xl ${
                    msg.sender === 'user'
                      ? 'bg-blue-600 text-white rounded-tr-none shadow-md shadow-blue-600/10 font-medium ml-auto'
                      : msg.isWarning
                      ? 'bg-amber-50 text-amber-900 border border-amber-200 rounded-tl-none font-medium'
                      : 'bg-white text-slate-800 rounded-tl-none border border-slate-200/80 shadow-xs'
                  }`}
                >
                  <ReactMarkdown
                    remarkPlugins={[remarkGfm]}
                    components={{
                      p: ({ node, ...props }) => <p className="mb-2 last:mb-0 leading-relaxed" {...props} />,
                      h1: ({ node, ...props }) => <h1 className="text-base font-bold my-2" {...props} />,
                      h2: ({ node, ...props }) => <h2 className="text-sm font-bold my-1.5" {...props} />,
                      h3: ({ node, ...props }) => <h3 className="text-xs font-bold my-1" {...props} />,
                      strong: ({ node, ...props }) => <strong className="font-bold" {...props} />,
                      em: ({ node, ...props }) => <em className="italic" {...props} />,
                      ul: ({ node, ...props }) => <ul className="list-disc list-inside my-2 space-y-1" {...props} />,
                      ol: ({ node, ...props }) => <ol className="list-decimal list-inside my-2 space-y-1" {...props} />,
                      li: ({ node, ...props }) => <li className="ml-1 leading-normal" {...props} />,
                      blockquote: ({ node, ...props }) => (
                        <blockquote
                          className={`pl-3 border-l-2 my-2 italic ${
                            msg.sender === 'user' ? 'border-blue-300 text-blue-100' : 'border-slate-300 text-slate-600'
                          }`}
                          {...props}
                        />
                      ),
                      code: ({ node, inline, className, children, ...props }: any) =>
                        inline ? (
                          <code
                            className={`px-1.5 py-0.5 rounded text-[11px] font-mono ${
                              msg.sender === 'user'
                                ? 'bg-blue-700 text-blue-100'
                                : 'bg-slate-100 text-slate-800 border border-slate-200'
                            }`}
                            {...props}
                          >
                            {children}
                          </code>
                        ) : (
                          <pre
                            className={`p-3 rounded-lg text-xs font-mono overflow-x-auto my-2 ${
                              msg.sender === 'user' ? 'bg-blue-800 text-blue-100' : 'bg-slate-900 text-slate-100'
                            }`}
                          >
                            <code {...props}>{children}</code>
                          </pre>
                        ),
                      a: ({ node, ...props }) => (
                        <a
                          className={`underline font-medium hover:opacity-80 ${
                            msg.sender === 'user' ? 'text-white' : 'text-blue-600'
                          }`}
                          target="_blank"
                          rel="noopener noreferrer"
                          {...props}
                        />
                      ),
                      table: ({ node, ...props }) => (
                        <div className="overflow-x-auto my-2">
                          <table className="min-w-full text-xs border-collapse border border-slate-200" {...props} />
                        </div>
                      ),
                      th: ({ node, ...props }) => (
                        <th className="border border-slate-200 px-2 py-1 font-bold bg-slate-50" {...props} />
                      ),
                      td: ({ node, ...props }) => <td className="border border-slate-200 px-2 py-1" {...props} />,
                    }}
                  >
                    {msg.text}
                  </ReactMarkdown>
                </div>

                <span className={`text-[10px] text-slate-400 mt-1 block px-1 ${msg.sender === 'user' ? 'text-right' : ''}`}>
                  {msg.timestamp}
                </span>

                {/* Guardrails AI Badges */}
                {msg.guardrails && (
                  <div className={`flex flex-wrap gap-1.5 mt-1 px-1 ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                    {msg.guardrails.input && <GuardrailBadge guardrail={msg.guardrails.input} />}
                    {msg.guardrails.output && <GuardrailBadge guardrail={msg.guardrails.output} />}
                  </div>
                )}

                {/* Render Google AG-UI Declarative Surface */}
                {msg.a2uiSurface && (
                  <div className="w-full mt-3 transition-all">
                    <A2UIRenderer
                      surface={msg.a2uiSurface}
                      onSubmitFilters={handleApplyFilters}
                      onInstantBuy={(id) => handleFindCarAndCheckout(id, 'BUY')}
                      onQuickRent={(id) => handleFindCarAndCheckout(id, 'RENT')}
                      onAuthorizePayment={async (inventoryId, method, mode, amount, orderId, customerEmail) => {
                        handlePaymentSuccess({
                          order_id: orderId || `ORD-${Date.now()}`,
                          amount_paid: amount || (mode === 'RENTAL' ? 850 : 55000),
                          transaction_type: mode || 'PURCHASE',
                          customer_email: customerEmail || user?.email || 'harsh.awasthik@gmail.com'
                        });
                      }}
                      onCompare={(vName) => handleSendMessage(vName ? `Compare specs for ${vName}` : 'Compare top vehicles in detail')}
                      onAnswersChange={(answers) => {
                        sessionMemoryRef.current.questionnaireAnswers = answers;
                      }}
                      onSubmitQuestionnaire={handleConfirmQuestionnaire}
                      onSkipNarrowing={handleSkipNarrowing}
                      onRestartSession={handleRestartSession}
                    />
                  </div>
                )}

                {/* Render Filter Form Widget via FormCard MCP App */}
                {msg.widgetType === 'filter_form' && !msg.a2uiSurface && (
                  <div className="mt-3">
                    <FormCard
                      title="Interactive Vehicle Preference Tuning"
                      subtitle="Adjust options below to search dealership inventory."
                      brand={msg.widgetData?.preset_brand || 'All Brands'}
                      mode={msg.widgetData?.preset_transaction_type || 'BUY'}
                      bodyStyle={msg.widgetData?.preset_body_style || 'SUV'}
                      fuelType={msg.widgetData?.preset_fuel_type || 'Electric'}
                      budgetMaxUsd={msg.widgetData?.preset_max_price || 65000}
                      dailyRateMaxUsd={140}
                      minSeating={msg.widgetData?.preset_seating ? Number(msg.widgetData.preset_seating) : 5}
                      onSubmitFilters={handleApplyFilters}
                    />
                  </div>
                )}

                {/* Render Brand Grid Widget */}
                {msg.widgetType === 'brand_grid' && (
                  <div className="mt-3">
                    <BrandGrid
                      onSelectBrand={(bName) => handleApplyFilters({ brand: bName })}
                    />
                  </div>
                )}

                {/* Render Car Recommendations Grid */}
                {msg.widgetType === 'car_list' && msg.widgetData && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 my-4">
                    {msg.widgetData.map((car: CarItem) => (
                      <CarCardWidget
                        key={car.inventory_id}
                        car={car}
                        transactionMode={(car as any).transaction_type}
                        onSelectCar={handleSelectCarForTransaction}
                      />
                    ))}
                  </div>
                )}

                {/* Render Payment Gateway Widget via PaymentCard MCP App */}
                {msg.widgetType === 'payment_gateway' && msg.widgetData && !msg.a2uiSurface && (
                  <div className="mt-3">
                    <PaymentCard
                      inventoryId={msg.widgetData.car?.inventory_id || msg.widgetData.car?.inventoryId || 101}
                      vehicle={`${msg.widgetData.car?.model_year || ''} ${msg.widgetData.car?.brand_name || ''} ${msg.widgetData.car?.model_name || ''} ${msg.widgetData.car?.trim_name || ''}`.trim() || 'BMW i4 eDrive40'}
                      primaryImageUrl={msg.widgetData.car?.primary_image_url || msg.widgetData.car?.primaryImageUrl}
                      priceUsd={msg.widgetData.car?.listing_price_usd || msg.widgetData.car?.priceUsd || 55000}
                      rentalDailyRateUsd={msg.widgetData.car?.rental_daily_rate_usd || msg.widgetData.car?.rentalDailyRateUsd || 85}
                      mode={msg.widgetData.mode === 'RENT' ? 'RENTAL' : 'PURCHASE'}
                      onAuthorizePayment={async (method, sessId, pMode, amount, orderId, custEmail) => {
                        handlePaymentSuccess({
                          order_id: orderId || sessId || `ORD-${Date.now()}`,
                          amount_paid: amount || ((pMode || msg.widgetData.mode) === 'RENT' || (pMode || msg.widgetData.mode) === 'RENTAL' ? 850 : (msg.widgetData.car?.listing_price_usd || 55000)),
                          transaction_type: pMode || msg.widgetData.mode || 'PURCHASE',
                          customer_email: custEmail || user?.email || 'harsh.awasthik@gmail.com'
                        });
                      }}
                    />
                  </div>
                )}

              </div>
            </div>
          ))}

            {/* Live LLM Thinking Indicator */}
            {isLlmLoading && (
              <div className="flex items-center space-x-2 text-xs text-slate-500 italic p-3 bg-white border border-slate-200 rounded-2xl max-w-xs animate-pulse">
                <Bot className="w-4 h-4 text-blue-600 animate-spin" />
                <span>Querying {vault.selectedProvider.toUpperCase()} ({vault.selectedModel})...</span>
              </div>
            )}

            <div ref={chatEndRef} />
          </div>
        </main>
      </div>

        {/* Floating Input Dock */}
        <div className="absolute bottom-4 left-0 right-0 max-w-4xl mx-auto w-full px-4 z-30 pointer-events-none space-y-2">
          {isPaymentCompleted && (
            <div className="pointer-events-auto p-3 bg-emerald-50/95 backdrop-blur-md border border-emerald-200 rounded-2xl text-xs text-emerald-900 flex items-center justify-between shadow-lg animate-in fade-in slide-in-from-bottom-2">
              <div className="flex items-center gap-2 font-medium">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>
                  <strong>Payment Completed:</strong> Transaction finalized. No further chats can be sent to the application for this order session.
                </span>
              </div>
              <button
                onClick={handleNewThread}
                className="px-3 py-1.5 text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl transition shadow-xs shrink-0 ml-2 cursor-pointer"
              >
                Start New Search
              </button>
            </div>
          )}

          {isChatBlocked && !isPaymentCompleted && (
            <div className="pointer-events-auto p-3 bg-rose-50/95 backdrop-blur-md border border-rose-200 rounded-2xl text-xs text-rose-900 flex items-center justify-between shadow-lg animate-in fade-in slide-in-from-bottom-2">
              <div className="flex items-center gap-2 font-medium">
                <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0" />
                <span>
                  <strong>Chat Suspended:</strong> Guardrail violation detected. Please contact the dealership directly (+1 800 555-DRIVEO or support@driveo.com).
                </span>
              </div>
              <button
                onClick={handleRestartSession}
                className="px-3 py-1.5 text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white rounded-xl transition shadow-xs shrink-0 ml-2 cursor-pointer"
              >
                Restart Chat
              </button>
            </div>
          )}

          <div className={`pointer-events-auto p-2 rounded-2xl border shadow-xl flex items-center space-x-2 transition-all ${
            isPaymentCompleted
              ? 'bg-emerald-50/90 border-emerald-200'
              : isChatBlocked
              ? 'bg-rose-50/90 border-rose-200'
              : hasPendingQuestions
              ? 'bg-slate-100/95 border-slate-300 opacity-90'
              : 'bg-white/95 backdrop-blur-md border-slate-200'
          }`}>
            {(isPaymentCompleted || isChatBlocked || hasPendingQuestions) && (
              <Lock className={`w-4 h-4 ml-2 shrink-0 ${isPaymentCompleted ? 'text-emerald-600' : 'text-slate-400'}`} />
            )}
            <input
              type="text"
              value={inputQuery}
              disabled={isPaymentCompleted || isChatBlocked || hasPendingQuestions || isLlmLoading}
              onChange={(e) => setInputQuery(e.target.value)}
              onKeyDown={(e) => !isPaymentCompleted && !isChatBlocked && !hasPendingQuestions && e.key === 'Enter' && handleSendMessage(inputQuery)}
              placeholder={
                isPaymentCompleted
                  ? 'Payment completed: No further chats can be sent to the application...'
                  : isChatBlocked
                  ? 'Chat suspended: Please contact dealership directly (+1 800 555-DRIVEO)...'
                  : hasPendingQuestions
                  ? 'Chat paused: Complete questionnaire or write custom answers above...'
                  : `Ask ${vault.selectedProvider.toUpperCase()} (${vault.selectedModel})...`
              }
              className={`flex-1 bg-transparent px-4 py-2.5 text-xs md:text-sm ${
                isPaymentCompleted || isChatBlocked || hasPendingQuestions
                  ? 'text-slate-400 placeholder-slate-400 italic cursor-not-allowed'
                  : 'text-slate-900 placeholder-slate-400 focus:outline-none'
              }`}
            />
            <button
              onClick={() => handleSendMessage(inputQuery)}
              disabled={isPaymentCompleted || isChatBlocked || hasPendingQuestions || !inputQuery.trim() || isLlmLoading}
              title={
                isPaymentCompleted
                  ? 'Payment completed: Chat finalized'
                  : isChatBlocked
                  ? 'Chat suspended by guardrails'
                  : hasPendingQuestions
                  ? 'Complete questionnaire above to resume'
                  : 'Send message'
              }
              className={`w-10 h-10 rounded-xl flex items-center justify-center transition shadow-md shrink-0 btn-tactile cursor-pointer ${
                isPaymentCompleted
                  ? 'bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white shadow-emerald-500/20'
                  : 'bg-blue-600 hover:bg-blue-700 disabled:opacity-30 text-white shadow-blue-500/20'
              }`}
            >
              {isPaymentCompleted || isChatBlocked || hasPendingQuestions ? <Lock className="w-4 h-4 text-white/80" /> : <Send className="w-4 h-4" />}
            </button>
          </div>
        </div>

      </div>

        {/* Settings, Auth & Payment Modals */}
        <SettingsDrawer
          isOpen={isSettingsOpen}
          vault={vault}
          onClose={() => setIsSettingsOpen(false)}
          onSaveVault={handleSaveConfig}
        />

        <PaymentVaultModal
          isOpen={isPaymentVaultOpen}
          vault={paymentVault}
          onClose={() => setIsPaymentVaultOpen(false)}
          onSaveVault={(updatedVault) => setPaymentVault(updatedVault)}
        />

        <AuthModal
          isOpen={isAuthOpen}
          currentUser={user}
          onClose={() => setIsAuthOpen(false)}
          onUserChange={(u) => setUser(u || getStoredUser())}
        />

      </div>
    </CopilotKit>
  );
}
