import { Component, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

import { Icon, IconName } from '../../../shared/ui/icon/icon';
import { I18nService, SupportedLocale } from '../../i18n/i18n.service';

interface MenuItem {
  path: string;
  labelKey: string;
  icon: IconName;
}

const MENU_ITEMS: MenuItem[] = [
  { path: '/dashboard', labelKey: 'nav.dashboard', icon: 'bar-chart' },
  { path: '/analysis', labelKey: 'nav.analysis', icon: 'search' },
  { path: '/trust-graph', labelKey: 'nav.graph', icon: 'network' },
  { path: '/about', labelKey: 'nav.about', icon: 'info' },
  { path: '/team', labelKey: 'nav.team', icon: 'info' },
  { path: '/contact', labelKey: 'nav.contact', icon: 'message-circle' },
];

/**
 * Cabecalho fixo no estilo do Mediar-frontend: logo + navegacao horizontal
 * sempre visivel em telas largas (lg+), seletor global PT/EN/ES e um menu
 * hamburguer/painel deslizante como fallback em telas estreitas.
 */
@Component({
  selector: 'app-site-header',
  imports: [RouterLink, RouterLinkActive, Icon],
  templateUrl: './site-header.html',
  styleUrl: './site-header.css',
})
export class SiteHeader {
  protected readonly i18n = inject(I18nService);
  protected readonly open = signal(false);
  protected readonly items = MENU_ITEMS;

  protected setLocale(locale: SupportedLocale): void {
    this.i18n.setLocale(locale);
  }

  protected toggle(): void {
    this.open.update((value) => !value);
  }

  protected close(): void {
    this.open.set(false);
  }
}
