import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';

import { ApiError } from '../../../core/http/api-error.model';
import { ErrorBanner } from '../../../shared/ui/error-banner/error-banner';
import { LoadingSpinner } from '../../../shared/ui/loading-spinner/loading-spinner';
import { ContentAnalysisApi } from '../content-analysis-api';
import { NewsContentAnalysisResponse } from '../content-analysis.model';
import { ContentAnalysisResult } from '../content-analysis-result/content-analysis-result';

@Component({
  selector: 'app-analysis-detail-page',
  imports: [RouterLink, LoadingSpinner, ErrorBanner, ContentAnalysisResult],
  template: `
    <div class="space-y-4">
      <div class="flex items-center justify-between">
        <a routerLink="/analysis/content" class="text-sm font-medium text-brand hover:underline">
          ← Nova análise
        </a>
        <a routerLink="/dashboard" class="text-sm font-medium text-slate-500 hover:text-slate-800">
          Voltar ao Dashboard
        </a>
      </div>

      @if (loading()) {
        <app-loading-spinner label="Carregando análise salva…" />
      }
      @if (errorMessage(); as msg) {
        <app-error-banner [message]="msg" (retry)="load()" />
      }
      @if (analysis(); as item) {
        <app-content-analysis-result [result]="item" />
      }
    </div>
  `,
})
export class AnalysisDetailPage {
  private readonly route = inject(ActivatedRoute);
  private readonly api = inject(ContentAnalysisApi);

  protected readonly loading = signal(true);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly analysis = signal<NewsContentAnalysisResponse | null>(null);

  constructor() {
    this.load();
  }

  protected load(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) {
      this.errorMessage.set('Identificador de análise inválido.');
      this.loading.set(false);
      return;
    }
    this.loading.set(true);
    this.errorMessage.set(null);
    this.api.getById(id).subscribe({
      next: (res) => {
        this.analysis.set(res);
        this.loading.set(false);
      },
      error: (err: ApiError) => {
        this.errorMessage.set(err.userMessage ?? 'Análise não encontrada.');
        this.loading.set(false);
      },
    });
  }
}
