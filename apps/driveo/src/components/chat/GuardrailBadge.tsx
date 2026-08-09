import React, { useState } from 'react';
import { ShieldCheck, ShieldAlert, ChevronDown, ChevronUp, CheckCircle2, XCircle, Sparkles } from 'lucide-react';
import { GuardrailStageResult } from '../../types/chat';

interface GuardrailBadgeProps {
  guardrail: GuardrailStageResult;
  className?: string;
}

export const GuardrailBadge: React.FC<GuardrailBadgeProps> = ({ guardrail, className = '' }) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const isInput = guardrail.stage === 'input';
  const isPassed = guardrail.passed;

  return (
    <div className={`text-xs my-1 transition-all ${className}`}>
      {/* Sleek Pill Header */}
      <div
        onClick={() => setIsExpanded(!isExpanded)}
        className={`inline-flex items-center gap-2 px-3 py-1 rounded-full border text-[11px] font-medium cursor-pointer transition-all duration-200 shadow-2xs select-none ${
          isPassed
            ? 'bg-emerald-50/80 hover:bg-emerald-100/90 text-emerald-900 border-emerald-200/90 shadow-emerald-500/5'
            : 'bg-rose-50 hover:bg-rose-100 text-rose-900 border-rose-300 shadow-rose-500/10 animate-pulse'
        }`}
        title="Click to toggle OpenAI Guardrails inspection report"
      >
        <div className="flex items-center gap-1.5">
          {isPassed ? (
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
          ) : (
            <ShieldAlert className="w-3.5 h-3.5 text-rose-600 shrink-0" />
          )}
          <span className="font-semibold text-slate-700">
            {isInput ? 'Input Guardrail' : 'Output Guardrail'}
          </span>
          <span
            className={`px-1.5 py-0.2 rounded-md font-bold text-[10px] uppercase tracking-wider ${
              isPassed ? 'bg-emerald-200/60 text-emerald-800' : 'bg-rose-200/80 text-rose-900'
            }`}
          >
            {isPassed ? 'Passed' : 'Blocked'}
          </span>
        </div>

        {isExpanded ? (
          <ChevronUp className="w-3 h-3 text-slate-400 ml-0.5" />
        ) : (
          <ChevronDown className="w-3 h-3 text-slate-400 ml-0.5" />
        )}
      </div>

      {/* Expanded Premium Glass Inspection Card */}
      {isExpanded && (
        <div className="mt-2.5 p-4 bg-slate-900 text-slate-100 border border-slate-800/90 rounded-2xl shadow-2xl space-y-3 max-w-lg animate-in fade-in slide-in-from-top-2 duration-200 text-xs">
          {/* Card Header */}
          <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
            <div className="flex items-center gap-2">
              <Sparkles className="w-3.5 h-3.5 text-blue-400 shrink-0" />
              <span className="font-semibold text-slate-200 tracking-wide text-xs">
                @openai/guardrails Inspection Report
              </span>
            </div>
            <span
              className={`px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded-full ${
                isPassed
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                  : 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
              }`}
            >
              {isPassed ? 'Verified Clean' : 'Tripwire Triggered'}
            </span>
          </div>

          {/* Reason Summary */}
          <div className="p-2.5 bg-slate-800/60 border border-slate-800 rounded-xl text-slate-300 text-[11px] leading-relaxed">
            {guardrail.reason}
          </div>

          {/* Sub-checks list */}
          <div className="space-y-2 pt-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
              Active Security Checks
            </span>
            {guardrail.checks.map((check) => {
              // Format Check Name nicely
              const formattedName = check.name
                .toLowerCase()
                .replace(/\(.*\)/, '')
                .replace(/_/g, ' ')
                .replace(/\b\w/g, (l) => l.toUpperCase())
                .trim();

              return (
                <div
                  key={check.id}
                  className="flex items-center justify-between gap-3 p-2 bg-slate-950/50 border border-slate-800/60 rounded-xl text-[11px] transition-all hover:bg-slate-800/40"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    {check.passed ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    ) : (
                      <XCircle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                    )}
                    <span className={`truncate font-medium ${check.passed ? 'text-slate-300' : 'text-rose-300 font-semibold'}`}>
                      {formattedName}
                    </span>
                  </div>

                  <span
                    className={`shrink-0 font-mono text-[10px] font-bold px-1.5 py-0.5 rounded ${
                      check.passed ? 'bg-emerald-500/10 text-emerald-400' : 'bg-rose-500/20 text-rose-400'
                    }`}
                  >
                    {check.passed ? 'PASSED' : 'BLOCKED'}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
