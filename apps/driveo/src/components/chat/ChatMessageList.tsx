import React from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { User } from 'lucide-react';
import { ChatMessage } from '../../types/chat';
import { A2UIRenderer } from '../a2ui/A2UIRenderer';
import { ReasoningStepper } from '../a2ui/ReasoningStepper';
import { GuardrailBadge } from './GuardrailBadge';

interface ChatMessageListProps {
  messages: ChatMessage[];
  onInstantBuy?: (inventoryId: number) => void;
  onQuickRent?: (inventoryId: number) => void;
  onAuthorizePayment?: (inventoryId: number, method: string, mode?: 'PURCHASE' | 'RENTAL', amount?: number, orderId?: string, customerEmail?: string) => Promise<void>;
  onSubmitFilters?: (filters: any) => void;
  onCompare?: (vehicleName?: string) => void;
}

export const ChatMessageList: React.FC<ChatMessageListProps> = ({
  messages,
  onInstantBuy,
  onQuickRent,
  onAuthorizePayment,
  onSubmitFilters,
  onCompare,
}) => {
  return (
    <div className="flex-1 w-full max-w-3xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      {messages.map((msg) => {
        const isUser = msg.sender === 'user' || (msg as any).role === 'user';
        const msgText = msg.text || (msg as any).content || '';

        return (
          <div
            key={msg.id}
            className={`flex items-start gap-3 sm:gap-4 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}
          >
            {/* Avatar */}
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-sm shrink-0 shadow-sm overflow-hidden ${
                isUser
                  ? 'bg-slate-900 text-white'
                  : 'bg-white border border-slate-200 shadow-blue-500/10 p-1'
              }`}
            >
              {isUser ? (
                <User className="w-4 h-4" />
              ) : (
                <img src="/driveo-favicon.svg" alt="Driveo AI" className="w-full h-full object-contain" />
              )}
            </div>

            {/* Message Bubble Container */}
            <div className={`space-y-2 max-w-[88%] sm:max-w-[85%] ${isUser ? 'items-end text-right' : 'items-start text-left'}`}>
              {/* Reasoning Steps */}
              {msg.thinking && (
                <ReasoningStepper
                  title="Agent Thinking Process"
                  status="completed"
                  thought={msg.thinking}
                />
              )}

              {/* Text Message Content rendered with ReactMarkdown */}
              {msgText && (
                <div
                  className={`p-4 rounded-2xl text-xs sm:text-sm leading-relaxed ${
                    isUser
                      ? 'bg-blue-600 text-white rounded-tr-none shadow-md shadow-blue-500/10 font-sans'
                      : msg.isWarning
                      ? 'bg-amber-50 text-amber-900 border border-amber-200 rounded-tl-none font-medium'
                      : 'bg-white border border-slate-200 text-slate-800 rounded-tl-none shadow-card'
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
                            isUser ? 'border-blue-300 text-blue-100' : 'border-slate-300 text-slate-600'
                          }`}
                          {...props}
                        />
                      ),
                      code: ({ node, inline, className, children, ...props }: any) =>
                        inline ? (
                          <code
                            className={`px-1.5 py-0.5 rounded text-[11px] font-mono ${
                              isUser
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
                              isUser ? 'bg-blue-800 text-blue-100' : 'bg-slate-900 text-slate-100'
                            }`}
                          >
                            <code {...props}>{children}</code>
                          </pre>
                        ),
                      a: ({ node, ...props }) => (
                        <a
                          className={`underline font-medium hover:opacity-80 ${
                            isUser ? 'text-white' : 'text-blue-600'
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
                    {msgText}
                  </ReactMarkdown>
                </div>
              )}

              {/* Guardrails AI Status Badges */}
              {msg.guardrails && (
                <div className={`flex flex-wrap gap-2 ${isUser ? 'justify-end' : 'justify-start'}`}>
                  {msg.guardrails.input && <GuardrailBadge guardrail={msg.guardrails.input} />}
                  {msg.guardrails.output && <GuardrailBadge guardrail={msg.guardrails.output} />}
                </div>
              )}

              {/* Dynamic Google A2UI Declarative Surface */}
              {msg.a2uiSurface && (
                <div className="w-full">
                  <A2UIRenderer
                    surface={msg.a2uiSurface}
                    onInstantBuy={onInstantBuy}
                    onQuickRent={onQuickRent}
                    onAuthorizePayment={onAuthorizePayment}
                    onSubmitFilters={onSubmitFilters}
                    onCompare={onCompare}
                  />
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};

