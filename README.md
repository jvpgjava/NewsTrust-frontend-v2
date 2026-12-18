<p align="center">
  <img alt="Logo do NewsTrust" src="public/iconeNewsTrust.png" width="160" />
</p>

<h1 align="center">NewsTrust — Frontend</h1>

<p align="center"><strong>Combate à desinformação com transparência, evidências e alfabetização midiática</strong></p>

<p align="center">Interface interativa para verificação explicável de notícias, fontes, links, prints e áudios — pensada para cidadãos, jornalistas e sala de aula.</p>

<p align="center">
  <img alt="Angular 22" src="https://img.shields.io/badge/Angular-22_Zoneless-0A1F3D?style=flat-square&logo=angular&logoColor=white" />
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-Signals-0A1F3D?style=flat-square&logo=typescript&logoColor=white" />
  <img alt="Tailwind CSS v4" src="https://img.shields.io/badge/Tailwind_CSS-v4-0A1F3D?style=flat-square&logo=tailwindcss&logoColor=white" />
  <img alt="D3.js" src="https://img.shields.io/badge/D3.js-Grafo_Interativo-0A1F3D?style=flat-square&logo=d3dotjs&logoColor=white" />
  <img alt="Vitest" src="https://img.shields.io/badge/Vitest-56_testes-0A1F3D?style=flat-square&logo=vitest&logoColor=white" />
  <img alt="i18n PT EN ES" src="https://img.shields.io/badge/i18n-PT_%7C_EN_%7C_ES-0A1F3D?style=flat-square" />
</p>

<p align="center">
  <a href="https://github.com/jvpgjava/NewsTrust-backend-v2"><img alt="Backend API" src="https://img.shields.io/badge/Backend_API-Java_25_%2B_Spring_Boot-38BDF8?style=flat-square&logo=github&logoColor=white" /></a>
</p>

## Sobre

Avaliar uma notícia não deveria exigir adivinhação nem confiança cega em uma caixa-preta. A interface do **NewsTrust** foi desenhada para tornar visível **por que** um conteúdo recebeu determinada faixa de risco — decompondo os fatores **R (Reputação)**, **T (Consistência Textual)**, **V (Verificação Cruzada)** e **D (Disseminação)**, destacando gatilhos de manipulação diretamente no texto e propondo passos práticos de **leitura lateral**.

Este repositório guarda o **frontend web** da plataforma em Angular 22 (*standalone*, *zoneless* e orientado a **Signals**). Toda a lógica de pontuação determinística, guardrails, busca híbrida `pgvector` e integrações externas vive no [backend em Java 25 / Spring Boot](https://github.com/jvpgjava/NewsTrust-backend-v2).

## Funcionalidades

- **Análise multimodal em abas** — envie notícias por **Texto**, **Link (URL)**, **Print / Imagem** (com alertas de procedência C2PA e mídia sintética) ou **Áudio encaminhado** (WhatsApp `.ogg`, `.mp3`, `.m4a`, `.wav`), além de **5 exemplos prontos em 1 clique** para demonstração imediata.
- **Explicabilidade visual (XAI)** — exibe decomposição completa dos 4 fatores (`R`, `T`, `V`, `D`) com perfis de pesos dinâmicos (*Padrão*, *Eleitoral*, *Saúde Pública*), trechos suspeitos marcados inline (`<mark>`), cartões de **alegações atômicas** (verificadas individualmente), alerta de **anacronismo temporal**, margem de incerteza (`score ± margem`) e ficha de checagem exportável em Markdown ou impressão/PDF.
- **Leitura lateral e links compartilháveis** — apresenta evidências externas de veículos e agências IFCN com classificação de postura (*desmente*, *contradiz*, *corrobora*), roteiro prático de checagem independente e botão **Copiar Link** (`/analysis/result/:id`).
- **Comparador lado a lado (`/analysis/compare`)** — compara duas notícias ou versões da mesma pauta exibindo os deltas de pontuação (`ΔR`, `ΔT`, `ΔV`, `ΔD`) e o resumo explicativo das diferenças.
- **Modo Sala de Aula e Estudo Piloto (`/analysis/classroom`)** — permite pré-julgamento humano antes de revelar o score, contestação pedagógica fundamentada, avaliação em lote com **matriz de confusão, precisão, recall e Macro F1**, e rubrica educacional de 5 dimensões (0–10).
- **Dashboard e Observabilidade (`/dashboard`)** — reúne métricas da rede de fontes e notícias, sincronização de checadores oficiais via RSS, **Kappa de Cohen** do estudo piloto com exportação CSV e painel em tempo real de **Observabilidade & Guardrails** (provedor/modelo de IA, *prompt injections*, fallbacks e latências médias).
- **Rede de Confiança interativa (`/trust-graph`)** — grafo de força-dirigida com **D3.js** (zoom, pan, drag e painel lateral de detalhes), busca instantânea, filtros por faixa de risco e atualização em tempo real via **Server-Sent Events (SSE)**.
- **Internacionalização (PT / EN / ES)** — seletor de idioma no cabeçalho (`I18nService` baseado em Signals) preparado para uso global.

## Arquitetura

A aplicação segue arquitetura orientada a **features** com componentes *standalone*, detecção de mudanças *zoneless* e gerenciamento reativo via `signal()` e `computed()`.

```mermaid
flowchart LR
  UI[Pages & Standalone Components] --> API[Feature API Services]
  UI --> I18N[I18nService — PT / EN / ES]
  API --> INT[HTTP Error Interceptor — RFC 7807]
  INT --> BE[NewsTrust Backend REST API]
  SSE[AnalysisEventsSource — SSE] <--> BE
  SSE --> GRAPH[TrustGraphPage — D3.js]
```

## Rotas principais

| Rota | Tela |
|---|---|
| `/analysis` | Análise de conteúdo (Texto, URL, Print, Áudio), análise de fonte e modo piloto |
| `/analysis/result/:id` | Visualização compartilhável de uma análise salva |
| `/analysis/compare` | Comparador lado a lado de duas notícias |
| `/analysis/classroom` | Avaliação em lote (F1 / matriz de confusão) e rubrica educacional |
| `/dashboard` | Visão geral, sincronização RSS, Kappa de Cohen e Observabilidade & Guardrails |
| `/trust-graph` | Grafo interativo D3.js da rede de fontes e notícias em tempo real |
| `/about`, `/team`, `/contact` | Metodologia científica, equipe e contato |

## Como rodar

### Pré-requisitos

- **Node.js 22+** e **npm**
- [Backend do NewsTrust](https://github.com/jvpgjava/NewsTrust-backend-v2) rodando em `http://localhost:8080`

### 1. Instalar dependências e iniciar em desenvolvimento

```powershell
npm install
npm start
```

A aplicação abre em `http://localhost:4200`, apontando por padrão para `http://localhost:8080/api` (`src/environments/environment.ts`).

### 2. Build de produção

```powershell
npm run build
```

Gera os arquivos estáticos em `dist/newstrust-frontend/browser/` prontos para serem servidos pelo **Nginx** com proxy reverso de `/api/*` para o backend (em produção, `apiBaseUrl` é relativo `/api`, sem necessidade de Node em runtime).

## Testes

```powershell
npx ng test --watch=false
```

A suíte conta com **56 testes unitários (25 arquivos)** rodando em **Vitest**, cobrindo páginas de análise, dashboard, grafo D3 + SSE, interceptor HTTP RFC 7807, cabeçalho e componentes compartilhados.

## Estrutura do repositório

```text
src/app/
├── core/
│   ├── http/                # Interceptor global de erros (Problem Details RFC 7807)
│   ├── i18n/                # I18nService reativo (PT / EN / ES)
│   ├── layout/              # AppShell, SiteHeader, AnalysisTabs e rodapé
│   └── realtime/            # Cliente Server-Sent Events (SSE)
├── shared/
│   ├── models/              # Interfaces TypeScript espelhando os DTOs do backend
│   └── ui/                  # Badges de risco, decomposição R/T/V/D, ícones e feedback
└── features/
    ├── content-analysis/    # Análise multimodal, detalhe compartilhável, comparador e sala de aula
    ├── source-analysis/     # Avaliação de credibilidade de domínios/fontes
    ├── dashboard/           # Estatísticas, RSS, Kappa de Cohen e observabilidade
    ├── trust-graph/         # Grafo interativo D3.js com busca e filtros de risco
    └── about / team / contact
```

## Contribuindo

Contribuições são muito bem-vindas — em acessibilidade, visualização de dados, novas traduções ou componentes educacionais:

1. Faça um fork e crie sua branch a partir da `master`.
2. Execute `npx ng test --watch=false` e `npm run build` antes de abrir o Pull Request.
3. Mantenha componentes *standalone*, estado com **Signals** e organização por *feature*.
4. Escreva testes em Vitest para novos fluxos e componentes.
