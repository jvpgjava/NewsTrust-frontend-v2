import { DecimalPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { ApiError } from '../../../core/http/api-error.model';
import { ErrorBanner } from '../../../shared/ui/error-banner/error-banner';
import { LoadingSpinner } from '../../../shared/ui/loading-spinner/loading-spinner';
import { RiskBadge } from '../../../shared/ui/risk-badge/risk-badge';
import { Icon } from '../../../shared/ui/icon/icon';
import { ContentAnalysisApi } from '../content-analysis-api';
import { BatchEvaluationResponse, BatchItemRequest } from '../content-analysis.model';

interface RubricDimension {
  key: string;
  title: string;
  description: string;
  score: number;
}

@Component({
  selector: 'app-classroom-page',
  imports: [DecimalPipe, FormsModule, LoadingSpinner, ErrorBanner, RiskBadge, Icon],
  template: `
    <div class="space-y-8">
      <!-- Secao 1: Avaliacao em Lote (Benchmark de Pesquisa / Sala de Aula) -->
      <section class="space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 class="flex items-center text-lg font-semibold text-slate-900 sm:text-xl">
              <app-icon name="database" [size]="20" class="mr-2 text-brand" />
              Avaliação em Lote (Professor / Pesquisador)
            </h3>
            <p class="mt-0.5 text-xs text-slate-500 sm:text-sm">
              Submeta até 25 itens em JSON (com ou sem rótulo esperado) para gerar Matriz de Confusão, Acurácia,
              Precisão, Recall e F1-score automaticamente.
            </p>
          </div>
          <button
            type="button"
            (click)="loadSampleBatch()"
            class="rounded-full border border-brand/30 bg-blue-50 px-3 py-1 text-xs font-semibold text-brand hover:bg-blue-100"
          >
            Carregar lote de exemplo (4 itens)
          </button>
        </div>

        <textarea
          rows="7"
          [(ngModel)]="batchJson"
          placeholder='[{"item":{"title":"...","content":"...","sourceUrl":"..."},"expectedReliable":true}]'
          class="w-full rounded-lg border border-slate-300 bg-slate-50 p-3 font-mono text-xs focus:bg-white focus:ring-2 focus:ring-brand/30 focus:outline-none"
        ></textarea>

        <button
          type="button"
          (click)="runBatch()"
          [disabled]="submitting()"
          class="flex w-full items-center justify-center rounded-lg bg-gradient-to-r from-brand to-brand-dark px-5 py-3 text-sm font-semibold text-white shadow-md hover:from-brand-dark hover:to-brand-dark disabled:opacity-60"
        >
          <app-icon name="zap" [size]="18" class="mr-2" />
          Executar Avaliação em Lote
        </button>

        @if (submitting()) {
          <app-loading-spinner label="Processando lote de notícias e calculando métricas…" />
        }
        @if (errorMessage(); as msg) {
          <app-error-banner [message]="msg" (retry)="runBatch()" />
        }

        @if (batchReport(); as rep) {
          <div class="space-y-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            @if (rep.labeledCount > 0) {
              <div class="grid grid-cols-2 gap-3 text-center sm:grid-cols-4">
                <div class="rounded-lg bg-emerald-50 p-3">
                  <span class="block text-xs text-emerald-700">Acurácia Global</span>
                  <strong class="text-xl text-emerald-900">{{ (rep.accuracy ?? 0) * 100 | number: '1.1-1' }}%</strong>
                </div>
                <div class="rounded-lg bg-blue-50 p-3">
                  <span class="block text-xs text-blue-700">F1 Macro</span>
                  <strong class="text-xl text-blue-900">{{ (rep.macroF1 ?? 0) * 100 | number: '1.1-1' }}%</strong>
                </div>
                <div class="rounded-lg bg-slate-100 p-3">
                  <span class="block text-xs text-slate-600">F1 Falsa</span>
                  <strong class="text-xl text-slate-900">{{ (rep.f1False ?? 0) * 100 | number: '1.1-1' }}%</strong>
                </div>
                <div class="rounded-lg bg-slate-100 p-3">
                  <span class="block text-xs text-slate-600">F1 Confiável</span>
                  <strong class="text-xl text-slate-900">{{ (rep.f1Reliable ?? 0) * 100 | number: '1.1-1' }}%</strong>
                </div>
              </div>

              <p class="text-xs text-slate-600">
                Matriz de confusão (itens rotulados: {{ rep.labeledCount }}): Falsa correta={{ rep.tpFalse }}, Falsa
                como Confiável={{ rep.fnFalse }}, Confiável correta={{ rep.tpReliable }}, Confiável como Falsa={{ rep.fnReliable }}.
              </p>
            }

            <ul class="space-y-2">
              @for (row of rep.items; track row.analysis.id) {
                <li class="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs">
                  <span class="min-w-0 flex-1 truncate font-medium text-slate-800">{{ row.analysis.title }}</span>
                  <span class="tabular-nums font-semibold text-slate-700">
                    {{ row.analysis.score.value | number: '1.0-1' }}/100
                  </span>
                  <app-risk-badge [riskLevel]="row.analysis.score.riskLevel" />
                  @if (row.matchedExpected !== null) {
                    <span
                      class="rounded-full px-2 py-0.5 font-semibold"
                      [class]="row.matchedExpected ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'"
                    >
                      {{ row.matchedExpected ? 'Acerto' : 'Divergiu' }}
                    </span>
                  }
                </li>
              }
            </ul>
          </div>
        }
      </section>

      <!-- Secao 2: Rubrica Didatica de 5 Dimensoes (Secao 4.3 do artigo — 0 a 10 pontos) -->
      <section class="space-y-4 border-t border-slate-200 pt-6">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 class="flex items-center text-lg font-semibold text-slate-900">
              <app-icon name="award" [size]="20" class="mr-2 text-indigo-600" />
              Rubrica de Avaliação da Aprendizagem (Seção 4.3 do Artigo)
            </h3>
            <p class="mt-0.5 text-xs text-slate-500 sm:text-sm">
              Instrumento docente em 5 dimensões (0 a 2 pontos cada = 0 a 10) para avaliar a ficha de checagem do estudante.
            </p>
          </div>
          <div class="flex items-center gap-2">
            <span class="rounded-full bg-indigo-100 px-3 py-1 text-sm font-bold text-indigo-900 tabular-nums">
              Total: {{ rubricTotal() }}/10
            </span>
            <button
              type="button"
              (click)="exportRubricMarkdown()"
              class="rounded-lg border border-indigo-300 bg-white px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-50"
            >
              Exportar Rubrica (.md)
            </button>
          </div>
        </div>

        <input
          type="text"
          [(ngModel)]="studentLabel"
          placeholder="Identificação anônima do estudante ou dupla (ex.: Dupla 04 - Turma 2A)"
          class="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:ring-2 focus:ring-indigo-300 focus:outline-none sm:text-sm"
        />

        <div class="space-y-3">
          @for (dim of rubricDimensions(); track dim.key; let i = $index) {
            <div class="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
              <div class="min-w-0 flex-1">
                <p class="text-sm font-semibold text-slate-900">{{ i + 1 }}. {{ dim.title }}</p>
                <p class="text-xs text-slate-500">{{ dim.description }}</p>
              </div>
              <div class="flex gap-1.5">
                @for (pts of [0, 1, 2]; track pts) {
                  <button
                    type="button"
                    (click)="setRubricScore(dim.key, pts)"
                    class="h-8 w-8 rounded-lg border text-xs font-bold transition"
                    [class]="dim.score === pts ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-slate-300 bg-white text-slate-700 hover:bg-indigo-50'"
                  >
                    {{ pts }}
                  </button>
                }
              </div>
            </div>
          }
        </div>
      </section>
    </div>
  `,
})
export class ClassroomPage {
  private readonly api = inject(ContentAnalysisApi);

  protected batchJson = '';
  protected studentLabel = '';
  protected readonly submitting = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly batchReport = signal<BatchEvaluationResponse | null>(null);

  protected readonly rubricDimensions = signal<RubricDimension[]>([
    {
      key: 'authorship',
      title: 'Identificação de autoria e contexto',
      description: 'Identificou quem publicou, data, propósito e contexto da circulação.',
      score: 0,
    },
    {
      key: 'sources',
      title: 'Seleção de fontes independentes (leitura lateral)',
      description: 'Consultou veículos ou agências independentes fora da página original.',
      score: 0,
    },
    {
      key: 'evidence',
      title: 'Qualidade das evidências',
      description: 'Baseou-se em dados primários, documentos oficiais ou checagens verificáveis.',
      score: 0,
    },
    {
      key: 'manipulation',
      title: 'Identificação de técnicas de manipulação',
      description: 'Reconheceu linguagem emocional, falsa urgência, conspirações ou sátira.',
      score: 0,
    },
    {
      key: 'uncertainty',
      title: 'Justificativa com reconhecimento de incerteza',
      description: 'Fundamentou a conclusão distinguindo fato de opinião e reconhecendo limites.',
      score: 0,
    },
  ]);

  protected readonly rubricTotal = computed(() =>
    this.rubricDimensions().reduce((sum, d) => sum + d.score, 0),
  );

  protected setRubricScore(key: string, score: number): void {
    this.rubricDimensions.update((dims) =>
      dims.map((d) => (d.key === key ? { ...d, score } : d)),
    );
  }

  protected loadSampleBatch(): void {
    const sample: BatchItemRequest[] = [
      {
        item: {
          title: 'IBGE aponta desaceleração do IPCA para 0,38% em maio',
          content: 'Segundo o IBGE, o índice oficial de inflação desacelerou em maio com queda nos alimentos.',
          sourceUrl: 'https://g1.globo.com/economia/ipca',
        },
        expectedReliable: true,
      },
      {
        item: {
          title: 'URGENTE!!! CHÁ MILAGROSO CURA DIABETES EM 24 HORAS!!!',
          content: 'Você não vai acreditar! A mídia esconde a verdade que ninguém conta. Compartilhe antes que apaguem!',
          sourceUrl: 'https://saude-oculta-urgente.xyz/cha',
        },
        expectedReliable: false,
      },
      {
        item: {
          title: 'ANVISA aprova novo protocolo de vacinação no SUS',
          content: 'De acordo com nota oficial da ANVISA, o novo protocolo entra em vigor em julho de 2026.',
          sourceUrl: 'https://agenciabrasil.ebc.com.br/saude/anvisa',
        },
        expectedReliable: true,
      },
      {
        item: {
          title: 'Prefeitura decreta que segunda-feira vira domingo oficial',
          content: 'Em texto de sátira e humor político, moradores comemoram fim dos despertadores.',
          sourceUrl: 'https://sensacionalista.com.br/segunda-domingo',
        },
        expectedReliable: false,
      },
    ];
    this.batchJson = JSON.stringify(sample, null, 2);
  }

  protected runBatch(): void {
    let parsed: BatchItemRequest[];
    try {
      parsed = JSON.parse(this.batchJson) as BatchItemRequest[];
      if (!Array.isArray(parsed) || parsed.length === 0) {
        throw new Error();
      }
    } catch {
      this.errorMessage.set('JSON inválido. Clique em "Carregar lote de exemplo" para ver o formato esperado.');
      return;
    }

    this.submitting.set(true);
    this.errorMessage.set(null);
    this.batchReport.set(null);

    this.api.evaluateBatch(parsed).subscribe({
      next: (res) => {
        this.batchReport.set(res);
        this.submitting.set(false);
      },
      error: (err: ApiError) => {
        this.errorMessage.set(err.userMessage);
        this.submitting.set(false);
      },
    });
  }

  protected exportRubricMarkdown(): void {
    const lines = [
      `# Rubrica de Alfabetização Midiática — NewsTrust`,
      ``,
      `- **Estudante / Dupla:** ${this.studentLabel.trim() || 'Não informado'}`,
      `- **Pontuação total:** ${this.rubricTotal()}/10`,
      ``,
      `## Dimensões Avaliadas (0 a 2 pontos cada)`,
      ...this.rubricDimensions().map((d, idx) => `- ${idx + 1}. **${d.title}:** ${d.score}/2 — ${d.description}`),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'rubrica-newstrust.md';
    a.click();
    URL.revokeObjectURL(url);
  }
}
