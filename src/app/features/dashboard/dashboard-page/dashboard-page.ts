import { DecimalPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { LoadingSpinner } from '../../../shared/ui/loading-spinner/loading-spinner';
import { ErrorBanner } from '../../../shared/ui/error-banner/error-banner';
import { Icon } from '../../../shared/ui/icon/icon';
import { I18nService } from '../../../core/i18n/i18n.service';
import { GraphData, GraphNode } from '../../../shared/models/graph.model';
import { ContentAnalysisApi } from '../../content-analysis/content-analysis-api';
import {
  FeedSyncResponse,
  ObservabilityResponse,
  PilotMetricsResponse,
} from '../../content-analysis/content-analysis.model';
import { TrustGraphApi } from '../../trust-graph/trust-graph-api';

interface RiskSlice {
  label: string;
  count: number;
  percentage: number;
  colorVar: string;
}

@Component({
  selector: 'app-dashboard-page',
  imports: [DecimalPipe, FormsModule, LoadingSpinner, ErrorBanner, Icon],
  templateUrl: './dashboard-page.html',
  styleUrl: './dashboard-page.css',
})
export class DashboardPage {
  private readonly api = inject(TrustGraphApi);
  private readonly analysisApi = inject(ContentAnalysisApi);
  protected readonly i18n = inject(I18nService);

  protected readonly loading = signal(true);
  protected readonly errorMessage = signal<string | null>(null);

  protected readonly sourcesGraph = signal<GraphData | null>(null);
  protected readonly newsGraph = signal<GraphData | null>(null);
  protected readonly searchQuery = signal('');

  protected readonly syncingFeeds = signal(false);
  protected readonly feedSyncResult = signal<FeedSyncResponse | null>(null);
  protected readonly pilotMetrics = signal<PilotMetricsResponse | null>(null);
  protected readonly observability = signal<ObservabilityResponse | null>(null);

  protected readonly sourcesCount = computed(() => this.sourcesGraph()?.nodes.length ?? 0);
  protected readonly connectionsCount = computed(() => this.sourcesGraph()?.edges.length ?? 0);
  protected readonly newsCount = computed(() => this.newsGraph()?.nodes.length ?? 0);
  protected readonly highRiskNewsCount = computed(
    () => this.newsGraph()?.nodes.filter((node) => node.riskLevel === 'HIGH_RISK').length ?? 0,
  );

  protected readonly averageNewsCredibility = computed(() => this.average(this.newsGraph()?.nodes ?? []));

  protected readonly riskDistribution = computed<RiskSlice[]>(() => {
    const nodes = this.newsGraph()?.nodes ?? [];
    const total = nodes.length;
    const low = nodes.filter((n) => n.riskLevel === 'LOW_RISK').length;
    const attention = nodes.filter((n) => n.riskLevel === 'ATTENTION').length;
    const high = nodes.filter((n) => n.riskLevel === 'HIGH_RISK').length;

    const pct = (value: number) => (total === 0 ? 0 : Math.round((value / total) * 100));

    return [
      { label: 'Baixo risco', count: low, percentage: pct(low), colorVar: 'var(--color-risk-low)' },
      { label: 'Atenção', count: attention, percentage: pct(attention), colorVar: 'var(--color-risk-attention)' },
      { label: 'Alto risco', count: high, percentage: pct(high), colorVar: 'var(--color-risk-high)' },
    ];
  });

  protected readonly topNewsNodes = computed<GraphNode[]>(() => {
    const q = this.searchQuery().trim().toLowerCase();
    return [...(this.newsGraph()?.nodes ?? [])]
      .filter((node) => !q || node.label.toLowerCase().includes(q))
      .sort((a, b) => b.credibilityScore - a.credibilityScore)
      .slice(0, 12);
  });

  constructor() {
    this.load();
  }

  protected retry(): void {
    this.load();
  }

  protected syncTrustedFeeds(): void {
    this.syncingFeeds.set(true);
    this.errorMessage.set(null);
    this.analysisApi.syncTrustedFeeds(5).subscribe({
      next: (report) => {
        this.feedSyncResult.set(report);
        this.syncingFeeds.set(false);
        this.load();
      },
      error: (err) => {
        this.errorMessage.set(err.userMessage ?? 'Não foi possível sincronizar os feeds RSS agora.');
        this.syncingFeeds.set(false);
      },
    });
  }

  protected loadPilotMetrics(): void {
    this.analysisApi.getPilotMetrics().subscribe({
      next: (metrics) => this.pilotMetrics.set(metrics),
      error: (err) => this.errorMessage.set(err.userMessage ?? 'Erro ao carregar métricas do piloto.'),
    });
  }

  protected loadObservability(): void {
    this.analysisApi.getObservability().subscribe({
      next: (snapshot) => this.observability.set(snapshot),
      error: (err) => this.errorMessage.set(err.userMessage ?? 'Erro ao carregar telemetria de observabilidade.'),
    });
  }

  protected pilotCsvUrl(): string {
    return this.analysisApi.pilotCsvExportUrl();
  }

  private load(): void {
    this.loading.set(true);
    this.errorMessage.set(null);

    this.api.sourceNetwork().subscribe({
      next: (data) => this.sourcesGraph.set(data),
      error: (error) => this.errorMessage.set(error.userMessage ?? 'Erro ao carregar a rede de fontes.'),
    });

    this.api.newsNetwork().subscribe({
      next: (data) => {
        this.newsGraph.set(data);
        this.loading.set(false);
      },
      error: (error) => {
        this.errorMessage.set(error.userMessage ?? 'Erro ao carregar a rede de notícias.');
        this.loading.set(false);
      },
    });
  }

  private average(nodes: GraphNode[]): number {
    if (nodes.length === 0) {
      return 0;
    }
    return nodes.reduce((sum, node) => sum + node.credibilityScore, 0) / nodes.length;
  }
}
