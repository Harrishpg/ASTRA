export type VerificationMatchType = 'exact' | 'normalized' | 'unverified';

export type QuoteVerificationStatus = 'quote_verified' | 'evidence_rejected';

export type SemanticSupportStatus =
  | 'interpretation_supported'
  | 'requires_human_review';

export type OverallVerificationStatus =
  | 'verified'
  | 'requires_human_review'
  | 'evidence_rejected';

export interface QuoteSpan {
  startIndex: number;
  endIndex: number;
  matchedText: string;
}

export interface SemanticSupportResult {
  supported: boolean;
  status: SemanticSupportStatus;
  unsupportedTerms: string[];
  reason?: string;
}

export interface VerifiedQuote {
  verified: boolean;
  quoteStatus: QuoteVerificationStatus;
  overallStatus: OverallVerificationStatus;
  matchType: VerificationMatchType;
  startIndex: number | null;
  endIndex: number | null;
  matchedText: string | null;
  spans: QuoteSpan[];
  semanticSupport?: SemanticSupportResult;
  reason?: string;
}

export interface ConfirmedRequirement {
  id: string;
  requirement: string;
  evidence: string;
  explanation: string;
  category: string;
  verification: VerifiedQuote;
  userEdited?: boolean;
  userAdded?: boolean;
}

export interface UnclearItem {
  id: string;
  term: string;
  issue: string;
  evidence: string;
  clarificationNeeded: string;
  demotedFromConfirmed?: boolean;
  resolvedAnswer?: string;
  verification: VerifiedQuote;
  userEdited?: boolean;
}

export interface MissingDecision {
  id: string;
  topic: string;
  impact: 'high' | 'medium' | 'low';
  reason: string;
  suggestedOptions: string[];
  resolvedAnswer?: string;
  userEdited?: boolean;
  userAdded?: boolean;
}

export interface ClientQuestion {
  id: string;
  question: string;
  relatedCategory: 'unclear' | 'missing' | 'custom';
  relatedTopic: string;
  whyItMatters: string;
  priority: 'high' | 'medium' | 'low';
  included: boolean;
  userEdited?: boolean;
}

export type BriefFieldSource = 'verified-client' | 'to-be-confirmed' | 'user-edited';

export interface BriefTextField {
  value: string;
  source: BriefFieldSource;
  evidenceQuotes?: string[];
}

export interface BriefListItem {
  id: string;
  text: string;
  evidence?: string;
  source: BriefFieldSource;
}

export interface EditableBrief {
  projectTitle: string;
  projectOverview: BriefTextField;
  projectObjective: BriefTextField;
  targetUsers: BriefTextField;
  confirmedFunctionalRequirements: BriefListItem[];
  deliverables: BriefTextField;
  platform: BriefTextField;
  contentRequirements: BriefTextField;
  designAndBranding: BriefTextField;
  timeline: BriefTextField;
  budget: BriefTextField;
  completionCriteria: BriefTextField;
  outstandingDecisions: BriefListItem[];
  assumptionsDisclaimer: string;
}

export interface VerificationSummary {
  totalConfirmedEvaluated: number;
  verifiedConfirmedCount: number;
  humanReviewCount: number;
  demotedUnverifiedCount: number;
  totalUnclearCount: number;
  verifiedUnclearCount: number;
  unverifiedUnclearCount: number;
  analyzedAt: string;
}

export interface AnalysisResponse {
  sourceText: string;
  detectedContext: string;
  confirmed: ConfirmedRequirement[];
  unclear: UnclearItem[];
  missing: MissingDecision[];
  unverifiedRejected: Array<{
    id: string;
    requirement: string;
    attemptedEvidence: string;
    reason: string;
  }>;
  questions: ClientQuestion[];
  brief: EditableBrief;
  verificationSummary: VerificationSummary;
}

export interface AnalyzeRequestPayload {
  requestText: string;
}

export interface RegenerateQuestionsPayload {
  sourceText: string;
  confirmed: ConfirmedRequirement[];
  unclear: UnclearItem[];
  missing: MissingDecision[];
}
