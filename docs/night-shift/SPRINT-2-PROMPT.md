# Sprint 2 — Prompt Completo (priorizado pelos findings reais da Sprint 1)

> **Status:** este documento é o briefing da Sprint 2. Nada foi implementado antecipadamente.

---

## Missão

Evoluir o Atlas Night Shift Foundation (Sprint 1) corrigindo primeiro os problemas reais de legibilidade/contraste, depois ampliando a cobertura de investigação e, por fim, propondo uma identidade visual editorial própria para o Atlas.

Prioridade absoluta: **segurança clínica e legibilidade**. Prioridade visual: identidade concebida para o Atlas, não template.

## Contexto herdado da Sprint 1

- Fundação em `scripts/night_shift/` (orquestrador, registro, deduplicação, histórico, comparação, relatórios MD/JSON, 46 testes).
- Execução real de 2026-12-20 gerou **18 findings**, todos no domínio `readability_contrast`, com P1/P2.
- 9 domínios de investigação ainda são `pending` (contratos definidos, sem investigação profunda).
- Não há Playwright/axe-core no ambiente; a verificação de contraste é programática.

## Frente 1 (P0/P1) — Corrigir a legibilidade e o contraste

Findings reais a resolver (IDs estáveis `NS-CON-*`, ver `.atlas-autonomous/reports/night-shift/`):

1. **SOAP (Subjetivo/Objetivo/Avaliação/Plano) ilegível nos dois temas.**
   - Causa-raiz: `color: var(--sl-color-white)` em `.soap-block h4` e `.soap-letter`.
   - Razões medidas: 1,03:1 (claro) e 1,02:1 (escuro).
   - Correção: usar `--sl-color-text` (ou token semântico de texto), nunca `--sl-color-white`.
2. **Alerta de segurança cognitiva ilegível.**
   - Causa-raiz: `color: var(--sl-color-gray-1)` no parágrafo do banner âmbar.
   - Razões: 1,00:1 (claro) e 1,10:1 (escuro).
   - Correção: token de texto apropriado + fundo de alerta com contraste garantido.
3. **Alerta crítico no tema escuro: 4,20:1** (`--atlas-critical` sobre `--atlas-critical-soft`).
   - Correção: recalibrar o par para ≥ 4,5:1 sem perder o significado de risco.
4. **Mesmo padrão em outras páginas** (`psiquiatria`, `condicao-atual`, `crianca`, `index`): substituir todos os usos de `--sl-color-white`/`gray-1` como texto.

Critérios de aceite:
- [ ] Nenhum uso de token de superfície como cor de texto.
- [ ] Todos os pares de `THEME-MATRIX.md` ≥ 4,5:1 (ou exceção WCAG documentada com justificativa).
- [ ] Testes automatizados de contraste por componente (SOAP, alertas, formulários) nos dois temas.
- [ ] Nenhuma alteração de texto clínico, conduta ou critério.
- [ ] Reexecutar o Night Shift e confirmar findings resolvidos (sem regressões).

## Frente 2 (P1) — Validação de interface real

- Instalar (com aprovação do proprietário) Playwright + axe-core como devDependencies.
- Capturar screenshots antes/depois nos viewports 320, 375, 768, 1024, 1440, 1920 px.
- Executar axe em todas as páginas, temas claro e escuro.
- Registrar regressões como findings via Night Shift.
- Se não houver ambiente com navegador, manter a limitação registrada e não declarar validação.

## Frente 3 (P2) — Implementar os domínios de investigação pendentes

Ordem sugerida (uma por PR pequena, mantendo o contrato da Sprint 1):
1. `forms_components` (labels, associação de erros, campos sem função, estados, dados perdidos).
2. `ux_accessibility` (foco, teclado, alvos de toque, overflow por viewport).
3. `calculators` (limites, unidades, oráculos independentes contra referências publicadas).
4. `idg` (ausência ≠ negativo, triggerMode, falso negativo perigoso, dois eixos).
5. `security_privacy` (XSS, segredos, dados clínicos em rede, permissões).
6. `engineering` (duplicação, acoplamento, código morto, pontos únicos de falha).
7. `evidence` (referências rastreáveis, versão, estado de revisão).
8. `medical_content` e `pediatrics_obstetrics` (somente leitura; achados escalam para revisão clínica).

Regras:
- Um domínio pendente **nunca** pode ser reportado como "sem findings".
- Falha de auditor não pode marcar findings antigos como corrigidos.
- Findings clínicos exigem revisão humana antes de qualquer correção.

## Frente 4 (P2/P3) — Identidade visual editorial própria

Referência estética a estudar: **Soft Paper** (https://github.com/nickmilo/soft-paper).

**Natureza da referência:** estudo estético, não tema pronto para instalação.

Requisitos:
- Estudar: estética editorial e sensação de papel; superfícies marfim/areia/cinza quente; serifada nos títulos + tipografia de alta legibilidade no conteúdo; hierarquia discreta e elegante; interface acolhedora sem perder aparência de ferramenta médica profissional.
- **NÃO importar diretamente o CSS do Soft Paper** sem avaliação técnica e jurídica da licença **GPL-3.0**.
- Preservar identidade e funcionalidade do Atlas.
- Não comprometer legibilidade de textos clínicos.
- Preservar semântica de alertas, riscos e condutas.
- Desenvolver temas claro e escuro de forma independente e consistente.
- Atender **WCAG 2.2 AA**.
- Validar formulários, alertas, tabelas, cards e componentes do IDG.

**Processo obrigatório:** apresentar primeiro uma proposta visual (paleta, tipografia, tokens, componentes de referência e screenshots de protótipos) **antes de implementar**. A decisão final de adoção é submetida ao proprietário.

Critérios de aceite:
- [ ] Proposta documentada em `docs/design/` com justificativa.
- [ ] Nenhum CSS de terceiros copiado.
- [ ] Nenhuma alteração visual antes da aprovação.
- [ ] Após aprovação: contraste AA comprovado por testes e matriz de temas.

## Restrições invioláveis

- Descoberta e investigação em modo somente leitura.
- Sem ampliação automática de allowlists.
- Sem alteração autônoma em `src/lib/**`, `src/content/**` ou `src/pages/**`.
- Sem publicação clínica autônoma; sem merge automático no Night Shift.
- Sem acesso a dados reais de pacientes; sem PII/PHI em logs, fixtures ou relatórios.
- Sem alteração de permissões, workflows ou políticas sem PR humana.
- Qualquer estado desconhecido bloqueia a etapa seguinte.

## Entregáveis da Sprint 2

1. Correções de contraste com testes e evidência.
2. Relatório de acessibilidade/interface (ou limitação explícita).
3. Pelo menos 3 novos domínios implementados com testes.
4. Proposta de identidade visual (documento + protótipo), se aprovada a fase de proposta.
5. Atualização do registro de findings (novos/recorrentes/regressões/corrigidos).
6. Relatório final com SHA inicial/final, branch, PR, testes, limitações e riscos residuais.

## Definição de pronto

- Build e testes existentes verdes.
- Night Shift reexecutado sem regressões introduzidas.
- Findings corrigidos marcados como `fixed` apenas com evidência de execução.
- Nenhuma validação visual declarada sem tê-la executado.
- Nenhum merge automático.
