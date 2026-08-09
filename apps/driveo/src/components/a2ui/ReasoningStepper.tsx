import React, { useState } from 'react';
import { ChevronDown, ChevronUp, CheckCircle2, Loader2, Sparkles, Brain, Terminal } from 'lucide-react';
import { ReasoningStepperProps } from '../../types/a2ui';

export const ReasoningStepper: React.FC<ReasoningStepperProps> = ({
  title,
  status,
  thought,
  steps,
}) => {
  const [isExpanded, setIsExpanded] = useState(true);
  const [showThought, setShowThought] = useState(false);

  return (
    <div className="my-3 rounded-2xl border border-blue-100 bg-gradient-to-b from-blue-50/60 to-indigo-50/30 overflow-hidden shadow-sm">
      {/* Header Bar */}
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full px-4 py-3 flex items-center justify-between text-left hover:bg-blue-50/50 transition-colors"
      >
        <div className="flex items-center gap-2.5">
          <div className="p-1.5 rounded-lg bg-blue-600 text-white shadow-sm shadow-blue-500/30">
            <Sparkles className="w-3.5 h-3.5" />
          </div>
          <div>
            <div className="text-xs font-bold text-slate-900 font-display flex items-center gap-2">
              {title}
              {status === 'running' && (
                <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-blue-600 bg-blue-100/80 px-2 py-0.5 rounded-full animate-reasoning">
                  <Loader2 className="w-3 h-3 animate-spin" />
                  Reasoning live...
                </span>
              )}
              {status === 'completed' && (
                <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-100/80 px-2 py-0.5 rounded-full">
                  ✓ Verified Catalog Traversal
                </span>
              )}
            </div>
          </div>
        </div>
        <div className="text-slate-400 hover:text-slate-600 p-1">
          {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </div>
      </button>

      {/* Collapsible Steps & Deep Thinking Trace */}
      {isExpanded && (
        <div className="px-5 pb-3.5 pt-2 space-y-2 border-t border-blue-100/60 text-xs">
          {steps.map((step, idx) => {
            const isToolCall = step.label.includes('Tool Call:') || step.label.includes('Tool:') || step.label.includes('FastMCP Tool Call:') || step.label.includes('FastMCP Tool:');
            if (isToolCall) {
              const toolDetails = step.label.replace(/^.*?(?:FastMCP\s+)?Tool Call:\s*/i, '').replace(/^.*?(?:FastMCP\s+)?Tool:\s*/i, '');
              return (
                <div key={idx} className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-900 text-slate-100 font-mono text-[11px] border border-slate-800 shadow-2xs my-1 w-full overflow-x-auto">
                  <Terminal className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                  <span className="text-cyan-400 font-bold shrink-0">Tool Executed:</span>
                  <code className="text-emerald-300 font-mono font-semibold shrink-0">{toolDetails}</code>
                  {step.done && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 ml-auto" />}
                </div>
              );
            }

            return (
              <div key={idx} className="flex items-center gap-2 text-slate-700">
                {step.done ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                ) : (
                  <Loader2 className="w-3.5 h-3.5 text-blue-600 animate-spin shrink-0" />
                )}
                <span className={step.done ? 'text-slate-600' : 'text-slate-900 font-medium'}>
                  {step.label}
                </span>
              </div>
            );
          })}

          {thought && (
            <div className="mt-3 pt-2 border-t border-blue-100/80">
              <button
                type="button"
                onClick={() => setShowThought(!showThought)}
                className="text-[10px] font-bold text-blue-600 hover:text-blue-800 flex items-center gap-1 font-mono transition-colors"
              >
                <Brain className="w-3 h-3 text-blue-600" />
                <span>{showThought ? 'Hide Agent Deep Thinking Trace' : 'View Agent Deep Thinking Trace'}</span>
                {showThought ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
              </button>

              {showThought && (
                <div className="mt-2 p-3 rounded-xl bg-slate-900 text-slate-200 font-mono text-[11px] leading-relaxed shadow-inner">
                  <div className="text-[10px] font-bold text-blue-400 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                    <Terminal className="w-3 h-3 text-blue-400" /> Live Agent Reasoning Log
                  </div>
                  <pre className="whitespace-pre-wrap font-mono text-slate-300 text-[10.5px]">
                    {thought}
                  </pre>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
