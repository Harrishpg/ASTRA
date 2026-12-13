import {
  ArrowRight,
  CheckCircle2,
  FileText,
  HelpCircle,
  SearchCheck,
  ShieldCheck,
} from 'lucide-react';
import type { AppSection } from './TopNav.tsx';

interface LandingPageProps {
  onNavigate: (section: AppSection) => void;
  onTryExample: () => void;
}

export function LandingPage({ onNavigate, onTryExample }: LandingPageProps) {
  const pipelineSteps = [
    {
      step: '01',
      label: 'Vague Request',
      detail: 'WhatsApp, email, or brief chat note',
    },
    {
      step: '02',
      label: 'AI Analysis',
      detail: 'Separates confirmed, unclear, and missing',
    },
    {
      step: '03',
      label: 'Verified Requirements',
      detail: 'Deterministic verbatim quote check',
    },
    {
      step: '04',
      label: 'Editable Brief',
      detail: 'Zero-assumption brief & client questions',
    },
  ];

  const features = [
    {
      number: '01',
      title: 'Evidence-linked extraction',
      description:
        'Every confirmed requirement is tied to an exact quote from the client message and checked programmatically by an independent verifier—never trusted on AI say-so alone.',
    },
    {
      number: '02',
      title: 'Intelligent gap detection',
      description:
        'Vague adjectives like "modern" or "quickly" are flagged for clarification, while unstated decisions like budget, pages, and login roles are separated as missing scope.',
    },
    {
      number: '03',
      title: 'Editable project brief',
      description:
        'Generate a clean 12-section scope brief built strictly from verified facts. Unresolved fields stay explicitly marked "To be confirmed" until you or the client decide.',
    },
  ];

  return (
    <div className="bg-[#F4F7FB]">
      {/* Hero Section: White background with Midnight Navy heading & Royal Blue CTA */}
      <section className="bg-white border-b border-[#E8EEF7]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-7 space-y-6">
              <p className="text-sm font-medium text-[#0D9488] tracking-tight">
                BriefReady · Clear Scope. Confident Start.
              </p>

              <h1
                className="text-[35px] font-bold tracking-tight text-[#14213D] leading-[1.18] max-w-2xl"
                style={{ textWrap: 'balance' }}
              >
                Turn vague project requests into clear, actionable briefs.
              </h1>

              <p className="text-base sm:text-lg text-[#64748B] leading-relaxed max-w-2xl">
                Stop guessing what your clients mean. BriefReady analyses project requests,
                identifies missing requirements, verifies every extracted statement against the
                original message, and creates an editable project brief.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <button
                  type="button"
                  onClick={() => onNavigate('workspace')}
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#3563E9] hover:bg-[#2952CC] rounded-[10px] shadow-xs transition-colors whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#3563E9] focus-visible:ring-offset-2"
                >
                  Create Your Brief
                  <ArrowRight className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('how-it-works')}
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-[#14213D] bg-white border border-[#E8EEF7] hover:bg-[#F4F7FB] rounded-[10px] transition-colors whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#3563E9]"
                >
                  See How It Works
                </button>
              </div>

              <div className="pt-4 border-t border-[#E8EEF7] flex items-start gap-3 max-w-xl">
                <ShieldCheck className="w-5 h-5 text-[#0D9488] shrink-0 mt-0.5" />
                <p className="text-sm text-[#14213D] font-medium">
                  BriefReady never treats an assumption as a confirmed requirement.
                </p>
              </div>
            </div>

            {/* Right Interactive Preview Card */}
            <div className="lg:col-span-5">
              <div className="bg-[#F4F7FB] border border-[#E8EEF7] rounded-[14px] p-6 space-y-5 shadow-xs">
                <div className="flex items-center justify-between gap-4 border-b border-[#E8EEF7] pb-4">
                  <span className="text-xs font-semibold text-[#64748B]">
                    Client Message Sample
                  </span>
                  <button
                    type="button"
                    onClick={onTryExample}
                    className="text-xs font-semibold text-[#3563E9] hover:text-[#2952CC] underline underline-offset-4 whitespace-nowrap shrink-0"
                  >
                    Load in Workspace
                  </button>
                </div>

                <blockquote className="text-sm text-[#14213D] leading-relaxed bg-white border border-[#E8EEF7] rounded-[10px] p-4">
                  “I need a{' '}
                  <mark className="bg-[#D97706]/15 text-[#14213D] px-1 rounded">modern</mark>{' '}
                  <mark className="bg-[#16A34A]/15 text-[#14213D] px-1 rounded">
                    website for my tuition centre
                  </mark>
                  , <mark className="bg-[#D97706]/15 text-[#14213D] px-1 rounded">quickly</mark>.
                  Students should{' '}
                  <mark className="bg-[#16A34A]/15 text-[#14213D] px-1 rounded">
                    see their classes
                  </mark>{' '}
                  and{' '}
                  <mark className="bg-[#16A34A]/15 text-[#14213D] px-1 rounded">
                    get notifications
                  </mark>
                  .”
                </blockquote>

                <div className="space-y-2.5 text-xs">
                  <div className="flex items-center justify-between py-2 border-b border-[#E8EEF7]">
                    <span className="inline-flex items-center gap-2 font-medium text-[#16A34A]">
                      <CheckCircle2 className="w-4 h-4 text-[#16A34A]" />
                      Confirmed &amp; Verified
                    </span>
                    <span className="text-[#0D9488] font-mono font-medium tabular-nums">
                      3 verified quotes
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-2 border-b border-[#E8EEF7]">
                    <span className="inline-flex items-center gap-2 font-medium text-[#D97706]">
                      <SearchCheck className="w-4 h-4 text-[#D97706]" />
                      Unclear Terms Flagged
                    </span>
                    <span className="text-[#64748B] font-mono tabular-nums">
                      modern · quickly · channel
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-2">
                    <span className="inline-flex items-center gap-2 font-medium text-[#DC6262]">
                      <HelpCircle className="w-4 h-4 text-[#DC6262]" />
                      Missing Scope Decisions
                    </span>
                    <span className="text-[#64748B] font-mono tabular-nums">
                      Budget · Pages · Logins
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Pipeline Visual Strip */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <div className="bg-white border border-[#E8EEF7] rounded-[14px] p-6 sm:p-8 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-6">
            <h2 className="text-lg font-bold text-[#14213D]">
              End-to-End Verification Pipeline
            </h2>
            <span className="text-xs font-medium text-[#0D9488]">
              Deterministic quote matching · Zero invented scope
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {pipelineSteps.map((item, idx) => (
              <div key={item.step} className="relative flex flex-col gap-1.5">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-semibold text-[#3563E9] tabular-nums">
                    {item.step}.
                  </span>
                  <span className="text-sm font-semibold text-[#14213D]">
                    {item.label}
                  </span>
                  {idx < pipelineSteps.length - 1 && (
                    <ArrowRight
                      aria-hidden="true"
                      className="hidden lg:block w-4 h-4 text-[#64748B]/40 ml-auto"
                    />
                  )}
                </div>
                <p className="text-sm text-[#64748B] leading-relaxed">{item.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Three Feature Cards */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-20">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {features.map((feature) => (
            <div
              key={feature.number}
              className="bg-white border border-[#E8EEF7] rounded-[14px] p-6 shadow-xs flex flex-col justify-between gap-4"
            >
              <div className="space-y-3">
                <span className="font-mono text-xs font-semibold text-[#14B8A6] tabular-nums">
                  {feature.number}.
                </span>
                <h3 className="text-lg font-bold text-[#14213D]">{feature.title}</h3>
                <p className="text-sm text-[#64748B] leading-relaxed">
                  {feature.description}
                </p>
              </div>
              <div className="pt-4 border-t border-[#E8EEF7]">
                <button
                  type="button"
                  onClick={() => onNavigate('workspace')}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#3563E9] hover:text-[#2952CC] transition-colors"
                >
                  <FileText className="w-3.5 h-3.5" />
                  Try in Workspace
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
