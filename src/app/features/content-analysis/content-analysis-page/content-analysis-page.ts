import { DecimalPipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { AbstractControl, FormBuilder, FormsModule, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';

import { ApiError } from '../../../core/http/api-error.model';
import { RiskLevel } from '../../../shared/models/credibility.model';
import { ErrorBanner } from '../../../shared/ui/error-banner/error-banner';
import { LoadingSpinner } from '../../../shared/ui/loading-spinner/loading-spinner';
import { Icon } from '../../../shared/ui/icon/icon';
import { ContentAnalysisApi } from '../content-analysis-api';
import {
  NewsContentAnalysisResponse,
  PilotAssessmentResponse,
  PilotMetricsResponse,
} from '../content-analysis.model';
import { ContentAnalysisResult } from '../content-analysis-result/content-analysis-result';

export type InputMode = 'text' | 'url' | 'image';

function optionalHttpUrlValidator(control: AbstractControl): ValidationErrors | null {
  const raw = (control.value as string | null | undefined)?.trim();
  if (!raw) {
    return null;
  }
  try {
    const url = new URL(raw);
    return url.protocol === 'http:' || url.protocol === 'https:' ? null : { invalidUrl: true };
  } catch {
    return { invalidUrl: true };
  }
}

@Component({
  selector: 'app-content-analysis-page',
  imports: [DecimalPipe, FormsModule, ReactiveFormsModule, LoadingSpinner, ErrorBanner, ContentAnalysisResult, Icon],
  templateUrl: './content-analysis-page.html',
  styleUrl: './content-analysis-page.css',
})
export class ContentAnalysisPage {
  private readonly api = inject(ContentAnalysisApi);
  private readonly formBuilder = inject(FormBuilder);

  protected readonly inputMode = signal<InputMode>('text');
  protected readonly selectedProfile = signal<string>('default');

  protected readonly form = this.formBuilder.nonNullable.group({
    title: ['', [Validators.required]],
    content: ['', [Validators.required, Validators.minLength(20)]],
    sourceUrl: ['', [optionalHttpUrlValidator]],
  });

  protected readonly urlForm = this.formBuilder.nonNullable.group({
    articleUrl: ['', [Validators.required, optionalHttpUrlValidator]],
  });

  protected readonly selectedFile = signal<File | null>(null);
  protected readonly imageSourceUrl = signal('');

  // Modo Educacional / Estudo Piloto (julgamento previo antes de revelar o score)
  protected readonly pilotMode = signal(false);
  protected readonly pilotSessionCode = signal('turma-2026');
  protected readonly pilotHumanJudgment = signal<RiskLevel | null>(null);
  protected readonly pilotHumanJustification = signal('');
  protected readonly pilotAssessment = signal<PilotAssessmentResponse | null>(null);
  protected readonly pilotMetrics = signal<PilotMetricsResponse | null>(null);
  protected readonly contestSubmitting = signal(false);

  protected readonly submitting = signal(false);
  protected readonly result = signal<NewsContentAnalysisResponse | null>(null);
  protected readonly errorMessage = signal<string | null>(null);

  protected setMode(mode: InputMode): void {
    this.inputMode.set(mode);
    this.errorMessage.set(null);
  }

  protected onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0] ?? null;
    this.selectedFile.set(file);
    this.errorMessage.set(null);
  }

  protected submit(): void {
    if (this.pilotMode() && !this.pilotHumanJudgment()) {
      this.errorMessage.set(
        'No Modo Educacional, registre primeiro o seu julgamento inicial antes de revelar o score do sistema.',
      );
      return;
    }

    const mode = this.inputMode();
    const profile = this.selectedProfile() === 'default' ? null : this.selectedProfile();
    const humanSubmittedAt = new Date().toISOString();

    if (mode === 'text') {
      if (this.form.invalid) {
        this.form.markAllAsTouched();
        return;
      }
      const { title, content, sourceUrl } = this.form.getRawValue();
      const trimmedUrl = sourceUrl.trim();
      const payload: { title: string; content: string; sourceUrl?: string; scoringProfile?: string } = {
        title,
        content,
      };
      if (trimmedUrl) {
        payload.sourceUrl = trimmedUrl;
      }
      if (profile) {
        payload.scoringProfile = profile;
      }
      this.runAnalysis(this.api.analyze(payload), humanSubmittedAt);
      return;
    }

    if (mode === 'url') {
      if (this.urlForm.invalid) {
        this.urlForm.markAllAsTouched();
        return;
      }
      const url = this.urlForm.controls.articleUrl.getRawValue().trim();
      this.runAnalysis(
        this.api.analyzeUrl(profile ? { url, scoringProfile: profile } : { url }),
        humanSubmittedAt,
      );
      return;
    }

    const file = this.selectedFile();
    if (!file) {
      this.errorMessage.set('Selecione uma imagem PNG, JPEG ou WEBP (até 5 MB) para análise.');
      return;
    }
    this.runAnalysis(
      this.api.analyzeImage(file, this.imageSourceUrl(), profile),
      humanSubmittedAt,
    );
  }

  private runAnalysis(
    observable: ReturnType<ContentAnalysisApi['analyze']>,
    humanSubmittedAt: string,
  ): void {
    this.submitting.set(true);
    this.errorMessage.set(null);
    this.result.set(null);
    this.pilotAssessment.set(null);

    observable.subscribe({
      next: (response) => {
        if (this.pilotMode() && this.pilotHumanJudgment()) {
          this.api
            .recordPilotJudgment({
              newsAnalysisId: response.id,
              sessionCode: this.pilotSessionCode().trim() || 'geral',
              humanJudgment: this.pilotHumanJudgment()!,
              humanJustification: this.pilotHumanJustification().trim(),
              humanSubmittedAt,
            })
            .subscribe({
              next: (pilot) => {
                this.pilotAssessment.set(pilot);
                this.result.set(response);
                this.submitting.set(false);
              },
              error: () => {
                this.result.set(response);
                this.submitting.set(false);
              },
            });
        } else {
          this.result.set(response);
          this.submitting.set(false);
        }
      },
      error: (error: ApiError) => {
        this.errorMessage.set(error.userMessage);
        this.submitting.set(false);
      },
    });
  }

  protected handleContest(reason: string): void {
    const current = this.pilotAssessment();
    if (!current) {
      return;
    }
    this.contestSubmitting.set(true);
    this.api.contestPilotAssessment(current.id, reason).subscribe({
      next: (updated) => {
        this.pilotAssessment.set(updated);
        this.contestSubmitting.set(false);
      },
      error: (error: ApiError) => {
        this.errorMessage.set(error.userMessage);
        this.contestSubmitting.set(false);
      },
    });
  }

  protected loadPilotMetrics(): void {
    this.api.getPilotMetrics(this.pilotSessionCode()).subscribe({
      next: (metrics) => this.pilotMetrics.set(metrics),
      error: (error: ApiError) => this.errorMessage.set(error.userMessage),
    });
  }

  protected pilotCsvUrl(): string {
    return this.api.pilotCsvExportUrl(this.pilotSessionCode());
  }

  protected clear(): void {
    this.form.reset({ title: '', content: '', sourceUrl: '' });
    this.urlForm.reset({ articleUrl: '' });
    this.selectedFile.set(null);
    this.imageSourceUrl.set('');
    this.pilotHumanJudgment.set(null);
    this.pilotHumanJustification.set('');
    this.pilotAssessment.set(null);
    this.result.set(null);
    this.errorMessage.set(null);
  }
}
