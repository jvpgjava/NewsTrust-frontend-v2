import { DecimalPipe } from '@angular/common';
import { Component, computed, input } from '@angular/core';
import { ScoreFactor, ScoreFactors, ScoreReason, ScoreWeights } from '../../models/credibility.model';

interface FactorRow {
  label: string;
  weightLabel: string;
  value: number;
  barClass: string;
  note?: string;
}

const FACTOR_LABELS: Record<ScoreFactor, string> = {
  SOURCE_REPUTATION: 'Reputação da fonte (R)',
  TEXTUAL_CONSISTENCY: 'Consistência textual (T)',
  CROSS_VERIFICATION: 'Verificação cruzada (V)',
  DISSEMINATION_PATTERN: 'Padrão de disseminação (D)',
  OVERALL: 'Resultado geral',
};

function barColorFor(value: number): string {
  if (value >= 70) {
    return 'bg-emerald-500';
  }
  if (value >= 40) {
    return 'bg-amber-500';
  }
  return 'bg-red-500';
}

function formatWeight(weight: number): string {
  return `peso ${Math.round(weight * 100)}%`;
}

/**
 * Decomposicao visual dos quatro subfatores do score (R/T/V/D) + pesos efetivos
 * do perfil selecionado + razoes auditaveis que justificam o calculo.
 */
@Component({
  selector: 'app-credibility-breakdown',
  imports: [DecimalPipe],
  templateUrl: './credibility-breakdown.html',
  styleUrl: './credibility-breakdown.css',
})
export class CredibilityBreakdown {
  readonly factors = input.required<ScoreFactors>();
  readonly weights = input<ScoreWeights | undefined>(undefined);
  readonly reasons = input<ScoreReason[]>([]);

  protected readonly rows = computed<FactorRow[]>(() => {
    const f = this.factors();
    const w = this.weights();
    const wR = w?.reputationWeight ?? 0.35;
    const wT = w?.textualConsistencyWeight ?? 0.25;
    const wV = w?.crossVerificationWeight ?? 0.3;
    const wD = w?.disseminationWeight ?? 0.1;

    return [
      {
        label: FACTOR_LABELS.SOURCE_REPUTATION,
        weightLabel: formatWeight(wR),
        value: f.sourceReputation,
        barClass: barColorFor(f.sourceReputation),
      },
      {
        label: FACTOR_LABELS.TEXTUAL_CONSISTENCY,
        weightLabel: formatWeight(wT),
        value: f.textualConsistency,
        barClass: barColorFor(f.textualConsistency),
      },
      {
        label: FACTOR_LABELS.CROSS_VERIFICATION,
        weightLabel: formatWeight(wV),
        value: f.crossVerification,
        barClass: barColorFor(f.crossVerification),
      },
      {
        label: FACTOR_LABELS.DISSEMINATION_PATTERN,
        weightLabel: formatWeight(wD),
        value: f.disseminationPattern,
        barClass: barColorFor(f.disseminationPattern),
        note: f.disseminationIsBaseline ? 'sem sinais de corrente viral — baseline neutro aplicado' : undefined,
      },
    ];
  });

  protected factorLabel(factor: ScoreFactor): string {
    return FACTOR_LABELS[factor];
  }
}
