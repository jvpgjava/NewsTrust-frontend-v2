import { DecimalPipe } from '@angular/common';
import { Component, computed, input } from '@angular/core';

import { RiskBadge } from '../../../shared/ui/risk-badge/risk-badge';
import { CredibilityBreakdown } from '../../../shared/ui/credibility-breakdown/credibility-breakdown';
import { Icon } from '../../../shared/ui/icon/icon';
import { ContentType, EvidenceStance, NewsContentAnalysisResponse } from '../content-analysis.model';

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

@Component({
  selector: 'app-content-analysis-result',
  imports: [DecimalPipe, RiskBadge, CredibilityBreakdown, Icon],
  templateUrl: './content-analysis-result.html',
  styleUrl: './content-analysis-result.css',
})
export class ContentAnalysisResult {
  readonly result = input.required<NewsContentAnalysisResponse>();

  protected readonly contentTypeLabel = computed(() => {
    const type = this.result().contentType;
    return type ? CONTENT_TYPE_LABELS[type] : null;
  });

  protected readonly manipulationSignals = computed(() => this.result().manipulationSignals ?? []);
  protected readonly qualitySignals = computed(() => this.result().qualitySignals ?? []);
  protected readonly externalEvidence = computed(() => this.result().externalEvidence ?? []);
  protected readonly lateralReadingSteps = computed(() => this.result().lateralReadingSteps ?? []);

  protected stanceLabel(stance: EvidenceStance): string {
    return STANCE_LABELS[stance];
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
}
