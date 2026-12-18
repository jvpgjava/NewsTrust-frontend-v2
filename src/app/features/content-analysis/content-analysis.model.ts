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
