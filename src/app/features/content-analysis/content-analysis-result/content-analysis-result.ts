import { DecimalPipe } from '@angular/common';
import { Component, computed, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { RiskLevel } from '../../../shared/models/credibility.model';
import { RiskBadge } from '../../../shared/ui/risk-badge/risk-badge';
import { CredibilityBreakdown } from '../../../shared/ui/credibility-breakdown/credibility-breakdown';
import { Icon } from '../../../shared/ui/icon/icon';
import {
  ContentType,
  EvidenceCoverage,
  EvidenceStance,
  NewsContentAnalysisResponse,
  PilotAssessmentResponse,
} from '../content-analysis.model';

const CONTENT_TYPE_LABELS: Record<ContentType, string> = {
  FACTUAL_CLAIM: 'Relato factual',
  OPINION: 'Opinião / Editorial',
  SATIRE: 'Sátira / Humor',
  SENSATIONALIST: 'Tom sensacionalista',
  UNCLEAR: 'Gênero indefinido',
};

const STANCE_LABELS: Record<EvidenceStance, string> = {
  CONFIRMS: 'Corrobora',
  CONTRADICTS: 'Contradiz',
  DEBUNKS: 'Desmente (Checagem)',
  INCONCLUSIVE: 'Inconclusivo',
  UNRELATED: 'Não relacionado',
};

const COVERAGE_LABELS: Record<EvidenceCoverage, string> = {
  HIGH: 'Cobertura de evidências: Alta',
  MODERATE: 'Cobertura de evidências: Moderada',
  LIMITED: 'Cobertura de evidências: Limitada',
};

const RISK_LABELS: Record<RiskLevel, string> = {
  LOW_RISK: 'Baixo risco',
  ATTENTION: 'Atenção',
  HIGH_RISK: 'Alto risco',
};

@Component({
  selector: 'app-content-analysis-result',
  imports: [DecimalPipe, FormsModule, RiskBadge, CredibilityBreakdown, Icon],
  templateUrl: './content-analysis-result.html',
  styleUrl: './content-analysis-result.css',
})
export class ContentAnalysisResult {
  readonly result = input.required<NewsContentAnalysisResponse>();
  readonly pilotAssessment = input<PilotAssessmentResponse | null>(null);
  readonly contestSubmitting = input(false);
  readonly contestRequested = output<string>();

  protected readonly showContestForm = signal(false);
  protected contestReason = '';

  protected readonly contentTypeLabel = computed(() => {
    const type = this.result().contentType;
    return type ? CONTENT_TYPE_LABELS[type] : null;
  });

  protected readonly coverageLabel = computed(() => {
    const coverage = this.result().evidenceCoverage;
    return coverage ? COVERAGE_LABELS[coverage] : null;
  });

  protected readonly coverageBadgeClass = computed(() => {
    switch (this.result().evidenceCoverage) {
      case 'HIGH':
        return 'bg-emerald-50 text-emerald-800 border-emerald-200';
      case 'MODERATE':
        return 'bg-blue-50 text-blue-800 border-blue-200';
      default:
        return 'bg-amber-50 text-amber-800 border-amber-200';
    }
  });

  protected readonly manipulationSignals = computed(() => this.result().manipulationSignals ?? []);
  protected readonly qualitySignals = computed(() => this.result().qualitySignals ?? []);
  protected readonly externalEvidence = computed(() => this.result().externalEvidence ?? []);
  protected readonly lateralReadingSteps = computed(() => this.result().lateralReadingSteps ?? []);

  protected stanceLabel(stance: EvidenceStance): string {
    return STANCE_LABELS[stance];
  }

  protected riskLabel(level: RiskLevel): string {
    return RISK_LABELS[level];
  }

  protected stanceBadgeClass(stance: EvidenceStance): string {
    switch (stance) {
      case 'CONFIRMS':
        return 'bg-emerald-100 text-emerald-800 border-emerald-200';
      case 'DEBUNKS':
      case 'CONTRADICTS':
        return 'bg-red-100 text-red-800 border-red-200';
      default:
        return 'bg-amber-100 text-amber-800 border-amber-200';
    }
  }

  protected submitContestation(): void {
    const reason = this.contestReason.trim();
    if (!reason) {
      return;
    }
    this.contestRequested.emit(reason);
    this.showContestForm.set(false);
    this.contestReason = '';
  }
}
