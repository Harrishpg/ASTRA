import type {
  AnalysisResponse,
  BriefListItem,
  BriefTextField,
  ConfirmedRequirement,
  EditableBrief,
  MissingDecision,
  QuoteSpan,
  SemanticSupportResult,
  UnclearItem,
  VerificationSummary,
  VerifiedQuote,
} from '../src/shared/types.ts';

function normalizeChar(ch: string): string {
  if (ch === '\u2018' || ch === '\u2019') return "'";
  if (ch === '\u201C' || ch === '\u201D') return '"';
  if (ch === '\u2013' || ch === '\u2014') return '-';
  if (/\s/.test(ch)) return ' ';
  return ch.toLowerCase();
}

function buildNormalizedIndexMap(source: string): {
  normalized: string;
  indexMap: number[];
} {
  let normalized = '';
  const indexMap: number[] = [];
  let prevWasSpace = false;

  for (let i = 0; i < source.length; i += 1) {
    const mapped = normalizeChar(source[i]);
    if (mapped === ' ') {
      if (!prevWasSpace && normalized.length > 0) {
        normalized += ' ';
        indexMap.push(i);
      }
      prevWasSpace = true;
    } else {
      normalized += mapped;
      indexMap.push(i);
      prevWasSpace = false;
    }
  }

  if (normalized.endsWith(' ')) {
    normalized = normalized.slice(0, -1);
    indexMap.pop();
  }

  return { normalized, indexMap };
}

function normalizeQuery(query: string): string {
  let out = '';
  let prevWasSpace = false;
  for (let i = 0; i < query.length; i += 1) {
    const mapped = normalizeChar(query[i]);
    if (mapped === ' ') {
      if (!prevWasSpace && out.length > 0) {
        out += ' ';
      }
      prevWasSpace = true;
    } else {
      out += mapped;
      prevWasSpace = false;
    }
  }
  return out.trim();
}

function stripWrappingQuotes(raw: string): string {
  let trimmed = raw.trim();
  while (
    trimmed.length >= 2 &&
    ((trimmed.startsWith('"') && trimmed.endsWith('"')) ||
      (trimmed.startsWith("'") && trimmed.endsWith("'")) ||
      (trimmed.startsWith('\u201C') && trimmed.endsWith('\u201D')))
  ) {
    trimmed = trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

function findAllExactSpans(
  sourceText: string,
  needle: string,
  caseSensitive: boolean
): QuoteSpan[] {
  const spans: QuoteSpan[] = [];
  const haystack = caseSensitive ? sourceText : sourceText.toLowerCase();
  const target = caseSensitive ? needle : needle.toLowerCase();
  if (!target) return spans;

  let fromIndex = 0;
  while (fromIndex <= haystack.length - target.length) {
    const idx = haystack.indexOf(target, fromIndex);
    if (idx === -1) break;
    spans.push({
      startIndex: idx,
      endIndex: idx + target.length,
      matchedText: sourceText.slice(idx, idx + target.length),
    });
    fromIndex = idx + target.length;
  }
  return spans;
}

function findAllNormalizedSpans(sourceText: string, candidate: string): QuoteSpan[] {
  const { normalized, indexMap } = buildNormalizedIndexMap(sourceText);
  const normalizedQuery = normalizeQuery(candidate);
  const spans: QuoteSpan[] = [];

  if (normalizedQuery.length < 2) return spans;

  let fromIndex = 0;
  while (fromIndex <= normalized.length - normalizedQuery.length) {
    const normIdx = normalized.indexOf(normalizedQuery, fromIndex);
    if (normIdx === -1) break;
    const startIndex = indexMap[normIdx];
    const lastNormIdx = normIdx + normalizedQuery.length - 1;
    const endIndex = indexMap[lastNormIdx] + 1;
    spans.push({
      startIndex,
      endIndex,
      matchedText: sourceText.slice(startIndex, endIndex),
    });
    fromIndex = normIdx + normalizedQuery.length;
  }

  return spans;
}

/**
 * Layer 1: Deterministic Exact Evidence Verification.
 * Checks that the evidence phrase appears verbatim (or via safe whitespace/case normalization)
 * in the unmodified client request.
 */
export function verifyQuoteAgainstSource(
  sourceText: string,
  rawEvidence: string
): VerifiedQuote {
  const candidate = stripWrappingQuotes(rawEvidence || '');

  if (!candidate || candidate.length < 2 || !/[a-zA-Z0-9\u00C0-\u024F]/.test(candidate)) {
    return {
      verified: false,
      quoteStatus: 'evidence_rejected',
      overallStatus: 'evidence_rejected',
      matchType: 'unverified',
      startIndex: null,
      endIndex: null,
      matchedText: null,
      spans: [],
      reason: 'Evidence string was empty or contained no verifiable text.',
    };
  }

  const exactSpans = findAllExactSpans(sourceText, candidate, true);
  const lowerSpans = findAllExactSpans(sourceText, candidate, false);
  if (lowerSpans.length > 0) {
    const primarySpan = exactSpans[0] ?? lowerSpans[0];
    return {
      verified: true,
      quoteStatus: 'quote_verified',
      overallStatus: 'verified',
      matchType: 'exact',
      startIndex: primarySpan.startIndex,
      endIndex: primarySpan.endIndex,
      matchedText: primarySpan.matchedText,
      spans: lowerSpans,
    };
  }

  const normSpans = findAllNormalizedSpans(sourceText, candidate);
  if (normSpans.length > 0) {
    return {
      verified: true,
      quoteStatus: 'quote_verified',
      overallStatus: 'verified',
      matchType: 'normalized',
      startIndex: normSpans[0].startIndex,
      endIndex: normSpans[0].endIndex,
      matchedText: normSpans[0].matchedText,
      spans: normSpans,
    };
  }

  return {
    verified: false,
    quoteStatus: 'evidence_rejected',
    overallStatus: 'evidence_rejected',
    matchType: 'unverified',
    startIndex: null,
    endIndex: null,
    matchedText: null,
    spans: [],
    reason: `Quoted phrase "${candidate}" does not appear verbatim in the original client request.`,
  };
}

// Neutral grammatical & requirement-framing words that do not assert new domain scope
const FRAMING_STOPWORDS = new Set([
  'the',
  'a',
  'an',
  'and',
  'or',
  'of',
  'to',
  'for',
  'in',
  'on',
  'at',
  'by',
  'with',
  'from',
  'as',
  'is',
  'are',
  'be',
  'being',
  'been',
  'can',
  'could',
  'should',
  'would',
  'will',
  'must',
  'may',
  'need',
  'needs',
  'needed',
  'want',
  'wants',
  'wanted',
  'require',
  'requires',
  'required',
  'request',
  'requests',
  'requested',
  'client',
  'user',
  'users',
  'ability',
  'able',
  'support',
  'supports',
  'supported',
  'capability',
  'feature',
  'features',
  'functionality',
  'system',
  'solution',
  'project',
  'build',
  'built',
  'create',
  'created',
  'make',
  'made',
  'develop',
  'developed',
  'provide',
  'provided',
  'include',
  'includes',
  'including',
  'included',
  'allow',
  'allows',
  'allowing',
  'enable',
  'enables',
  'enabling',
  'have',
  'has',
  'having',
  'get',
  'their',
  'they',
  'them',
  'its',
  'it',
  'that',
  'this',
  'into',
  'through',
  'via',
  'within',
  'where',
  'also',
  'intended',
  'designed',
  'targeted',
]);

// Strictly conservative equivalence groups for safe literal paraphrasing
const PARAPHRASE_GROUPS: string[][] = [
  ['website', 'site', 'web', 'webpage', 'webpages'],
  ['app', 'application'],
  ['see', 'view', 'viewing', 'check', 'access', 'display', 'show'],
  ['get', 'receive', 'receiving', 'send', 'sending'],
  ['notifications', 'notification', 'alerts', 'alert'],
  ['quickly', 'fast', 'quick', 'speedy', 'soon'],
  ['completed', 'complete', 'completion', 'finished', 'finish', 'delivered', 'deliver', 'built', 'created', 'made'],
  ['payment', 'payments', 'pay', 'paying'],
  ['shopping', 'shop', 'store', 'ecommerce', 'e-commerce', 'purchase', 'buying'],
  ['college', 'university', 'campus'],
  ['students', 'student', 'learners', 'learner'],
  ['classes', 'class', 'lessons', 'lesson', 'courses', 'course'],
  ['simple', 'basic', 'straightforward'],
  ['modern', 'contemporary'],
  ['online', 'digital', 'web-based'],
  ['platform', 'portal', 'hub'],
];

const TOKEN_SYNONYMS = new Map<string, Set<string>>();
for (const group of PARAPHRASE_GROUPS) {
  const set = new Set(group);
  for (const word of group) {
    TOKEN_SYNONYMS.set(word, set);
  }
}

function stemToken(token: string): string {
  if (token.length > 4 && token.endsWith('ies')) return `${token.slice(0, -3)}y`;
  if (token.length > 4 && token.endsWith('ing')) return token.slice(0, -3);
  if (token.length > 3 && token.endsWith('ed')) return token.slice(0, -2);
  if (token.length > 3 && token.endsWith('s') && !token.endsWith('ss')) {
    return token.slice(0, -1);
  }
  return token;
}

function tokenizeWords(text: string): string[] {
  return (text.toLowerCase().match(/[a-z0-9]+/g) ?? []).filter(
    (t) => t.length >= 2 || /^\d+$/.test(t)
  );
}

function isTokenGrounded(token: string, sourceTokens: Set<string>): boolean {
  if (sourceTokens.has(token)) return true;

  const stemmed = stemToken(token);
  for (const src of sourceTokens) {
    if (stemToken(src) === stemmed) return true;
  }

  const synonymGroup = TOKEN_SYNONYMS.get(token) ?? TOKEN_SYNONYMS.get(stemmed);
  if (synonymGroup) {
    for (const candidate of synonymGroup) {
      if (sourceTokens.has(candidate)) return true;
      const candStem = stemToken(candidate);
      for (const src of sourceTokens) {
        if (stemToken(src) === candStem) return true;
      }
    }
  }

  return false;
}

const NEGATION_WORDS = new Set(['no', 'not', 'never', 'without', 'none', "don't", 'dont']);

function hasNegation(text: string): boolean {
  const words = tokenizeWords(text);
  return words.some((w) => NEGATION_WORDS.has(w));
}

/**
 * Layer 2: Independent Semantic Support Validation.
 * Checks whether an extracted requirement stays faithfully grounded in the verified quote
 * and original client request without introducing unsupported technologies, adjectives,
 * features, numbers, or polarity flips.
 */
export function validateSemanticSupport(
  requirementText: string,
  matchedQuote: string,
  sourceText: string
): SemanticSupportResult {
  const reqTokens = tokenizeWords(requirementText);
  const quoteTokens = new Set(tokenizeWords(matchedQuote));
  const sourceTokens = new Set(tokenizeWords(sourceText));

  const substantiveReqTokens = reqTokens.filter((t) => !FRAMING_STOPWORDS.has(t));

  if (substantiveReqTokens.length === 0) {
    return {
      supported: false,
      status: 'requires_human_review',
      unsupportedTerms: [],
      reason: 'Requirement statement is too generic to confirm specific client intent.',
    };
  }

  // Check 1: Every concrete number or substantive concept in the interpretation must be grounded
  const unsupportedTerms: string[] = [];
  for (const token of substantiveReqTokens) {
    if (!isTokenGrounded(token, sourceTokens)) {
      unsupportedTerms.push(token);
    }
  }

  if (unsupportedTerms.length > 0) {
    const unique = Array.from(new Set(unsupportedTerms));
    return {
      supported: false,
      status: 'requires_human_review',
      unsupportedTerms: unique,
      reason: `Interpretation introduces concepts not present in the original request (${unique.join(', ')}).`,
    };
  }

  // Check 2: At least one substantive concept must link directly to the cited quote itself
  const overlapsQuote = substantiveReqTokens.some((t) => isTokenGrounded(t, quoteTokens));
  if (!overlapsQuote) {
    return {
      supported: false,
      status: 'requires_human_review',
      unsupportedTerms: [],
      reason: 'Cited quote does not directly correspond to the extracted requirement.',
    };
  }

  // Check 3: Guard against polarity flip between quote/context and requirement
  if (hasNegation(matchedQuote) !== hasNegation(requirementText)) {
    return {
      supported: false,
      status: 'requires_human_review',
      unsupportedTerms: [],
      reason: 'Negation mismatch between the original quote and the extracted requirement.',
    };
  }

  return {
    supported: true,
    status: 'interpretation_supported',
    unsupportedTerms: [],
  };
}

/**
 * Combined two-stage verification for a requirement + evidence pair.
 */
export function verifyRequirementEvidenceAndSupport(
  sourceText: string,
  requirementText: string,
  rawEvidence: string
): VerifiedQuote {
  const quoteCheck = verifyQuoteAgainstSource(sourceText, rawEvidence);
  if (!quoteCheck.verified || !quoteCheck.matchedText) {
    return quoteCheck;
  }

  const semanticSupport = validateSemanticSupport(
    requirementText,
    quoteCheck.matchedText,
    sourceText
  );

  if (!semanticSupport.supported) {
    return {
      ...quoteCheck,
      verified: false,
      overallStatus: 'requires_human_review',
      semanticSupport,
      reason: semanticSupport.reason,
    };
  }

  return {
    ...quoteCheck,
    verified: true,
    overallStatus: 'verified',
    semanticSupport,
  };
}

export interface RawGeminiAnalysis {
  detectedContext: string;
  confirmed: Array<{
    requirement: string;
    evidence: string;
    explanation: string;
    category: string;
  }>;
  unclear: Array<{
    term: string;
    issue: string;
    evidence: string;
    clarificationNeeded: string;
  }>;
  missing: Array<{
    topic: string;
    impact: 'high' | 'medium' | 'low';
    reason: string;
    suggestedOptions: string[];
  }>;
  questions: Array<{
    question: string;
    relatedCategory: 'unclear' | 'missing';
    relatedTopic: string;
    whyItMatters: string;
    priority: 'high' | 'medium' | 'low';
  }>;
  briefFacts: {
    projectTitle: string;
    projectOverview: string;
    projectOverviewEvidence: string;
    projectObjective: string;
    projectObjectiveEvidence: string;
    targetUsers: string;
    targetUsersEvidence: string;
    platform: string;
    platformEvidence: string;
    deliverables: string;
    deliverablesEvidence: string;
    timeline: string;
    timelineEvidence: string;
    budget: string;
    budgetEvidence: string;
    contentRequirements: string;
    contentRequirementsEvidence: string;
    designAndBranding: string;
    designAndBrandingEvidence: string;
    completionCriteria: string;
    completionCriteriaEvidence: string;
  };
}

function makeVerifiedOrTbcField(
  sourceText: string,
  proposedValue: string | undefined,
  evidenceQuote: string | undefined
): BriefTextField {
  const val = (proposedValue ?? '').trim();
  const ev = (evidenceQuote ?? '').trim();

  if (!val || val.toLowerCase() === 'to be confirmed' || !ev) {
    return {
      value: 'To be confirmed',
      source: 'to-be-confirmed',
    };
  }

  const check = verifyRequirementEvidenceAndSupport(sourceText, val, ev);
  if (!check.verified) {
    return {
      value: 'To be confirmed',
      source: 'to-be-confirmed',
    };
  }

  return {
    value: val,
    source: 'verified-client',
    evidenceQuotes: check.matchedText ? [check.matchedText] : [],
  };
}

export function buildBriefFromVerifiedData(
  sourceText: string,
  confirmed: ConfirmedRequirement[],
  unclear: UnclearItem[],
  missing: MissingDecision[],
  briefFacts?: RawGeminiAnalysis['briefFacts']
): EditableBrief {
  const verifiedConfirmed = confirmed.filter(
    (c) =>
      (c.verification.overallStatus === 'verified' && c.verification.verified) ||
      c.userAdded
  );

  const confirmedFunctionalRequirements: BriefListItem[] = verifiedConfirmed.map((c) => ({
    id: c.id,
    text: c.requirement,
    evidence: c.userAdded ? undefined : c.evidence,
    source: c.userAdded || c.userEdited ? 'user-edited' : 'verified-client',
  }));

  const humanReviewItems = confirmed.filter(
    (c) => c.verification.overallStatus === 'requires_human_review' && !c.userAdded
  );

  const outstandingDecisions: BriefListItem[] = [
    ...humanReviewItems.map((h) => ({
      id: `out-${h.id}`,
      text: `Review interpretation "${h.requirement}" (quote "${h.evidence}") — ${h.verification.semanticSupport?.reason || 'Requires human review'}`,
      evidence: h.evidence,
      source: 'to-be-confirmed' as const,
    })),
    ...unclear.map((u) => ({
      id: `out-${u.id}`,
      text: u.resolvedAnswer
        ? `${u.term}: ${u.resolvedAnswer}`
        : `Clarify "${u.term}" — ${u.clarificationNeeded}`,
      evidence: u.verification.quoteStatus === 'quote_verified' ? u.evidence : undefined,
      source: (u.resolvedAnswer ? 'user-edited' : 'to-be-confirmed') as BriefListItem['source'],
    })),
    ...missing.map((m) => ({
      id: `out-${m.id}`,
      text: m.resolvedAnswer
        ? `${m.topic}: ${m.resolvedAnswer}`
        : `Decide ${m.topic} — ${m.reason}`,
      source: (m.resolvedAnswer ? 'user-edited' : 'to-be-confirmed') as BriefListItem['source'],
    })),
  ];

  const fallbackOverview =
    verifiedConfirmed.length > 0
      ? {
          value: verifiedConfirmed.map((c) => c.requirement).join('. ') + '.',
          source: 'verified-client' as const,
          evidenceQuotes: verifiedConfirmed.map((c) => c.evidence).filter(Boolean),
        }
      : {
          value: 'To be confirmed',
          source: 'to-be-confirmed' as const,
        };

  const overviewField = briefFacts
    ? makeVerifiedOrTbcField(
        sourceText,
        briefFacts.projectOverview,
        briefFacts.projectOverviewEvidence
      )
    : fallbackOverview;

  const finalOverview =
    overviewField.source === 'to-be-confirmed' && verifiedConfirmed.length > 0
      ? fallbackOverview
      : overviewField;

  return {
    projectTitle: briefFacts?.projectTitle?.trim() || 'Client Project Scope Brief',
    projectOverview: finalOverview,
    projectObjective: makeVerifiedOrTbcField(
      sourceText,
      briefFacts?.projectObjective,
      briefFacts?.projectObjectiveEvidence
    ),
    targetUsers: makeVerifiedOrTbcField(
      sourceText,
      briefFacts?.targetUsers,
      briefFacts?.targetUsersEvidence
    ),
    confirmedFunctionalRequirements,
    deliverables: makeVerifiedOrTbcField(
      sourceText,
      briefFacts?.deliverables,
      briefFacts?.deliverablesEvidence
    ),
    platform: makeVerifiedOrTbcField(
      sourceText,
      briefFacts?.platform,
      briefFacts?.platformEvidence
    ),
    contentRequirements: makeVerifiedOrTbcField(
      sourceText,
      briefFacts?.contentRequirements,
      briefFacts?.contentRequirementsEvidence
    ),
    designAndBranding: makeVerifiedOrTbcField(
      sourceText,
      briefFacts?.designAndBranding,
      briefFacts?.designAndBrandingEvidence
    ),
    timeline: makeVerifiedOrTbcField(
      sourceText,
      briefFacts?.timeline,
      briefFacts?.timelineEvidence
    ),
    budget: makeVerifiedOrTbcField(
      sourceText,
      briefFacts?.budget,
      briefFacts?.budgetEvidence
    ),
    completionCriteria: makeVerifiedOrTbcField(
      sourceText,
      briefFacts?.completionCriteria,
      briefFacts?.completionCriteriaEvidence
    ),
    outstandingDecisions,
    assumptionsDisclaimer:
      'Zero-Assumption Notice: Only statements with both a verified quote and a supported interpretation appear as confirmed requirements. Unsupported interpretations and unstated items remain marked for human review or "To be confirmed".',
  };
}

export function verifyAndAssembleAnalysis(
  sourceText: string,
  raw: RawGeminiAnalysis
): AnalysisResponse {
  const confirmedEvaluated: ConfirmedRequirement[] = [];
  const unverifiedRejected: AnalysisResponse['unverifiedRejected'] = [];
  const demotedToUnclear: UnclearItem[] = [];

  (raw.confirmed ?? []).forEach((item, index) => {
    const reqText = item.requirement.trim();
    const verification = verifyRequirementEvidenceAndSupport(
      sourceText,
      reqText,
      item.evidence
    );

    if (verification.quoteStatus === 'quote_verified') {
      confirmedEvaluated.push({
        id: `conf-${index + 1}`,
        requirement: reqText,
        evidence: verification.matchedText ?? item.evidence.trim(),
        explanation: item.explanation.trim(),
        category: item.category?.trim() || 'Functional',
        verification,
      });
    } else {
      const attemptedEvidence = (item.evidence ?? '').trim() || '(none provided)';
      unverifiedRejected.push({
        id: `rej-${index + 1}`,
        requirement: reqText,
        attemptedEvidence,
        reason:
          verification.reason ||
          'Quoted evidence could not be matched verbatim in the original client request.',
      });
      demotedToUnclear.push({
        id: `unclear-demoted-${index + 1}`,
        term: reqText,
        issue:
          'Evidence rejected: the quoted phrase did not appear verbatim in the original request.',
        evidence: attemptedEvidence,
        clarificationNeeded: `Confirm directly with the client whether "${reqText}" is required.`,
        demotedFromConfirmed: true,
        verification,
      });
    }
  });

  const verifiedUnclear: UnclearItem[] = (raw.unclear ?? []).map((item, index) => {
    const quoteCheck = verifyQuoteAgainstSource(sourceText, item.evidence);
    const verification: VerifiedQuote =
      quoteCheck.quoteStatus === 'quote_verified'
        ? {
            ...quoteCheck,
            overallStatus: 'requires_human_review',
            semanticSupport: {
              supported: true,
              status: 'interpretation_supported',
              unsupportedTerms: [],
            },
          }
        : quoteCheck;

    return {
      id: `unclear-${index + 1}`,
      term: item.term.trim(),
      issue: item.issue.trim(),
      evidence: verification.matchedText ?? item.evidence.trim(),
      clarificationNeeded: item.clarificationNeeded.trim(),
      verification,
    };
  });

  const allUnclear = [...verifiedUnclear, ...demotedToUnclear];

  const missing: MissingDecision[] = (raw.missing ?? []).map((item, index) => ({
    id: `missing-${index + 1}`,
    topic: item.topic.trim(),
    impact: (['high', 'medium', 'low'].includes(item.impact) ? item.impact : 'medium') as
      | 'high'
      | 'medium'
      | 'low',
    reason: item.reason.trim(),
    suggestedOptions: (item.suggestedOptions ?? []).map((opt) => opt.trim()).filter(Boolean),
  }));

  const questions = (raw.questions ?? []).map((q, index) => ({
    id: `q-${index + 1}`,
    question: q.question.trim(),
    relatedCategory: (q.relatedCategory === 'unclear' ? 'unclear' : 'missing') as
      | 'unclear'
      | 'missing',
    relatedTopic: q.relatedTopic.trim(),
    whyItMatters: q.whyItMatters.trim(),
    priority: (['high', 'medium', 'low'].includes(q.priority) ? q.priority : 'medium') as
      | 'high'
      | 'medium'
      | 'low',
    included: true,
  }));

  const brief = buildBriefFromVerifiedData(
    sourceText,
    confirmedEvaluated,
    allUnclear,
    missing,
    raw.briefFacts
  );

  const verifiedConfirmedCount = confirmedEvaluated.filter(
    (c) => c.verification.overallStatus === 'verified'
  ).length;
  const humanReviewCount = confirmedEvaluated.filter(
    (c) => c.verification.overallStatus === 'requires_human_review'
  ).length;

  const verificationSummary: VerificationSummary = {
    totalConfirmedEvaluated: (raw.confirmed ?? []).length,
    verifiedConfirmedCount,
    humanReviewCount,
    demotedUnverifiedCount: demotedToUnclear.length,
    totalUnclearCount: allUnclear.length,
    verifiedUnclearCount: allUnclear.filter(
      (u) => u.verification.quoteStatus === 'quote_verified'
    ).length,
    unverifiedUnclearCount: allUnclear.filter(
      (u) => u.verification.quoteStatus === 'evidence_rejected'
    ).length,
    analyzedAt: new Date().toISOString(),
  };

  return {
    sourceText,
    detectedContext: raw.detectedContext?.trim() || 'Client Project Request',
    confirmed: confirmedEvaluated,
    unclear: allUnclear,
    missing,
    unverifiedRejected,
    questions,
    brief,
    verificationSummary,
  };
}
