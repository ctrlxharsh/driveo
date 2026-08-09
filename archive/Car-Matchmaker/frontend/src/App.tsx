import React, { useState, useEffect, useRef } from 'react';
import { ChatHeader } from './components/chat/ChatHeader';
import { ChatMessageList } from './components/chat/ChatMessageList';
import { ChatInput } from './components/chat/ChatInput';
import { SettingsDrawer } from './components/chat/SettingsDrawer';
import { MCPRegistryDrawer } from './components/chat/MCPRegistryDrawer';
import { AuthModal } from './components/auth/AuthModal';
import { useAuth } from './context/AuthContext';
import { ChatMessage, LLMConfig, CatalogStats } from './types/chat';
import { getSavedLLMConfig, saveLLMConfig, getSessionId } from './services/session';
import { fetchCatalogStats, streamChatTurn, executeMCPAction } from './services/api';
import { A2UISurfacePayload } from './types/a2ui';
import { Lock, ShieldCheck, UserCheck } from 'lucide-react';

export function App() {
  const { user, sessionToken, openAuthModal, demoLogin } = useAuth();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isMCPRegistryOpen, setIsMCPRegistryOpen] = useState(false);
  const [llmConfig, setLlmConfig] = useState<LLMConfig>(getSavedLLMConfig());
  const [catalogStats, setCatalogStats] = useState<CatalogStats | null>(null);
  const [appliedFilters, setAppliedFilters] = useState<any>(null);

  const sessionId = useRef(getSessionId()).current;
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  // Initial welcome message and stats
  useEffect(() => {
    fetchCatalogStats()
      .then((stats) => setCatalogStats(stats))
      .catch((err) => console.error('Failed to load stats:', err));

    const welcomeMsg: ChatMessage = {
      id: 'welcome_msg',
      role: 'assistant',
      content:
        'Welcome to **Driveo**! I am your AI automotive matchmaking assistant.\n\nUse the interactive preference tuner form below or choose a brand to start narrowing down your ideal vehicle. I will generate comparisons and guide you straight to 1-Click Buy or Quick Rent checkout when you find your match!',
      timestamp: new Date().toLocaleTimeString(),
    };
    setMessages([welcomeMsg]);
  }, []);

  const handleSaveConfig = (newConfig: LLMConfig) => {
    setLlmConfig(newConfig);
    saveLLMConfig(newConfig);
  };

  const handleSendMessage = async (text: string, customFilters?: any) => {
    if (!text.trim() || isLoading) return;

    if (!user || !sessionToken) {
      openAuthModal();
      return;
    }

    const userMsg: ChatMessage = {
      id: `user_${Date.now()}`,
      role: 'user',
      content: text,
      timestamp: new Date().toLocaleTimeString(),
    };

    const assistantMsgId = `assistant_${Date.now()}`;
    const initialAssistantMsg: ChatMessage = {
      id: assistantMsgId,
      role: 'assistant',
      content: '',
      timestamp: new Date().toLocaleTimeString(),
      reasoningSteps: [],
      isStreaming: true,
    };

    setMessages((prev) => [...prev, userMsg, initialAssistantMsg]);
    setIsLoading(true);

    try {
      await streamChatTurn(
        text,
        sessionId,
        llmConfig,
        customFilters || appliedFilters,
        sessionToken,
        {
          onReasoningStep: (stepData) => {
            setMessages((prev) =>
              prev.map((m) => {
                if (m.id !== assistantMsgId) return m;
                const existing = m.reasoningSteps || [];
                const title = stepData.title;
                const index = existing.findIndex((s: any) => s.title === title);
                let updatedSteps;
                if (index >= 0) {
                  updatedSteps = [...existing];
                  updatedSteps[index] = stepData;
                } else {
                  updatedSteps = [...existing, stepData];
                }
                return { ...m, reasoningSteps: updatedSteps };
              })
            );
          },
          onTextChunk: (chunk) => {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantMsgId
                  ? {
                      ...m,
                      content: m.content + chunk,
                    }
                  : m
              )
            );
          },
          onA2UISurface: (surface: A2UISurfacePayload) => {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantMsgId
                  ? {
                      ...m,
                      a2uiSurface: surface,
                    }
                  : m
              )
            );
          },
          onError: (err) => {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantMsgId
                  ? {
                      ...m,
                      content: m.content + `\n\n**Error:** ${err}`,
                      isStreaming: false,
                    }
                  : m
              )
            );
            if (err.includes('401 Unauthorized')) {
              openAuthModal();
            }
          },
          onDone: () => {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantMsgId ? { ...m, isStreaming: false } : m
              )
            );
            setIsLoading(false);
          },
        }
      );
    } catch (e: any) {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantMsgId
            ? {
                ...m,
                content: `Failed to connect to backend: ${e.message}`,
                isStreaming: false,
              }
            : m
        )
      );
      setIsLoading(false);
    }
  };

  // 1-Click Purchase trigger
  const handleInstantBuy = (inventoryId: number) => {
    handleSendMessage(`I want to execute an Instant 1-Click Purchase for vehicle #${inventoryId}. Please initiate checkout.`);
  };

  // Quick Rent trigger
  const handleQuickRent = (inventoryId: number) => {
    handleSendMessage(`I want to reserve vehicle #${inventoryId} for a 4-day rental reservation.`);
  };

  // Authorization from inside the in-chat PaymentCard MCP App via Secure Payment Gateway
  const handleAuthorizePayment = async (inventoryId: number, method: string, mode: 'PURCHASE' | 'RENTAL' = 'PURCHASE') => {
    if (!user || !sessionToken) {
      openAuthModal();
      return;
    }

    const actionName = mode === 'RENTAL' ? 'rent_brand_vehicle' : 'buy_brand_vehicle';
    const res = await executeMCPAction({
      action: actionName,
      sessionId,
      sessionToken,
      inventoryId,
      paymentMethod: method,
    });

    if (res.success && res.a2ui_component) {
      const certSurface: A2UISurfacePayload = {
        type: 'a2ui_surface',
        surface_id: `cert_${Date.now()}`,
        layout: 'vertical_stack',
        components: [res.a2ui_component],
      };

      const isRent = mode === 'RENTAL' || res.result?.type === 'RENTAL';
      const certCode = res.result?.certificate_id || res.result?.rental_code || 'CONFIRMED';
      const vinCode = res.result?.vin || 'VERIFIED';
      const certMessage: ChatMessage = {
        id: `cert_msg_${Date.now()}`,
        role: 'assistant',
        content: isRent
          ? `**Rental Confirmed!** Official Digital Rental Keypass **${certCode}** issued for VIN \`${vinCode}\`. Vehicle keypass added to your personal garage!`
          : `**Payment Complete!** Official Digital Certificate of Title **${certCode}** issued for VIN \`${vinCode}\`. Vehicle added to your personal garage!`,
        timestamp: new Date().toLocaleTimeString(),
        a2uiSurface: certSurface,
      };

      setMessages((prev) => [...prev, certMessage]);
    }
  };

  // Filter refinement submitted from in-chat FormCard MCP App
  const handleSubmitFilters = (filters: any) => {
    if (!filters || typeof filters !== 'object') return;

    // Normalize field key names
    const normalized: Record<string, any> = {};
    Object.entries(filters).forEach(([k, v]) => {
      if (v === undefined || v === null || v === '') return;
      if (['approximate_budget', 'budget', 'max_budget', 'purchase_budget'].includes(k)) {
        normalized['budget_max_usd'] = Number(v);
      } else if (['daily_rate', 'max_daily_rate', 'rental_budget'].includes(k)) {
        normalized['daily_rate_max_usd'] = Number(v);
      } else {
        normalized[k] = v;
      }
    });

    setAppliedFilters((prev: any) => ({ ...(prev || {}), ...normalized }));

    // Format clean human-readable summary string of ONLY defined fields
    const parts: string[] = [];
    Object.entries(normalized).forEach(([k, v]) => {
      if (k === 'budget_max_usd') {
        parts.push(`Max Budget $${Number(v).toLocaleString()}`);
      } else if (k === 'daily_rate_max_usd') {
        parts.push(`Max Daily Rate $${Number(v)}/day`);
      } else if (k === 'mode') {
        parts.push(`Mode: ${v}`);
      } else if (k === 'use_case') {
        parts.push(`Use Case: ${v}`);
      } else if (k === 'body_style') {
        parts.push(`Body Style: ${v}`);
      } else if (k === 'fuel_type') {
        parts.push(`Powertrain: ${v}`);
      } else if (k === 'brand') {
        parts.push(`Brand: ${v}`);
      } else if (k === 'target_date') {
        parts.push(`Timeline: ${v}`);
      } else {
        const label = k.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
        parts.push(`${label}: ${v}`);
      }
    });

    const summaryText = parts.length > 0
      ? `Updated preference: ${parts.join(', ')}.`
      : 'Updated preferences.';

    handleSendMessage(summaryText, normalized);
  };

  const handleCompare = (vehicleName?: string) => {
    const promptText = vehicleName
      ? `Generate a side-by-side technical comparison chart comparing ${vehicleName} vs top ranked contenders.`
      : `Generate a side-by-side technical comparison chart comparing all top ranked vehicles in detail.`;
    handleSendMessage(promptText);
  };

  return (
    <div className="flex flex-col min-h-screen bg-[#FAFAFC] text-slate-900 font-sans">
      {/* Header */}
      <ChatHeader
        llmConfig={llmConfig}
        catalogStats={catalogStats}
        onOpenSettings={() => setIsSettingsOpen(true)}
        onOpenMCPRegistry={() => setIsMCPRegistryOpen(true)}
      />

      {/* Unauthenticated Notification Banner */}
      {!user && (
        <div className="bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-900 text-white px-4 py-3 border-b border-blue-950/40 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2.5">
            <div className="p-1.5 rounded-lg bg-blue-500/20 text-blue-300 border border-blue-400/30">
              <Lock className="w-4 h-4" />
            </div>
            <div>
              <span className="font-bold text-blue-100">Welcome to Driveo</span>
              <span className="text-slate-300 ml-2 hidden md:inline">
                Sign in to save your personal garage, customize preferences, and execute 1-Click checkout.
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => demoLogin('user')}
              className="px-3 py-1.5 rounded-lg bg-blue-500 hover:bg-blue-400 text-white font-bold transition-all shadow-xs flex items-center gap-1.5 cursor-pointer"
            >
              <UserCheck className="w-3.5 h-3.5" />
              <span>1-Click Demo (Sarah Chen)</span>
            </button>
            <button
              onClick={openAuthModal}
              className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white font-semibold transition-all border border-white/20 cursor-pointer"
            >
              Sign In / Register
            </button>
          </div>
        </div>
      )}

      {/* Main Conversational Thread */}
      <main className="flex-1 flex flex-col justify-between overflow-y-auto">
        <ChatMessageList
          messages={messages}
          onInstantBuy={handleInstantBuy}
          onQuickRent={handleQuickRent}
          onAuthorizePayment={handleAuthorizePayment}
          onSubmitFilters={handleSubmitFilters}
          onCompare={handleCompare}
        />
        <div ref={messagesEndRef} />
      </main>

      {/* Bottom Input Area */}
      <ChatInput onSendMessage={handleSendMessage} isLoading={isLoading} />

      {/* Better-Auth Login & Registration Modal */}
      <AuthModal forced={false} />

      {/* Persistent Settings Drawer */}
      <SettingsDrawer
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        config={llmConfig}
        onSaveConfig={handleSaveConfig}
      />

      {/* FastMCP Server Registry Drawer */}
      <MCPRegistryDrawer
        isOpen={isMCPRegistryOpen}
        onClose={() => setIsMCPRegistryOpen(false)}
      />
    </div>
  );
}
