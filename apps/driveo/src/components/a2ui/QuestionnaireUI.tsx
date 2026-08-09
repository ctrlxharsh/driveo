import React, { useState } from 'react';
import { HelpCircle, CheckCircle2, MessageSquarePlus, Sparkles, Check, ChevronRight, RotateCcw } from 'lucide-react';
import { QuestionnaireProps, ChoiceQuestion } from '../../types/a2ui';

interface QuestionnaireUIProps extends QuestionnaireProps {
  onAnswersUpdate?: (answers: Record<string, { answer: any; customAnswer?: string }>) => void;
  onSubmitAnswers?: (answers: Record<string, { answer: any; customAnswer?: string }>) => void;
  onSkipNarrowing?: () => void;
  onRestartSession?: () => void;
}

export const QuestionnaireUI: React.FC<QuestionnaireUIProps> = ({
  title = 'AI Clarifying Questions & Criteria Narrowing',
  subtitle = 'Please answer these targeted questions or type custom preferences to help us find the perfect match',
  questions = [],
  roundBadge,
  submitButtonLabel = 'Confirm Clarifications & Match',
  showSkipButton = false,
  onAnswersUpdate,
  onSubmitAnswers,
  onSkipNarrowing,
  onRestartSession,
}) => {
  const [answersState, setAnswersState] = useState<Record<string, { answer: any; customAnswer?: string }>>(() => {
    const initial: Record<string, { answer: any; customAnswer?: string }> = {};
    questions.forEach((q) => {
      initial[q.id] = {
        answer: q.selectedAnswer !== undefined ? q.selectedAnswer : q.type === 'multiple_choice' ? [] : undefined,
        customAnswer: q.customAnswer || ''
      };
    });
    return initial;
  });

  if (!questions || questions.length === 0) return null;

  const handleSelectOption = (q: ChoiceQuestion, option: any) => {
    const optionId = typeof option === 'string' ? option : option.id;
    setAnswersState((prev) => {
      const current = prev[q.id] || { answer: undefined, customAnswer: '' };
      let newAnswer: any;

      if (q.type === 'multiple_choice') {
        const arr = Array.isArray(current.answer) ? [...current.answer] : [];
        if (arr.includes(optionId)) {
          newAnswer = arr.filter((id) => id !== optionId);
        } else {
          newAnswer = [...arr, optionId];
        }
      } else {
        newAnswer = optionId;
      }

      const updated = {
        ...prev,
        [q.id]: {
          ...current,
          answer: newAnswer,
          selectedOption: typeof option === 'object' ? option : undefined,
          questionPrompt: q.prompt
        }
      };

      onAnswersUpdate?.(updated);
      return updated;
    });
  };

  const handleCustomTextChange = (q: ChoiceQuestion, text: string) => {
    setAnswersState((prev) => {
      const current = prev[q.id] || { answer: undefined, customAnswer: '' };
      const updated = {
        ...prev,
        [q.id]: {
          ...current,
          customAnswer: text,
          questionPrompt: q.prompt
        }
      };
      onAnswersUpdate?.(updated);
      return updated;
    });
  };

  const answeredCount = Object.values(answersState).filter(
    (item) => (item.answer !== undefined && (Array.isArray(item.answer) ? item.answer.length > 0 : true)) || Boolean(item.customAnswer?.trim())
  ).length;

  const allCompleted = answeredCount >= questions.length;
  const [hasBeenSubmitted, setHasBeenSubmitted] = useState(false);

  const handleConfirmSubmit = () => {
    if (hasBeenSubmitted) return;
    setHasBeenSubmitted(true);
    onSubmitAnswers?.(answersState);
  };

  return (
    <div className="my-3 rounded-2xl border border-blue-200/90 bg-gradient-to-b from-white to-blue-50/20 p-5 shadow-card max-w-full text-slate-900 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between gap-3 pb-3 mb-4 border-b border-slate-100">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-blue-600 text-white shadow-md shadow-blue-500/20">
            <HelpCircle className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-blue-600 font-mono flex items-center gap-1.5 flex-wrap">
              <Sparkles className="w-3 h-3 text-blue-500" />
              <span>AG-UI Dynamic Questionnaire ({answeredCount}/{questions.length} Answered)</span>
              {roundBadge && (
                <span className="px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 font-semibold border border-blue-200">
                  {roundBadge}
                </span>
              )}
            </div>
            <h4 className="text-base font-bold text-slate-900 font-display">{title}</h4>
            <p className="text-xs text-slate-500">{subtitle}</p>
          </div>
        </div>

        {allCompleted && (
          <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold flex items-center gap-1 font-mono shrink-0">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            <span>Ready for Narrowing</span>
          </span>
        )}
      </div>

      {/* Questions Stack */}
      <div className="space-y-4">
        {questions.map((q, idx) => {
          const currentAnswer = answersState[q.id]?.answer;
          const currentCustom = answersState[q.id]?.customAnswer || '';
          const isAnswered = (currentAnswer !== undefined && (Array.isArray(currentAnswer) ? currentAnswer.length > 0 : true)) || Boolean(currentCustom.trim());

          return (
            <div
              key={q.id}
              className={`p-4 rounded-xl border transition-all ${
                isAnswered
                  ? 'border-blue-200 bg-white shadow-2xs'
                  : 'border-slate-200/90 bg-slate-50/60'
              }`}
            >
              {/* Question Title & Prompt */}
              <div className="flex items-start justify-between gap-2 mb-2.5">
                <div className="flex items-baseline gap-2">
                  <span className="w-5 h-5 rounded-full bg-blue-100 text-blue-800 text-[11px] font-bold font-mono flex items-center justify-center shrink-0">
                    {idx + 1}
                  </span>
                  <div>
                    <h5 className="text-xs font-bold text-slate-900 font-display">{q.prompt}</h5>
                    {q.description && (
                      <p className="text-[11px] text-slate-500 mt-0.5">{q.description}</p>
                    )}
                  </div>
                </div>

                {isAnswered ? (
                  <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                ) : (
                  <span className="text-[9px] font-mono text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200 shrink-0">
                    Pending
                  </span>
                )}
              </div>

              {/* Boolean / Yes-No Choices */}
              {q.type === 'boolean' && (
                <div className="grid grid-cols-2 gap-2 mb-3">
                  {[
                    { id: 'yes', label: 'Yes / True' },
                    { id: 'no', label: 'No / False' }
                  ].map((opt) => {
                    const isSelected = currentAnswer === opt.id || currentAnswer === (opt.id === 'yes');
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => handleSelectOption(q, opt)}
                        className={`py-2 px-3 rounded-xl text-xs font-bold border transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                          isSelected
                            ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                            : 'bg-white hover:bg-slate-100 text-slate-700 border-slate-200'
                        }`}
                      >
                        {isSelected && <Check className="w-3.5 h-3.5" />}
                        <span>{opt.label}</span>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Single Choice / Multiple Choice Options */}
              {(q.type === 'single_choice' || q.type === 'multiple_choice') && q.options && (
                <div className="flex flex-wrap gap-2 mb-3">
                  {q.options.map((opt) => {
                    const isSelected = q.type === 'multiple_choice'
                      ? Array.isArray(currentAnswer) && currentAnswer.includes(opt.id)
                      : currentAnswer === opt.id;

                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => handleSelectOption(q, opt)}
                        className={`py-1.5 px-3 rounded-xl text-xs font-medium border transition-all flex items-center gap-1.5 cursor-pointer ${
                          isSelected
                            ? 'bg-blue-600 text-white border-blue-600 shadow-xs font-bold'
                            : 'bg-white hover:bg-slate-100 text-slate-700 border-slate-200'
                        }`}
                      >
                        {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                        <span>{opt.label}</span>
                        {opt.sublabel && (
                          <span className={`text-[10px] ${isSelected ? 'text-blue-100' : 'text-slate-400'}`}>
                            ({opt.sublabel})
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Custom Write-In Input Field */}
              <div className="mt-2 pt-2 border-t border-slate-100/80">
                <div className="flex items-center gap-1.5 mb-1 text-[10px] font-bold text-slate-500 font-mono">
                  <MessageSquarePlus className="w-3 h-3 text-blue-500" />
                  <span>Custom Answer / Specific Requirement:</span>
                </div>
                <input
                  type="text"
                  placeholder="Or type custom specification (e.g. Must have panoramic sunroof, red leather, fast charging)..."
                  value={currentCustom}
                  onChange={(e) => handleCustomTextChange(q, e.target.value)}
                  className="w-full text-xs p-2 rounded-lg bg-white border border-slate-200 text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-2xs font-medium"
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Confirmation & Submit Action Bar */}
      <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-3 flex-wrap">
        <span className="text-xs text-slate-500 font-mono">
          {answeredCount === questions.length ? '✓ All criteria defined' : `${questions.length - answeredCount} pending item(s)`}
        </span>

        <div className="flex items-center gap-2">
          {onRestartSession && (
            <button
              type="button"
              onClick={onRestartSession}
              className="px-3 py-2 rounded-xl text-xs font-semibold text-amber-700 bg-amber-50 hover:bg-amber-100 border border-amber-200 transition cursor-pointer flex items-center gap-1"
              title="Restart search from beginning"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Restart</span>
            </button>
          )}

          {showSkipButton && onSkipNarrowing && !hasBeenSubmitted && (
            <button
              type="button"
              onClick={onSkipNarrowing}
              className="px-3 py-2 rounded-xl text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 border border-slate-200 transition cursor-pointer"
            >
              Skip & View Top Matches
            </button>
          )}

          <button
            type="button"
            disabled={hasBeenSubmitted}
            onClick={handleConfirmSubmit}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition ${
              hasBeenSubmitted
                ? 'bg-slate-300 text-slate-600 border border-slate-300 shadow-none cursor-not-allowed'
                : 'btn-tactile bg-blue-600 hover:bg-blue-700 text-white shadow-md shadow-blue-500/20 cursor-pointer'
            }`}
          >
            {hasBeenSubmitted ? (
              <>
                <Check className="w-4 h-4 text-emerald-700" />
                <span>✓ Clarifications Confirmed</span>
              </>
            ) : (
              <>
                <span>{submitButtonLabel}</span>
                <ChevronRight className="w-4 h-4" />
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
