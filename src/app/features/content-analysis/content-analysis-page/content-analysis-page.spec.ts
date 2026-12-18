import { registerLocaleData } from '@angular/common';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import localePt from '@angular/common/locales/pt';
import { LOCALE_ID } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { errorInterceptor } from '../../../core/http/error-interceptor';
import { environment } from '../../../../environments/environment';
import { ContentAnalysisPage } from './content-analysis-page';

registerLocaleData(localePt);

describe('ContentAnalysisPage', () => {
  let fixture: ComponentFixture<ContentAnalysisPage>;
  let httpTesting: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ContentAnalysisPage],
      providers: [
        provideHttpClient(withInterceptors([errorInterceptor])),
        provideHttpClientTesting(),
        { provide: LOCALE_ID, useValue: 'pt-BR' },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ContentAnalysisPage);
    httpTesting = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    await fixture.whenStable();
  });

  afterEach(() => httpTesting.verify());

  it('does not submit and shows validation errors when the form is empty', async () => {
    const submitButton: HTMLButtonElement = fixture.nativeElement.querySelector('button[type="submit"]');
    submitButton.click();
    fixture.detectChanges();
    await fixture.whenStable();

    httpTesting.expectNone(`${environment.apiBaseUrl}/analysis/content`);
    expect(fixture.nativeElement.textContent).toContain('O título é obrigatório.');
  });

  it('submits the form and displays the returned score', async () => {
    fillForm(fixture, 'Título válido', 'Conteúdo com mais de vinte caracteres.');

    const submitButton: HTMLButtonElement = fixture.nativeElement.querySelector('button[type="submit"]');
    submitButton.click();
    fixture.detectChanges();

    const request = httpTesting.expectOne(`${environment.apiBaseUrl}/analysis/content`);
    request.flush({
      id: '11111111-1111-1111-1111-111111111111',
      title: 'Título válido',
      sourceUrl: null,
      analyzedAt: '2026-07-28T00:00:00Z',
      score: {
        value: 90,
        riskLevel: 'LOW_RISK',
        factors: {
          sourceReputation: 90,
          textualConsistency: 90,
          crossVerification: 90,
          disseminationPattern: 90,
          disseminationIsBaseline: false,
        },
        reasons: [],
        aiExplanations: [],
      },
    });

    fixture.detectChanges();
    await fixture.whenStable();

    expect(fixture.nativeElement.textContent).toContain('Baixo risco');
  });

  it('shows a friendly error banner when the API call fails', async () => {
    fillForm(fixture, 'Título válido', 'Conteúdo com mais de vinte caracteres.');

    const submitButton: HTMLButtonElement = fixture.nativeElement.querySelector('button[type="submit"]');
    submitButton.click();
    fixture.detectChanges();

    const request = httpTesting.expectOne(`${environment.apiBaseUrl}/analysis/content`);
    request.flush(
      { title: 'Requisição inválida', detail: 'title não pode ser vazio' },
      { status: 400, statusText: 'Bad Request' },
    );

    fixture.detectChanges();
    await fixture.whenStable();

    expect(fixture.nativeElement.textContent).toContain('title não pode ser vazio');
  });

  it('sends optional sourceUrl when provided and rejects invalid URLs', async () => {
    fillForm(fixture, 'Título válido', 'Conteúdo com mais de vinte caracteres.');
    const urlInput: HTMLInputElement = fixture.nativeElement.querySelector('#sourceUrl');

    urlInput.value = 'nao-e-uma-url';
    urlInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    const submitButton: HTMLButtonElement = fixture.nativeElement.querySelector('button[type="submit"]');
    submitButton.click();
    fixture.detectChanges();
    await fixture.whenStable();

    httpTesting.expectNone(`${environment.apiBaseUrl}/analysis/content`);
    expect(fixture.nativeElement.textContent).toContain('Informe uma URL válida');

    urlInput.value = 'https://g1.globo.com/economia/noticia';
    urlInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    submitButton.click();
    fixture.detectChanges();

    const request = httpTesting.expectOne(`${environment.apiBaseUrl}/analysis/content`);
    expect(request.request.body).toEqual({
      title: 'Título válido',
      content: 'Conteúdo com mais de vinte caracteres.',
      sourceUrl: 'https://g1.globo.com/economia/noticia',
    });
    request.flush({
      id: '22222222-2222-2222-2222-222222222222',
      title: 'Título válido',
      sourceUrl: 'https://g1.globo.com/economia/noticia',
      analyzedAt: '2026-07-28T00:00:00Z',
      score: {
        value: 88,
        riskLevel: 'LOW_RISK',
        factors: {
          sourceReputation: 90,
          textualConsistency: 90,
          crossVerification: 85,
          disseminationPattern: 50,
          disseminationIsBaseline: true,
        },
        reasons: [],
        aiExplanations: [],
      },
    });
  });

  it('requires human judgment in pilot mode and records paired pilot assessment', async () => {
    fillForm(fixture, 'Título válido', 'Conteúdo com mais de vinte caracteres.');

    const pilotToggle: HTMLInputElement = fixture.nativeElement.querySelector('input[type="checkbox"]');
    pilotToggle.checked = true;
    pilotToggle.dispatchEvent(new Event('change'));
    fixture.detectChanges();

    // Tenta enviar sem marcar julgamento previo -> exibe aviso e nao chama API
    const submitButton: HTMLButtonElement = fixture.nativeElement.querySelector('button[type="submit"]');
    submitButton.click();
    fixture.detectChanges();
    await fixture.whenStable();

    httpTesting.expectNone(`${environment.apiBaseUrl}/analysis/content`);
    expect(fixture.nativeElement.textContent).toContain('registre primeiro o seu julgamento inicial');

    // Seleciona "Alto risco" e envia
    const buttons: HTMLButtonElement[] = Array.from(fixture.nativeElement.querySelectorAll('button'));
    const highRiskBtn = buttons.find((b) => b.textContent?.trim() === 'Alto risco');
    highRiskBtn?.click();
    fixture.detectChanges();

    submitButton.click();
    fixture.detectChanges();

    const analysisReq = httpTesting.expectOne(`${environment.apiBaseUrl}/analysis/content`);
    analysisReq.flush({
      id: '33333333-3333-3333-3333-333333333333',
      title: 'Título válido',
      sourceUrl: null,
      analyzedAt: '2026-07-28T00:00:00Z',
      score: {
        value: 30,
        riskLevel: 'HIGH_RISK',
        factors: {
          sourceReputation: 50,
          textualConsistency: 20,
          crossVerification: 20,
          disseminationPattern: 50,
          disseminationIsBaseline: true,
        },
        reasons: [],
        aiExplanations: [],
      },
    });

    const pilotReq = httpTesting.expectOne(`${environment.apiBaseUrl}/pilot/assessments`);
    expect(pilotReq.request.body.humanJudgment).toBe('HIGH_RISK');
    pilotReq.flush({
      id: '44444444-4444-4444-4444-444444444444',
      newsAnalysisId: '33333333-3333-3333-3333-333333333333',
      sessionCode: 'turma-2026',
      humanJudgment: 'HIGH_RISK',
      humanJustification: '',
      systemRiskLevel: 'HIGH_RISK',
      systemScore: 30,
      agreed: true,
      contested: false,
      contestationReason: '',
      humanSubmittedAt: '2026-07-28T00:00:00Z',
      createdAt: '2026-07-28T00:00:01Z',
    });

    fixture.detectChanges();
    await fixture.whenStable();

    expect(fixture.nativeElement.textContent).toContain('Convergente');
  });

  it('populates the form when clicking a 1-click demo example chip', async () => {
    const buttons: HTMLButtonElement[] = Array.from(fixture.nativeElement.querySelectorAll('button'));
    const satireBtn = buttons.find((b) => b.textContent?.trim() === 'Sátira');
    satireBtn?.click();
    fixture.detectChanges();
    await fixture.whenStable();

    const titleInput: HTMLInputElement = fixture.nativeElement.querySelector('#title');
    expect(titleInput.value).toContain('segunda-feira');
  });

  function fillForm(fx: ComponentFixture<ContentAnalysisPage>, title: string, content: string): void {
    const titleInput: HTMLInputElement = fx.nativeElement.querySelector('#title');
    const contentTextarea: HTMLTextAreaElement = fx.nativeElement.querySelector('#content');

    titleInput.value = title;
    titleInput.dispatchEvent(new Event('input'));
    contentTextarea.value = content;
    contentTextarea.dispatchEvent(new Event('input'));
    fx.detectChanges();
  }
});
