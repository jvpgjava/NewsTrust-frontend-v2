import { DecimalPipe } from '@angular/common';
import { Component, computed, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { RiskLevel } from '../../../shared/models/credibility.model';
import { RiskBadge } from '../../../shared/ui/risk-badge/risk-badge';
import { CredibilityBreakdown } from '../../../shared/ui/credibility-breakdown/credibility-breakdown';
import { Icon } from '../../../shared/ui/icon/icon';
import {
  ClaimVerdict,
  ContentType,
  EvidenceCoverage,
  EvidenceStance,
  NewsContentAnalysisResponse,
  PilotAssessmentResponse,
  TextHighlight,
} from '../content-analysis.model';

interface HighlightSegment {
  text: string;
  highlight?: TextHighlight;
}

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

const VERDICT_LABELS: Record<ClaimVerdict, string> = {
  SUPPORTED: 'Confirmada',
  REFUTED: 'Desmentida / Contradita',
  DISPUTED: 'Divergente',
  UNVERIFIED: 'Sem evidência externa',
  OPINION_ONLY: 'Opinião',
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
  protected readonly linkCopied = signal(false);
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
  protected readonly atomicClaims = computed(() => this.result().atomicClaims ?? []);
  protected readonly highlights = computed(() => this.result().highlights ?? []);

  protected readonly showRebalancedHint = computed(() => {
    const rebalanced = this.result().rebalancedScore;
    if (rebalanced === null || rebalanced === undefined) {
      return false;
    }
    return Math.abs(rebalanced - this.result().score.value) >= 1.5;
  });

  /** Divide o texto submetido em segmentos normais e trechos destacados (XAI inline highlights). */
  protected readonly highlightedSegments = computed<HighlightSegment[]>(() => {
    const content = this.result().content;
    const spans = this.highlights();
    if (!content || spans.length === 0) {
      return [];
    }

    const sorted = [...spans].sort((a, b) => a.startIndex - b.startIndex);
    const segments: HighlightSegment[] = [];
    let cursor = 0;

    for (const h of sorted) {
      if (h.startIndex < cursor || h.endIndex > content.length) {
        continue;
      }
      if (h.startIndex > cursor) {
        segments.push({ text: content.slice(cursor, h.startIndex) });
      }
      segments.push({ text: content.slice(h.startIndex, h.endIndex), highlight: h });
      cursor = h.endIndex;
    }

    if (cursor < content.length) {
      segments.push({ text: content.slice(cursor) });
    }
    return segments;
  });

  protected stanceLabel(stance: EvidenceStance): string {
    return STANCE_LABELS[stance];
  }

  protected verdictLabel(verdict: ClaimVerdict): string {
    return VERDICT_LABELS[verdict];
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

  protected verdictBadgeClass(verdict: ClaimVerdict): string {
    switch (verdict) {
      case 'SUPPORTED':
        return 'bg-emerald-100 text-emerald-800 border-emerald-200';
      case 'REFUTED':
        return 'bg-red-100 text-red-800 border-red-200';
      case 'DISPUTED':
        return 'bg-orange-100 text-orange-800 border-orange-200';
      case 'OPINION_ONLY':
        return 'bg-purple-100 text-purple-800 border-purple-200';
      default:
        return 'bg-slate-100 text-slate-700 border-slate-200';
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

  /** Gera e baixa a Ficha de Checagem em Markdown (Aula 3 da sequencia didatica do artigo, Secao 4.3). */
  protected downloadFactCheckSheet(): void {
    const markdown = this.buildFactCheckMarkdown();
    const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `ficha-checagem-newstrust-${this.result().id.slice(0, 8)}.md`;
    link.click();
    URL.revokeObjectURL(url);
  }

  protected printFactCheckSheet(): void {
    window.print();
  }

  protected copyShareLink(): void {
    const shareUrl = `${window.location.origin}/analysis/result/${this.result().id}`;
    navigator.clipboard?.writeText(shareUrl).catch(() => undefined);
    this.linkCopied.set(true);
    setTimeout(() => this.linkCopied.set(false), 2500);
  }

  protected buildFactCheckMarkdown(): string {
    const r = this.result();
    const lines: string[] = [
      `# Ficha de Checagem — NewsTrust`,
      ``,
      `- **Título:** ${r.title}`,
      `- **Fonte informada:** ${r.sourceUrl ?? 'Não informada'}`,
      `- **Data da análise:** ${r.analyzedAt}`,
      `- **Score de credibilidade:** ${r.score.value.toFixed(1)}/100${r.uncertaintyMargin ? ` (± ${r.uncertaintyMargin.toFixed(1)} pts)` : ''} — **${this.riskLabel(r.score.riskLevel)}**`,
    ];

    if (r.rebalancedScore !== null && r.rebalancedScore !== undefined) {
      lines.push(`- **Score recalibrado (fatores observados):** ${r.rebalancedScore.toFixed(1)}/100`);
    }
    if (this.contentTypeLabel()) {
      lines.push(`- **Gênero editorial:** ${this.contentTypeLabel()}`);
    }

    lines.push(
      ``,
      `## Decomposição R/T/V/D`,
      `- Reputação da fonte (R): ${r.score.factors.sourceReputation.toFixed(1)}/100`,
      `- Consistência textual (T): ${r.score.factors.textualConsistency.toFixed(1)}/100`,
      `- Verificação cruzada (V): ${r.score.factors.crossVerification.toFixed(1)}/100`,
      `- Padrão de disseminação (D): ${r.score.factors.disseminationPattern.toFixed(1)}/100`,
    );

    if (r.anachronismWarning) {
      lines.push(``, `## Alerta Temporal`, r.anachronismWarning);
    }

    if (this.atomicClaims().length > 0) {
      lines.push(``, `## Alegações Atômicas Verificadas`);
      for (const c of this.atomicClaims()) {
        lines.push(`- **[${this.verdictLabel(c.verdict)}]** ${c.claim} — ${c.evidenceSummary}`);
      }
    }

    if (this.manipulationSignals().length > 0) {
      lines.push(``, `## Sinais de Manipulação / Inoculação`);
      for (const s of this.manipulationSignals()) {
        lines.push(`- ${s}`);
      }
    }

    if (this.externalEvidence().length > 0) {
      lines.push(``, `## Evidências Externas`);
      for (const e of this.externalEvidence()) {
        lines.push(`- [${this.stanceLabel(e.stance)}] [${e.title}](${e.url}) (${e.domain})`);
      }
    }

    if (this.lateralReadingSteps().length > 0) {
      lines.push(``, `## Guia de Leitura Lateral`);
      this.lateralReadingSteps().forEach((step, idx) => lines.push(`${idx + 1}. ${step}`));
    }

    const pilot = this.pilotAssessment();
    if (pilot) {
      lines.push(
        ``,
        `## Registro Educacional / Piloto`,
        `- Julgamento prévio do estudante: ${this.riskLabel(pilot.humanJudgment)}`,
        `- Convergência com o sistema: ${pilot.agreed ? 'Sim' : 'Não'}`,
      );
      if (pilot.contested) {
        lines.push(`- Contestação registrada: ${pilot.contestationReason}`);
      }
    }

    lines.push(
      ``,
      `---`,
      `*Ferramenta de apoio à alfabetização midiática: o NewsTrust não substitui o julgamento crítico nem a conferência em fontes independentes.*`,
    );
    return lines.join('\n');
  }
}
