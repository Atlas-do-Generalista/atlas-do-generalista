---
name: atlas-clinical-safety
description: Orienta tarefas no Atlas do Generalista envolvendo segurança clínica, Patient State (proveniência, persistência, sincronização, hidratação/exclusão), calculadoras clínicas, IDG, Motor de Decisão Clínica, módulos sensíveis (Gestação, Pediatria, Psiquiatria), auditoria documental, arquitetura estática (GitHub Pages) e testes.
---

# Atlas do Generalista — Segurança Clínica e Integridade Arquitetural

Esta skill define as regras operacionais para qualquer tarefa de análise, implementação, correção ou auditoria no repositório **Atlas do Generalista**.

> **Regra de Leitura Econômica (OBRIGATÓRIO):** Leia **apenas** os documentos e arquivos pertinentes ao escopo da tarefa atual. Não carregue a especificação inteira ou módulos não relacionados sem necessidade.

---

## Mapa Documental do Repositório (Caminhos Reais)

Consulte a fonte primária correspondente antes de alterar código:

- **Especificação Normativa de Segurança Clínica (autoridade máxima):**
  `Especificação Normativa de Segurança Clínica`
- **Arquitetura do Patient State (proveniência, persistência, sincronização, validação):**
  `src/lib/patient-state/types.ts`, `src/lib/patient-state/session-store.ts`, `src/lib/patient-state/form-sync.ts`, `src/lib/patient-state/validator.ts`, `src/lib/patient-state/index.ts`, `src/lib/patient-state/__tests__/`
- **IDG e Motor de Decisão Clínica:**
  `src/lib/idg/README.md` e implementação em `src/lib/idg/` (`types.ts`, `index.ts`, `engine/`, `bayesian/`, `state/`, `knowledge/`, `__tests__/`)
- **Motor de Calculadoras e Atualizações:**
  `src/lib/calc-engine/ATUALIZACAO-2026-09-22.md`, `src/lib/calc-engine/engine.ts`, `src/lib/calc-engine/registry.ts`, `src/lib/calc-engine/types.ts`, `src/lib/calc-engine/calculadoras/`, `src/lib/calc-engine/__tests__/`
- **Avaliação e Resumo Clínico:**
  `src/lib/clinical-assessment/` (`glasgow/`, `psychiatry.ts`, `__tests__/`) e `src/lib/clinical-summary/` (`composer.ts`, `__tests__/`)
- **Desenvolvimento, Build e Testes:**
  `AGENTS.md`, `package.json` (`npm test` -> `vitest run`; `npm run build` -> `node run-astro.mjs build`)

---

## A. Segurança Clínica

- **OBRIGATÓRIO:** A `Especificação Normativa de Segurança Clínica` é a autoridade técnica e clínica do projeto.
- **PROIBIDO:** Alterar fórmulas, pontos de corte, critérios diagnósticos, alertas ou diagnósticos diferenciais sem autorização explícita do usuário.
- **PROIBIDO:** Introduzir comportamentos clínicos implícitos, inferências silenciosas ou fallbacks que mascarem ausência de dados.
- **OBRIGATÓRIO:** Manter distinção clara entre **probabilidade diagnóstica** e **gravidade/risco imediato** (ex.: sinais de alarme e estratificação de risco nunca devem ser diluídos por baixa probabilidade pré-teste).

---

## B. Integridade do Patient State

- **OBRIGATÓRIO:** Preservar integralmente as proveniências (`manual`, `importado`, `derivado`, `legado`) e estados explícitos (ex.: `desconhecido`).
- **PROIBIDO:** Promover dados `importado` ou `legado` para `manual` automaticamente.
- **OBRIGATÓRIO:** Respeitar timestamps, precedência temporal e detecção/tratamento de conflitos clínicos.
- **OBRIGATÓRIO:** Garantir sincronização seletiva, integridade na hidratação e na exclusão de dados, e invalidação de dados `derivado` quando suas entradas se tornarem obsoletas.
- **OBRIGATÓRIO:** Manter isolamento estrito entre módulos (ex.: **Gestação**, **Pediatria**, **Psiquiatria**) para evitar vazamento de contexto clínico.
- **OBRIGATÓRIO:** Qualquer alteração de schema do `Patient State` exige justificativa prévia explícita antes da implementação.

---

## C. Arquitetura e Compatibilidade

- **OBRIGATÓRIO:** Investigar e reutilizar abstrações existentes em `src/lib/` antes de criar novos utilitários.
- **PROIBIDO:** Duplicar lógica clínica, validadores ou regras de sincronização.
- **OBRIGATÓRIO:** Manter a natureza estática da aplicação e compatibilidade total com **GitHub Pages** (`astro build`).
- **PROIBIDO:** Introduzir backend, autenticação externa, serviços de terceiros ou dependências desnecessárias.
- **PROIBIDO:** Ampliar o escopo da tarefa silenciosamente.
- **RECOMENDADO:** Ao iniciar o servidor de desenvolvimento, seguir `AGENTS.md` (`astro dev --background`).

---

## D. Fluxo de Engenharia e Testes

Siga esta sequência em tarefas de código:

1. **Inspecionar Git** (`git status`, branch atual) — interromper se houver risco de perda de dados.
2. **Ler docs pertinentes** ao escopo da tarefa.
3. **Mapear fluxo e dependências** antes de editar.
4. **Identificar causas-raiz** (não tratar apenas sintomas).
5. **Planejar implementação mínima** e aderente à especificação.
6. **Escrever testes que reproduzam o bug** ou validem o requisito.
7. **Aplicar a correção/implementação**.
8. **Executar testes** (`npm test`).
9. **Executar build** (`npm run build`).
10. **Executar typecheck** (quando aplicável/disponível no projeto).
11. **Validação no navegador** (quando aplicável a UI/fluxo).
12. **Revisão de diff** (`git diff`) antes de concluir.

Regras de validação:
- **PROIBIDO:** Ocultar ou ignorar falhas preexistentes.
- **OBRIGATÓRIO:** Distinguir explicitamente testes unitários, integração, navegador e validação clínica.
- **PROIBIDO:** Declarar validação que não foi efetivamente executada.

---

## E. Relatório de Entrega

Toda entrega relevante deve informar objetivamente:

1. **Causas-raiz** identificadas.
2. **Arquivos alterados**.
3. **Decisões arquiteturais** tomadas.
4. **Resultados** de testes, build e TypeScript (com escopo exato executado).
5. **Compatibilidade** (estático / GitHub Pages / módulos isolados).
6. **Itens fora de escopo** (não alterados).
7. **Riscos residuais**.
8. **Hash do commit**.

> **PROIBIDO:** Declarar tarefa concluída enquanto houver critérios pendentes ou falhas não resolvidas.
