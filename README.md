<p align="center">
  <img src="./docs/assets/businessplans-logo.svg" alt="BusinessPlans AI" width="720" />
</p>

<h1 align="center">BusinessPlans AI</h1>

<p align="center">
  Aplicação desktop em Electron para criação, análise e evolução de planos de negócios com IA, indicadores financeiros, simulações e exportação de conteúdo.
</p>

<p align="center">
  <code>Electron</code>
  <code>React 18</code>
  <code>Electron Vite</code>
  <code>Supabase</code>
  <code>OpenRouter</code>
  <code>Desktop App</code>
</p>

## Sumário

- [Visão geral](#visão-geral)
- [Para que serve](#para-que-serve)
- [Status real do projeto](#status-real-do-projeto)
- [Principais funcionalidades](#principais-funcionalidades)
- [Stack e tecnologias](#stack-e-tecnologias)
- [Arquitetura](#arquitetura)
- [Estrutura de pastas](#estrutura-de-pastas)
- [Pré-requisitos](#pré-requisitos)
- [Configuração do ambiente](#configuração-do-ambiente)
- [Como executar](#como-executar)
- [Scripts disponíveis](#scripts-disponíveis)
- [Variáveis de ambiente](#variáveis-de-ambiente)
- [Fluxo de uso](#fluxo-de-uso)
- [Integrações externas](#integrações-externas)
- [Deep links](#deep-links)
- [Build e distribuição](#build-e-distribuição)
- [Limitações atuais](#limitações-atuais)
- [Licença](#licença)

## Visão geral

O **BusinessPlans AI** é um sistema desktop voltado à elaboração de planos de negócios com apoio de inteligência artificial. A aplicação centraliza criação de planos, diagnóstico de viabilidade, análises preditivas, geração de conteúdo estratégico, consulta via chat e exportação dos dados em formatos reutilizáveis.

O projeto foi construído com **Electron + React**, usa **Supabase** para autenticação e persistência e consome modelos de IA via **OpenRouter**.

## Para que serve

O sistema foi pensado para empreendedores, analistas, consultores e times internos que precisam:

- estruturar um plano de negócios em etapas;
- gerar missão, visão, valores e descrições com IA;
- analisar viabilidade financeira com break-even, ROI, payback, churn e LTV;
- comparar cenários com simulação de Monte Carlo;
- conversar com um assistente de IA focado em negócios;
- exportar planos em `JSON` e `Markdown`;
- abrir rotas específicas do app por deep link `bizplans://`.

## Status real do projeto

O repositório contém uma aplicação desktop funcional com:

- interface Electron empacotável;
- autenticação real via Supabase;
- CRUD de planos na tabela `business_plans`;
- navegação por múltiplas telas de negócio;
- integração real com OpenRouter para geração e streaming de respostas;
- build configurado com `electron-builder`.

Também existem artefatos locais de build no projeto, como `dist/` e `out/`, o que reforça que a aplicação já foi compilada anteriormente.

## Principais funcionalidades

### 1. Dashboard operacional

- resumo de planos criados, ativos e concluídos;
- score médio de viabilidade;
- atalhos para criação, análise e chat.

### 2. Criação de plano em wizard

- fluxo em 6 etapas;
- coleta de dados do negócio, posicionamento, finanças e mercado;
- geração assistida por IA para missão, visão, valores e textos estratégicos;
- persistência do plano no Supabase.

### 3. Gestão de planos

- listagem com busca;
- filtros por status;
- ordenação por recência, nome e score;
- exclusão de registros.

### 4. Análise de viabilidade

- ponto de equilíbrio;
- margem de contribuição;
- ROI anual;
- payback;
- LTV;
- relação LTV/CAC;
- score consolidado de viabilidade.

### 5. Análise preditiva

- simulação de Monte Carlo;
- projeções mensais de caixa;
- curva de churn e LTV;
- benchmarks por segmento;
- cálculo de probabilidade de sucesso;
- leitura de tendências com IA.

### 6. Chat IA especializado

- conversa com streaming de resposta;
- foco em empreendedorismo e plano de negócios;
- seleção de modelo diretamente na interface.

### 7. Exportação

- exportação de planos em `JSON`;
- exportação em `Markdown`;
- cópia estruturada para a área de transferência.

### 8. Recursos desktop

- janela customizada;
- diálogos nativos de salvar/abrir;
- deep links `bizplans://`;
- empacotamento para macOS, Linux e Windows.

## Stack e tecnologias

| Camada | Tecnologia | Uso no projeto |
|---|---|---|
| Desktop shell | Electron | Janela nativa, IPC, diálogos, protocolo customizado |
| Bundler desktop | Electron Vite | Build do processo principal, preload e renderer |
| UI | React 18 | Renderização das telas e componentes |
| Roteamento | React Router DOM 6 | Navegação interna por rotas |
| Backend as a Service | Supabase | Autenticação, sessão e persistência |
| IA | OpenRouter | Chat, geração textual e análises com modelos externos |
| Build distribuível | electron-builder | Empacotamento para instaladores e binários |

## Arquitetura

### Renderer

A interface é implementada em React e organizada por páginas, componentes e stores. O roteamento usa `HashRouter`, o que simplifica o funcionamento dentro do Electron.

### Main process

O processo principal Electron gerencia:

- criação da janela principal;
- registro do protocolo `bizplans://`;
- tratamento de deep links;
- diálogos nativos de salvar/abrir;
- abertura de links externos;
- CSP para conexões com Supabase e OpenRouter.

### Preload

O arquivo `electron/preload.js` expõe uma API controlada em `window.electronAPI`, evitando acesso direto do renderer às APIs sensíveis do Electron.

## Estrutura de pastas

```text
BusinessPlans/
├── docs/
│   └── assets/
│       └── businessplans-logo.svg
├── electron/
│   ├── main.js
│   └── preload.js
├── resources/
│   └── icon.png
├── src/
│   ├── components/
│   │   ├── features/
│   │   ├── Layout.jsx
│   │   ├── Sidebar.jsx
│   │   └── TitleBar.jsx
│   ├── lib/
│   │   ├── benchmarks.js
│   │   ├── calculations.js
│   │   ├── montecarlo.js
│   │   ├── openrouter.js
│   │   └── supabase.js
│   ├── pages/
│   │   ├── AIChat.jsx
│   │   ├── Dashboard.jsx
│   │   ├── Export.jsx
│   │   ├── Financial.jsx
│   │   ├── Login.jsx
│   │   ├── MarketAnalysis.jsx
│   │   ├── NewPlan.jsx
│   │   ├── PlanDetail.jsx
│   │   ├── Plans.jsx
│   │   ├── PredictiveAnalysis.jsx
│   │   ├── Settings.jsx
│   │   ├── Suggestions.jsx
│   │   └── Viability.jsx
│   ├── store/
│   │   ├── authStore.jsx
│   │   └── toastStore.jsx
│   ├── App.jsx
│   ├── index.css
│   └── main.jsx
├── .env
├── .env.example
├── electron.vite.config.mjs
├── package.json
└── README.md
```

## Pré-requisitos

- `Node.js 18+`
- `npm 9+`
- projeto Supabase ativo com credenciais válidas
- chave de API válida no OpenRouter

## Configuração do ambiente

1. Instale as dependências:

```bash
npm install
```

2. Copie o arquivo de exemplo:

```bash
cp .env.example .env
```

3. Preencha as variáveis com os seus dados reais.

## Como executar

### Desenvolvimento

```bash
npm run dev
```

Esse comando inicia o Electron com hot reload via `electron-vite`.

### Build local

```bash
npm run build
```

Gera os artefatos compilados usados pelo empacotamento.

### Visualização de build

```bash
npm run preview
```

## Scripts disponíveis

| Script | Descrição |
|---|---|
| `npm run dev` | Executa a aplicação em modo desenvolvimento |
| `npm run build` | Compila renderer, preload e main process |
| `npm run preview` | Abre visualização da build gerada |
| `npm run package:mac` | Empacota para macOS (`dmg` e `zip`) |
| `npm run package:linux` | Empacota para Linux (`AppImage`, `deb`, `rpm`, `tar.gz`) |
| `npm run package:win` | Empacota para Windows (`nsis` e `portable`) |
| `npm run package:all` | Dispara empacotamento para múltiplos alvos |

## Variáveis de ambiente

O arquivo `.env.example` define as variáveis esperadas:

```env
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
VITE_OPENROUTER_API_KEY=
VITE_OPENROUTER_BASE_URL=https://openrouter.ai/api/v1
VITE_MODEL_DEFAULT=anthropic/claude-3.5-sonnet
VITE_MODEL_FAST=openai/gpt-4o-mini
VITE_MODEL_CREATIVE=google/gemini-pro
VITE_APP_NAME=BusinessPlans AI
VITE_APP_VERSION=1.0.0
```

### O que cada variável faz

| Variável | Finalidade |
|---|---|
| `VITE_SUPABASE_URL` | URL do projeto Supabase |
| `VITE_SUPABASE_ANON_KEY` | Chave pública usada pelo client |
| `VITE_OPENROUTER_API_KEY` | Chave para acesso aos modelos de IA |
| `VITE_OPENROUTER_BASE_URL` | Endpoint base do OpenRouter |
| `VITE_MODEL_DEFAULT` | Modelo padrão do app |
| `VITE_MODEL_FAST` | Modelo rápido para interações mais leves |
| `VITE_MODEL_CREATIVE` | Modelo alternativo para geração criativa |
| `VITE_APP_NAME` | Nome exibido pela aplicação |
| `VITE_APP_VERSION` | Versão da interface |

## Fluxo de uso

1. O usuário faz login com credenciais válidas do Supabase.
2. A sessão é persistida localmente pelo client do Supabase.
3. O usuário cria ou abre um plano.
4. A IA ajuda a preencher partes estratégicas e descritivas.
5. O módulo de viabilidade calcula indicadores financeiros.
6. A análise preditiva projeta risco, retenção e cenários.
7. O plano pode ser exportado em formato estruturado.

## Integrações externas

### Supabase

Responsável por:

- autenticação por e-mail e senha;
- sessão persistida entre reinicializações;
- leitura e escrita de `business_plans`;
- leitura e atualização de `profiles`.

### OpenRouter

Responsável por:

- completions síncronas;
- streaming de mensagens no chat;
- geração de conteúdo de negócio;
- análises assistidas por IA.

### Modelos padrão configurados

| Rótulo | Modelo |
|---|---|
| Default | `anthropic/claude-3.5-sonnet` |
| Fast | `openai/gpt-4o-mini` |
| Creative | `google/gemini-pro` |

## Deep links

O app registra o protocolo `bizplans://` e trata rotas como:

- `bizplans://plan/<id>`
- `bizplans://new-plan`
- `bizplans://predictive`
- `bizplans://ai-chat`
- `bizplans://financial`
- `bizplans://market`

Esse mecanismo permite integração com outros apps desktop da mesma suíte.

## Build e distribuição

O empacotamento usa `electron-builder` com configuração em `package.json`.

### Alvos definidos

- macOS: `dmg` e `zip`
- Linux: `AppImage`, `deb`, `rpm`, `tar.gz`
- Windows: `nsis` e `portable`

### Observações

- o projeto usa `resources/icon.png` como ícone principal da aplicação;
- a janela usa barra customizada em parte das plataformas;
- o build define `appId`, `productName` e protocolo customizado.

## Limitações atuais

O README foi alinhado ao código presente hoje. Alguns pontos importantes:

- não há suíte de testes automatizados configurada no repositório;
- o projeto depende de serviços externos para autenticação e IA;
- o empacotamento multiplataforma pode exigir ambiente compatível com o sistema alvo;
- parte das respostas de tendência depende da qualidade e disponibilidade do modelo configurado no OpenRouter.

## Licença

Este projeto está licenciado sob **MIT**, conforme definido em `package.json`.
