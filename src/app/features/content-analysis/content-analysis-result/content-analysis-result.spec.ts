import { registerLocaleData } from '@angular/common';
import localePt from '@angular/common/locales/pt';
import { LOCALE_ID } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { NewsContentAnalysisResponse } from '../content-analysis.model';
import { ContentAnalysisResult } from './content-analysis-result';

registerLocaleData(localePt);

describe('ContentAnalysisResult', () => {
  let fixture: ComponentFixture<ContentAnalysisResult>;

  const result: NewsContentAnalysisResponse = {
    id: '11111111-1111-1111-1111-111111111111',
    title: 'Título de teste',
    sourceUrl: null,
    analyzedAt: '2026-07-28T00:00:00Z',
    score: {
      value: 77.5,
      riskLevel: 'LOW_RISK',
      factors: {
        sourceReputation: 90,
        textualConsistency: 80,
        crossVerification: 70,
        disseminationPattern: 50,
        disseminationIsBaseline: true,
      },
      reasons: [{ factor: 'OVERALL', description: 'Score final classifica como baixo risco.' }],
      aiExplanations: ['O conteúdo é consistente com fontes já verificadas.'],
    },
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ContentAnalysisResult],
      providers: [{ provide: LOCALE_ID, useValue: 'pt-BR' }],
    }).compileComponents();

    fixture = TestBed.createComponent(ContentAnalysisResult);
    fixture.componentRef.setInput('result', result);
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('shows the score value and risk badge', () => {
    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('77,5');
    expect(text).toContain('Baixo risco');
  });

  it('shows the AI-generated explanation alongside the deterministic reasons', () => {
    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('O conteúdo é consistente com fontes já verificadas.');
    expect(text).toContain('Score final classifica como baixo risco.');
  });

  it('renders manipulation signals, external evidence, lateral reading steps, and guardrail alert', async () => {
    fixture.componentRef.setInput('result', {
      ...result,
      contentType: 'SENSATIONALIST',
      manipulationSignals: ['Falsa urgência ou apelo à corrente viral'],
      externalEvidence: [
        {
          title: 'É falso que receita caseira cure doença',
          url: 'https://aosfatos.org/checagem/1',
          domain: 'aosfatos.org',
          snippet: 'Checagem desmente o boato.',
          factCheckingAgency: true,
          stance: 'DEBUNKS',
        },
      ],
      lateralReadingSteps: ['Compare com agências de checagem independentes.'],
      promptInjectionDetected: true,
      evidenceCoverage: 'HIGH',
      trace: {
        scoringProfile: 'election',
        modelName: 'gemini-2.5-flash',
        temperature: 0,
        promptVersion: 'v2.1',
        totalLatencyMs: 320,
        reputationMs: 20,
        textMs: 110,
        verificationMs: 120,
        explanationMs: 70,
      },
      content: 'URGENTE!!! Compartilhe antes que apaguem esta mensagem.',
      highlights: [
        {
          startIndex: 0,
          endIndex: 7,
          matchedText: 'URGENTE',
          category: 'Falsa urgência / corrente viral',
          explanation: 'Apela para urgência artificial.',
        },
      ],
      atomicClaims: [
        {
          claim: 'Receita caseira cura doença em 24 horas',
          verifiable: true,
          verdict: 'REFUTED',
          evidenceSummary: 'Desmentida por checagem de fatos em aosfatos.org.',
          sourceUrl: 'https://aosfatos.org/checagem/1',
          sourceDomain: 'aosfatos.org',
        },
      ],
      anachronismWarning: 'Alerta de anacronismo: conteúdo de 2018 reciclado.',
      uncertaintyMargin: 12.5,
      rebalancedScore: 68.0,
    });
    fixture.detectChanges();
    await fixture.whenStable();

    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('Tom sensacionalista');
    expect(text).toContain('Falsa urgência ou apelo à corrente viral');
    expect(text).toContain('Desmente (Checagem)');
    expect(text).toContain('Compare com agências de checagem independentes.');
    expect(text).toContain('Guardrail de segurança ativado');
    expect(text).toContain('Cobertura de evidências: Alta');
    expect(text).toContain('perfil election');
    expect(text).toContain('Alerta de anacronismo temporal');
    expect(text).toContain('Verificação por alegação atômica');
    expect(text).toContain('Desmentida / Contradita');
    expect(text).toContain('± 12,5 pts');
    expect(text).toContain('Baixar Ficha (.md)');
    expect(fixture.nativeElement.querySelectorAll('mark').length).toBe(1);
  });
});
