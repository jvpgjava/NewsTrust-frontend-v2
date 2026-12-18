import { CredibilityScore } from '../../shared/models/credibility.model';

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

export interface ExternalEvidence {
  title: string;
  url: string;
  domain: string;
  snippet: string;
  factCheckingAgency: boolean;
  stance: EvidenceStance;
}

/** Espelha NewsContentAnalysisRequest. */
export interface NewsContentAnalysisRequest {
  title: string;
  content: string;
  sourceUrl?: string | null;
}

/** Espelha NewsContentAnalysisResponse. */
export interface NewsContentAnalysisResponse {
  id: string;
  title: string;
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
}
