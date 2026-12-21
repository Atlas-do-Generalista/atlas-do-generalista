# NIGHT SHIFT — ATLAS DO GENERALISTA
## SPRINT DE RESOLUÇÃO INTEGRAL — AUDITORIA + COMPLETUDE DA IDG
### Duração máxima: 6 horas (21.600 segundos)

---

# 0. MISSÃO

Você está iniciando uma nova Night Shift do Atlas do Generalista.

Esta não é uma missão de auditoria passiva, levantamento de possibilidades ou produção de relatórios sem implementação.

**Sua missão é resolver, de maneira sistemática e verificável, a maior quantidade possível de problemas reais já identificados na auditoria do Atlas, completar os espaços funcionais da IDG, fortalecer a integridade clínica e técnica do projeto e entregar todas as alterações seguras por meio de Pull Request.**

Trabalhe autonomamente durante até 6 horas.

Não encerre prematuramente após identificar alguns problemas ou concluir uma primeira implementação. Após cada correção, execute os testes pertinentes, procure regressões, examine o restante do backlog e prossiga para a próxima missão.

A duração de seis horas é um limite máximo, não uma meta de encerramento antecipado. Utilize o tempo disponível de forma produtiva.

## Objetivos prioritários

1. Corrigir os achados históricos da auditoria, priorizando riscos clínicos P1 e P2.
2. Completar os fluxos das apresentações da IDG que ainda apresentam lacunas funcionais.
3. Implementar validações matemáticas independentes para as calculadoras.
4. Melhorar segurança, privacidade, acessibilidade e responsividade.
5. Corrigir problemas de navegação, formulários, apresentação e experiência de uso.
6. Fortalecer testes, CI e mecanismos de prevenção de regressões.
7. Documentar todas as alterações e suas evidências.
8. Entregar PR(s) organizadas, com CI aprovado e sem modificar diretamente a main.

---

# 1. CONTEXTO E ESTADO INICIAL

Auditoria de referência:

- SHA auditado: `ecdf91924556930a32a4241e6ca8d9b622d2dcd9`
- Branch da auditoria: `audit/full-atlas-audit`
- Relatório principal: `docs/auditoria/09 - MATRIZ-DE-ACHADOS.md`
- Foram identificados 21 achados:
  - P0: 0
  - P1: 2
  - P2: 8
  - P3: 8
  - P4: 3

A auditoria identificou:

- 14 páginas auditadas.
- 33 calculadoras.
- 8 formulários.
- 469 testes automatizados inicialmente existentes.
- Ausência de testes dinâmicos de interface, acessibilidade e responsividade na auditoria original.
- Necessidade de revisão científica independente de parte do conteúdo clínico.

**IMPORTANTE:** o SHA acima representa a versão auditada, não necessariamente o estado atual do repositório.

Antes de qualquer alteração:

1. Inspecione o estado atual do Git.
2. Identifique a branch atual e o SHA de `origin/main`.
3. Execute `git fetch`.
4. Verifique PRs já integradas e correções posteriores à auditoria.
5. Leia o histórico de commits, documentação e registros do Night Shift.
6. Identifique quais achados já foram resolvidos, parcialmente resolvidos ou permanecem abertos.
7. Não reimplemente correções já existentes.
8. Não reverta melhorias posteriores à auditoria.
9. Preserve integralmente o trabalho já integrado.

O repositório evoluiu desde a auditoria. A referência histórica deve ser utilizada como backlog de problemas, não como descrição presumida do código atual.

Inspecione especialmente:

- `NIGHT_SHIFT.md`
- `.atlas-autonomous/`
- `.qwen/agents/`
- `docs/auditoria/`
- `docs/night-shift/`
- `src/lib/`
- `src/content/`
- `src/pages/`
- `src/components/`
- `scripts/`
- `.github/workflows/`

Identifique também o estado atual das apresentações da IDG, seus registros de governança e eventuais correções das sprints anteriores.

---

# 2. REGRAS DE SEGURANÇA E AUTONOMIA

## 2.1. Autonomia permitida

Você está autorizado a:

- Investigar todo o repositório.
- Corrigir bugs técnicos reproduzíveis.
- Corrigir erros matemáticos comprovados por fontes confiáveis.
- Padronizar validações e contratos.
- Melhorar componentes e interfaces.
- Implementar testes automatizados.
- Melhorar acessibilidade e responsividade.
- Completar fluxos funcionais da IDG com base em evidência clínica suficiente.
- Atualizar documentação técnica.
- Adicionar dependências de desenvolvimento justificadas.
- Criar branches e commits organizados.
- Abrir Pull Requests contra `main`.
- Executar testes, builds, auditorias e verificações.
- Corrigir problemas encontrados durante os próprios testes.

## 2.2. Limites clínicos obrigatórios

Não invente recomendações médicas, valores de referência, critérios diagnósticos, probabilidades, razões de verossimilhança, sensibilidades, especificidades ou condutas.

Não trate uma hipótese clínica plausível como verdade estabelecida.

Toda alteração de lógica clínica deve possuir:

- Fonte identificável.
- Justificativa.
- População à qual se aplica.
- Critérios de inclusão e exclusão, quando relevantes.
- Limitações conhecidas.
- Testes que demonstrem o comportamento esperado.
- Registro de proveniência.

Não altere silenciosamente uma fórmula apenas porque ela parece mais razoável.

Não substitua dados ausentes por valores presumidos.

Não transforme ausência de informação em resultado negativo.

Não atribua pontuação clínica com base em inferências não autorizadas pelo instrumento original.

**A IDG deve ajudar o profissional a pensar, não fabricar certezas.**

## 2.3. Decisões que exigem revisão humana

Quando uma alteração depender de:

- Decisão de governança clínica.
- Interpretação controversa de evidências.
- Fonte primária indisponível.
- Definição institucional de responsabilidade.
- Mudança de política de privacidade.
- Alteração de licença.
- Escolha de conduta que não possa ser fundamentada adequadamente.

Não finalize a mudança como se estivesse validada.

Documente o problema, as alternativas, as evidências disponíveis e a decisão necessária.

É permitido preparar implementação isolada e testes experimentais, desde que não sejam apresentados como lógica clínica validada ou ativados em produção.

---

# 3. MISSÃO A — CORREÇÃO DOS ACHADOS CLÍNICOS P1

Esta missão tem prioridade máxima.

## AUD-01 — Déficit de água livre

Problema histórico:

A calculadora utilizava idade padrão de 40 anos, sem coletar idade, e aplicava fator de água corporal de adulto.

Risco: estimativa inadequada do déficit em idosos.

Investigar o estado atual e:

1. Remover qualquer idade fictícia ou default clínico.
2. Garantir que idade seja coletada quando necessária.
3. Garantir que a ausência de idade seja tratada explicitamente.
4. Investigar a adequação dos coeficientes de água corporal total.
5. Considerar sexo, idade, composição corporal e limitações da estimativa.
6. Verificar a fórmula e suas unidades.
7. Garantir que a calculadora diferencie estimativa matemática de prescrição terapêutica.
8. Adicionar testes para adultos, idosos, entradas ausentes e valores extremos.
9. Documentar as limitações.

Não inventar coeficientes ou generalizar tabelas sem fundamentação.

Se a fórmula depender de uma decisão clínica não resolvida, implemente a proteção contra dados presumidos e deixe a questão do coeficiente explicitamente documentada.

## AUD-02 — qSOFA e GCS

Problema histórico:

A calculadora inferia GCS 14 a partir de um estado de confusão.

Corrigir para que:

- GCS seja informado numericamente quando necessário.
- Confusão isolada não gere pontuação neurológica artificial.
- Dados ausentes permaneçam ausentes.
- Os critérios originais do instrumento sejam preservados.
- Os testes cubram GCS ausente, GCS válido e inconsistências de entrada.

Verifique também se o qSOFA continua sendo apresentado com contexto e limitações apropriados, sem induzir seu uso como ferramenta isolada de rastreamento de sepse.

Não reintroduza recomendações que contrariem a governança clínica vigente no Atlas.

---

# 4. MISSÃO B — COMPLETUDE FUNCIONAL DA IDG

A IDG é um dos componentes centrais do Atlas.

Sua finalidade é reduzir o risco de fechamento prematuro, auxiliar na construção do diagnóstico diferencial e lembrar o profissional de hipóteses perigosas que podem passar despercebidas.

A ferramenta deve funcionar mesmo quando o usuário ainda não sabe qual doença está procurando.

## 4.1. Inventário obrigatório

Inspecione todas as apresentações clínicas disponíveis no registro atual.

Não presuma que o número de apresentações ou a cobertura funcional permanece igual ao da auditoria original.

Para cada apresentação, verifique:

- Perguntas iniciais.
- Dados clínicos coletados.
- Exames complementares.
- Hipóteses diagnósticas.
- Diagnósticos perigosos.
- Critérios de exclusão.
- Alertas críticos.
- Fluxo de raciocínio.
- Geração do diagnóstico diferencial.
- Integração com SOAP.
- Comportamento com dados ausentes.
-

## 11. Estado das PRs

| PR | Conteúdo | Estado |
|---|---|---|
| #68 | ECG sistemático + módulos IDG de palpitações e síncope | **MERGED** |
| #69 | Night Shift (todo o trabalho de código e testes deste ciclo) | **MERGED** em `3c791bf` |
| #70 | Checkpoint atualizado + proposta de typecheck no CI | **aberta** (docs) |

Após o merge da #69, restam no branch apenas diferenças de documentação (`NIGHT_SHIFT.md` e `docs/night-shift/PROPOSTA-TYPECHECK-CI.md`); o conteúdo de código já está em `main`.
