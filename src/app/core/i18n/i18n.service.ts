import { Injectable, signal } from '@angular/core';

export type SupportedLocale = 'pt' | 'en' | 'es';

const DICTIONARY: Record<SupportedLocale, Record<string, string>> = {
  pt: {
    'nav.dashboard': 'Dashboard',
    'nav.analysis': 'Análise de Notícias',
    'nav.graph': 'Rede de Confiança',
    'nav.about': 'Sobre o Sistema',
    'nav.team': 'Equipe',
    'nav.contact': 'Fale Conosco',
    'dashboard.title': 'Dashboard',
    'dashboard.subtitle': 'Visão geral da rede de fontes, base RAG de checadores e notícias analisadas',
    'dashboard.syncFeeds': 'Sincronizar Checadores (RSS)',
    'dashboard.syncingFeeds': 'Sincronizando RSS…',
    'dashboard.pilotKappa': 'Kappa de Cohen (Piloto)',
    'dashboard.observability': 'Observabilidade & Guardrails',
    'dashboard.pilotCsv': 'CSV Piloto',
  },
  en: {
    'nav.dashboard': 'Dashboard',
    'nav.analysis': 'News Analysis',
    'nav.graph': 'Trust Network',
    'nav.about': 'About',
    'nav.team': 'Team',
    'nav.contact': 'Contact',
    'dashboard.title': 'Dashboard',
    'dashboard.subtitle': 'Overview of the source network, IFCN fact-check RAG base, and analyzed news',
    'dashboard.syncFeeds': 'Sync Fact-Checkers (RSS)',
    'dashboard.syncingFeeds': 'Syncing RSS…',
    'dashboard.pilotKappa': "Cohen's Kappa (Pilot)",
    'dashboard.observability': 'Observability & Guardrails',
    'dashboard.pilotCsv': 'Pilot CSV',
  },
  es: {
    'nav.dashboard': 'Panel',
    'nav.analysis': 'Análisis de Noticias',
    'nav.graph': 'Red de Confianza',
    'nav.about': 'Acerca del Sistema',
    'nav.team': 'Equipo',
    'nav.contact': 'Contacto',
    'dashboard.title': 'Panel',
    'dashboard.subtitle': 'Resumen de la red de fuentes, base RAG de verificadores IFCN y noticias analizadas',
    'dashboard.syncFeeds': 'Sincronizar Verificadores (RSS)',
    'dashboard.syncingFeeds': 'Sincronizando RSS…',
    'dashboard.pilotKappa': 'Kappa de Cohen (Piloto)',
    'dashboard.observability': 'Observabilidad y Guardrails',
    'dashboard.pilotCsv': 'CSV Piloto',
  },
};

@Injectable({ providedIn: 'root' })
export class I18nService {
  readonly locale = signal<SupportedLocale>('pt');
  readonly supportedLocales: readonly SupportedLocale[] = ['pt', 'en', 'es'];

  setLocale(next: SupportedLocale): void {
    this.locale.set(next);
  }

  t(key: string): string {
    const current = this.locale();
    return DICTIONARY[current][key] ?? DICTIONARY.pt[key] ?? key;
  }
}
