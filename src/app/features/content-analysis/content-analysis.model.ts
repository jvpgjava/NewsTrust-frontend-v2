import { CredibilityScore, RiskLevel } from '../../shared/models/credibility.model';

export type ContentType =
  | 'FACTUAL_CLAIM'
  | 'OPINION'
  | 'SATIRE'
  | 'SENSATIONALIST'
  | 'UNCLEAR';

export type EvidenceStance =
  | 'CONFIRMS'
  | 'CONTRADICTS'
  | 'DEBUNKS'
  | 'UNRELATED'
  | 'INCONCLUSIVE';

export type EvidenceCoverage = 'HIGH' | 'MODERATE' | 'LIMITED';

export type ClaimVerdict = 'SUPPORTED' | 'REFUTED' | 'DISPUTED' | 'UNVERIFIED' | 'OPINION_ONLY';

export interface AtomicClaim {
  claim: string;
  verifiable: boolean;
  verdict: ClaimVerdict;
  evidenceSummary: string;
  sourceUrl: string;
  sourceDomain: string;
}

export interface TextHighlight {
  startIndex: number;
  endIndex: number;
  matchedText: string;
  category: string;
  explanation: string;
}

export interface ExternalEvidence {
  title: string;
  url: string;
  domain: string;
  snippet: string;
  factCheckingAgency: boolean;
  stance: EvidenceStance;
}

export interface AnalysisTrace {
  scoringProfile: string;
  modelName: string;
  temperature: number;
  promptVersion: string;
  totalLatencyMs: number;
  reputationMs: number;
  textMs: number;
  verificationMs: number;
  explanationMs: number;
}

/** Espelha NewsContentAnalysisRequest. */
export interface NewsContentAnalysisRequest {
  title: string;
  content: string;
  sourceUrl?: string | null;
  scoringProfile?: string | null;
}

export interface ArticleUrlAnalysisRequest {
  url: string;
  scoringProfile?: string | null;
}

/** Espelha NewsContentAnalysisResponse. */
export interface NewsContentAnalysisResponse {
  id: string;
  title: string;
  content?: string;
  sourceUrl: string | null;
  score: CredibilityScore;
  analyzedAt: string;
  contentType?: ContentType;
  manipulationSignals?: string[];
  qualitySignals?: string[];
  externalEvidence?: ExternalEvidence[];
  lateralReadingSteps?: string[];
  promptInjectionDetected?: boolean;
  guardrailFlags?: string[];
  evidenceCoverage?: EvidenceCoverage;
  trace?: AnalysisTrace;
  atomicClaims?: AtomicClaim[];
  highlights?: TextHighlight[];
  anachronismWarning?: string | null;
  uncertaintyMargin?: number;
  rebalancedScore?: number | null;
}

export interface PilotAssessmentRequest {
  newsAnalysisId: string;
  sessionCode?: string | null;
  humanJudgment: RiskLevel;
  humanJustification?: string;
  humanSubmittedAt?: string;
}

export interface PilotAssessmentResponse {
  id: string;
  newsAnalysisId: string;
  sessionCode: string;
  humanJudgment: RiskLevel;
  humanJustification: string;
  systemRiskLevel: RiskLevel;
  systemScore: number;
  agreed: boolean;
  contested: boolean;
  contestationReason: string;
  humanSubmittedAt: string;
  createdAt: string;
}

export interface PilotMetricsResponse {
  totalAssessments: number;
  agreedCount: number;
  observedAgreement: number;
  expectedAgreement: number;
  cohensKappa: number | null;
  contestedCount: number;
  contingencyMatrix: Record<string, Record<string, number>>;
}

export interface CompareNewsRequest {
  left: NewsContentAnalysisRequest;
  right: NewsContentAnalysisRequest;
}

export interface CompareNewsResponse {
  left: NewsContentAnalysisResponse;
  right: NewsContentAnalysisResponse;
  scoreDelta: number;
  reputationDelta: number;
  textDelta: number;
  verificationDelta: number;
  disseminationDelta: number;
  summary: string;
}

export interface BatchItemRequest {
  item: NewsContentAnalysisRequest;
  expectedReliable?: boolean | null;
}

export interface BatchItemOutcomeResponse {
  analysis: NewsContentAnalysisResponse;
  expectedReliable: boolean | null;
  predictedReliable: boolean;
  matchedExpected: boolean | null;
}

export interface BatchEvaluationResponse {
  items: BatchItemOutcomeResponse[];
  totalCount: number;
  labeledCount: number;
  accuracy: number | null;
  precisionFalse: number | null;
  recallFalse: number | null;
  f1False: number | null;
  precisionReliable: number | null;
  recallReliable: number | null;
  f1Reliable: number | null;
  macroF1: number | null;
  tpFalse: number;
  fnFalse: number;
  tpReliable: number;
  fnReliable: number;
}

export interface FeedSyncResponse {
  fetchedCount: number;
  indexedCount: number;
  skippedDuplicates: number;
  syncedSources: string[];
  syncedAt: string;
}

export interface ObservabilityResponse {
  totalNewsAnalyses: number;
  totalSourceAnalyses: number;
  riskDistribution: Record<string, number>;
  promptInjectionDetectedCount: number;
  outputGuardFallbackCount: number;
  llmUnavailableFallbackCount: number;
  averageTotalLatencyMs: number;
  averageCrossVerificationLatencyMs: number;
  pilotAssessmentsCount: number;
  pilotContestedCount: number;
  pilotCohensKappa: number | null;
  activeAiProvider: string;
  activeModelName: string;
  generatedAt: string;
}
