# 10 - PLANO-DE-REMEDIACAO.md

# Plano de Remediação — Atlas do Generalista

## Identificação

- SHA inicial: `ecdf91924556930a32a4241e6ca8d9b622d2dcd9`
- Branch: `audit/full-atlas-audit`
- Data: 20 de dezembro de 2026

Este plano organiza os 21 achados da matriz (AUD-01 a AUD-21) em quatro horizontes. Conforme a política de correção, **nenhuma funcionalidade clínica de produção foi alterada**; este plano apenas propõe correções e testes de confirmação.

---

## Horizonte 1 — Correções imediatas (P1)

### AUD-01 — Déficit de Água Livre: idade default 40
- **Prioridade:** P1
- **Dependências:** nenhuma
- **Esforço estimado:** pequeno (1–2 h)
- **Risco de regressão:** baixo
- **Proposta:** adicionar `idade` às `entradas` da calculadora ou remover o default `40` e tratar idade ausente como dado faltante (`incompleto`), alertando que o fator de água corporal difere para >65 anos.
- **Critério de aceite:** com `{sodio, peso, sexo}` sem idade → `incompleto`; com idade 85 → fator ACT 0,5 (idoso), com idade 40 → fator 0,6.
- **Teste de confirmação:** reproduzir o teste diagnóstico D1 ajustado: ausência de idade deve gerar status `incompleto`; presença de idade=85 deve usar fator 0,5.

### AUD-02 — qSOFA: inferência automática de GCS
- **Prioridade:** P1
- **Dependências:** nenhuma
- **Esforço estimado:** pequeno (1–2 h)
- **Risco de regressão:** baixo
- **Proposta:** exigir `gcs` numérico explícito para a pontuação neurológica do qSOFA, ou marcar claramente o resultado como "inferido" quando derivado apenas de `consciencia`. Não pontuar com base em inferência silenciosa.
- **Critério de aceite:** `{fr, pas, consciencia}` sem gcs → não deve gerar pontuação baseada em inferência (ou sinalizar como inferido); `{fr, pas, gcs}` → pontuação normal.
- **Teste de confirmação:** reproduzir o teste diagnóstico D2 ajustado: com gcs ausente e consciencia preenchida, o resultado não deve somar 1 ponto de GCS por inferência (ou deve estar marcado como incompleto/inferido).

---

## Horizonte 2 — Próxima sprint (P2)

### AUD-03 — escapeHtml inconsistente em alertas da IDG
- **Prioridade:** P2
- **Dependências:** nenhuma
- **Esforço estimado:** pequeno (<1 h)
- **Risco de regressão:** baixíssimo
- **Proposta:** aplicar `escapeHtml` (já definido na mesma página) aos campos `title`, `description`, `immediateActionRequired`, `ruleReference` em `renderAlerts` (`idg.astro:595`), padronizando com o restante da página.
- **Critério de aceite:** nenhum conteúdo de alerta é injetado via `innerHTML` sem escape.
- **Teste de confirmação:** inspecionar que `escapeHtml` é aplicado antes de `innerHTML` em `renderAlerts`.

### AUD-04 — validadores inconsistentes (não rejeitam `undefined`)
- **Prioridade:** P2
- **Dependências:** nenhuma
- **Esforço estimado:** médio (4–6 h, várias calculadoras)
- **Risco de regressão:** baixo
- **Proposta:** padronizar todos os `validar` para verificar `typeof valor === 'number'` (e finitude) antes de comparações `<= 0` / `< 0`. Afetadas: osmolaridade-plasmatica, osmolaridade-efetiva, sodio-corrigido-glicemia, anion-gap, imc, shock-index, meld-3, rcri.
- **Critério de aceite:** todo `validar` rejeita explicitamente `undefined`, `null` e não-finitos com mensagem identificando o campo.
- **Teste de confirmação:** unit tests passando `undefined` para cada campo numérico e esperando erro de validação (ou `incompleto` via engine).

### AUD-05 — Peso ideal/peso predito sem altura mínima
- **Prioridade:** P2
- **Dependências:** nenhuma
- **Esforço estimado:** pequeno (<1 h)
- **Risco de regressão:** baixo
- **Proposta:** adicionar validação de altura ≥ 152,4 cm (limite da fórmula Devine) em `peso-ideal.ts` e `peso-predito.ts`, consistente com `peso-ajustado.ts:107`.
- **Critério de aceite:** altura < 152,4 cm gera erro de validação.
- **Teste de confirmação:** unit test com altura 100 cm esperando erro.

### AUD-06 — oráculos matemáticos independentes
- **Prioridade:** P2
- **Dependências:** nenhuma (novo trabalho de teste)
- **Esforço estimado:** grande (dias, por calculadora)
- **Risco de regressão:** nenhum (somente adição de testes)
- **Proposta:** acrescentar, para cada calculadora de escore/medida, testes com valores de entrada e resultado esperado extraídos de referência publicada (artigo original, MDCalc, calculadora de referência institucional), não reproduzindo a implementação.
- **Critério de aceite:** cada calculadora tem ao menos um teste contra valor de referência externa documentado.
- **Teste de confirmação:** suíte de testes verde com novos oráculos.

### AUD-07 — governança de revisão clínica
- **Prioridade:** P2
- **Dependências:** comitês clínicos externos
- **Esforço estimado:** grande (depende de revisores externos)
- **Risco de regressão:** nenhum (metadados apenas)
- **Proposta:** preencher `statusRevisao: 'revisado'` com `revisor` nomeado e data para cada calculadora e alerta IDG após revisão científica independente; rastrear no contrato.
- **Critério de aceito:** nenhuma calculadora/alerta fica `pendente_revisao` sem revisor e data.
- **Teste de confirmação:** auditoria de metadados (não funcional).

### AUD-08 — sexo inferido de texto livre (IDG)
- **Prioridade:** P2
- **Dependências:** nenhuma
- **Esforço estimado:** pequeno (<1 h)
- **Risco de regressão:** baixo
- **Proposta:** basear a filtragem de hipóteses por sexo (remoção de `gravidez_ectopica_rota`, questão de sangramento vaginal) exclusivamente no dado estruturado (`importedPatientContext.sexo`), removendo a inferência por regex sobre `freeTextDescription`.
- **Critério de aceite:** `inferPatientSex` usa apenas o campo estruturado.
- **Teste de confirmação:** unit test: texto livre com "homem" não altera a inferência se o campo estruturado não for masculino.

### AUD-09 — cobertura IDG (5/13 apresentações sem fluxo)
- **Prioridade:** P2
- **Dependências:** base de conhecimento clínico (hipóteses, questões, exames, alertas) para as apresentações faltantes
- **Esforço estimado:** grande (conteúdo clínico novo)
- **Risco de regressão:** nenhum (adição de módulos)
- **Proposta:** implementar módulos de conhecimento para dispneia, alteração de consciência, cefaleia aguda, síncope e choque, ou ocultá-las da navegação até terem fluxo funcional.
- **Critério de aceito:** apresentações sem módulo funcional não aparecem como ativas, ou possuem fluxo completo.
- **Teste de confirmação:** `hasFunctionalFlow` coerente com a exibição na UI.

### AUD-10 — ausência de testes de acessibilidade/interface no CI
- **Prioridade:** P2
- **Dependências:** decisão de arquitetura (instalar axe-core/Playwright como devDependencies)
- **Esforço estimado:** médio (configuração de CI)
- **Risco de regressão:** nenhum
- **Proposta:** adicionar ao `validate.yml` um job de acessibilidade (axe-core) e, opcionalmente, testes E2E de responsividade (Playwright) nos viewports 320–1920 px.
- **Critério de aceito:** CI executa verificação de acessibilidade em PRs a `main`.
- **Teste de confirmação:** job de a11y verde no CI.

---

## Horizonte 3 — Médio prazo (P3)

| ID | Proposta | Esforço | Critério de aceite |
|---|---|---|---|
| AUD-11 | Remover ou preencher a rota `quadro-específico` (não funcional) | pequeno | Rota não gera expectativa falsa ou é preenchida |
| AUD-12 | Substituir `curl` por download de release fixada ou remover a etapa se não for crítica | pequeno | ação de lint sem download externo não verificado, ou hash mantido |
| AUD-13 | Adicionar arquivo `LICENSE` na raiz | pequeno | `LICENSE` presente |
| AUD-14 | Adicionar `prefers-reduced-motion` ao CSS | pequeno | transições condicionadas à redução de movimento |
| AUD-15 | Testar responsividade nos viewports 320–1920 px (requer Playwright) | médio (com AUD-10) | relatório de viewports |
| AUD-16 | Remover `dompurify` se não for usada, ou documentar seu uso futuro | pequeno | `package.json` coerente com o uso real |
| AUD-17 | Adicionar varredura de dependências (npm audit / Dependabot / Code Scanning) | pequeno | CI varre vulnerabilidades |
| AUD-18 | Adicionar aviso técnico visível na exportação JSON psiquiátrica (ou criptografia) | médio | interface avisa que o JSON é texto aberto sem criptografia |

---

## Horizonte 4 — Melhorias estruturais (P4)

| ID | Proposta |
|---|---|
| AUD-19 | Adicionar CSS de impressão (`@media print`) para capítulos e formulários |
| AUD-20 | Adicionar notificação explícita (comentário no PR) em caso de falha do `validate.yml` |
| AUD-21 | (Informativo) Manter a garantia de que nenhum dado clínico sai do navegador; documentar no site |

---

## Matriz de esforço e risco (resumo)

| Horizonte | IDs | Esforço total estimado | Risco de regressão |
|---|---|---|---|
| 1 — Imediato | AUD-01, AUD-02 | pequeno | baixo |
| 2 — Próxima sprint | AUD-03 a AUD-10 | médio–grande | baixo |
| 3 — Médio prazo | AUD-11 a AUD-18 | pequeno–médio | baixo |
| 4 — Estrutural | AUD-19 a AUD-21 | pequeno | baixíssimo |

---

## Condição de encerramento da remediação

Cada item só é considerado resolvido quando:
1. A correção proposta está implementada (ou formalmente adiada com justificativa);
2. O teste de confirmação especificado passa;
3. O build local (`npm run build`) e a suíte de testes (`npm test`) permanecem verdes;
4. Não há novo commit direto em `main` (alterações via PR com checks aprovados).

Não há deploy automático decorrente deste plano.
