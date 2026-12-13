import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  ShieldCheck,
} from 'lucide-react';
import type { VerifiedQuote } from '../shared/types.ts';

export interface HighlightableItem {
  id: string;
  label: string;
  kind: 'confirmed' | 'unclear';
  evidence: string;
  verification: VerifiedQuote;
}

interface OriginalRequestPanelProps {
  sourceText: string;
  items: HighlightableItem[];
  selectedItemId: string | null;
  onSelectItem: (id: string) => void;
}

type SegmentKind = 'plain' | 'confirmed' | 'human_review' | 'unclear';

interface RenderedSegment {
  text: string;
  kind: SegmentKind;
  focused: boolean;
}

function getHighlightKind(item: HighlightableItem): SegmentKind {
  if (item.kind === 'unclear') return 'unclear';
  if (item.verification.overallStatus === 'requires_human_review') return 'human_review';
  return 'confirmed';
}

function buildHighlightedSegments(
  sourceText: string,
  items: HighlightableItem[],
  selectedItem: HighlightableItem | null,
  showAllQuoted: boolean
): RenderedSegment[] {
  const isQuoteHighlightable = (item: HighlightableItem) =>
    item.verification.quoteStatus === 'quote_verified' && item.verification.spans.length > 0;

  const targetItems = showAllQuoted
    ? items.filter(isQuoteHighlightable)
    : selectedItem && isQuoteHighlightable(selectedItem)
      ? [selectedItem]
      : [];

  if (targetItems.length === 0) {
    return [{ text: sourceText, kind: 'plain', focused: false }];
  }

  const charKind: SegmentKind[] = new Array(sourceText.length).fill('plain');
  const charFocused: boolean[] = new Array(sourceText.length).fill(false);

  targetItems.forEach((item) => {
    const isFocused = selectedItem?.id === item.id;
    const itemKind = getHighlightKind(item);
    item.verification.spans.forEach((span) => {
      const start = Math.max(0, span.startIndex);
      const end = Math.min(sourceText.length, span.endIndex);
      for (let i = start; i < end; i += 1) {
        if (charKind[i] === 'plain' || isFocused) {
          charKind[i] = itemKind;
        }
        if (isFocused) {
          charFocused[i] = true;
        }
      }
    });
  });

  const segments: RenderedSegment[] = [];
  let currentText = '';
  let currentKind = charKind[0];
  let currentFocused = charFocused[0];

  for (let i = 0; i < sourceText.length; i += 1) {
    if (charKind[i] === currentKind && charFocused[i] === currentFocused) {
      currentText += sourceText[i];
    } else {
      if (currentText) {
        segments.push({
          text: currentText,
          kind: currentKind,
          focused: currentFocused,
        });
      }
      currentText = sourceText[i];
      currentKind = charKind[i];
      currentFocused = charFocused[i];
    }
  }

  if (currentText) {
    segments.push({
      text: currentText,
      kind: currentKind,
      focused: currentFocused,
    });
  }

  return segments;
}

export function OriginalRequestPanel({
  sourceText,
  items,
  selectedItemId,
  onSelectItem,
}: OriginalRequestPanelProps) {
  const [showAllQuoted, setShowAllQuoted] = React.useState(false);

  const selectedIndex = items.findIndex((item) => item.id === selectedItemId);
  const selectedItem = selectedIndex >= 0 ? items[selectedIndex] : null;

  const handlePrev = () => {
    if (items.length === 0) return;
    const nextIdx = selectedIndex <= 0 ? items.length - 1 : selectedIndex - 1;
    onSelectItem(items[nextIdx].id);
  };

  const handleNext = () => {
    if (items.length === 0) return;
    const nextIdx = selectedIndex >= items.length - 1 ? 0 : selectedIndex + 1;
    onSelectItem(items[nextIdx].id);
  };

  const segments = buildHighlightedSegments(
    sourceText,
    items,
    selectedItem,
    showAllQuoted
  );

  const selectedQuoteVerified =
    selectedItem?.verification.quoteStatus === 'quote_verified';
  const selectedInterpretationSupported =
    selectedItem?.kind === 'confirmed' &&
    selectedQuoteVerified &&
    selectedItem?.verification.overallStatus === 'verified';
  const selectedRequiresReview =
    selectedQuoteVerified &&
    selectedItem?.verification.overallStatus === 'requires_human_review';

  return (
    <div className="bg-white border border-[#E8EEF7] rounded-[14px] p-5 shadow-xs space-y-4 lg:sticky lg:top-24">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E8EEF7] pb-3">
        <div>
          <h2 className="text-sm font-bold text-[#14213D]">
            Original Client Request
          </h2>
          <p className="text-xs text-[#64748B]">
            Unmodified source text · Click any requirement to highlight its quote
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowAllQuoted((prev) => !prev)}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-[10px] border transition-colors whitespace-nowrap shrink-0 ${
            showAllQuoted
              ? 'bg-[#3563E9]/10 border-[#3563E9]/30 text-[#3563E9]'
              : 'bg-white border-[#E8EEF7] text-[#14213D] hover:bg-[#F4F7FB]'
          }`}
        >
          <Eye className="w-3.5 h-3.5" />
          {showAllQuoted ? 'Showing all quoted' : 'Show all quoted'}
        </button>
      </div>

      {/* Selected Evidence & Interpretation Status */}
      {selectedItem ? (
        selectedQuoteVerified ? (
          <div
            className={`flex items-start gap-2.5 rounded-[10px] border px-3.5 py-2.5 text-xs ${
              selectedRequiresReview
                ? 'bg-[#FFFBEB] border-[#D97706]/30'
                : 'bg-[#F4F7FB] border-[#E8EEF7]'
            }`}
          >
            {selectedRequiresReview ? (
              <AlertTriangle className="w-4 h-4 text-[#D97706] shrink-0 mt-0.5" />
            ) : (
              <ShieldCheck className="w-4 h-4 text-[#0D9488] shrink-0 mt-0.5" />
            )}
            <div className="space-y-1 min-w-0">
              <p className="font-semibold text-[#14213D] truncate">
                {selectedItem.label}
              </p>
              <p className="text-[#64748B]">
                <span className="font-mono text-[#14213D]">
                  &ldquo;{selectedItem.verification.matchedText}&rdquo;
                </span>{' '}
                ·{' '}
                <span className="font-mono tabular-nums">
                  chars {selectedItem.verification.startIndex}&ndash;
                  {selectedItem.verification.endIndex}
                  {selectedItem.verification.spans.length > 1
                    ? ` (${selectedItem.verification.spans.length} matches)`
                    : ''}
                </span>
              </p>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-0.5">
                <span className="inline-flex items-center gap-1 font-medium text-[#0D9488]">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#0D9488]" />
                  Quote verified.
                </span>
                {selectedInterpretationSupported && (
                  <span className="inline-flex items-center gap-1 font-medium text-[#16A34A]">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#16A34A]" />
                    Interpretation supported.
                  </span>
                )}
                {selectedRequiresReview && (
                  <span className="inline-flex items-center gap-1 font-medium text-[#D97706]">
                    <AlertTriangle className="w-3.5 h-3.5 text-[#D97706]" />
                    Requires human review.
                  </span>
                )}
              </div>
              {selectedRequiresReview && selectedItem.verification.reason && (
                <p className="text-[#92400E]">{selectedItem.verification.reason}</p>
              )}
            </div>
          </div>
        ) : (
          <div
            role="status"
            className="flex items-start gap-2.5 rounded-[10px] bg-[#FEF2F2] border border-[#DC6262]/30 px-3.5 py-2.5 text-xs text-[#991B1B]"
          >
            <AlertTriangle className="w-4 h-4 text-[#DC6262] shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <p className="font-semibold">
                Evidence rejected. — not highlighted in source text
              </p>
              <p>
                {selectedItem.verification.reason ||
                  'This evidence phrase could not be verified verbatim against the original request.'}
              </p>
            </div>
          </div>
        )
      ) : (
        <div className="rounded-[10px] bg-[#F4F7FB] border border-[#E8EEF7] px-3.5 py-2.5 text-xs text-[#64748B]">
          Select an extracted requirement or unclear term on the right to highlight its
          exact supporting quote here.
        </div>
      )}

      {/* Unmodified Original Text */}
      <div className="rounded-[10px] border border-[#E8EEF7] bg-[#F4F7FB] p-4 text-sm text-[#14213D] leading-relaxed whitespace-pre-wrap break-words max-h-[380px] overflow-y-auto">
        {segments.map((seg, idx) => {
          if (seg.kind === 'plain') {
            return <React.Fragment key={idx}>{seg.text}</React.Fragment>;
          }
          const colorClasses =
            seg.kind === 'confirmed'
              ? seg.focused
                ? 'bg-[#16A34A]/20 text-[#14213D] ring-2 ring-[#16A34A]/45 font-medium'
                : 'bg-[#16A34A]/12 text-[#14213D]'
              : seg.focused
                ? 'bg-[#D97706]/25 text-[#14213D] ring-2 ring-[#D97706]/45 font-medium'
                : 'bg-[#D97706]/15 text-[#14213D]';

          return (
            <mark key={idx} className={`${colorClasses} px-0.5 rounded-xs`}>
              {seg.text}
            </mark>
          );
        })}
      </div>

      {/* Stepper Controls */}
      {items.length > 0 && (
        <div className="flex items-center justify-between gap-2 pt-1">
          <span className="text-xs text-[#64748B] font-mono tabular-nums">
            {selectedIndex >= 0
              ? `Item ${selectedIndex + 1} of ${items.length}`
              : `${items.length} quote-linked items`}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrev}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#14213D] bg-white border border-[#E8EEF7] hover:bg-[#F4F7FB] rounded-[10px] transition-colors whitespace-nowrap shrink-0"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              Previous
            </button>
            <button
              type="button"
              onClick={handleNext}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#14213D] bg-white border border-[#E8EEF7] hover:bg-[#F4F7FB] rounded-[10px] transition-colors whitespace-nowrap shrink-0"
            >
              Next
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
