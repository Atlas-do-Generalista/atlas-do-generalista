# 01 - RELATORIO-EXECUTIVO.md

# Relatório Executivo — Auditoria Integral do Atlas do Generalista

## Identificação da auditoria

- **Objeto:** Atlas do Generalista (https://github.com/Atlas-do-Generalista/atlas-do-generalista)
- **SHA inicial:** `ecdf91924556930a32a4241e6ca8d9b622d2dcd9`
- **Branch de auditoria:** `audit/full-atlas-audit` (criada a partir de `fix/forms-validation-responsive-ui`)
- **Data:** 20 de dezembro de 2026
- **Ambiente:** Linux, Node.js, npm ci, vitest 5.0.5, Astro/Starlight
- **Ferramentas:** leitura estática de código, vitest (suite de 461 testes), build de produção Astro, testes diagnósticos reproduzíveis criados para a auditoria

---

## Estado geral do Atlas

O Atlas do Generalista é um site estático (Astro + Starlight) de educação médica e apoio à decisão clínica, executado inteiramente no navegador, sem backend, sem autenticação, sem analytics e sem transmissão de dados clínicos pela rede.

**Pontos fortes verificáveis:**
- Build de produção concluído com sucesso (16 páginas geradas).
- Suite de testes automatizada verde: 45 arquivos de teste, 461 casos passando.
- Arquitetura de cálculo modular com registry central, engine de abstenção, contratos clínicos e tipos TypeScript em modo strict.
- Tratamento consciente de `0`, `false`, `NaN` e `Infinity` no motor de cálculo (não confunde ausência com zero).
- Patient State com versionamento de esquema, proveniência por campo, timestamps, detecção de conflitos e persistência apenas em `sessionStorage` (aba, não sincroniza dispositivos).
- IDG com dois eixos (provável vs perigoso não deixar passar), alertas de segurança, critérios de exclusão, estimativa bayesiana explícita e não-interpretação generativa de linguagem natural.
- Nenhum `localStorage`, `IndexedDB`, cookie, analytics, `fetch` ou requisição de rede com dados clínicos no `src/`.
- CI/CD com testes e build bloqueando PRs para `main`; deploy apenas a partir de `main` com verificação de SHA não-estaleiro.

**Maturidade por dimensão (estimativa da auditoria):**

| Dimensão | Maturidade | Resumo |
|---|---|---|
| Arquitetura | Moderada | Modular e tipada, mas com acoplamento entre páginas e state parcial |
| Calculadoras | Moderada-Alta | 33 registradas, validações razoáveis, mas falhas de limite e inferências automáticas |
| IDG | Moderada | Dois eixos e alertas críticos; inferências automáticas e gaps de validação |
| Conteúdo clínico | Moderada | Referências citadas, mas grande parte `pendente_revisao`; sem revisão independente concluída |
| Formulários / UX | Moderada | Funcionais, feedback visual, mas inconsistências de escape em innerHTML |
| Acessibilidade | Não verificada | Nenhuma ferramenta automatizada (axe/Playwright) executada |
| Segurança da app | Boa | Sem eval, sem dados em rede, mas innerHTML inconsistente |
| Privacidade | Boa | Dados apenas no navegador; política condiz com o comportamento |
| CI/CD | Boa | Testes + build bloqueiam merge; deploy controlado |
| Documentação | Moderada | README, manuais e normas presentes; alguns capítulos sem revisor/DOI |

---

## Principais riscos (achados confirmados)

Abaixo, os achados mais relevantes com identificador resumido. Detalhes completos, evidências e recomendações estão nos relatórios 02–11 e na Matriz de Achados (09).

| ID resumido | Categoria | Problema | Arquivo | Gravidade | Confiança |
|---|---|---|---|---|---|
| AUD-01 | Clínico / Cálculo | Déficit de Água Livre aplica `idade = 40` por padrão sem declarar `idade` como entrada obrigatória; cálculo pode estar errado para idosos sem alertar | `src/lib/calc-engine/calculadoras/deficit-agua-livre.ts:14` | P1 | Confirmado |
| AUD-02 | Clínico / Cálculo | qSOFA infere GCS automaticamente a partir de `consciencia` (`confusao` → GCS 14 → 1 ponto) sem dado explícito | `src/lib/calc-engine/calculadoras/qsofa.ts:25` | P1 | Confirmado |
| AUD-03 | Segurança | `renderAlerts` da IDG injeta alertas via `innerHTML` sem `escapeHtml` (quebra de defense-in-depth; fonte atualmente hardcoded) | `src/pages/calculadora/idg.astro:595` | P2 | Confirmado |
| AUD-04 | Técnico / Validação | Vários `validar` usam `(dados.x as number) <= 0` que não rejeita `undefined` (osmolaridade, ânion gap, sódio corrigido, IMC, Shock Index, MELD 3.0) | vários arquivos em `src/lib/calc-engine/calculadoras/` | P2 | Confirmado |
| AUD-05 | Técnico / Manutenção | `peso-predito` e `peso-ideal` (fórmula Devine) não validam altura mínima (152,4 cm); geram valores absurdos para estaturas baixas | `peso-predito.ts`, `peso-ideal.ts` | P2 | Confirmado (leitura) |
| AUD-06 | Testes | Nenhuma calculadora possui testes independentes contra referência externa; todos reproduzem a própria implementação (caracterização) | `src/lib/calc-engine/__tests__/characterization/` | P2 | Confirmado |
| AUD-07 | Documentação / Clínico | Grande parte das calculadoras e alertas IDG está `pendente_revisao`; sem revisão científica independente concluída | `registry.ts`, `knowledge/modules/*.ts` | P2 | Confirmado |
| AUD-08 | UX | Rota `quadro-especifico` vazia (não funcional) mantida na navegação | `src/pages/calculadora/quadro-especifico.astro` | P3 | Confirmado |
| AUD-09 | Operacional | CI `atlas-autonomous-quality.yml` baixa `actionlint` via `curl` do GitHub (dependência externa no pipeline) | `.github/workflows/atlas-autonomous-quality.yml:47` | P3 | Confirmado |
| AUD-10 | Jurídico | Ausência de arquivo `LICENSE` na raiz | raiz do repositório | P3 | Confirmado (README já documenta) |

**Nenhum P0 (crítico) foi confirmado** nesta auditoria: não houve resultado clínico gravemente incorreto silencioso, não houve exfiltração de dados, não houve XSS explorável, não houve exposição de segredos.

---

## Problemas prioritários (para remediação imediata)

1. **AUD-01** — Corrigir ou documentar a inferência silenciosa de idade no Déficit de Água Livre (risco de dosagem incorreta de reposição hídrica em idosos).
2. **AUD-02** — Revisar a inferência automática de GCS no qSOFA; impedir pontuação quando o dado explícito não estiver disponível.
3. **AUD-03** — Aplicar `escapeHtml` de forma consistente em todos os `innerHTML` da IDG (defense-in-depth).
4. **AUD-06** — Acrescentar testes independentes (oráculos) que validem resultados das calculadoras contra valores de referência publicados, e não apenas contra a própria implementação.

---

## Recomendação estratégica

O Atlas está em boas condições técnicas gerais (build verde, testes verdes, arquitetura modular, privacidade respeitada). Os cinco pontos mais importantes para elevar a maturidade são:

1. **Fechar as inferências clínicas automáticas** nas calculadoras (idade padrão no Déficit de Água Livre, GCS inferido no qSOFA) — risco direto ao paciente.
2. **Completar a revisão científica independente** de calculadoras e alertas IDG, saindo do estado `pendente_revisao` para `revisado` com revisor datado.
3. **Padronizar a sanitização de saída** (`escapeHtml`) em todos os `innerHTML` do site, incluindo alertas da IDG.
4. **Adicionar oráculos matemáticos independentes** aos testes de calculadoras, validando contra referências publicadas em vez de reproduzir a implementação.
5. **Introduzir testes automatizados de acessibilidade e responsividade** (axe-core/Playwright) no CI, dado que a atual cobertura de interface é nula.

A missão de auditoria está **concluída em termos de levantamento e documentação**. Nenhuma alteração de funcionalidade clínica de produção foi realizada, conforme a política de correção.
