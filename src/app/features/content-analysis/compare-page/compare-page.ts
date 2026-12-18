import { DecimalPipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { ApiError } from '../../../core/http/api-error.model';
import { ErrorBanner } from '../../../shared/ui/error-banner/error-banner';
import { LoadingSpinner } from '../../../shared/ui/loading-spinner/loading-spinner';
import { RiskBadge } from '../../../shared/ui/risk-badge/risk-badge';
import { Icon } from '../../../shared/ui/icon/icon';
import { ContentAnalysisApi } from '../content-analysis-api';
import { CompareNewsResponse } from '../content-analysis.model';

@Component({
  selector: 'app-compare-page',
  imports: [DecimalPipe, FormsModule, LoadingSpinner, ErrorBanner, RiskBadge, Icon],
  template: `
    <div class="space-y-6">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 class="flex items-center text-lg font-semibold text-slate-900 sm:text-xl">
            <app-icon name="activity" [size]="22" class="mr-2 text-brand" />
            Comparador Lado a Lado
          </h3>
          <p class="mt-0.5 text-xs text-slate-500 sm:text-sm">
            Compare duas versões da mesma pauta (ex.: corrente viral vs. reportagem original) nos fatores R, T, V e D.
          </p>
        </div>
        <button
          type="button"
          (click)="loadExample()"
          class="rounded-full border border-brand/30 bg-blue-50 px-3 py-1 text-xs font-semibold text-brand hover:bg-blue-100"
        >
          Carregar exemplo (Boato vs. Reportagem)
        </button>
      </div>

      <div class="grid gap-4 md:grid-cols-2">
        <div class="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
          <h4 class="text-sm font-semibold text-slate-800">Versão A</h4>
          <input
            type="text"
            [(ngModel)]="leftTitle"
            placeholder="Título da versão A"
            class="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:ring-2 focus:ring-brand/30 focus:outline-none"
          />
          <input
            type="url"
            [(ngModel)]="leftUrl"
            placeholder="URL da fonte A (opcional)"
            class="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs focus:ring-2 focus:ring-brand/30 focus:outline-none"
          />
          <textarea
            rows="5"
            [(ngModel)]="leftContent"
            placeholder="Conteúdo da versão A..."
            class="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:ring-2 focus:ring-brand/30 focus:outline-none"
          ></textarea>
        </div>

        <div class="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
          <h4 class="text-sm font-semibold text-slate-800">Versão B</h4>
          <input
            type="text"
            [(ngModel)]="rightTitle"
            placeholder="Título da versão B"
            class="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:ring-2 focus:ring-brand/30 focus:outline-none"
          />
          <input
            type="url"
            [(ngModel)]="rightUrl"
            placeholder="URL da fonte B (opcional)"
            class="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs focus:ring-2 focus:ring-brand/30 focus:outline-none"
          />
          <textarea
            rows="5"
            [(ngModel)]="rightContent"
            placeholder="Conteúdo da versão B..."
            class="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:ring-2 focus:ring-brand/30 focus:outline-none"
          ></textarea>
        </div>
      </div>

      <button
        type="button"
        (click)="compare()"
        [disabled]="submitting()"
        class="flex w-full items-center justify-center rounded-lg bg-gradient-to-r from-brand to-brand-dark px-5 py-3.5 text-sm font-semibold text-white shadow-md transition hover:from-brand-dark hover:to-brand-dark disabled:opacity-60 sm:text-base"
      >
        <app-icon name="activity" [size]="20" class="mr-2" />
        Comparar Versões A e B
      </button>

      @if (submitting()) {
        <app-loading-spinner label="Comparando as duas versões em paralelo…" />
      }
      @if (errorMessage(); as msg) {
        <app-error-banner [message]="msg" (retry)="compare()" />
      }

      @if (result(); as cmp) {
        <div class="space-y-4 rounded-xl border border-slate-200 bg-white p-4 shadow-md sm:p-5">
          <p class="rounded-lg bg-blue-50 px-3 py-2.5 text-sm font-medium text-slate-800">{{ cmp.summary }}</p>

          <div class="grid gap-4 sm:grid-cols-2">
            <div class="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <div class="flex items-center justify-between gap-2">
                <span class="text-xs font-semibold uppercase text-slate-500">Versão A</span>
                <app-risk-badge [riskLevel]="cmp.left.score.riskLevel" />
              </div>
              <p class="mt-2 text-2xl font-bold tabular-nums text-slate-900">
                {{ cmp.left.score.value | number: '1.0-1' }}/100
              </p>
              <p class="mt-1 text-xs text-slate-600">
                R: {{ cmp.left.score.factors.sourceReputation | number: '1.0-0' }} ·
                T: {{ cmp.left.score.factors.textualConsistency | number: '1.0-0' }} ·
                V: {{ cmp.left.score.factors.crossVerification | number: '1.0-0' }} ·
                D: {{ cmp.left.score.factors.disseminationPattern | number: '1.0-0' }}
              </p>
              <p class="mt-2 text-xs text-slate-500">
                Sinais de manipulação: {{ cmp.left.manipulationSignals?.length ?? 0 }}
              </p>
            </div>

            <div class="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <div class="flex items-center justify-between gap-2">
                <span class="text-xs font-semibold uppercase text-slate-500">Versão B</span>
                <app-risk-badge [riskLevel]="cmp.right.score.riskLevel" />
              </div>
              <p class="mt-2 text-2xl font-bold tabular-nums text-slate-900">
                {{ cmp.right.score.value | number: '1.0-1' }}/100
              </p>
              <p class="mt-1 text-xs text-slate-600">
                R: {{ cmp.right.score.factors.sourceReputation | number: '1.0-0' }} ·
                T: {{ cmp.right.score.factors.textualConsistency | number: '1.0-0' }} ·
                V: {{ cmp.right.score.factors.crossVerification | number: '1.0-0' }} ·
                D: {{ cmp.right.score.factors.disseminationPattern | number: '1.0-0' }}
              </p>
              <p class="mt-2 text-xs text-slate-500">
                Sinais de manipulação: {{ cmp.right.manipulationSignals?.length ?? 0 }}
              </p>
            </div>
          </div>

          <div class="grid grid-cols-2 gap-2 text-center text-xs sm:grid-cols-5">
            <div class="rounded-lg bg-slate-100 p-2">
              <span class="block text-slate-500">Δ Score</span>
              <strong class="tabular-nums">{{ formatDelta(cmp.scoreDelta) }}</strong>
            </div>
            <div class="rounded-lg bg-slate-100 p-2">
              <span class="block text-slate-500">Δ Fonte (R)</span>
              <strong class="tabular-nums">{{ formatDelta(cmp.reputationDelta) }}</strong>
            </div>
            <div class="rounded-lg bg-slate-100 p-2">
              <span class="block text-slate-500">Δ Texto (T)</span>
              <strong class="tabular-nums">{{ formatDelta(cmp.textDelta) }}</strong>
            </div>
            <div class="rounded-lg bg-slate-100 p-2">
              <span class="block text-slate-500">Δ Cruzada (V)</span>
              <strong class="tabular-nums">{{ formatDelta(cmp.verificationDelta) }}</strong>
            </div>
            <div class="rounded-lg bg-slate-100 p-2">
              <span class="block text-slate-500">Δ Dissem. (D)</span>
              <strong class="tabular-nums">{{ formatDelta(cmp.disseminationDelta) }}</strong>
            </div>
          </div>
        </div>
      }
    </div>
  `,
})
export class ComparePage {
  private readonly api = inject(ContentAnalysisApi);

  protected leftTitle = '';
  protected leftUrl = '';
  protected leftContent = '';

  protected rightTitle = '';
  protected rightUrl = '';
  protected rightContent = '';

  protected readonly submitting = signal(false);
  protected readonly result = signal<CompareNewsResponse | null>(null);
  protected readonly errorMessage = signal<string | null>(null);

  protected loadExample(): void {
    this.leftTitle = 'URGENTE!!! BANCO CENTRAL VAI TAXAR TODO PIX A PARTIR DE AMANHÃ!!!';
    this.leftUrl = 'https://alerta-pix-urgente.xyz/taxa';
    this.leftContent =
      'Vazou no WhatsApp! A mídia esconde a verdade que ninguém conta. Compartilhe antes que apaguem e repasse para todos os seus contatos!';

    this.rightTitle = 'Receita Federal desmente cobrança de imposto sobre transferências via Pix';
    this.rightUrl = 'https://agenciabrasil.ebc.com.br/economia/noticia/pix-sem-imposto';
    this.rightContent =
      'Segundo nota oficial divulgada pela Receita Federal e pelo Banco Central, não existe cobrança de imposto sobre operações realizadas via Pix. A instituição reforçou que mensagens sobre taxação são falsas.';
  }

  protected compare(): void {
    if (!this.leftTitle.trim() || !this.leftContent.trim() || !this.rightTitle.trim() || !this.rightContent.trim()) {
      this.errorMessage.set('Preencha título e conteúdo nas duas versões (A e B) para comparar.');
      return;
    }

    this.submitting.set(true);
    this.errorMessage.set(null);
    this.result.set(null);

    this.api
      .compareNews({
        left: {
          title: this.leftTitle.trim(),
          content: this.leftContent.trim(),
          sourceUrl: this.leftUrl.trim() || null,
        },
        right: {
          title: this.rightTitle.trim(),
          content: this.rightContent.trim(),
          sourceUrl: this.rightUrl.trim() || null,
        },
      })
      .subscribe({
        next: (res) => {
          this.result.set(res);
          this.submitting.set(false);
        },
        error: (err: ApiError) => {
          this.errorMessage.set(err.userMessage);
          this.submitting.set(false);
        },
      });
  }

  protected formatDelta(v: number): string {
    return `${v >= 0 ? '+' : ''}${v.toFixed(1)}`;
  }
}
