import React from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Check,
  Copy,
  Edit3,
  Info,
  Loader2,
  Plus,
  RefreshCw,
  Save,
  X,
} from 'lucide-react';
import type { ClientQuestion } from '../shared/types.ts';
import { formatQuestionsAsText } from '../utils/briefHelpers.ts';

interface ClientQuestionsSectionProps {
  questions: ClientQuestion[];
  onUpdateQuestions: (questions: ClientQuestion[]) => void;
  onRegenerateQuestions: () => Promise<void>;
  isRegenerating: boolean;
  regenerateError: string | null;
}

type PriorityFilter = 'all' | 'high' | 'medium' | 'low';

export function ClientQuestionsSection({
  questions,
  onUpdateQuestions,
  onRegenerateQuestions,
  isRegenerating,
  regenerateError,
}: ClientQuestionsSectionProps) {
  const [filter, setFilter] = React.useState<PriorityFilter>('all');
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [draftQuestion, setDraftQuestion] = React.useState('');
  const [draftPriority, setDraftPriority] = React.useState<'high' | 'medium' | 'low'>(
    'high'
  );
  const [copiedId, setCopiedId] = React.useState<string | null>(null);
  const [copiedAll, setCopiedAll] = React.useState(false);
  const [addingCustom, setAddingCustom] = React.useState(false);
  const [newQuestionText, setNewQuestionText] = React.useState('');
  const [newQuestionPriority, setNewQuestionPriority] = React.useState<
    'high' | 'medium' | 'low'
  >('high');

  const priorityOrder: Record<'high' | 'medium' | 'low', number> = {
    high: 0,
    medium: 1,
    low: 2,
  };

  const sortedQuestions = React.useMemo(
    () =>
      [...questions].sort(
        (a, b) => priorityOrder[a.priority] - priorityOrder[b.priority]
      ),
    [questions]
  );

  const visibleQuestions = React.useMemo(
    () =>
      filter === 'all'
        ? sortedQuestions
        : sortedQuestions.filter((q) => q.priority === filter),
    [sortedQuestions, filter]
  );

  const counts = React.useMemo(
    () => ({
      all: questions.length,
      high: questions.filter((q) => q.priority === 'high').length,
      medium: questions.filter((q) => q.priority === 'medium').length,
      low: questions.filter((q) => q.priority === 'low').length,
    }),
    [questions]
  );

  const handleCopyOne = async (q: ClientQuestion) => {
    try {
      await navigator.clipboard.writeText(q.question);
      setCopiedId(q.id);
      window.setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Clipboard blocked fallback
    }
  };

  const handleCopyAll = async () => {
    const text = formatQuestionsAsText(sortedQuestions);
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedAll(true);
      window.setTimeout(() => setCopiedAll(false), 2000);
    } catch {
      // Clipboard blocked fallback
    }
  };

  const handleSaveEdit = (id: string) => {
    const trimmed = draftQuestion.trim();
    if (!trimmed) return;
    onUpdateQuestions(
      questions.map((q) =>
        q.id === id
          ? {
              ...q,
              question: trimmed,
              priority: draftPriority,
              userEdited: true,
            }
          : q
      )
    );
    setEditingId(null);
  };

  const handleAddCustomQuestion = () => {
    const trimmed = newQuestionText.trim();
    if (!trimmed) return;
    const added: ClientQuestion = {
      id: `q-custom-${Date.now()}`,
      question: trimmed,
      relatedCategory: 'custom',
      relatedTopic: 'Freelancer Question',
      whyItMatters: 'Added manually during scope review.',
      priority: newQuestionPriority,
      included: true,
      userEdited: true,
    };
    onUpdateQuestions([...questions, added]);
    setNewQuestionText('');
    setAddingCustom(false);
  };

  const renderPriorityLabel = (priority: 'high' | 'medium' | 'low') => {
    if (priority === 'high') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#DC6262]">
          <AlertCircle className="w-3.5 h-3.5 text-[#DC6262]" />
          HIGH · Blocks planning or estimation
        </span>
      );
    }
    if (priority === 'medium') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#D97706]">
          <AlertTriangle className="w-3.5 h-3.5 text-[#D97706]" />
          MEDIUM · Needed for implementation
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#64748B]">
        <Info className="w-3.5 h-3.5 text-[#64748B]" />
        LOW · Preference to clarify later
      </span>
    );
  };

  return (
    <section className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      <div className="bg-white border border-[#E8EEF7] rounded-[14px] p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-[#3563E9]">
              Prioritised Client Questions
            </p>
            <h1 className="text-xl sm:text-2xl font-bold text-[#14213D]">
              Clarification Questions Ready to Send
            </h1>
            <p className="text-sm text-[#64748B]">
              Generated directly from unclear terms and missing decisions. BriefReady never
              contacts your client automatically—review, edit, and copy when ready.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setAddingCustom((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#14213D] bg-white border border-[#E8EEF7] hover:bg-[#F4F7FB] rounded-[10px] transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Question
            </button>

            <button
              type="button"
              onClick={onRegenerateQuestions}
              disabled={isRegenerating}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#14213D] bg-white border border-[#E8EEF7] hover:bg-[#F4F7FB] rounded-[10px] transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
            >
              {isRegenerating ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Regenerating...
                </>
              ) : (
                <>
                  <RefreshCw className="w-3.5 h-3.5" />
                  Regenerate Questions
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleCopyAll}
              disabled={questions.filter((q) => q.included).length === 0}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#3563E9] hover:bg-[#2952CC] rounded-[10px] shadow-xs transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
            >
              {copiedAll ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  Copied All Questions
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  Copy All Questions
                </>
              )}
            </button>
          </div>
        </div>

        {regenerateError && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-[10px] border border-[#DC6262]/30 bg-[#FEF2F2] px-4 py-2.5 text-xs text-[#991B1B]"
          >
            <AlertCircle className="w-4 h-4 text-[#DC6262] shrink-0" />
            <span>{regenerateError}</span>
          </div>
        )}

        {/* Interactive Priority Filter Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#E8EEF7]">
          <div className="inline-flex items-center gap-1 p-1 bg-[#F4F7FB] border border-[#E8EEF7] rounded-[10px]">
            {(['all', 'high', 'medium', 'low'] as PriorityFilter[]).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={`px-3 py-1.5 text-xs font-medium rounded-[8px] transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                  filter === key
                    ? 'bg-white text-[#14213D] shadow-xs'
                    : 'text-[#64748B] hover:text-[#14213D]'
                }`}
              >
                {key === 'all'
                  ? `All (${counts.all})`
                  : `${key.charAt(0).toUpperCase() + key.slice(1)} (${counts[key]})`}
              </button>
            ))}
          </div>

          <span className="text-xs text-[#64748B] font-mono tabular-nums">
            {questions.filter((q) => q.included).length} selected for copy
          </span>
        </div>

        {addingCustom && (
          <div className="rounded-[10px] border border-[#E8EEF7] bg-[#F4F7FB] p-4 space-y-3">
            <div className="flex flex-wrap items-center gap-3">
              <label className="text-xs font-semibold text-[#14213D]">
                Add custom client question:
              </label>
              <select
                value={newQuestionPriority}
                onChange={(e) =>
                  setNewQuestionPriority(e.target.value as 'high' | 'medium' | 'low')
                }
                className="rounded-[8px] border border-[#E8EEF7] bg-white px-2.5 py-1 text-xs font-medium text-[#14213D] focus:border-[#3563E9] focus:outline-none"
              >
                <option value="high">High priority</option>
                <option value="medium">Medium priority</option>
                <option value="low">Low priority</option>
              </select>
            </div>
            <input
              type="text"
              value={newQuestionText}
              onChange={(e) => setNewQuestionText(e.target.value)}
              placeholder="e.g., Who will be our main point of contact for weekly feedback?"
              className="w-full rounded-[10px] border border-[#E8EEF7] bg-white px-3 py-2 text-sm text-[#14213D] focus:border-[#3563E9] focus:outline-none"
            />
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setAddingCustom(false)}
                className="px-3 py-1.5 text-xs font-medium text-[#64748B] hover:text-[#14213D]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleAddCustomQuestion}
                className="px-3 py-1.5 text-xs font-semibold text-white bg-[#3563E9] hover:bg-[#2952CC] rounded-[10px]"
              >
                Save Question
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Questions List */}
      <div className="bg-white border border-[#E8EEF7] rounded-[14px] shadow-xs divide-y divide-[#E8EEF7]">
        {visibleQuestions.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#64748B]">
            No questions match this priority filter.
          </div>
        ) : (
          visibleQuestions.map((q, index) => {
            const isEditing = editingId === q.id;
            return (
              <div key={q.id} className="p-5 sm:p-6 space-y-3">
                {isEditing ? (
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center gap-3">
                      <label className="text-xs font-semibold text-[#14213D]">
                        Priority:
                      </label>
                      <select
                        value={draftPriority}
                        onChange={(e) =>
                          setDraftPriority(e.target.value as 'high' | 'medium' | 'low')
                        }
                        className="rounded-[10px] border border-[#E8EEF7] bg-white px-3 py-1.5 text-xs font-medium text-[#14213D] focus:border-[#3563E9] focus:outline-none"
                      >
                        <option value="high">High (Blocks planning)</option>
                        <option value="medium">Medium (Implementation)</option>
                        <option value="low">Low (Preference)</option>
                      </select>
                    </div>
                    <textarea
                      rows={2}
                      value={draftQuestion}
                      onChange={(e) => setDraftQuestion(e.target.value)}
                      className="w-full rounded-[10px] border border-[#E8EEF7] px-3 py-2 text-sm text-[#14213D] focus:border-[#3563E9] focus:outline-none"
                    />
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-[#64748B] hover:text-[#14213D]"
                      >
                        <X className="w-3.5 h-3.5" />
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSaveEdit(q.id)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-[#3563E9] hover:bg-[#2952CC] rounded-[10px]"
                      >
                        <Save className="w-3.5 h-3.5" />
                        Save Question
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                    <div className="space-y-2 flex-1">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <input
                          type="checkbox"
                          checked={q.included}
                          onChange={(e) =>
                            onUpdateQuestions(
                              questions.map((item) =>
                                item.id === q.id
                                  ? { ...item, included: e.target.checked }
                                  : item
                              )
                            )
                          }
                          aria-label={`Include question ${index + 1} when copying`}
                          className="h-4 w-4 rounded border-[#E8EEF7] text-[#3563E9] focus:ring-[#3563E9]"
                        />
                        {renderPriorityLabel(q.priority)}
                        <span className="text-[#E8EEF7]" aria-hidden="true">
                          ·
                        </span>
                        <span className="text-xs text-[#64748B]">
                          Topic: {q.relatedTopic}
                        </span>
                        {q.userEdited && (
                          <>
                            <span className="text-[#E8EEF7]" aria-hidden="true">
                              ·
                            </span>
                            <span className="text-xs font-medium text-[#3563E9]">
                              Edited
                            </span>
                          </>
                        )}
                      </div>

                      <p
                        className={`text-sm sm:text-base font-medium ${
                          q.included ? 'text-[#14213D]' : 'text-[#64748B]/60 line-through'
                        }`}
                      >
                        {index + 1}. {q.question}
                      </p>

                      {q.whyItMatters && (
                        <p className="text-xs text-[#64748B]">{q.whyItMatters}</p>
                      )}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(q.id);
                          setDraftQuestion(q.question);
                          setDraftPriority(q.priority);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#14213D] bg-white border border-[#E8EEF7] hover:bg-[#F4F7FB] rounded-[10px]"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        Edit
                      </button>

                      <button
                        type="button"
                        onClick={() => handleCopyOne(q)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#14213D] bg-[#F4F7FB] border border-[#E8EEF7] hover:bg-[#E8EEF7]/60 rounded-[10px]"
                      >
                        {copiedId === q.id ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-[#16A34A]" />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            Copy
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}
