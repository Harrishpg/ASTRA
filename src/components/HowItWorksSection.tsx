import {
  ArrowRight,
  CheckCircle2,
  Cpu,
  FileCheck2,
  Lock,
  ShieldCheck,
} from 'lucide-react';
import type { AppSection } from './TopNav.tsx';

interface HowItWorksSectionProps {
  onNavigate: (section: AppSection) => void;
}

export function HowItWorksSection({ onNavigate }: HowItWorksSectionProps) {
  const workflowStages = [
    {
      num: '01',
      title: 'Unmodified Client Input',
      body: 'You paste the client’s raw WhatsApp, email, or chat message. BriefReady preserves the exact string untouched so every downstream check references the real source.',
    },
    {
      num: '02',
      title: 'Structured AI Extraction',
      body: 'The backend sends the message (isolated as untrusted data) to Google Gemini using a strict JSON schema that separates Confirmed facts, Unclear phrases, and Missing scope decisions.',
    },
    {
      num: '03',
      title: 'Independent Programmatic Quote Verifier',
      body: 'Before anything reaches the brief, a deterministic backend verifier matches every evidence phrase against the original message using exact and safe whitespace/case offset mapping—never semantic guessing. Unverified or fabricated quotes are automatically rejected from Confirmed Scope.',
    },
    {
      num: '04',
      title: 'Zero-Assumption Brief & Prioritised Questions',
      body: 'Only verified confirmed requirements populate the brief’s factual scope. Every unstated budget, deadline, deliverable, or completion criterion stays explicitly marked "To be confirmed", paired with High/Medium/Low questions for your client.',
    },
  ];

  return (
    <section className="max-w-5xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-8">
      <div className="bg-white border border-[#E8EEF7] rounded-[14px] p-6 sm:p-8 shadow-xs space-y-4">
        <p className="text-xs font-semibold text-[#0D9488]">
          Architecture &amp; Verification Methodology
        </p>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#14213D]">
          Why BriefReady verifies every quote independently
        </h1>
        <p className="text-sm sm:text-base text-[#64748B] leading-relaxed max-w-3xl">
          Standard AI summaries often blur the line between what a client actually asked for
          and what the model guessed. BriefReady enforces a strict separation between AI
          extraction and deterministic proof.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {workflowStages.map((stage) => (
          <div
            key={stage.num}
            className="bg-white border border-[#E8EEF7] rounded-[14px] p-6 shadow-xs space-y-2.5"
          >
            <span className="font-mono text-xs font-semibold text-[#3563E9] tabular-nums">
              {stage.num}.
            </span>
            <h2 className="text-base font-bold text-[#14213D]">{stage.title}</h2>
            <p className="text-sm text-[#64748B] leading-relaxed">{stage.body}</p>
          </div>
        ))}
      </div>

      {/* Safeguards Grid */}
      <div className="bg-white border border-[#E8EEF7] rounded-[14px] p-6 sm:p-8 shadow-xs space-y-6">
        <h2 className="text-lg font-bold text-[#14213D]">
          Built-in Reliability &amp; Privacy Safeguards
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-sm">
          <div className="flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-[#0D9488] shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-semibold text-[#14213D]">
                Deterministic String Matching Only
              </p>
              <p className="text-[#64748B]">
                Verification requires a literal character sequence match in the original text.
                Paraphrases or invented quotes fail verification and cannot enter Confirmed
                Scope.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <Lock className="w-5 h-5 text-[#3563E9] shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-semibold text-[#14213D]">
                Session-Only &amp; Server-Side API Keys
              </p>
              <p className="text-[#64748B]">
                No database, no accounts, and no unnecessary data persistence. All AI calls run
                on the backend with server-side credentials.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <Cpu className="w-5 h-5 text-[#14B8A6] shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-semibold text-[#14213D]">
                Prompt-Injection Isolation
              </p>
              <p className="text-[#64748B]">
                Client messages are wrapped as untrusted data so embedded instructions cannot
                override classification rules or fabricate requirements.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <FileCheck2 className="w-5 h-5 text-[#14213D] shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-semibold text-[#14213D]">
                Mandatory Human Review
              </p>
              <p className="text-[#64748B]">
                AI classifications are assistive starting points, never infallible. Every
                extracted item, brief field, and client question is editable by you.
              </p>
            </div>
          </div>
        </div>

        <div className="pt-4 border-t border-[#E8EEF7] flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-xs text-[#64748B]">
            <CheckCircle2 className="w-4 h-4 text-[#16A34A]" />
            <span>Ready to test with a real client message or the tuition centre sample.</span>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('workspace')}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#3563E9] hover:bg-[#2952CC] rounded-[10px] shadow-xs transition-colors whitespace-nowrap shrink-0"
          >
            Go to Workspace
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </section>
  );
}
