import React from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Edit3,
  HelpCircle,
  RotateCcw,
  Save,
  ShieldCheck,
} from 'lucide-react';
import type {
  BriefFieldSource,
  BriefTextField,
  EditableBrief,
  VerificationSummary,
} from '../shared/types.ts';
import {
  exportBriefAsPdf,
  formatBriefAsPlainText,
} from '../utils/briefHelpers.ts';

interface ProjectBriefEditorProps {
  brief: EditableBrief;
  baselineBrief: EditableBrief;
  detectedContext: string;
  verificationSummary: VerificationSummary;
  onSaveBrief: (updated: EditableBrief) => void;
  onResetBrief: () => void;
}

type TextFieldKey =
  | 'projectOverview'
  | 'projectObjective'
  | 'targetUsers'
  | 'deliverables'
  | 'platform'
  | 'contentRequirements'
  | 'designAndBranding'
  | 'timeline'
  | 'budget'
  | 'completionCriteria';

const TEXT_SECTIONS: Array<{
  key: TextFieldKey;
  number: string;
  label: string;
}> = [
  { key: 'projectOverview', number: '01', label: 'Project Overview' },
  { key: 'projectObjective', number: '02', label: 'Project Objective' },
  { key: 'targetUsers', number: '03', label: 'Target Users' },
  { key: 'deliverables', number: '05', label: 'Deliverables' },
  { key: 'platform', number: '06', label: 'Platform' },
  { key: 'contentRequirements', number: '07', label: 'Content Requirements' },
  { key: 'designAndBranding', number: '08', label: 'Design and Branding' },
  { key: 'timeline', number: '09', label: 'Timeline' },
  { key: 'budget', number: '10', label: 'Budget' },
  { key: 'completionCriteria', number: '11', label: 'Completion Criteria' },
];

function SourceIndicator({ source }: { source: BriefFieldSource }) {
  if (source === 'verified-client') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-[#0D9488]">
        <ShieldCheck className="w-3.5 h-3.5 text-[#0D9488]" />
        Verified client requirement
      </span>
    );
  }
  if (source === 'user-edited') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-[#3563E9]">
        <Edit3 className="w-3.5 h-3.5 text-[#3563E9]" />
        Edited by user
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-xs font-medium text-[#D97706]">
      <HelpCircle className="w-3.5 h-3.5 text-[#D97706]" />
      Unresolved · To be confirmed
    </span>
  );
}

export function ProjectBriefEditor({
  brief,
  baselineBrief,
  detectedContext,
  verificationSummary,
  onSaveBrief,
  onResetBrief,
}: ProjectBriefEditorProps) {
  const [isEditing, setIsEditing] = React.useState(false);
  const [draft, setDraft] = React.useState<EditableBrief>(brief);
  const [copied, setCopied] = React.useState(false);
  const [savedToast, setSavedToast] = React.useState(false);
  const [exportError, setExportError] = React.useState<string | null>(null);

  React.useEffect(() => {
    setDraft(brief);
  }, [brief]);

  const updateTextField = (key: TextFieldKey, nextValue: string) => {
    const baselineField = baselineBrief[key];
    const trimmed = nextValue.trim();
    const nextSource: BriefFieldSource =
      trimmed === baselineField.value.trim()
        ? baselineField.source
        : trimmed.toLowerCase() === 'to be confirmed' || trimmed === ''
          ? 'to-be-confirmed'
          : 'user-edited';

    const updatedField: BriefTextField = {
      ...draft[key],
      value: nextValue,
      source: nextSource,
    };

    const nextDraft: EditableBrief = {
      ...draft,
      [key]: updatedField,
    };
    setDraft(nextDraft);
    onSaveBrief(nextDraft);
  };

  const updateListItemText = (
    listKey: 'confirmedFunctionalRequirements' | 'outstandingDecisions',
    id: string,
    text: string
  ) => {
    const nextList = draft[listKey].map((item) =>
      item.id === id ? { ...item, text, source: 'user-edited' as const } : item
    );
    const nextDraft: EditableBrief = { ...draft, [listKey]: nextList };
    setDraft(nextDraft);
    onSaveBrief(nextDraft);
  };

  const handleSaveChanges = () => {
    onSaveBrief(draft);
    setIsEditing(false);
    setSavedToast(true);
    window.setTimeout(() => setSavedToast(false), 2400);
  };

  const handleReset = () => {
    onResetBrief();
    setIsEditing(false);
    setExportError(null);
  };

  const handleCopyBrief = async () => {
    try {
      const formatted = formatBriefAsPlainText(draft, detectedContext);
      await navigator.clipboard.writeText(formatted);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setExportError('Unable to copy brief to clipboard. Please select and copy manually.');
    }
  };

  const handleDownloadPdf = () => {
    setExportError(null);
    try {
      exportBriefAsPdf(draft, detectedContext, verificationSummary);
    } catch (err) {
      console.error('[BriefReady PDF export error]:', err);
      setExportError(
        'PDF export failed in this browser session. You can copy the formatted brief text instead.'
      );
    }
  };

  const renderTextSection = (section: {
    key: TextFieldKey;
    number: string;
    label: string;
  }) => {
    const field = draft[section.key];
    return (
      <div
        key={section.key}
        className="py-5 border-b border-[#E8EEF7] last:border-b-0 space-y-2"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-[#14213D]">
            <span className="font-mono text-xs text-[#64748B] mr-2 tabular-nums">
              {section.number}.
            </span>
            {section.label}
          </h3>
          <SourceIndicator source={field.source} />
        </div>

        {isEditing ? (
          <textarea
            rows={2}
            value={field.value}
            onChange={(e) => updateTextField(section.key, e.target.value)}
            className="w-full rounded-[10px] border border-[#E8EEF7] bg-white px-3 py-2 text-sm text-[#14213D] focus:border-[#3563E9] focus:outline-none focus:ring-2 focus:ring-[#3563E9]/20"
          />
        ) : (
          <p
            className={`text-sm leading-relaxed ${
              field.source === 'to-be-confirmed'
                ? 'text-[#64748B] italic'
                : 'text-[#14213D]'
            }`}
          >
            {field.value || 'To be confirmed'}
          </p>
        )}

        {field.evidenceQuotes && field.evidenceQuotes.length > 0 && (
          <p className="text-xs text-[#0D9488]">
            Verified quote:{' '}
            <span className="font-mono text-[#14213D]">
              &ldquo;{field.evidenceQuotes.join('", "')}&rdquo;
            </span>
          </p>
        )}
      </div>
    );
  };

  return (
    <section className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      {/* Toolbar Header */}
      <div className="bg-white border border-[#E8EEF7] rounded-[14px] p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-[#3563E9]">
              Editable Project Brief · Verified Scope Only
            </p>
            {isEditing ? (
              <input
                type="text"
                value={draft.projectTitle}
                onChange={(e) => {
                  const next = { ...draft, projectTitle: e.target.value };
                  setDraft(next);
                  onSaveBrief(next);
                }}
                className="text-xl sm:text-2xl font-bold text-[#14213D] border border-[#E8EEF7] rounded-[10px] px-3 py-1 w-full max-w-lg focus:border-[#3563E9] focus:outline-none"
              />
            ) : (
              <h1 className="text-xl sm:text-2xl font-bold text-[#14213D]">
                {draft.projectTitle}
              </h1>
            )}
            <p className="text-xs text-[#64748B]">
              Context: {detectedContext} · Verified requirements:{' '}
              <span className="font-mono text-[#14213D] tabular-nums">
                {draft.confirmedFunctionalRequirements.length}
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setIsEditing((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-[10px] border transition-colors whitespace-nowrap shrink-0 ${
                isEditing
                  ? 'bg-[#3563E9]/10 border-[#3563E9]/30 text-[#3563E9]'
                  : 'bg-white border-[#E8EEF7] text-[#14213D] hover:bg-[#F4F7FB]'
              }`}
            >
              <Edit3 className="w-3.5 h-3.5" />
              {isEditing ? 'Editing Active' : 'Edit Brief'}
            </button>

            <button
              type="button"
              onClick={handleSaveChanges}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#14213D] hover:bg-[#1E2F54] rounded-[10px] transition-colors whitespace-nowrap shrink-0"
            >
              {savedToast ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#14B8A6]" />
                  Saved
                </>
              ) : (
                <>
                  <Save className="w-3.5 h-3.5" />
                  Save Changes
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#14213D] bg-white border border-[#E8EEF7] hover:bg-[#F4F7FB] rounded-[10px] transition-colors whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Changes
            </button>

            <button
              type="button"
              onClick={handleCopyBrief}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#14213D] bg-white border border-[#E8EEF7] hover:bg-[#F4F7FB] rounded-[10px] transition-colors whitespace-nowrap shrink-0"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#16A34A]" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  Copy Brief
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleDownloadPdf}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#3563E9] hover:bg-[#2952CC] rounded-[10px] shadow-xs transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              Download Brief as PDF
            </button>
          </div>
        </div>

        {exportError && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-[10px] border border-[#DC6262]/30 bg-[#FEF2F2] px-3.5 py-2.5 text-xs text-[#991B1B]"
          >
            <AlertCircle className="w-4 h-4 text-[#DC6262] shrink-0" />
            <span>{exportError}</span>
          </div>
        )}

        <div className="rounded-[10px] bg-[#F4F7FB] border border-[#E8EEF7] px-4 py-3 text-xs text-[#14213D] flex items-start gap-2.5">
          <CheckCircle2 className="w-4 h-4 text-[#0D9488] shrink-0 mt-0.5" />
          <span>{draft.assumptionsDisclaimer}</span>
        </div>
      </div>

      {/* 12-Section Clean White Document Workspace */}
      <div className="bg-white border border-[#E8EEF7] rounded-[14px] p-6 sm:p-8 shadow-xs">
        {TEXT_SECTIONS.slice(0, 3).map(renderTextSection)}

        {/* 04. Confirmed Functional Requirements */}
        <div className="py-5 border-b border-[#E8EEF7] space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-[#14213D]">
              <span className="font-mono text-xs text-[#64748B] mr-2 tabular-nums">
                04.
              </span>
              Confirmed Functional Requirements
            </h3>
            <span className="text-xs font-medium text-[#16A34A]">
              Verified &amp; User-Approved Scope
            </span>
          </div>

          {draft.confirmedFunctionalRequirements.length === 0 ? (
            <p className="text-sm text-[#64748B] italic">
              To be confirmed — no verified requirements found yet.
            </p>
          ) : (
            <ul className="space-y-3">
              {draft.confirmedFunctionalRequirements.map((item) => (
                <li key={item.id} className="space-y-1">
                  {isEditing ? (
                    <input
                      type="text"
                      value={item.text}
                      onChange={(e) =>
                        updateListItemText(
                          'confirmedFunctionalRequirements',
                          item.id,
                          e.target.value
                        )
                      }
                      className="w-full rounded-[10px] border border-[#E8EEF7] px-3 py-1.5 text-sm text-[#14213D] focus:border-[#3563E9] focus:outline-none"
                    />
                  ) : (
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <span className="text-sm text-[#14213D]">• {item.text}</span>
                      <SourceIndicator source={item.source} />
                    </div>
                  )}
                  {item.evidence && (
                    <p className="text-xs text-[#0D9488] pl-3">
                      Evidence:{' '}
                      <span className="font-mono text-[#14213D]">
                        &ldquo;{item.evidence}&rdquo;
                      </span>
                    </p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>

        {TEXT_SECTIONS.slice(3).map(renderTextSection)}

        {/* 12. Outstanding Decisions */}
        <div className="pt-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-[#14213D]">
              <span className="font-mono text-xs text-[#64748B] mr-2 tabular-nums">
                12.
              </span>
              Outstanding Decisions
            </h3>
            <span className="text-xs font-medium text-[#D97706]">
              Requires client confirmation before finalising scope
            </span>
          </div>

          {draft.outstandingDecisions.length === 0 ? (
            <p className="text-sm text-[#64748B] italic">No outstanding decisions.</p>
          ) : (
            <ul className="space-y-2.5">
              {draft.outstandingDecisions.map((item) => (
                <li key={item.id} className="space-y-1">
                  {isEditing ? (
                    <input
                      type="text"
                      value={item.text}
                      onChange={(e) =>
                        updateListItemText(
                          'outstandingDecisions',
                          item.id,
                          e.target.value
                        )
                      }
                      className="w-full rounded-[10px] border border-[#E8EEF7] px-3 py-1.5 text-sm text-[#14213D] focus:border-[#3563E9] focus:outline-none"
                    />
                  ) : (
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <span className="text-sm text-[#14213D]">• {item.text}</span>
                      <SourceIndicator source={item.source} />
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
