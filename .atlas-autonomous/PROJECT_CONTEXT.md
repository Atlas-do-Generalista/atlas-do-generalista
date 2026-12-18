# Contexto do projeto

## Missão
Atlas do Generalista: manual e ferramentas de apoio a estudantes, residentes e médicos, com foco em urgência/emergência, enfermaria e APS. A IDG é uma segunda linha de investigação para reduzir fechamento prematuro e omissões diagnósticas.

## Princípios
- Probabilidade diagnóstica e periculosidade/risco de atraso são eixos distintos.
- Dado ausente/não avaliado/desconhecido nunca vira normal, negativo ou não aplicável.
- Distinguir observado, importado, calculado, sugerido e realizado.
- Não inventar critérios, fórmulas, cortes, doses ou referências.
- Preservar proveniência, unidades e horários clínico/registro.
- Nunca enviar dados reais ou identificáveis de pacientes a APIs externas, logs ou testes.

## Arquitetura conhecida
Astro + Starlight; GitHub Pages; Node 22; `npm test`, `npm run build`; Vitest. Módulos incluem Patient State, Context Engine, Calc Engine, IDG e módulos especializados. Já existem `AGENTS.md`, `.agents/roadmap.md`, workflows `validate.yml` e `deploy.yml`. O roadmap aponta lacuna de typecheck no CI e integração pediátrica pendente.

## Escopo autônomo inicial
Somente interface genérica, estilos, acessibilidade não clínica, documentação de engenharia e testes estritamente não clínicos. O executor local aplica allowlist adicional.

## Fotografia GitHub em 2026-12-18
- main: `147eee8ba8ee4fda8687ab352ddb94f7a659b82e`.
- Branches: main; agents/agente-3-interface-clinica-unificada; agents/agente-3-interface-clinica-unificada-atualizada; agents/governanca-cientifica-clinica; agents/linha-do-tempo-evolucao-clinica; fix/pediatric-fluid-maintenance-ceiling.
- PR #26 governança científica: aberto, base antiga, mergeable=false.
- PR #34 interface clínica unificada: aberto, base antiga, mergeable=false.
- PR #35 linha do tempo clínica: aberto, base antiga, mergeable=false.
- PR #36 correção pediátrica/workflow/dependências: aberto, mergeable=true no momento da consulta.
- Nenhum PR ou branch foi alterado por esta fundação. Proteção da main não pôde ser consultada; não presumir que esteja ativa.
Revalidar GitHub antes de qualquer operação.
