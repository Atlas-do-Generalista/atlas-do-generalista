# ATLAS NIGHT SHIFT — CONTINUOUS IMPROVEMENT PROGRAM
## Programa de evolução contínua do motor clínico, integridade, interface e completude funcional

### MISSÃO

Transformar o Atlas do Generalista em uma plataforma de apoio à decisão clínica progressivamente mais robusta, completa, segura, legível e confiável.

Não se trata de uma sprint convencional nem de uma simples auditoria.

Trata-se de um programa iterativo de melhoria contínua, inspirado no ciclo de trabalho do Night Shift do SeloClínico.

O agente deverá:

1. Investigar o estado real do repositório.
2. Identificar problemas e oportunidades concretas.
3. Priorizar pelo risco e impacto.
4. Implementar melhorias verificáveis.
5. Executar testes.
6. Submeter as alterações a auditoria independente.
7. Corrigir os novos problemas encontrados.
8. Repetir o ciclo até esgotar as entregas executáveis e demonstrar resolução dos findings.

**Não parar depois de produzir um relatório. Não parar depois da primeira implementação. Não parar depois de uma bateria de testes passar.**

A conclusão depende de evidências e critérios de aceite, não da quantidade de horas trabalhadas, commits ou arquivos modificados.

---

# 1. REGRAS INICIAIS E PROTEÇÃO DO REPOSITÓRIO

Antes de qualquer alteração:

- Identificar SHA atual da `main`.
- Identificar branches locais e remotas.
- Identificar PRs abertas, especialmente a PR #68, verificando seu estado real.
- Inspecionar os worktrees existentes.
- Identificar processos e agentes que possam estar trabalhando no repositório.
- Verificar arquivos modificados e alterações não commitadas.
- Identificar workflows e agentes autônomos já existentes.
- Ler a documentação de governança clínica.
- Identificar o estado real da infraestrutura Night Shift Foundation.

Não sobrescrever trabalho de outro agente.

Não executar operações destrutivas em worktrees.

Não realizar `reset --hard`, force push, exclusão de branches ou limpeza indiscriminada.

Não assumir que uma funcionalidade está ausente apenas porque não foi encontrada na primeira inspeção.

Reutilizar a infraestrutura existente sempre que tecnicamente apropriado.

Criar uma branch de trabalho isolada, baseada na `main` atualizada.

Não fazer deploy.

Não fazer merge automático.

Criar PRs direcionadas à `main`, com escopo e evidências claros.

Se houver trabalho anterior ainda não integrado, preservar sua autoria e histórico.

---

# 2. CHECKLIST PERSISTENTE E CONTROLE DE PROGRESSO

Criar na raiz um arquivo:

`NIGHT_SHIFT.md`

Esse documento será o registro persistente da missão.

Deverá conter:

- Estado inicial do projeto.
- SHA de referência.
- Inventário de findings.
- Missões e prioridades.
- Agentes responsáveis.
- Dependências.
- Bloqueios.
- Evidências.
- Arquivos afetados.
- Testes realizados.
- Histórico de decisões.
- Estado das PRs.
- Riscos residuais.

Cada missão deverá possuir um identificador estável.

Estados permitidos:

- `pending`
- `investigating`
- `in_progress`
- `testing`
- `independent_review`
- `blocked`
- `resolved`
- `verified`
- `deferred_with_justification`

Distinguir obrigatoriamente:

- Encontrado.
- Implementado.
- Testado.
- Auditado independentemente.
- Verificado como resolvido.

Um finding só poderá receber `verified` quando houver evidência reproduzível de resolução.

Não marcar como resolvido apenas porque o código foi alterado.

Atualizar `NIGHT_SHIFT.md` ao final de cada ciclo e antes de qualquer interrupção.

Se o tempo ou orçamento se esgotar, salvar o estado e produzir um checkpoint que permita retomada sem repetir trabalho.

---

# 3. FRENTE A — MOTOR DE DECISÃO CLÍNICA

## Objetivo

Investigar profundamente o motor de decisão clínica do Atlas e propor melhorias reais de arquitetura, raciocínio, segurança e utilidade prática.

Não se limitar a refatorações cosméticas.

O objetivo é que o motor ajude o generalista a reconhecer possibilidades diagnósticas importantes, inclusive aquelas que não foram inicialmente consideradas.

A filosofia permanece:

**A medicina é reduzir a probabilidade de estar errado. O sistema deve ajudar a evitar o "putz, não pensei nisso".**

## 3.1. Auditoria arquitetural

Inspecionar:

- `src/lib/idg/`
- `src/lib/calc-engine/`
- `src/lib/patient-state/`
- `src/lib/context-engine/`
- `src/lib/clinical-assessment/`
- `src/lib/clinical-governance/`
- Adaptadores.
- Registries.
- Contratos.
- Apresentações.
- Persistência em memória.
- Integração entre calculadoras e IDG.
- Composição dos diferenciais.
- Geração de alertas.
- Resumos clínicos e SOAP.

Mapear o fluxo completo:

Entrada de dados → validação → contexto clínico → hipóteses → avaliação de risco → diferenciais → alertas → síntese → conduta sugerida.

Identificar acoplamentos, duplicações, inconsistências e pontos em que a informação clínica é perdida.

## 3.2. Melhorias reais a investigar

Avaliar e implementar, quando sustentado tecnicamente:

1. Separação rigorosa entre probabilidade diagnóstica e periculosidade.
2. Representação explícita de incerteza.
3. Preservação de dados ausentes como desconhecidos.
4. Prevenção de inferências indevidas.
5. Identificação de contradições nos dados de entrada.
6. Detecção de informações insuficientes para uma conclusão.
7. Identificação de diagnósticos graves não considerados inicialmente.
8. Diferenciação entre ausência de evidência e evidência de ausência.
9. Rastreabilidade de cada hipótese.
10. Justificativas transparentes para alertas.
11. Identificação de sinais de alarme.
12. Detecção de combinações perigosas de achados.
13. Revisão de interações entre apresentações clínicas.
14. Controle de duplicação de diagnósticos.
15. Melhor tratamento de dados temporais e evolução clínica.
16. Prevenção de fechamento prematuro.
17. Consistência entre dados inseridos, cálculos e síntese.
18. Tratamento adequado de resultados conflitantes.

Não implementar todos esses mecanismos indiscriminadamente.

Para cada proposta, demonstrar:

- Problema atual.
- Limitação observada.
- Solução proposta.
- Benefício esperado.
- Riscos introduzidos.
- Testes necessários.
- Evidência de que a solução realmente melhora o comportamento.

## 3.3. Raciocínio bayesiano e diagnóstico diferencial

Auditar a implementação existente de:

- Probabilidade pré-teste.
- Razões de verossimilhança.
- Atualização de probabilidade.
- VPP e VPN.
- Sensibilidade e especificidade.
- Tratamento de dados ausentes.
- Dependência entre evidências.
- Limitações de calculadoras e regras clínicas.

Verificar se os cálculos matemáticos estão corretos e se as interpretações são compatíveis com os dados disponíveis.

Evitar multiplicar razões de verossimilhança de achados dependentes como se fossem independentes.

Não apresentar probabilidades numéricas sem fundamentação adequada.

Distinguir:

- Evidência quantitativa.
- Estimativa qualitativa.
- Regra clínica.
- Heurística operacional.
- Hipótese não validada.

## 3.4. Segurança do raciocínio

Investigar situações em que o motor:

- Elimina prematuramente diagnósticos perigosos.
- Confunde ausência de registro com resultado negativo.
- Trata dados incompletos como normais.
- Produz alertas sem justificativa.
- Deixa de alertar diante de sinais de alto risco.
- Produz falsa precisão.
- Apresenta um diagnóstico provável como confirmado.
- Recomenda conduta sem dados suficientes.
- Confunde gravidade com probabilidade.
- Não reconhece instabilidade clínica.

Desenvolver testes adversariais e cenários clínicos sintéticos.

Incluir casos em que:

- A apresentação é atípica.
- O paciente possui múltiplas comorbidades.
- Há dados contraditórios.
- O sinal clássico está ausente.
- O dado mais importante não foi informado.
- Uma condição rara, porém perigosa, precisa permanecer no diferencial.
- Um achado aparentemente benigno pode ocultar uma emergência.

Não utilizar dados reais de pacientes.

## 3.5. Avaliação do valor real do motor

Além de testes unitários, criar cenários de avaliação que verifiquem:

- Se o motor identifica diagnósticos relevantes.
- Se preserva diagnósticos perigosos.
- Se evita falsos negativos por dados ausentes.
- Se evita falsos positivos injustificados.
- Se diferencia probabilidade e periculosidade.
- Se explica por que determinada hipótese foi incluída.
- Se reconhece quando não há informação suficiente.

Criar um conjunto de casos sintéticos de referência com resultados esperados e justificativas clínicas.

Sempre que possível, estabelecer oráculos matemáticos independentes.

Não considerar aumento do número de diagnósticos como melhoria automática.

A qualidade do diferencial deverá ser avaliada por pertinência, segurança, justificativa e capacidade de identificar situações importantes.

---

# 4. FRENTE B — COMPLETUDE CLÍNICA E FUNCIONAL

## Objetivo

Identificar e eliminar lacunas reais do Atlas.

Auditar todas as apresentações, calculadoras, páginas, formulários, fluxos e componentes.

## 4.1. IDG

Inspecionar o estado atual das 13 apresentações.

As apresentações anteriormente identificadas como pendentes incluem:

- Alteração de consciência.
- Cefaleia aguda.
- Choque.
- Déficit neurológico focal.
- Dispneia.
- Sangramento.

Verificar se ECG, palpitações e síncope, entregues na PR #68, estão efetivamente integrados à `main` ou se permanecem em branch/PR.

Não duplicar trabalho existente.

Priorizar a implementação das apresentações ainda ausentes, começando por:

1. Choque.
2. Dispneia.
3. Alteração de consciência.
4. Déficit neurológico focal.
5. Sangramento.
6. Cefaleia aguda.

A ordem poderá ser alterada quando a auditoria demonstrar dependências técnicas ou risco maior.

Para cada apresentação:

- Definir cenários perigosos.
- Definir diferenciais.
- Definir sinais de alarme.
- Definir perguntas de entrada.
- Definir critérios de exclusão ou redução de probabilidade.
- Definir limitações.
- Definir critérios de escalonamento.
- Criar testes.
- Documentar referências.
- Manter `pendente_revisao` até validação clínica independente.

As apresentações devem ser úteis mesmo quando o usuário não sabe qual doença está procurando.

## 4.2. Calculadoras

Auditar todas as calculadoras do registry.

Investigar:

- Fórmulas.
- Unidades.
- Limites.
- Valores inválidos.
- Arredondamento.
- Dados ausentes.
- Interpretação.
- Referências.
- Atualidade.
- Mensagens de segurança.
- Contratos de entrada e saída.
- Integração com o IDG.

Priorizar problemas que possam alterar decisões clínicas.

Não alterar uma fórmula apenas para satisfazer um teste que esteja errado.

## 4.3. Lacunas funcionais

Investigar:

- Páginas incompletas.
- Rotas vazias.
- Botões sem comportamento.
- Formulários que não transmitem corretamente os dados.
- Resultados que não refletem as entradas.
- Campos sem validação.
- Estados de erro não tratados.
- Informações perdidas entre etapas.
- Componentes que não funcionam em dispositivos móveis.
- Funcionalidades anunciadas mas não implementadas.

Toda funcionalidade anunciada deverá ser testada de ponta a ponta.

---

# 5. FRENTE C — AUDITORIA E REFORMA DA INTERFACE

## Objetivo

Corrigir problemas visuais reais, melhorar legibilidade e tornar a experiência do Atlas consistente e profissional.

A interface é parte da segurança clínica.

## 5.1. Problema prioritário: textos ilegíveis

Existem evidências visuais de problemas graves:

- Texto quase branco sobre superfícies claras na seção Subjetivo.
- Texto claro sobre fundo âmbar no alerta de segurança cognitiva.
- Texto escuro sobre fundo escuro no tema dark.
- Conteúdos clínicos com contraste insuficiente.

Esses casos são exemplos de problemas já observados, não a totalidade dos achados.

Investigar a causa-raiz.

Auditar:

- Tokens CSS.
- Variáveis de tema.
- Herança de cores.
- Opacidade.
- Transparência.
- Gradientes.
- Estilos inline.
- Classes conflitantes.
- Especificidade CSS.
- Pseudoelementos.
- Overlays.
- `filter`.
- `mix-blend-mode`.
- `color-scheme`.
- Componentes que misturam tokens de temas diferentes.

## 5.2. Auditoria transversal

Inspecionar:

- Inputs.
- Textareas.
- Labels.
- Placeholders.
- Texto digitado.
- Cards.
- Alertas.
- Avisos clínicos.
- Tabelas.
- Modais.
- Popovers.
- Tooltips.
- Menus.
- Botões.
- Ícones.
- Resultados de calculadoras.
- Relatórios SOAP.
- Componentes do IDG.
- Mensagens de erro e sucesso.
- Estados desabilitados.
- Indicadores de foco.

Verificar ambos os temas e todos os estados relevantes.

## 5.3. Critérios de acessibilidade

Adotar WCAG 2.2 AA.

- Texto normal: mínimo 4,5:1.
- Texto grande: mínimo 3:1.
- Elementos visuais necessários para identificar controles e estados: mínimo 3:1 quando aplicável.

Verificar também:

- Foco visível.
- Navegação por teclado.
- Semântica.
- Labels associados.
- Estados de erro.
- Informação que não depende exclusivamente de cor.
- Legibilidade em diferentes tamanhos de tela.

Não aceitar um componente como corrigido apenas porque sua cor parece melhor visualmente.

Verificar contraste efetivo, inclusive quando houver transparências e fundos compostos.

## 5.4. Redesign e identidade visual

Manter o sistema de design existente como ponto de partida.

Considerar o Soft Paper como referência estética:

https://github.com/nickmilo/soft-paper

Explorar uma identidade editorial própria para o Atlas:

- Superfícies quentes e discretas.
- Tons de papel, marfim e areia.
- Tipografia serifada em títulos.
- Tipografia de alta legibilidade em conteúdo clínico.
- Hierarquia clara.
- Densidade informacional adequada.
- Interface profissional, sem aparência genérica de dashboard.

Não copiar diretamente o CSS ou os componentes do projeto de referência.

Avaliar a licença GPL-3.0 antes de qualquer reutilização de código.

Não permitir que escolhas estéticas reduzam a legibilidade de informações clínicas.

Desenvolver temas claro e escuro com tokens próprios e coerentes.

Não executar uma reformulação visual indiscriminada. Cada alteração deverá ter justificativa de usabilidade, acessibilidade ou consistência.

---

# 6. FRENTE D — AUDITORIA DOS ACHADOS ANTERIORES

Recuperar os relatórios existentes em `docs/auditoria/` e verificar cada finding contra o estado atual do código.

Incluir, quando ainda pertinentes:

- Déficit de água livre e pressupostos de cálculo.
- Integridade do qSOFA e sua remoção.
- Uso de HTML e sanitização.
- Contratos inconsistentes das calculadoras.
- Peso ideal/predito e limites de altura.
- Ausência de oráculos matemáticos independentes.
- Governança clínica.
- Inferências de dados demográficos.
- Apresentações incompletas do IDG.
- Rotas vazias.
- Testes de interface e acessibilidade.
- Segurança e privacidade.
- Exportação de dados.
- Integridade da persistência em memória.
- Outros findings presentes nos documentos.

Não assumir que os findings continuam abertos.

Verificar o código atual, os testes, os commits e as PRs.

Cada finding deverá receber:

- Estado atual.
- Evidência.
- Severidade.
- Confiança.
- Risco.
- Solução.
- Teste de regressão.
- Estado final.

Não apagar findings históricos. Marcar como resolvidos com referência à evidência correspondente.

---

# 7. FRENTE E — SEGURANÇA, PRIVACIDADE E ENGENHARIA

Auditar continuamente:

- XSS.
- Sanitização.
- Validação de entradas.
- Integridade dos dados.
- Exposição de dados.
- Persistência indevida.
- Dependências vulneráveis.
- Permissões.
- Workflows.
- Segredos.
- Logs.
- Artefatos de execução.
- Isolamento entre componentes.
- Falhas silenciosas.
- Tratamento de exceções.
- Reprodutibilidade dos testes.

Preservar a filosofia browser-only e a ausência de persistência externa dos dados clínicos quando aplicável.

Não introduzir telemetria clínica ou envio de dados de pacientes.

Não utilizar dados reais de pacientes.

Não alterar permissões ou políticas de autonomia sem aprovação explícita.

---

# 8. ORQUESTRAÇÃO DE AGENTES

Reaproveitar os agentes existentes em `.qwen/agents/` e os mecanismos de `.atlas-autonomous/`.

Não criar uma segunda infraestrutura paralela.

Distribuir a investigação entre agentes especializados:

1. Arquiteto de software.
2. Engenheiro do motor de decisão clínica.
3. Auditor matemático.
4. Auditor clínico.
5. Pesquisador de evidências.
6. Especialista em IDG.
7. Especialista em UX e design system.
8. Especialista em acessibilidade.
9. Auditor de segurança.
10. Engenheiro de testes.
11. Revisor independente.

O agente coordenador deverá:

- Distribuir missões.
- Evitar sobreposição de alterações.
- Consolidar findings.
- Resolver conflitos de prioridades.
- Exigir evidências.
- Controlar limites.
- Garantir revisão independente.

Agentes podem investigar em paralelo.

Alterações concorrentes nos mesmos arquivos devem ser serializadas ou isoladas em branches/worktrees independentes.

O revisor independente não deverá simplesmente aprovar o próprio trabalho do agente implementador.

---

# 9. CICLO DE EXECUÇÃO OBRIGATÓRIO

Executar continuamente:

## CICLO 1 — Descoberta

- Inspecionar o estado real.
- Executar testes.
- Identificar falhas.
- Analisar findings históricos.
- Descobrir novas lacunas.

## CICLO 2 — Priorização

Classificar:

- P0: risco crítico.
- P1: risco alto.
- P2: impacto funcional, clínico ou técnico relevante.
- P3: melhoria importante.
- P4: refinamento.

Considerar também confiança, alcance e esforço.

## CICLO 3 — Planejamento

Criar missões pequenas, verificáveis e independentes quando possível.

Definir critérios de aceite antes de implementar.

## CICLO 4 — Implementação

Corrigir os problemas identificados.

Não fazer mudanças sem relação com findings, critérios de aceite ou melhorias justificadas.

## CICLO 5 — Testes

Executar:

- Testes unitários.
- Testes de integração.
- Testes matemáticos.
- Testes de contratos.
- Testes de regressão.
- Testes de interface.
- Build.
- Testes de acessibilidade.
- Testes adversariais.

## CICLO 6 — Auditoria independente

Acionar agentes que não implementaram as alterações.

Verificar:

- Se a solução resolve o problema.
- Se introduziu regressões.
- Se há efeitos colaterais.
- Se os testes são suficientes.
- Se a documentação corresponde ao comportamento real.
- Se há novos riscos clínicos ou técnicos.

## CICLO 7 — Correção

Para cada novo finding:

- Corrigir.
- Testar.
- Revisar.
- Documentar.

## CICLO 8 — Revalidação global

Executar novamente os testes relevantes e uma bateria global.

Comparar os resultados com a referência anterior.

## CICLO 9 — Repetição

Voltar ao CICLO 1.

Continuar enquanto houver missões executáveis e não houver bloqueios de governança.

**Não encerrar a missão após uma única passagem pelo ciclo.**

---

# 10. POLÍTICA DE MUDANÇAS CLÍNICAS

O Atlas é um projeto de apoio à decisão clínica.

Mudanças clínicas exigem tratamento especial.

É permitido:

- Melhorar arquitetura e contratos.
- Corrigir bugs matemáticos comprovados.
- Corrigir validações técnicas.
- Melhorar representação de incerteza.
- Corrigir falhas de processamento.
- Adicionar testes.
- Melhorar rastreabilidade.
- Corrigir referências comprovadamente incorretas.
- Implementar módulos com base em evidências verificadas, mantendo estado de revisão apropriado.

Para qualquer mudança de regra clínica:

1. Identificar o comportamento anterior.
2. Apresentar o comportamento proposto.
3. Identificar a fonte primária ou diretriz.
4. Confirmar que a fonte sustenta a mudança.
5. Registrar limitações e população aplicável.
6. Criar testes.
7. Documentar a justificativa.
8. Manter `pendente_revisao` quando depender de validação clínica independente.

Não transformar hipótese em regra clínica.

Não inventar recomendações.

Não atribuir validade clínica a uma implementação apenas porque passou nos testes.

Não remover estados de revisão pendente automaticamente.

Mudanças de alto impacto clínico, controversas ou sem evidência suficiente deverão ser documentadas e bloqueadas para aprovação humana.

---

# 11. CRITÉRIOS DE CONCLUSÃO

A missão só poderá ser declarada concluída quando:

1. Todos os findings P0 e P1 executáveis estiverem corrigidos e verificados.
2. Não houver regressões críticas conhecidas.
3. As apresentações previstas tiverem implementação funcional ou bloqueio explicitamente justificado.
4. O motor de decisão tiver melhorias demonstradas por cenários de avaliação.
5. As calculadoras críticas tiverem validação matemática adequada.
6. Os problemas de legibilidade conhecidos estiverem corrigidos.
7. Os temas claro e escuro tiverem sido verificados.
8. Os componentes críticos atenderem aos critérios de acessibilidade.
9. Os testes globais passarem.
10. A auditoria independente não identificar defeitos críticos ou altos ainda sem tratamento.
11. A documentação estiver atualizada.
12. Os findings residuais estiverem documentados.
13. As PRs e seus estados estiverem claramente registrados.

Se algo depender de revisão clínica humana, ambiente externo, credencial, dispositivo ou validação institucional, registrar como bloqueado.

Não declarar resolução completa quando houver bloqueios dessa natureza.

Não inventar resultados de testes.

---

# 12. EXECUÇÃO CONTÍNUA E USO DE RECURSOS

Trabalhar com profundidade, não apenas velocidade.

Não interromper após uma quantidade arbitrária de arquivos ou commits.

Não criar alterações superficiais apenas para demonstrar atividade.

Utilizar execução paralela para investigação e serialização para alterações conflitantes.

Controlar orçamento, tempo e chamadas de modelos.

Priorizar os findings de maior risco.

Se houver limite de execução:

- Atualizar `NIGHT_SHIFT.md`.
- Salvar alterações seguras.
- Commitar o trabalho concluído.
- Registrar o próximo passo exato.
- Informar os bloqueios.
- Permitir retomada sem perder contexto.

A cada ciclo, procurar também regressões introduzidas pelo próprio Night Shift.

---

# 13. ENTREGAS E PRs

Separar alterações por frentes quando isso melhorar revisão e segurança.

Exemplos de agrupamento:

- Motor de decisão e contratos.
- Apresentações clínicas.
- Calculadoras e integridade matemática.
- Interface e design system.
- Acessibilidade e legibilidade.
- Infraestrutura de testes.

Não criar PRs excessivamente fragmentadas nem uma PR monolítica impossível de revisar.

Cada PR deve conter:

- Escopo.
- Problema.
- Solução.
- Evidências.
- Testes.
- Riscos.
- Limitações.
- Referências clínicas, quando aplicável.

Criar commits pequenos e descritivos.

Não fazer merge automático.

A integração dependerá da revisão, dos conflitos, do CI e da governança clínica.

---

# 14. RELATÓRIO FINAL

Ao concluir ou atingir um bloqueio real, apresentar:

## Estado geral

- SHA inicial.
- SHA final.
- Branches.
- PRs.
- Commits.
- Worktrees.
- Estado do CI.

## Resultados

- Findings identificados.
- Findings corrigidos.
- Findings verificados.
- Findings pendentes.
- Findings bloqueados.
- Novos problemas encontrados durante as correções.

## Motor clínico

- Melhorias arquiteturais.
- Melhorias no raciocínio.
- Melhorias matemáticas.
- Cenários avaliados.
- Limitações.

## Interface

- Problemas de contraste.
- Problemas de legibilidade.
- Componentes corrigidos.
- Temas verificados.
- Resultados WCAG.
- Viewports testados.
- Screenshots comparativos.

## Qualidade

- Testes antes e depois.
- Testes adicionados.
- Testes falhos.
- Cobertura relevante.
- Auditoria independente.
- Riscos residuais.

## Continuidade

- O que ainda falta.
- Por que falta.
- Dependências.
- Próximas missões.
- Prompt de retomada.

---

# INSTRUÇÃO FINAL

Não seja apenas um executor de tarefas.

Seja um sistema de investigação e melhoria contínua.

Não confunda atividade com progresso.

Não confunda build passando com software correto.

Não confunda testes passando com validade clínica.

Não confunda aparência bonita com interface acessível.

Não confunda implementação com resolução.

**Investigue, implemente, teste, audite, corrija e repita.**

Continue até que todas as missões executáveis tenham sido concluídas e verificadas, ou até que exista um bloqueio real que exija intervenção humana.

O objetivo é melhorar efetivamente o Atlas, não apenas produzir um relatório impressionante.
