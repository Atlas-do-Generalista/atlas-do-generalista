# 06 - AUDITORIA-UX-ACESSIBILIDADE.md

# Auditoria de Experiência do Usuário, Formulários e Acessibilidade — Atlas do Generalista

## 1. Método e limite de execução

A missão requer testes de responsividade em 10 viewports (320 px a 1920 px) e avaliação de acessibilidade (WCAG 2.2 AA), preferencialmente com Playwright e axe-core.

**Não foi possível executar Playwright nem axe-core neste ambiente:** essas ferramentas não estão instaladas como dependências de desenvolvimento do projeto (`package.json` lista apenas `vitest`), e a política de correção veta a instalação de dependências que alterem desnecessariamente a arquitetura sem autorização. Portanto:

- **Responsividade:** não testada dinamicamente nos 10 viewports exigidos. Relatório baseado em inspeção estática de media queries e layouts.
- **Acessibilidade:** não declarada conformidade WCAG. Evidências são estáticas (atributos ARIA, labels, foco, landmarks) e não substituem teste com leitor de tela ou automação.

Tanto a ausência de teste de interface quanto a de acessibilidade estão registradas em `11 - LIMITACOES-DA-AUDITORIA.md`.

---

## 2. Inventário de formulários

| # | Página | Arquivo | Formulários / campos | Estado |
|---|--------|---------|----------------------|--------|
| 1 | Condição atual | `condicao-atual.astro` | Formulário clínico geral (sinais vitais, demografia, lab, gasometria, Glasgow, suporte, RCRI, Pádua, CIWA-Ar, etc.) + execução de calculadoras | Funcional |
| 2 | IDG | `idg.astro` | Sexo, idade, apresentações, texto livre, hipóteses iniciais, 15 exames iniciais, perguntas adaptativas (presente/ausente/desconhecido) | Funcional |
| 3 | Psiquiatria | `psiquiatria.astro` | Exame de estado mental, PHQ-9, EGPA, suicidabilidade, histórico por sessão, exportação/importação JSON | Funcional |
| 4 | Gestação | `gestacao.astro` | DUM/USG, altura, peso pré-gestacional/atual, PA, FC, FR, temperatura, SpO2, consciência, alertas obstétricos (checkboxes) | Funcional |
| 5 | Criança | `crianca.astro` | Datas, antropometria, sinais vitais, suplementação, sinais de alerta | Funcional |
| 6 | Emergência pediátrica | `emergencia-pediatrica.astro` | ABCDE, sinais de ameaça | Funcional |
| 7 | Unificada | `unificada.astro` | Condição atual + IDG integradas | Funcional |
| 8 | Quadro específico | `quadro-especifico.astro` | Vazio (não funcional) | Não funcional |

### 2.1 Estados de formulário verificados estaticamente
- **Estado inicial:** formulários exibem placeholders e campos vazios; `condicao-atual` hidrata a partir do Patient State (`populateFormFromSession`) sem gravar durante hidratação (`form-sync.ts` bloqueia gravações enquanto `isHydrating()`).
- **Após preenchimento:** `syncChanges` grava apenas campos alterados, com proveniência `manual` e timestamp; derivados são renovados em cascata.
- **Após limpeza:** `removeGeneralFields` remove campos e metadados, invalida derivados, registra `data_removed` na linha do tempo. `clearPatientSession` limpa sessionStorage.
- **Após erro:** o engine retorna `incompleto` ou `erro` com mensagem identificando o campo (ex: `resolverEntradasComTipoInvalido` nomeia o campo com sentinela textual; `validar` de cada calculadora nomeia o campo).
- **Campos condicionais:** `condicao-atual` mostra/oculta painel de vasoativos conforme select (`vasoativos_em_uso`); `gestacao` mostra painéis conforme idade gestacional.
- **Botões:** todos `<button type="button">` com tipo explícito; nenhum botão sem funcionalidade identificado nos scripts lidos.
- **Exportação:** psiquiatria exporta/importa JSON (texto aberto, sem criptografia — declarado); IDG copia síntese SOAP para área de transferência (`navigator.clipboard`).
- **Impressão:** não há CSS `@media print` específico identificado; impressão segue o layout da página (não verificado).
- **Feedback visual:** badges de gravidade (crítico/alerta/atenção/normal), painéis de alerta (ok/warning/danger em gestacao), toasts de cópia, mensagens de erro inline em condicao-atual (`errorsList`).

### 2.2 Navegação
- Navegação lateral do Starlight (8 Livros + link `/calculadora/`).
- Breadcrumbs implícitos via links de "Voltar".
- Nenhuma navegação quebrada identificada nas rotas geradas pelo build (16 páginas geradas com sucesso).
- `quadro-especifico` está na navegação da home do Motor mas é vazio (expectativa falsa).

---

## 3. Acessibilidade — evidências estáticas

### 3.1 Elementos positivos identificados

| Critério WCAG 2.2 AA | Evidência no código | Status |
|---|---|---|
| Nomes acessíveis / labels | `<label for=...>` associado a inputs (`idg-patient-sex`, `idg-patient-age`, exames iniciais, campos de condicao-atual) | Parcialmente presente |
| Labels visíveis | Labels presentes nos formulários | Presente |
| Foco visível | `.category-card:focus-visible` (outline 3px) em `index.astro` | Presente (home do Motor) |
| Ordem de tabulação | Fluxo natural do HTML; sem `tabindex` positivo estranho identificado | Não verificado dinamicamente |
| Landmarks | `<main>`, `<header>`, `<section>` usados nas páginas de calculadora | Presente |
| Hierarquia de títulos | h1 → h2 → h3 → h4 nas páginas (SOAP usa h4 dentro de blocos) | Presente |
| ARIA | `aria-pressed` nos chips de apresentação IDG; `aria-describedby` no textarea do IDG; `role="status"` (`presentation-feedback`); `role="alert"` (`idg-render-error`) | Presente |
| Regiões live | `aria-live="assertive"` no contêiner de alertas de segurança IDG; `aria-live="polite"` no feedback de apresentações | Presente |
| Mensagens de erro | Erros do engine nomeiam o campo problemático; renderizados em `errorsList`/`incompleteList` em condicao-atual | Presente |
| Ampliação de texto | Unidades relativas (`rem`, `clamp`, `vw`) em títulos; não há bloqueio de zoom identificado | Não verificado dinamicamente |
| Redução de movimento | Não há declaração `prefers-reduced-motion` identificada | Ausente (observação) |
| Decorativos ocultos | `aria-hidden="true"` em ícones e setas de categoria | Presente |

### 3.2 Falhas e lacunas identificadas

**AUD-03 (P2, Confirmado):** `renderAlerts` da IDG injeta alertas via `innerHTML` sem `escapeHtml` (`idg.astro:595`). Embora a fonte seja hardcoded (não explorável hoje), quebra o defense-in-depth e é inconsistente com o restante da página, que usa `escapeHtml` (SOAP, detalhamento de cálculo).

**A11y não testado dinamicamente:** não há leitura de ordem de tabulação real, contraste de cores, navegação apenas por teclado, ou leitor de tela. Não há teste automatizado de acessibilidade no CI (`validate.yml` executa apenas `npm test` e `npm run build`).

**`prefers-reduced-motion`:** não identificado no CSS (as transições de `:hover`/`transform` não são condicionadas à redução de movimento).

**Contraste:** não verificável estaticamente (depende das variáveis CSS do Starlight renderizadas).

---

## 4. Responsividade — evidências estáticas

### 4.1 Media queries identificadas

| Arquivo | Breakpoint | Comportamento |
|---|---|---|
| `index.astro` | `@media (max-width: 760px)` | `category-grid` passa de 2 colunas para 1 coluna; `category-card` min-height removida |
| Outras páginas | Não foram encontradas media queries adicionais nos trechos lidos | Layout segue o Starlight (responsivo por padrão) |

O Starlight fornece um layout base responsivo (navegação lateral que se adapta, tipografia com `clamp`). As páginas de calculadora usam `clamp()` para títulos e layouts flex/grid.

### 4.2 Viewports exigidos pela missão (não testados dinamicamente)

320, 360, 375, 390, 430, 768, 1024, 1280, 1440, 1920 px.

**Não testados.** A inspeção estática mostra apenas um breakpoint explícito (760 px) na home do Motor. Não há evidência de overflow horizontal, elementos cortados ou tabelas inutilizáveis em nenhum viewport específico, pois não foi possível renderizar e inspecionar.

Itens de risco potencial para telas pequenas (hipótese, não confirmada):
- Tabelas de exames/vacinas da gestação (`gestacao.astro` renderiza `<table>` via innerHTML) podem overflow em telas < 360 px se não houver wrapper com scroll.
- A IDG tem grid de duas colunas (workspace-grid) que pode apertar em < 768 px.

---

## 5. Formulários — navegação por teclado e assistiva

- Todos os controles são elementos nativos (`<input>`, `<select>`, `<textarea>`, `<button>`), portanto focáveis por teclado nativamente.
- Os chips de apresentação da IDG são `<button>` com `aria-pressed` — acessíveis por teclado.
- Os botões de resposta das perguntas adaptativas (Presente/Ausente/Desconhecido) são `<button>` com `data-fid`/`data-val` — acessíveis por teclado.
- Não foi identificado `tabindex` negativo ou positivo que quebre a ordem natural.
- Não há confirmação de leitor de tela (NVDA/JAWS/VoiceOver) — não testado.

---

## 6. Achados de UX/Acessibilidade

| ID | Categoria | Problema | Arquivo | Gravidade | Confiança |
|---|---|---|---|---|---|
| AUD-03 | Segurança / Acessibilidade | `innerHTML` sem `escapeHtml` em alertas de segurança da IDG (defense-in-depth inconsistente) | `idg.astro:595` | P2 | Confirmado |
| AUD-14 | Acessibilidade | Nenhum teste automatizado de acessibilidade (axe) ou de interface (Playwright) no CI ou local | `validate.yml`, `package.json` | P2 | Confirmado |
| AUD-15 | Acessibilidade | Não há declaração `prefers-reduced-motion`; transições de hover não condicionadas | CSS das páginas | P3 | Confirmado (leitura) |
| AUD-16 | UX | Rota `quadro-especifico` vazia mantida na navegação (expectativa falsa) | `quadro-especifico.astro` | P3 | Confirmado |
| AUD-17 | UX / Responsividade | Apenas um breakpoint explícito (760 px); viewports 320–1920 px não testados dinamicamente | várias páginas | P3 | Não verificável (sem ferramenta) |
| AUD-18 | UX | Sem CSS de impressão (`@media print`) específico identificado | várias páginas | P4 | Não verificável |

---

## 7. Conclusão da auditoria UX/Acessibilidade

Os formulários são funcionais, com estados inicial/preenchido/limpo/erro coerentes, feedback visual de gravidade, botões com tipo explícito e exportação JSON/clipboard. Elementos de acessibilidade básicos (labels, ARIA, foco visível, regiões live, landmarks) estão presentes nos trechos inspecionados. **Não há evidência suficiente para declarar conformidade com WCAG 2.2 AA**, e os 10 viewports exigidos não foram testados dinamicamente. A principal ação é introduzir testes automatizados de acessibilidade e responsividade no CI.
