import React from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Edit3,
  HelpCircle,
  MapPin,
  Plus,
  Save,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import type {
  AnalysisResponse,
  ConfirmedRequirement,
  MissingDecision,
  UnclearItem,
  VerifiedQuote,
} from '../shared/types.ts';
import {
  OriginalRequestPanel,
  type HighlightableItem,
} from './OriginalRequestPanel.tsx';

interface AnalysisDashboardProps {
  analysis: AnalysisResponse;
  onUpdateConfirmed: (items: ConfirmedRequirement[]) => void;
  onUpdateUnclear: (items: UnclearItem[]) => void;
  onUpdateMissing: (items: MissingDecision[]) => void;
  onEditRequest: () => void;
  onGoToBrief: () => void;
  onGoToQuestions: () => void;
}

export function AnalysisDashboard({
  analysis,
  onUpdateConfirmed,
  onUpdateUnclear,
  onUpdateMissing,
  onEditRequest,
  onGoToBrief,
  onGoToQuestions,
}: AnalysisDashboardProps) {
  const [selectedItemId, setSelectedItemId] = React.useState<string | null>(
    analysis.confirmed[0]?.id ?? analysis.unclear[0]?.id ?? null
  );
  const requestPanelRef = React.useRef<HTMLDivElement | null>(null);

  const selectItemAndShowEvidence = (id: string) => {
    setSelectedItemId(id);
    if (window.innerWidth < 1024) {
      requestPanelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  };

  // Confirmed edit state
  const [editingConfId, setEditingConfId] = React.useState<string | null>(null);
  const [confDraftReq, setConfDraftReq] = React.useState('');
  const [confDraftEvidence, setConfDraftEvidence] = React.useState('');
  const [addingConfirmed, setAddingConfirmed] = React.useState(false);
  const [newConfReq, setNewConfReq] = React.useState('');

  // Unclear edit state
  const [editingUnclearId, setEditingUnclearId] = React.useState<string | null>(null);
  const [unclearDraftTerm, setUnclearDraftTerm] = React.useState('');
  const [unclearDraftIssue, setUnclearDraftIssue] = React.useState('');
  const [unclearDraftAnswer, setUnclearDraftAnswer] = React.useState('');

  // Missing edit state
  const [editingMissingId, setEditingMissingId] = React.useState<string | null>(null);
  const [missingDraftTopic, setMissingDraftTopic] = React.useState('');
  const [missingDraftReason, setMissingDraftReason] = React.useState('');
  const [missingDraftAnswer, setMissingDraftAnswer] = React.useState('');
  const [addingMissing, setAddingMissing] = React.useState(false);
  const [newMissingTopic, setNewMissingTopic] = React.useState('');
  const [newMissingReason, setNewMissingReason] = React.useState('');

  const highlightItems: HighlightableItem[] = React.useMemo(
    () => [
      ...analysis.confirmed.map((c) => ({
        id: c.id,
        label: `Confirmed: ${c.requirement}`,
        kind: 'confirmed' as const,
        evidence: c.evidence,
        verification: c.verification,
      })),
      ...analysis.unclear.map((u) => ({
        id: u.id,
        label: `Unclear: ${u.term}`,
        kind: 'unclear' as const,
        evidence: u.evidence,
        verification: u.verification,
      })),
    ],
    [analysis.confirmed, analysis.unclear]
  );

  const verifyEditedRequirement = async (
    requirementText: string,
    evidence: string
  ): Promise<VerifiedQuote> => {
    try {
      const res = await fetch('/api/verify-quote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sourceText: analysis.sourceText,
          requirementText,
          evidence,
        }),
      });
      if (!res.ok) throw new Error('Verify failed');
      return (await res.json()) as VerifiedQuote;
    } catch {
      return {
        verified: false,
        quoteStatus: 'evidence_rejected',
        overallStatus: 'evidence_rejected',
        matchType: 'unverified',
        startIndex: null,
        endIndex: null,
        matchedText: null,
        spans: [],
        reason: 'Could not verify quote and interpretation against original request.',
      };
    }
  };

  const handleSaveConfirmedEdit = async (item: ConfirmedRequirement) => {
    const trimmedReq = confDraftReq.trim();
    if (!trimmedReq) return;

    const evidenceChanged = confDraftEvidence.trim() !== item.evidence.trim();
    const reqChanged = trimmedReq !== item.requirement.trim();
    const updatedVerification =
      !item.userAdded && (evidenceChanged || reqChanged)
        ? await verifyEditedRequirement(trimmedReq, confDraftEvidence.trim())
        : item.verification;

    onUpdateConfirmed(
      analysis.confirmed.map((c) =>
        c.id === item.id
          ? {
              ...c,
              requirement: trimmedReq,
              evidence: updatedVerification.matchedText ?? confDraftEvidence.trim(),
              verification: updatedVerification,
              userEdited: true,
            }
          : c
      )
    );
    setEditingConfId(null);
  };

  const handleAddManualConfirmed = () => {
    const trimmed = newConfReq.trim();
    if (!trimmed) return;
    const added: ConfirmedRequirement = {
      id: `conf-user-${Date.now()}`,
      requirement: trimmed,
      evidence: '',
      explanation: 'Manually added by freelancer during review.',
      category: 'User-added',
      verification: {
        verified: false,
        quoteStatus: 'evidence_rejected',
        overallStatus: 'requires_human_review',
        matchType: 'unverified',
        startIndex: null,
        endIndex: null,
        matchedText: null,
        spans: [],
        reason: 'Added manually by user (not quoted from original message).',
      },
      userEdited: true,
      userAdded: true,
    };
    onUpdateConfirmed([...analysis.confirmed, added]);
    setNewConfReq('');
    setAddingConfirmed(false);
  };

  const handleSaveUnclearEdit = (item: UnclearItem) => {
    if (!unclearDraftTerm.trim()) return;
    onUpdateUnclear(
      analysis.unclear.map((u) =>
        u.id === item.id
          ? {
              ...u,
              term: unclearDraftTerm.trim(),
              issue: unclearDraftIssue.trim() || u.issue,
              resolvedAnswer: unclearDraftAnswer.trim() || undefined,
              userEdited: true,
            }
          : u
      )
    );
    setEditingUnclearId(null);
  };

  const handleSaveMissingEdit = (item: MissingDecision) => {
    if (!missingDraftTopic.trim()) return;
    onUpdateMissing(
      analysis.missing.map((m) =>
        m.id === item.id
          ? {
              ...m,
              topic: missingDraftTopic.trim(),
              reason: missingDraftReason.trim() || m.reason,
              resolvedAnswer: missingDraftAnswer.trim() || undefined,
              userEdited: true,
            }
          : m
      )
    );
    setEditingMissingId(null);
  };

  const handleAddMissing = () => {
    const topic = newMissingTopic.trim();
    if (!topic) return;
    const item: MissingDecision = {
      id: `missing-user-${Date.now()}`,
      topic,
      impact: 'medium',
      reason: newMissingReason.trim() || 'Added manually during scope review.',
      suggestedOptions: [],
      userAdded: true,
      userEdited: true,
    };
    onUpdateMissing([...analysis.missing, item]);
    setNewMissingTopic('');
    setNewMissingReason('');
    setAddingMissing(false);
  };

  const verifiedConfirmedCount = analysis.confirmed.filter(
    (c) => c.verification.overallStatus === 'verified' && c.verification.verified
  ).length;
  const humanReviewItems = analysis.confirmed.filter(
    (c) => c.verification.overallStatus === 'requires_human_review' && !c.userAdded
  );
  const humanReviewCount = humanReviewItems.length;
  const unresolvedUnclearCount = analysis.unclear.filter((u) => !u.resolvedAnswer).length;
  const blockingMissingCount = analysis.missing.filter(
    (m) => m.impact === 'high' && !m.resolvedAnswer
  ).length;
  const totalBlockers = humanReviewCount + unresolvedUnclearCount + blockingMissingCount;

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      {/* Top Summary & Freelancer Decision Readiness */}
      <div className="bg-white border border-[#E8EEF7] rounded-[14px] p-5 sm:p-6 shadow-xs space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-[#3563E9]">
              Step 2 of 3 · Evidence-Linked Analysis ({analysis.detectedContext})
            </p>
            <h1 className="text-xl sm:text-2xl font-bold text-[#14213D]">
              Requirements &amp; Verification Results
            </h1>
            <p className="text-sm text-[#64748B]">
              Your request has been analysed. Review the evidence and resolve the outstanding
              questions before finalising the project scope.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onEditRequest}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-[#64748B] bg-white border border-[#E8EEF7] hover:text-[#14213D] hover:bg-[#F4F7FB] rounded-[10px] transition-colors whitespace-nowrap shrink-0"
            >
              Edit Request
            </button>
            <button
              type="button"
              onClick={onGoToQuestions}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-[#14213D] bg-white border border-[#E8EEF7] hover:bg-[#F4F7FB] rounded-[10px] transition-colors whitespace-nowrap shrink-0"
            >
              Client Questions ({analysis.questions.length})
            </button>
            <button
              type="button"
              onClick={onGoToBrief}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#3563E9] hover:bg-[#2952CC] rounded-[10px] shadow-xs transition-colors whitespace-nowrap shrink-0"
            >
              View Editable Brief
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Freelancer Scope Readiness Banner */}
        <div className="rounded-[10px] bg-[#F4F7FB] border border-[#E8EEF7] px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 text-[#14213D]">
            <ShieldCheck className="w-4 h-4 text-[#0D9488] shrink-0" />
            <span>
              <span className="font-semibold">Quote Readiness:</span>{' '}
              {totalBlockers === 0
                ? 'All unclear, human-review, and high-impact missing items are resolved—ready to prepare a final estimate.'
                : `${totalBlockers} item${totalBlockers > 1 ? 's' : ''} (${humanReviewCount} human review, ${blockingMissingCount} high-impact gap${blockingMissingCount === 1 ? '' : 's'}, ${unresolvedUnclearCount} unclear) require attention before quoting.`}
            </span>
          </div>
          <span className="font-mono text-[#0D9488] font-medium shrink-0 tabular-nums">
            {verifiedConfirmedCount} supported &amp; safe to promise
          </span>
        </div>

        {/* Clean Tabular Summary Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 pt-2 border-t border-[#E8EEF7] text-xs">
          <div>
            <p className="text-[#64748B]">Verified &amp; Supported</p>
            <p className="text-lg font-bold text-[#16A34A] font-mono tabular-nums">
              {verifiedConfirmedCount}
            </p>
          </div>
          <div>
            <p className="text-[#64748B]">Requires Human Review</p>
            <p className="text-lg font-bold text-[#D97706] font-mono tabular-nums">
              {humanReviewCount}
            </p>
          </div>
          <div>
            <p className="text-[#64748B]">Unclear Terms</p>
            <p className="text-lg font-bold text-[#D97706] font-mono tabular-nums">
              {analysis.unclear.length}
            </p>
          </div>
          <div>
            <p className="text-[#64748B]">Missing Decisions</p>
            <p className="text-lg font-bold text-[#DC6262] font-mono tabular-nums">
              {analysis.missing.length}
            </p>
          </div>
          <div>
            <p className="text-[#64748B]">Evidence Rejected</p>
            <p className="text-lg font-bold text-[#14213D] font-mono tabular-nums">
              {analysis.unverifiedRejected.length}
            </p>
          </div>
        </div>
      </div>

      {/* Warning if Semantic Support Validation Flagged Unsupported Interpretations */}
      {humanReviewCount > 0 && (
        <div
          role="alert"
          className="bg-[#FFFBEB] border border-[#D97706]/35 rounded-[14px] p-5 space-y-3"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-[#D97706] shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h2 className="text-sm font-bold text-[#14213D]">
                Semantic Support Check Flagged {humanReviewCount} Interpretation
                {humanReviewCount > 1 ? 's' : ''} for Human Review
              </h2>
              <p className="text-xs sm:text-sm text-[#64748B]">
                Although the quoted text exists in the client message, the extracted
                interpretation introduces concepts not explicitly supported by the request.
                These items are never marked verified and are excluded from Confirmed Scope
                in the Project Brief until edited or confirmed.
              </p>
            </div>
          </div>
          <ul className="space-y-2 pl-8 text-xs text-[#14213D]">
            {humanReviewItems.map((hr) => (
              <li key={hr.id}>
                <span className="font-semibold">{hr.requirement}</span> — quote:{' '}
                <span className="font-mono">&ldquo;{hr.evidence}&rdquo;</span> (
                {hr.verification.reason || 'Requires human review.'})
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Warning if Programmatic Verifier Rejected Fabricated Quotes */}
      {analysis.unverifiedRejected.length > 0 && (
        <div
          role="alert"
          className="bg-[#FEF2F2] border border-[#DC6262]/30 rounded-[14px] p-5 space-y-3"
        >
          <div className="flex items-start gap-3">
            <ShieldAlert className="w-5 h-5 text-[#DC6262] shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h2 className="text-sm font-bold text-[#14213D]">
                Evidence Rejected for {analysis.unverifiedRejected.length} Fabricated or
                Unmatched Quote{analysis.unverifiedRejected.length > 1 ? 's' : ''}
              </h2>
              <p className="text-xs sm:text-sm text-[#64748B]">
                The following item(s) could not be matched verbatim in the original client
                request. They were excluded from Confirmed Scope and moved to Unclear for
                manual verification.
              </p>
            </div>
          </div>
          <ul className="space-y-2 pl-8 text-xs text-[#14213D]">
            {analysis.unverifiedRejected.map((rej) => (
              <li key={rej.id}>
                <span className="font-semibold">{rej.requirement}</span> — attempted quote:{' '}
                <span className="font-mono">&ldquo;{rej.attemptedEvidence}&rdquo;</span> (
                {rej.reason})
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Split View */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div ref={requestPanelRef} className="lg:col-span-5">
          <OriginalRequestPanel
            sourceText={analysis.sourceText}
            items={highlightItems}
            selectedItemId={selectedItemId}
            onSelectItem={setSelectedItemId}
          />
        </div>

        <div className="lg:col-span-7 space-y-6">
          {/* CATEGORY A: CONFIRMED (subtle green background + #16A34A indicator + #0D9488 verified evidence) */}
          <div className="bg-[#F0FDF4]/55 border border-[#16A34A]/20 rounded-[14px] p-5 sm:p-6 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#16A34A]/15 pb-3">
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="w-5 h-5 text-[#16A34A] shrink-0" />
                <div>
                  <h2 className="text-base font-bold text-[#14213D]">
                    Confirmed Requirements{' '}
                    <span className="font-mono text-sm text-[#16A34A] tabular-nums">
                      ({analysis.confirmed.length})
                    </span>
                  </h2>
                  <p className="text-xs text-[#64748B]">
                    Explicitly stated by the client and verified verbatim against the request
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setAddingConfirmed((prev) => !prev)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#14213D] bg-white border border-[#E8EEF7] hover:bg-[#F4F7FB] rounded-[10px] transition-colors whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Confirmed
              </button>
            </div>

            {addingConfirmed && (
              <div className="rounded-[10px] border border-[#E8EEF7] bg-white p-3.5 space-y-2.5">
                <label className="block text-xs font-semibold text-[#14213D]">
                  Add manual confirmed requirement (marked as User-added)
                </label>
                <input
                  type="text"
                  value={newConfReq}
                  onChange={(e) => setNewConfReq(e.target.value)}
                  placeholder="e.g., Client confirmed offline payment only via phone call"
                  className="w-full rounded-[10px] border border-[#E8EEF7] bg-[#F4F7FB]/50 px-3 py-2 text-sm text-[#14213D] focus:bg-white focus:border-[#3563E9] focus:outline-none"
                />
                <div className="flex items-center gap-2 justify-end">
                  <button
                    type="button"
                    onClick={() => setAddingConfirmed(false)}
                    className="px-3 py-1.5 text-xs font-medium text-[#64748B] hover:text-[#14213D]"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleAddManualConfirmed}
                    className="px-3 py-1.5 text-xs font-semibold text-white bg-[#3563E9] hover:bg-[#2952CC] rounded-[10px]"
                  >
                    Add to Scope
                  </button>
                </div>
              </div>
            )}

            {analysis.confirmed.length === 0 ? (
              <p className="text-sm text-[#64748B] py-2">
                No confirmed requirements with verifiable quotes were extracted from this
                request.
              </p>
            ) : (
              <div className="space-y-3">
                {analysis.confirmed.map((item) => {
                  const isSelected = selectedItemId === item.id;
                  const isEditing = editingConfId === item.id;
                  const isHumanReview =
                    !item.userAdded &&
                    item.verification.overallStatus === 'requires_human_review';

                  return (
                    <div
                      key={item.id}
                      className={`rounded-[12px] bg-white border p-4 transition-colors ${
                        isSelected
                          ? isHumanReview
                            ? 'border-[#D97706]/60 ring-1 ring-[#D97706]/25'
                            : 'border-[#16A34A]/50 ring-1 ring-[#16A34A]/20'
                          : isHumanReview
                            ? 'border-[#D97706]/40'
                            : 'border-[#E8EEF7]'
                      }`}
                    >
                      {isEditing ? (
                        <div className="space-y-3">
                          <div>
                            <label className="block text-xs font-semibold text-[#14213D] mb-1">
                              Requirement description
                            </label>
                            <input
                              type="text"
                              value={confDraftReq}
                              onChange={(e) => setConfDraftReq(e.target.value)}
                              className="w-full rounded-[10px] border border-[#E8EEF7] px-3 py-2 text-sm text-[#14213D] focus:border-[#3563E9] focus:outline-none"
                            />
                          </div>
                          {!item.userAdded && (
                            <div>
                              <label className="block text-xs font-semibold text-[#14213D] mb-1">
                                Evidence quote (must appear in original request)
                              </label>
                              <input
                                type="text"
                                value={confDraftEvidence}
                                onChange={(e) => setConfDraftEvidence(e.target.value)}
                                className="w-full rounded-[10px] border border-[#E8EEF7] px-3 py-2 text-xs font-mono text-[#14213D] focus:border-[#3563E9] focus:outline-none"
                              />
                            </div>
                          )}
                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setEditingConfId(null)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-[#64748B] hover:text-[#14213D]"
                            >
                              <X className="w-3.5 h-3.5" />
                              Cancel
                            </button>
                            <button
                              type="button"
                              onClick={() => handleSaveConfirmedEdit(item)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-[#3563E9] hover:bg-[#2952CC] rounded-[10px]"
                            >
                              <Save className="w-3.5 h-3.5" />
                              Save
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-2">
                          <div className="flex items-start justify-between gap-3">
                            <button
                              type="button"
                              onClick={() => selectItemAndShowEvidence(item.id)}
                              className="text-left group space-y-1 flex-1"
                            >
                              <p className="text-sm font-semibold text-[#14213D] group-hover:text-[#3563E9] transition-colors">
                                {item.requirement}
                              </p>
                              <p className="text-xs text-[#64748B]">{item.explanation}</p>
                            </button>

                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => selectItemAndShowEvidence(item.id)}
                                title="Highlight evidence in original request"
                                className="p-1.5 text-[#64748B] hover:text-[#3563E9] rounded-lg hover:bg-[#F4F7FB]"
                                aria-label="Locate evidence"
                              >
                                <MapPin className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingConfId(item.id);
                                  setConfDraftReq(item.requirement);
                                  setConfDraftEvidence(item.evidence);
                                }}
                                title="Edit requirement"
                                className="p-1.5 text-[#64748B] hover:text-[#14213D] rounded-lg hover:bg-[#F4F7FB]"
                                aria-label="Edit confirmed requirement"
                              >
                                <Edit3 className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  onUpdateConfirmed(
                                    analysis.confirmed.filter((c) => c.id !== item.id)
                                  )
                                }
                                title="Remove requirement"
                                className="p-1.5 text-[#64748B] hover:text-[#DC6262] rounded-lg hover:bg-[#FEF2F2]"
                                aria-label="Remove confirmed requirement"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>

                          <div className="space-y-1.5">
                            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                              {item.evidence && (
                                <span className="text-[#64748B]">
                                  Evidence:{' '}
                                  <span className="font-mono text-[#14213D]">
                                    &ldquo;{item.evidence}&rdquo;
                                  </span>
                                </span>
                              )}

                              {item.userAdded ? (
                                <span className="font-medium text-[#3563E9]">
                                  Added manually by user
                                </span>
                              ) : item.verification.quoteStatus === 'quote_verified' ? (
                                <>
                                  <span className="text-[#E8EEF7]" aria-hidden="true">
                                    ·
                                  </span>
                                  <span className="inline-flex items-center gap-1 font-medium text-[#0D9488]">
                                    <ShieldCheck className="w-3.5 h-3.5 text-[#0D9488]" />
                                    Quote verified.
                                  </span>
                                  <span className="text-[#E8EEF7]" aria-hidden="true">
                                    ·
                                  </span>
                                  {item.verification.overallStatus === 'verified' ? (
                                    <span className="inline-flex items-center gap-1 font-medium text-[#16A34A]">
                                      <CheckCircle2 className="w-3.5 h-3.5 text-[#16A34A]" />
                                      Interpretation supported.
                                    </span>
                                  ) : (
                                    <span className="inline-flex items-center gap-1 font-medium text-[#D97706]">
                                      <AlertTriangle className="w-3.5 h-3.5 text-[#D97706]" />
                                      Requires human review.
                                    </span>
                                  )}
                                </>
                              ) : (
                                <>
                                  <span className="text-[#E8EEF7]" aria-hidden="true">
                                    ·
                                  </span>
                                  <span className="inline-flex items-center gap-1 font-medium text-[#DC6262]">
                                    <AlertTriangle className="w-3.5 h-3.5 text-[#DC6262]" />
                                    Evidence rejected.
                                  </span>
                                </>
                              )}

                              {item.userEdited && !item.userAdded && (
                                <>
                                  <span className="text-[#E8EEF7]" aria-hidden="true">
                                    ·
                                  </span>
                                  <span className="text-[#3563E9] font-medium">Edited by user</span>
                                </>
                              )}
                            </div>

                            {isHumanReview && (
                              <p className="text-xs text-[#92400E] bg-[#FFFBEB] border border-[#D97706]/25 rounded-[8px] px-2.5 py-1.5">
                                {item.verification.reason ||
                                  'Unsupported interpretation flagged for human review.'}{' '}
                                Excluded from Confirmed Scope in the brief until edited or
                                confirmed.
                              </p>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* CATEGORY B: UNCLEAR (subtle amber background + #D97706 indicator) */}
          <div className="bg-[#FFFBEB]/65 border border-[#D97706]/25 rounded-[14px] p-5 sm:p-6 shadow-xs space-y-4">
            <div className="flex items-center gap-2.5 border-b border-[#D97706]/15 pb-3">
              <AlertTriangle className="w-5 h-5 text-[#D97706] shrink-0" />
              <div>
                <h2 className="text-base font-bold text-[#14213D]">
                  Unclear — Needs Clarification{' '}
                  <span className="font-mono text-sm text-[#D97706] tabular-nums">
                    ({analysis.unclear.length})
                  </span>
                </h2>
                <p className="text-xs text-[#64748B]">
                  Mentioned by the client without enough detail to estimate or implement
                </p>
              </div>
            </div>

            {analysis.unclear.length === 0 ? (
              <p className="text-sm text-[#64748B] py-2">
                No ambiguous terms flagged in this request.
              </p>
            ) : (
              <div className="space-y-3">
                {analysis.unclear.map((item) => {
                  const isSelected = selectedItemId === item.id;
                  const isEditing = editingUnclearId === item.id;

                  return (
                    <div
                      key={item.id}
                      className={`rounded-[12px] bg-white border p-4 transition-colors ${
                        isSelected
                          ? 'border-[#D97706]/55 ring-1 ring-[#D97706]/20'
                          : 'border-[#E8EEF7]'
                      }`}
                    >
                      {isEditing ? (
                        <div className="space-y-3">
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                              <label className="block text-xs font-semibold text-[#14213D] mb-1">
                                Unclear term or aspect
                              </label>
                              <input
                                type="text"
                                value={unclearDraftTerm}
                                onChange={(e) => setUnclearDraftTerm(e.target.value)}
                                className="w-full rounded-[10px] border border-[#E8EEF7] px-3 py-2 text-sm text-[#14213D] focus:border-[#3563E9] focus:outline-none"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-semibold text-[#14213D] mb-1">
                                Client clarification (if resolved)
                              </label>
                              <input
                                type="text"
                                value={unclearDraftAnswer}
                                onChange={(e) => setUnclearDraftAnswer(e.target.value)}
                                placeholder="Leave blank if still unresolved"
                                className="w-full rounded-[10px] border border-[#E8EEF7] px-3 py-2 text-sm text-[#14213D] focus:border-[#3563E9] focus:outline-none"
                              />
                            </div>
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-[#14213D] mb-1">
                              Why clarification is needed
                            </label>
                            <input
                              type="text"
                              value={unclearDraftIssue}
                              onChange={(e) => setUnclearDraftIssue(e.target.value)}
                              className="w-full rounded-[10px] border border-[#E8EEF7] px-3 py-2 text-sm text-[#14213D] focus:border-[#3563E9] focus:outline-none"
                            />
                          </div>
                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setEditingUnclearId(null)}
                              className="px-3 py-1.5 text-xs font-medium text-[#64748B] hover:text-[#14213D]"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              onClick={() => handleSaveUnclearEdit(item)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-[#3563E9] hover:bg-[#2952CC] rounded-[10px]"
                            >
                              <Save className="w-3.5 h-3.5" />
                              Save
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-2">
                          <div className="flex items-start justify-between gap-3">
                            <button
                              type="button"
                              onClick={() => selectItemAndShowEvidence(item.id)}
                              className="text-left group space-y-1 flex-1"
                            >
                              <p className="text-sm font-semibold text-[#14213D] group-hover:text-[#3563E9] transition-colors">
                                {item.term}
                              </p>
                              <p className="text-xs text-[#64748B]">{item.issue}</p>
                              <p className="text-xs text-[#14213D]">
                                Clarification needed: {item.clarificationNeeded}
                              </p>
                              {item.resolvedAnswer && (
                                <p className="text-xs font-medium text-[#3563E9]">
                                  User note: {item.resolvedAnswer}
                                </p>
                              )}
                            </button>

                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => selectItemAndShowEvidence(item.id)}
                                title="Inspect quote in original request"
                                className="p-1.5 text-[#64748B] hover:text-[#3563E9] rounded-lg hover:bg-[#F4F7FB]"
                                aria-label="Locate unclear quote"
                              >
                                <MapPin className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingUnclearId(item.id);
                                  setUnclearDraftTerm(item.term);
                                  setUnclearDraftIssue(item.issue);
                                  setUnclearDraftAnswer(item.resolvedAnswer ?? '');
                                }}
                                title="Edit or record client answer"
                                className="p-1.5 text-[#64748B] hover:text-[#14213D] rounded-lg hover:bg-[#F4F7FB]"
                                aria-label="Edit unclear item"
                              >
                                <Edit3 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                            <span className="text-[#64748B]">
                              Evidence:{' '}
                              <span className="font-mono text-[#14213D]">
                                &ldquo;{item.evidence}&rdquo;
                              </span>
                            </span>
                            <span className="text-[#E8EEF7]" aria-hidden="true">
                              ·
                            </span>
                            {item.verification.quoteStatus === 'quote_verified' ? (
                              <>
                                <span className="inline-flex items-center gap-1 font-medium text-[#0D9488]">
                                  <ShieldCheck className="w-3.5 h-3.5 text-[#0D9488]" />
                                  Quote verified.
                                </span>
                                <span className="text-[#E8EEF7]" aria-hidden="true">
                                  ·
                                </span>
                                <span className="inline-flex items-center gap-1 font-medium text-[#D97706]">
                                  <AlertTriangle className="w-3.5 h-3.5 text-[#D97706]" />
                                  Requires human review.
                                </span>
                              </>
                            ) : (
                              <span className="inline-flex items-center gap-1 font-medium text-[#DC6262]">
                                <AlertTriangle className="w-3.5 h-3.5 text-[#DC6262]" />
                                Evidence rejected.{' '}
                                {item.demotedFromConfirmed ? '(demoted from Confirmed)' : ''}
                              </span>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* CATEGORY C: MISSING (subtle red background + #DC6262 indicator) */}
          <div className="bg-[#FEF2F2]/65 border border-[#DC6262]/25 rounded-[14px] p-5 sm:p-6 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#DC6262]/15 pb-3">
              <div className="flex items-center gap-2.5">
                <HelpCircle className="w-5 h-5 text-[#DC6262] shrink-0" />
                <div>
                  <h2 className="text-base font-bold text-[#14213D]">
                    Missing Decisions{' '}
                    <span className="font-mono text-sm text-[#DC6262] tabular-nums">
                      ({analysis.missing.length})
                    </span>
                  </h2>
                  <p className="text-xs text-[#64748B]">
                    Essential scope decisions not mentioned anywhere in the request (not
                    assumed)
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setAddingMissing((prev) => !prev)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#14213D] bg-white border border-[#E8EEF7] hover:bg-[#F4F7FB] rounded-[10px] transition-colors whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Gap
              </button>
            </div>

            {addingMissing && (
              <div className="rounded-[10px] border border-[#E8EEF7] bg-white p-3.5 space-y-2.5">
                <input
                  type="text"
                  value={newMissingTopic}
                  onChange={(e) => setNewMissingTopic(e.target.value)}
                  placeholder="Missing topic (e.g., Domain & Hosting Ownership)"
                  className="w-full rounded-[10px] border border-[#E8EEF7] bg-[#F4F7FB]/50 px-3 py-2 text-sm text-[#14213D] focus:bg-white focus:border-[#3563E9] focus:outline-none"
                />
                <input
                  type="text"
                  value={newMissingReason}
                  onChange={(e) => setNewMissingReason(e.target.value)}
                  placeholder="Why this decision is needed before starting"
                  className="w-full rounded-[10px] border border-[#E8EEF7] bg-[#F4F7FB]/50 px-3 py-2 text-sm text-[#14213D] focus:bg-white focus:border-[#3563E9] focus:outline-none"
                />
                <div className="flex items-center gap-2 justify-end">
                  <button
                    type="button"
                    onClick={() => setAddingMissing(false)}
                    className="px-3 py-1.5 text-xs font-medium text-[#64748B] hover:text-[#14213D]"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleAddMissing}
                    className="px-3 py-1.5 text-xs font-semibold text-white bg-[#3563E9] hover:bg-[#2952CC] rounded-[10px]"
                  >
                    Add Gap
                  </button>
                </div>
              </div>
            )}

            {analysis.missing.length === 0 ? (
              <p className="text-sm text-[#64748B] py-2">
                No missing decisions identified.
              </p>
            ) : (
              <div className="space-y-3">
                {analysis.missing.map((item) => {
                  const isEditing = editingMissingId === item.id;

                  return (
                    <div
                      key={item.id}
                      className="rounded-[12px] bg-white border border-[#E8EEF7] p-4"
                    >
                      {isEditing ? (
                        <div className="space-y-3">
                          <input
                            type="text"
                            value={missingDraftTopic}
                            onChange={(e) => setMissingDraftTopic(e.target.value)}
                            className="w-full rounded-[10px] border border-[#E8EEF7] px-3 py-2 text-sm text-[#14213D] focus:border-[#3563E9] focus:outline-none"
                          />
                          <input
                            type="text"
                            value={missingDraftReason}
                            onChange={(e) => setMissingDraftReason(e.target.value)}
                            className="w-full rounded-[10px] border border-[#E8EEF7] px-3 py-2 text-sm text-[#14213D] focus:border-[#3563E9] focus:outline-none"
                          />
                          <input
                            type="text"
                            value={missingDraftAnswer}
                            onChange={(e) => setMissingDraftAnswer(e.target.value)}
                            placeholder="Record client decision if obtained"
                            className="w-full rounded-[10px] border border-[#E8EEF7] px-3 py-2 text-sm text-[#14213D] focus:border-[#3563E9] focus:outline-none"
                          />
                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setEditingMissingId(null)}
                              className="px-3 py-1.5 text-xs font-medium text-[#64748B]"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              onClick={() => handleSaveMissingEdit(item)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-[#3563E9] hover:bg-[#2952CC] rounded-[10px]"
                            >
                              <Save className="w-3.5 h-3.5" />
                              Save
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-1.5">
                          <div className="flex items-start justify-between gap-3">
                            <div className="space-y-1">
                              <div className="flex flex-wrap items-center gap-2 text-xs">
                                <span className="text-sm font-semibold text-[#14213D]">
                                  {item.topic}
                                </span>
                                <span className="text-[#E8EEF7]" aria-hidden="true">
                                  ·
                                </span>
                                <span
                                  className={`font-semibold uppercase tracking-wide ${
                                    item.impact === 'high'
                                      ? 'text-[#DC6262]'
                                      : item.impact === 'medium'
                                        ? 'text-[#D97706]'
                                        : 'text-[#64748B]'
                                  }`}
                                >
                                  {item.impact} impact
                                </span>
                              </div>
                              <p className="text-xs text-[#64748B]">{item.reason}</p>
                              {item.suggestedOptions.length > 0 && (
                                <p className="text-xs text-[#64748B]">
                                  Options to discuss: {item.suggestedOptions.join(' · ')}
                                </p>
                              )}
                              {item.resolvedAnswer && (
                                <p className="text-xs font-medium text-[#3563E9]">
                                  Client decision: {item.resolvedAnswer}
                                </p>
                              )}
                            </div>

                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingMissingId(item.id);
                                  setMissingDraftTopic(item.topic);
                                  setMissingDraftReason(item.reason);
                                  setMissingDraftAnswer(item.resolvedAnswer ?? '');
                                }}
                                title="Edit missing decision"
                                className="p-1.5 text-[#64748B] hover:text-[#14213D] rounded-lg hover:bg-[#F4F7FB]"
                                aria-label="Edit missing item"
                              >
                                <Edit3 className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  onUpdateMissing(
                                    analysis.missing.filter((m) => m.id !== item.id)
                                  )
                                }
                                title="Remove missing item"
                                className="p-1.5 text-[#64748B] hover:text-[#DC6262] rounded-lg hover:bg-[#FEF2F2]"
                                aria-label="Remove missing item"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
