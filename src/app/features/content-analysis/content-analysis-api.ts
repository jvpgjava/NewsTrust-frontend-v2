import { HttpClient, HttpParams } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  ArticleUrlAnalysisRequest,
  NewsContentAnalysisRequest,
  NewsContentAnalysisResponse,
  PilotAssessmentRequest,
  PilotAssessmentResponse,
  PilotMetricsResponse,
} from './content-analysis.model';

@Service()
export class ContentAnalysisApi {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiBaseUrl}/analysis/content`;
  private readonly analysisBaseUrl = `${environment.apiBaseUrl}/analysis`;
  private readonly pilotBaseUrl = `${environment.apiBaseUrl}/pilot`;

  analyze(request: NewsContentAnalysisRequest): Observable<NewsContentAnalysisResponse> {
    return this.http.post<NewsContentAnalysisResponse>(this.baseUrl, request);
  }

  analyzeUrl(request: ArticleUrlAnalysisRequest): Observable<NewsContentAnalysisResponse> {
    return this.http.post<NewsContentAnalysisResponse>(`${this.analysisBaseUrl}/url`, request);
  }

  analyzeImage(
    file: File,
    sourceUrl?: string | null,
    scoringProfile?: string | null,
  ): Observable<NewsContentAnalysisResponse> {
    const formData = new FormData();
    formData.append('file', file);
    let params = new HttpParams();
    if (sourceUrl && sourceUrl.trim()) {
      params = params.set('sourceUrl', sourceUrl.trim());
    }
    if (scoringProfile && scoringProfile.trim()) {
      params = params.set('scoringProfile', scoringProfile.trim());
    }
    return this.http.post<NewsContentAnalysisResponse>(`${this.analysisBaseUrl}/image`, formData, { params });
  }

  recordPilotJudgment(request: PilotAssessmentRequest): Observable<PilotAssessmentResponse> {
    return this.http.post<PilotAssessmentResponse>(`${this.pilotBaseUrl}/assessments`, request);
  }

  contestPilotAssessment(assessmentId: string, contestationReason: string): Observable<PilotAssessmentResponse> {
    return this.http.patch<PilotAssessmentResponse>(
      `${this.pilotBaseUrl}/assessments/${assessmentId}/contest`,
      { contestationReason },
    );
  }

  getPilotMetrics(sessionCode?: string | null): Observable<PilotMetricsResponse> {
    let params = new HttpParams();
    if (sessionCode && sessionCode.trim()) {
      params = params.set('sessionCode', sessionCode.trim());
    }
    return this.http.get<PilotMetricsResponse>(`${this.pilotBaseUrl}/metrics`, { params });
  }

  pilotCsvExportUrl(sessionCode?: string | null): string {
    const base = `${this.pilotBaseUrl}/export.csv`;
    return sessionCode && sessionCode.trim()
      ? `${base}?sessionCode=${encodeURIComponent(sessionCode.trim())}`
      : base;
  }
}
