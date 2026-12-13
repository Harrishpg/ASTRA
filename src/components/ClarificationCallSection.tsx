import React from 'react';
import {
  AlertCircle,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Edit3,
  Info,
  MessageSquare,
  PhoneCall,
  User,
  Video,
  X,
} from 'lucide-react';
import type { AnalysisResponse } from '../shared/types.ts';

interface ClarificationCallSectionProps {
  analysis: AnalysisResponse;
  defaultFreelancerContact?: string;
}

type ContactMethod = 'Phone call' | 'Google Meet' | 'Other';

interface AgendaEntry {
  kind: 'Human Review' | 'Unclear' | 'Missing';
  title: string;
  detail: string;
}

function buildUnresolvedAgenda(analysis: AnalysisResponse): AgendaEntry[] {
  const entries: AgendaEntry[] = [];

  analysis.confirmed
    .filter((c) => c.verification.overallStatus === 'requires_human_review' && !c.userAdded)
    .forEach((hr) => {
      entries.push({
        kind: 'Human Review',
        title: hr.requirement,
        detail:
          hr.verification.reason ||
          `Verify interpretation of "${hr.evidence}" before confirming scope.`,
      });
    });

  analysis.unclear
    .filter((u) => !u.resolvedAnswer)
    .forEach((u) => {
      entries.push({
        kind: 'Unclear',
        title: u.term,
        detail: u.clarificationNeeded || u.issue,
      });
    });

  const priorityRank: Record<'high' | 'medium' | 'low', number> = {
    high: 0,
    medium: 1,
    low: 2,
  };

  [...analysis.missing]
    .filter((m) => !m.resolvedAnswer)
    .sort((a, b) => priorityRank[a.impact] - priorityRank[b.impact])
    .forEach((m) => {
      entries.push({
        kind: 'Missing',
        title: m.topic,
        detail: m.reason,
      });
    });

  return entries;
}

function formatCopyableCallRequest(params: {
  freelancerInfo: string;
  clientName: string;
  preferredDate: string;
  preferredTime: string;
  contactMethod: ContactMethod;
  otherMethodDetail: string;
  optionalMessage: string;
  projectTitle: string;
  agenda: AgendaEntry[];
}): string {
  const lines: string[] = [];
  const greetingName = params.freelancerInfo.trim();
  lines.push(greetingName ? `Hi ${greetingName},` : 'Hi,');
  lines.push('');
  lines.push(
    `I would like to request a short clarification call regarding "${params.projectTitle}" to align on the remaining unresolved requirements before finalising the scope.`
  );
  lines.push('');
  lines.push(`Client Name: ${params.clientName.trim()}`);
  lines.push(`Preferred Date: ${params.preferredDate}`);
  lines.push(`Preferred Time: ${params.preferredTime}`);
  const methodText =
    params.contactMethod === 'Other' && params.otherMethodDetail.trim()
      ? `Other (${params.otherMethodDetail.trim()})`
      : params.contactMethod;
  lines.push(`Preferred Contact Method: ${methodText}`);
  lines.push('');
  lines.push('Call Agenda (Unresolved Scope Items):');

  if (params.agenda.length === 0) {
    lines.push('- Review and confirm final project scope sign-off.');
  } else {
    params.agenda.forEach((item, idx) => {
      lines.push(`${idx + 1}. [${item.kind}] ${item.title} — ${item.detail}`);
    });
  }

  if (params.optionalMessage.trim()) {
    lines.push('');
    lines.push(`Additional Note: ${params.optionalMessage.trim()}`);
  }

  lines.push('');
  lines.push('Please let me know if this time works for you or suggest an alternative.');
  lines.push(`Thanks,\n${params.clientName.trim()}`);

  return lines.join('\n');
}

export function ClarificationCallSection({
  analysis,
  defaultFreelancerContact = '',
}: ClarificationCallSectionProps) {
  const [modalOpen, setModalOpen] = React.useState(false);
  const [submitted, setSubmitted] = React.useState(false);

  const [freelancerInfo, setFreelancerInfo] = React.useState(defaultFreelancerContact);
  const [clientName, setClientName] = React.useState('');
  const [preferredDate, setPreferredDate] = React.useState('');
  const [preferredTime, setPreferredTime] = React.useState('');
  const [contactMethod, setContactMethod] = React.useState<ContactMethod>('Google Meet');
  const [otherMethodDetail, setOtherMethodDetail] = React.useState('');
  const [optionalMessage, setOptionalMessage] = React.useState('');

  const [formError, setFormError] = React.useState<string | null>(null);
  const [copiedMessage, setCopiedMessage] = React.useState(false);

  React.useEffect(() => {
    setSubmitted(false);
    setFormError(null);
  }, [analysis.verificationSummary.analyzedAt]);

  React.useEffect(() => {
    if (!freelancerInfo && defaultFreelancerContact) {
      setFreelancerInfo(defaultFreelancerContact);
    }
  }, [defaultFreelancerContact, freelancerInfo]);

  React.useEffect(() => {
    if (!modalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setModalOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [modalOpen]);

  const agenda = React.useMemo(() => buildUnresolvedAgenda(analysis), [analysis]);

  const unclearCount = analysis.unclear.filter((u) => !u.resolvedAnswer).length;
  const missingCount = analysis.missing.filter((m) => !m.resolvedAnswer).length;
  const humanReviewCount = analysis.confirmed.filter(
    (c) => c.verification.overallStatus === 'requires_human_review' && !c.userAdded
  ).length;

  const preparedMessage = React.useMemo(
    () =>
      formatCopyableCallRequest({
        freelancerInfo,
        clientName,
        preferredDate,
        preferredTime,
        contactMethod,
        otherMethodDetail,
        optionalMessage,
        projectTitle: analysis.brief.projectTitle || analysis.detectedContext,
        agenda,
      }),
    [
      freelancerInfo,
      clientName,
      preferredDate,
      preferredTime,
      contactMethod,
      otherMethodDetail,
      optionalMessage,
      analysis.brief.projectTitle,
      analysis.detectedContext,
      agenda,
    ]
  );

  const handleOpenModal = () => {
    setFormError(null);
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!clientName.trim()) {
      setFormError('Please enter your name before preparing the call request.');
      return;
    }
    if (!preferredDate) {
      setFormError('Please choose a preferred date.');
      return;
    }
    if (!preferredTime) {
      setFormError('Please choose a preferred time.');
      return;
    }
    if (contactMethod === 'Other' && !otherMethodDetail.trim()) {
      setFormError('Please specify the preferred contact method under "Other".');
      return;
    }

    setSubmitted(true);
  };

  const handleCopyPrepared = async () => {
    try {
      await navigator.clipboard.writeText(preparedMessage);
      setCopiedMessage(true);
      window.setTimeout(() => setCopiedMessage(false), 2200);
    } catch {
      // Clipboard blocked fallback
    }
  };

  return (
    <section
      aria-labelledby="clarification-call-heading"
      className="max-w-5xl mx-auto px-4 sm:px-6 pb-12"
    >
      <div className="bg-white border border-[#E8EEF7] rounded-[14px] p-6 sm:p-8 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0D9488]">
            <PhoneCall className="w-3.5 h-3.5 text-[#0D9488]" />
            Final Workflow Step · Scope Alignment
          </div>
          <h2
            id="clarification-call-heading"
            className="text-xl sm:text-2xl font-bold text-[#14213D]"
          >
            Still need clarification?
          </h2>
          <p className="text-sm text-[#64748B] leading-relaxed">
            Discuss unresolved project requirements directly with your freelancer before
            finalising the project scope.
          </p>
          <p className="text-xs text-[#64748B]">
            Prepared agenda covers{' '}
            <span className="font-mono font-semibold text-[#14213D] tabular-nums">
              {agenda.length}
            </span>{' '}
            unresolved item{agenda.length === 1 ? '' : 's'} ({unclearCount} unclear,{' '}
            {missingCount} missing
            {humanReviewCount > 0 ? `, ${humanReviewCount} human review` : ''}).
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenModal}
          className="inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#3563E9] hover:bg-[#2952CC] rounded-[10px] shadow-xs transition-colors whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#3563E9] focus-visible:ring-offset-2"
        >
          <PhoneCall className="w-4 h-4" />
          Request a Clarification Call
        </button>
      </div>

      {/* Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#14213D]/45 p-4 overflow-y-auto"
          onClick={() => setModalOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="call-modal-title"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl bg-white border border-[#E8EEF7] rounded-[14px] shadow-xl overflow-hidden my-auto max-h-[90vh] flex flex-col"
          >
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-[#E8EEF7] flex items-center justify-between gap-4 bg-white">
              <div className="space-y-0.5">
                <p className="text-xs font-semibold text-[#0D9488]">
                  Clarification Call Request
                </p>
                <h3
                  id="call-modal-title"
                  className="text-lg font-bold text-[#14213D]"
                >
                  {submitted
                    ? 'Your clarification call request is ready.'
                    : 'Request a Clarification Call'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close clarification call modal"
                className="p-2 rounded-[10px] text-[#64748B] hover:text-[#14213D] hover:bg-[#F4F7FB] transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto space-y-5">
              {submitted ? (
                <div className="space-y-5">
                  <div className="rounded-[12px] bg-[#F0FDF4] border border-[#16A34A]/25 p-4 flex items-start gap-3">
                    <CheckCircle2 className="w-5 h-5 text-[#16A34A] shrink-0 mt-0.5" />
                    <div className="space-y-1">
                      <p className="text-sm font-bold text-[#14213D]">
                        Your clarification call request is ready.
                      </p>
                      <p className="text-xs text-[#64748B]">
                        Prepared for{' '}
                        <span className="font-semibold text-[#14213D]">{clientName}</span> ·{' '}
                        {preferredDate} at {preferredTime} via{' '}
                        <span className="font-semibold text-[#14213D]">
                          {contactMethod === 'Other' && otherMethodDetail.trim()
                            ? `Other (${otherMethodDetail.trim()})`
                            : contactMethod}
                        </span>
                        .
                      </p>
                    </div>
                  </div>

                  {/* Honest Unsent / Manual Sending Notice */}
                  <div
                    role="status"
                    className="rounded-[12px] bg-[#FFFBEB] border border-[#D97706]/35 p-4 flex items-start gap-3 text-xs text-[#14213D]"
                  >
                    <Info className="w-4 h-4 text-[#D97706] shrink-0 mt-0.5" />
                    <div className="space-y-1">
                      <p className="font-semibold">
                        Not sent or scheduled automatically
                      </p>
                      <p className="text-[#64748B] leading-relaxed">
                        BriefReady does not have an active messaging or calendar integration
                        configured, so this request has not been sent to the freelancer and
                        no call has been scheduled yet. Copy the prepared message below and
                        send it directly via email, WhatsApp, or chat.
                      </p>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <label
                        htmlFor="prepared-call-message"
                        className="text-xs font-semibold text-[#14213D]"
                      >
                        Copyable Request Message
                      </label>
                      <button
                        type="button"
                        onClick={handleCopyPrepared}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#3563E9] hover:bg-[#2952CC] rounded-[10px] transition-colors"
                      >
                        {copiedMessage ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            Copied Message
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            Copy Request Message
                          </>
                        )}
                      </button>
                    </div>
                    <textarea
                      id="prepared-call-message"
                      readOnly
                      rows={11}
                      value={preparedMessage}
                      className="w-full rounded-[10px] border border-[#E8EEF7] bg-[#F4F7FB] p-3.5 text-xs sm:text-sm font-mono text-[#14213D] leading-relaxed focus:outline-none"
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#E8EEF7]">
                    <button
                      type="button"
                      onClick={() => setSubmitted(false)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#14213D] bg-white border border-[#E8EEF7] hover:bg-[#F4F7FB] rounded-[10px] transition-colors"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      Edit Call Request
                    </button>
                    <button
                      type="button"
                      onClick={() => setModalOpen(false)}
                      className="px-5 py-2 text-xs font-semibold text-white bg-[#14213D] hover:bg-[#1E2F54] rounded-[10px] transition-colors"
                    >
                      Close
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-5">
                  {formError && (
                    <div
                      role="alert"
                      className="flex items-center gap-2 rounded-[10px] border border-[#DC6262]/30 bg-[#FEF2F2] px-3.5 py-2.5 text-xs text-[#991B1B]"
                    >
                      <AlertCircle className="w-4 h-4 text-[#DC6262] shrink-0" />
                      <span>{formError}</span>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="call-freelancer"
                        className="block text-xs font-semibold text-[#14213D] mb-1.5"
                      >
                        Freelancer Name or Contact (if available)
                      </label>
                      <div className="relative">
                        <User className="w-4 h-4 text-[#64748B] absolute left-3 top-2.5" />
                        <input
                          id="call-freelancer"
                          type="text"
                          value={freelancerInfo}
                          onChange={(e) => setFreelancerInfo(e.target.value)}
                          placeholder="Optional (e.g., Alex or alex@studio.com)"
                          className="w-full rounded-[10px] border border-[#E8EEF7] bg-[#F4F7FB]/50 pl-9 pr-3 py-2 text-sm text-[#14213D] focus:bg-white focus:border-[#3563E9] focus:outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="call-client-name"
                        className="block text-xs font-semibold text-[#14213D] mb-1.5"
                      >
                        Client&apos;s Name <span className="text-[#DC6262]">*</span>
                      </label>
                      <input
                        id="call-client-name"
                        type="text"
                        required
                        value={clientName}
                        onChange={(e) => setClientName(e.target.value)}
                        placeholder="Your full name"
                        className="w-full rounded-[10px] border border-[#E8EEF7] bg-[#F4F7FB]/50 px-3 py-2 text-sm text-[#14213D] focus:bg-white focus:border-[#3563E9] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="call-date"
                        className="block text-xs font-semibold text-[#14213D] mb-1.5"
                      >
                        Preferred Date <span className="text-[#DC6262]">*</span>
                      </label>
                      <div className="relative">
                        <Calendar className="w-4 h-4 text-[#64748B] absolute left-3 top-2.5 pointer-events-none" />
                        <input
                          id="call-date"
                          type="date"
                          required
                          value={preferredDate}
                          onChange={(e) => setPreferredDate(e.target.value)}
                          className="w-full rounded-[10px] border border-[#E8EEF7] bg-[#F4F7FB]/50 pl-9 pr-3 py-2 text-sm text-[#14213D] focus:bg-white focus:border-[#3563E9] focus:outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="call-time"
                        className="block text-xs font-semibold text-[#14213D] mb-1.5"
                      >
                        Preferred Time <span className="text-[#DC6262]">*</span>
                      </label>
                      <div className="relative">
                        <Clock className="w-4 h-4 text-[#64748B] absolute left-3 top-2.5 pointer-events-none" />
                        <input
                          id="call-time"
                          type="time"
                          required
                          value={preferredTime}
                          onChange={(e) => setPreferredTime(e.target.value)}
                          className="w-full rounded-[10px] border border-[#E8EEF7] bg-[#F4F7FB]/50 pl-9 pr-3 py-2 text-sm text-[#14213D] focus:bg-white focus:border-[#3563E9] focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <span className="block text-xs font-semibold text-[#14213D]">
                      Contact Method <span className="text-[#DC6262]">*</span>
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      {(
                        [
                          { id: 'Phone call', icon: PhoneCall },
                          { id: 'Google Meet', icon: Video },
                          { id: 'Other', icon: MessageSquare },
                        ] as const
                      ).map(({ id, icon: Icon }) => {
                        const selected = contactMethod === id;
                        return (
                          <button
                            key={id}
                            type="button"
                            onClick={() => setContactMethod(id)}
                            className={`flex items-center justify-center gap-2 px-3.5 py-2.5 text-xs font-semibold rounded-[10px] border transition-colors ${
                              selected
                                ? 'bg-[#3563E9]/10 border-[#3563E9] text-[#3563E9]'
                                : 'bg-white border-[#E8EEF7] text-[#14213D] hover:bg-[#F4F7FB]'
                            }`}
                          >
                            <Icon className="w-3.5 h-3.5" />
                            {id}
                          </button>
                        );
                      })}
                    </div>

                    {contactMethod === 'Other' && (
                      <input
                        type="text"
                        value={otherMethodDetail}
                        onChange={(e) => setOtherMethodDetail(e.target.value)}
                        placeholder="Specify contact channel (e.g., WhatsApp call, Zoom)"
                        className="mt-2 w-full rounded-[10px] border border-[#E8EEF7] bg-[#F4F7FB]/50 px-3 py-2 text-sm text-[#14213D] focus:bg-white focus:border-[#3563E9] focus:outline-none"
                      />
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="call-optional-msg"
                      className="block text-xs font-semibold text-[#14213D] mb-1.5"
                    >
                      Optional Message
                    </label>
                    <textarea
                      id="call-optional-msg"
                      rows={2}
                      value={optionalMessage}
                      onChange={(e) => setOptionalMessage(e.target.value)}
                      placeholder="Any context, time zone note, or preferred topic order..."
                      className="w-full rounded-[10px] border border-[#E8EEF7] bg-[#F4F7FB]/50 px-3 py-2 text-sm text-[#14213D] focus:bg-white focus:border-[#3563E9] focus:outline-none"
                    />
                  </div>

                  {/* Context-Aware Unresolved Summary & Prepared Call Agenda */}
                  <div className="rounded-[12px] bg-[#F4F7FB] border border-[#E8EEF7] p-4 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#14213D]">
                        Prepared Call Agenda (Unresolved Unclear &amp; Missing Items)
                      </span>
                      <span className="text-xs font-mono text-[#0D9488] tabular-nums">
                        {agenda.length} item{agenda.length === 1 ? '' : 's'}
                      </span>
                    </div>

                    {agenda.length === 0 ? (
                      <p className="text-xs text-[#64748B]">
                        All unclear and missing items currently have recorded notes. The
                        agenda will focus on final scope sign-off.
                      </p>
                    ) : (
                      <ul className="space-y-1.5 max-h-40 overflow-y-auto pr-1 text-xs">
                        {agenda.map((item, idx) => (
                          <li key={idx} className="text-[#14213D] leading-relaxed">
                            <span
                              className={`font-semibold ${
                                item.kind === 'Missing'
                                  ? 'text-[#DC6262]'
                                  : 'text-[#D97706]'
                              }`}
                            >
                              [{item.kind}]
                            </span>{' '}
                            <span className="font-medium">{item.title}:</span>{' '}
                            <span className="text-[#64748B]">{item.detail}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2 border-t border-[#E8EEF7]">
                    <button
                      type="button"
                      onClick={() => setModalOpen(false)}
                      className="px-4 py-2 text-xs font-medium text-[#64748B] hover:text-[#14213D]"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1.5 px-5 py-2.5 text-xs sm:text-sm font-semibold text-white bg-[#3563E9] hover:bg-[#2952CC] rounded-[10px] shadow-xs transition-colors"
                    >
                      <PhoneCall className="w-4 h-4" />
                      Submit Call Request
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
