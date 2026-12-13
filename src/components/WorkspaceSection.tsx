import React from 'react';
import {
  AlertCircle,
  Loader2,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { EXAMPLE_CLIENT_REQUEST } from '../utils/briefHelpers.ts';

interface WorkspaceSectionProps {
  requestText: string;
  onChangeText: (text: string) => void;
  onAnalyze: (text: string) => Promise<void>;
  isAnalyzing: boolean;
  error: string | null;
  onClearError: () => void;
}

const MAX_LENGTH = 10000;
const MIN_LENGTH = 5;

export function WorkspaceSection({
  requestText,
  onChangeText,
  onAnalyze,
  isAnalyzing,
  error,
  onClearError,
}: WorkspaceSectionProps) {
  const [validationError, setValidationError] = React.useState<string | null>(null);

  const trimmedLength = requestText.trim().length;
  const charCount = requestText.length;

  const handleAnalyzeClick = async () => {
    onClearError();
    if (trimmedLength === 0) {
      setValidationError('Please enter a project request.');
      return;
    }
    if (trimmedLength < MIN_LENGTH) {
      setValidationError(
        `Please enter at least ${MIN_LENGTH} characters so requirements can be extracted accurately.`
      );
      return;
    }
    if (charCount > MAX_LENGTH) {
      setValidationError(
        `Request exceeds the ${MAX_LENGTH.toLocaleString()} character limit.`
      );
      return;
    }
    setValidationError(null);
    await onAnalyze(requestText);
  };

  const handleLoadExample = () => {
    setValidationError(null);
    onClearError();
    onChangeText(EXAMPLE_CLIENT_REQUEST);
  };

  const handleClear = () => {
    setValidationError(null);
    onClearError();
    onChangeText('');
  };

  const activeError = validationError || error;

  return (
    <section className="max-w-4xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
      <div className="space-y-6">
        <div className="space-y-2">
          <p className="text-xs font-semibold text-[#3563E9]">
            Step 1 of 3 · Client Request Input
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#14213D]">
            Start with your client&apos;s words.
          </h1>
          <p className="text-sm sm:text-base text-[#64748B] leading-relaxed">
            Paste the original message exactly as received. BriefReady preserves the unmodified
            text and verifies every extracted requirement against it.
          </p>
        </div>

        {/* Privacy & AI Disclosure */}
        <div className="bg-white border border-[#E8EEF7] rounded-[12px] p-4 shadow-xs flex items-start gap-3">
          <ShieldAlert className="w-5 h-5 text-[#0D9488] shrink-0 mt-0.5" />
          <div className="text-xs sm:text-sm text-[#64748B] space-y-1">
            <p className="font-semibold text-[#14213D]">
              Privacy &amp; AI Analysis Notice
            </p>
            <p>
              Do not paste passwords, financial credentials, or sensitive personal data.
              Requests are processed in your current browser session via AI analysis and
              checked deterministically by the quote verifier. Human review is mandatory before
              finalising scope.
            </p>
          </div>
        </div>

        {/* Input Card */}
        <div className="bg-white border border-[#E8EEF7] rounded-[14px] p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor="client-request-input"
              className="text-sm font-semibold text-[#14213D]"
            >
              Original Client Message
            </label>
            <div className="flex items-center gap-3 text-xs text-[#64748B] font-mono tabular-nums">
              <span className={charCount > MAX_LENGTH ? 'text-[#DC6262] font-semibold' : ''}>
                {charCount.toLocaleString()} / {MAX_LENGTH.toLocaleString()} chars
              </span>
            </div>
          </div>

          <textarea
            id="client-request-input"
            rows={8}
            value={requestText}
            onChange={(e) => {
              onChangeText(e.target.value);
              if (validationError) setValidationError(null);
              if (error) onClearError();
            }}
            disabled={isAnalyzing}
            placeholder="Paste your client's WhatsApp message, email, or project description here..."
            className="w-full rounded-[10px] border border-[#E8EEF7] bg-[#F4F7FB]/70 px-4 py-3 text-sm sm:text-base text-[#14213D] placeholder:text-[#64748B]/70 leading-relaxed focus:bg-white focus:border-[#3563E9] focus:outline-none focus:ring-2 focus:ring-[#3563E9]/20 transition-colors disabled:opacity-60"
          />

          {activeError && (
            <div
              role="alert"
              className="flex items-start justify-between gap-3 rounded-[10px] border border-[#DC6262]/30 bg-[#FEF2F2] px-4 py-3 text-sm text-[#991B1B]"
            >
              <div className="flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 text-[#DC6262] shrink-0 mt-0.5" />
                <span>{activeError}</span>
              </div>
              {error && !isAnalyzing && (
                <button
                  type="button"
                  onClick={handleAnalyzeClick}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#DC6262] underline underline-offset-2 shrink-0 hover:text-[#991B1B]"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Retry
                </button>
              )}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleLoadExample}
                disabled={isAnalyzing}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-[#14213D] bg-white border border-[#E8EEF7] hover:bg-[#F4F7FB] rounded-[10px] transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
              >
                Example Request
              </button>

              <button
                type="button"
                onClick={handleClear}
                disabled={isAnalyzing || requestText.length === 0}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-[#64748B] bg-white border border-[#E8EEF7] hover:text-[#14213D] hover:bg-[#F4F7FB] rounded-[10px] transition-colors whitespace-nowrap shrink-0 disabled:opacity-40"
              >
                <Trash2 className="w-4 h-4" />
                Clear Input
              </button>
            </div>

            <button
              type="button"
              onClick={handleAnalyzeClick}
              disabled={isAnalyzing}
              className="inline-flex items-center justify-center gap-2 px-6 py-2.5 text-sm font-semibold text-white bg-[#3563E9] hover:bg-[#2952CC] rounded-[10px] shadow-xs transition-colors whitespace-nowrap shrink-0 disabled:opacity-70 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#3563E9] focus-visible:ring-offset-2"
            >
              {isAnalyzing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Analysing &amp; Verifying Quotes...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  Analyse Request
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
