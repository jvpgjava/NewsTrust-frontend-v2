import { HttpClient, HttpParams } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { RiskLevel } from '../../shared/models/credibility.model';
import {
  ArticleUrlAnalysisRequest,
  BatchEvaluationResponse,
  BatchItemRequest,
  CompareNewsRequest,
  CompareNewsResponse,
  FeedSyncResponse,
  NewsContentAnalysisRequest,
  NewsContentAnalysisResponse,
  ObservabilityResponse,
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
  private readonly feedsBaseUrl = `${environment.apiBaseUrl}/feeds`;

  analyze(request: NewsContentAnalysisRequest): Observable<NewsContentAnalysisResponse> {
    return this.http.post<NewsContentAnalysisResponse>(this.baseUrl, request);
  }

  getById(id: string): Observable<NewsContentAnalysisResponse> {
    return this.http.get<NewsContentAnalysisResponse>(`${this.baseUrl}/${id}`);
  }

  listHistory(query?: string, riskLevel?: RiskLevel | null, limit = 20): Observable<NewsContentAnalysisResponse[]> {
    let params = new HttpParams().set('limit', String(limit));
    if (query && query.trim()) {
      params = params.set('query', query.trim());
    }
    if (riskLevel) {
      params = params.set('riskLevel', riskLevel);
    }
    return this.http.get<NewsContentAnalysisResponse[]>(this.baseUrl, { params });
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
    return this.http.post<NewsContentAnalysisResponse>(`${this.analysisBaseUrl}/image`, formData, {
      params: this.optionalSourceParams(sourceUrl, scoringProfile),
    });
  }

  analyzeAudio(
    file: File,
    sourceUrl?: string | null,
    scoringProfile?: string | null,
  ): Observable<NewsContentAnalysisResponse> {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.post<NewsContentAnalysisResponse>(`${this.analysisBaseUrl}/audio`, formData, {
      params: this.optionalSourceParams(sourceUrl, scoringProfile),
    });
  }

  compareNews(request: CompareNewsRequest): Observable<CompareNewsResponse> {
    return this.http.post<CompareNewsResponse>(`${this.analysisBaseUrl}/compare`, request);
  }

  evaluateBatch(items: BatchItemRequest[]): Observable<BatchEvaluationResponse> {
    return this.http.post<BatchEvaluationResponse>(`${this.analysisBaseUrl}/batch`, { items });
  }

  syncTrustedFeeds(maxPerFeed = 5): Observable<FeedSyncResponse> {
    const params = new HttpParams().set('maxPerFeed', String(maxPerFeed));
    return this.http.post<FeedSyncResponse>(`${this.feedsBaseUrl}/sync`, null, { params });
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

  getObservability(): Observable<ObservabilityResponse> {
    return this.http.get<ObservabilityResponse>(`${environment.apiBaseUrl}/metrics/observability`);
  }

  private optionalSourceParams(sourceUrl?: string | null, scoringProfile?: string | null): HttpParams {
    let params = new HttpParams();
    if (sourceUrl && sourceUrl.trim()) {
      params = params.set('sourceUrl', sourceUrl.trim());
    }
    if (scoringProfile && scoringProfile.trim()) {
      params = params.set('scoringProfile', scoringProfile.trim());
    }
    return params;
  }
}
