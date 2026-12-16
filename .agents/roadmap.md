Roadmap: Motor de Decisão Clínica — Atlas do Generalista
Protocolo Global (Obrigatório em Todas as Etapas)
Princípio Central: "Se não é possível afirmar que o resultado é X, não afirmar nada." Nunca trate dado ausente/não avaliado como normal, negativo ou não aplicável.

Git & Escopo: Trabalhe em branch dedicada por etapa (sem merge na main, sem deploy, sem excluir branches). Preserve contratos e compatibilidade. Não invente fórmulas, cortes, critérios ou referências bibliográficas. Não avance para a próxima etapa sem apresentar o relatório e aguardar autorização.

Execução: 1. Ler a Especificação Normativa de Segurança Clínica (critério obrigatório de aceite) → 2. Auditar código atual e branch principal (sem presumir docs antigos) → 3. Implementar estritamente o escopo da etapa → 4. Criar testes → 5. Rodar testes, TypeScript, build e CI.

Relatório de Encerramento (Exigido ao fim de cada etapa): (1) Resumo do implementado; (2) Arquivos alterados; (3) Decisões arquiteturais; (4) Testes criados/executados; (5) Resultados de TypeScript, testes, build e CI; (6) Bugs corrigidos vs. não corrigidos; (7) Limitações/pendências; (8) Riscos de regressão; (9) Confirmação de aderência normativa.

Histórico integrado e situação em 16/12/2026:

| Etapa | Situação | Referência / pendência |
|---|---|---|
| 1 — Integridade do Patient State e sync de formulários | Concluída | PR #17 |
| 2 — Segurança clínica e prevenção de afirmações sem fundamento | Concluída | PR #18 |
| 3 — Catálogo de campos, contratos, TypeScript e CI | Parcial | PR #19 e #27; catálogo, contratos e validação por metadados do contexto geral implementados. A validação não executa uma checagem explícita de tipos no CI. |
| 4 — Elegibilidade estruturada | Parcial | PR #20; há 9 entradas no inventário, mas duas não correspondem aos IDs do registro (`ckd_epi_2021`/`ckd-epi-2021` e `cockcroft_gault`/`cockcroft-gault`). As demais ferramentas ficam indeterminadas. Corrigir esses IDs pode alterar aplicabilidade clínica e requer revisão própria. |
| 5 — Motor de contexto | Parcial | PR #21 e #27; classifica elegibilidade com dados gerais validados, mas a prioridade não é determinada pela apresentação clínica atual. |
| 6 — Interface unificada em rota paralela | Concluída | PR #21 |
| 7 — Integração de Gestação, Psiquiatria e Pediatria | Parcial | PR #22 adicionou adaptadores e critérios; PR #25 criou uma página pediátrica inicial, ainda sem integração com Patient State/Motor de Contexto. |
| 8 — IDG, síntese SOAP e próximos passos | Concluída | PR #22; PR #28 ampliou diferenciais combinados com cobertura incremental e limitações documentadas. |
| 9 — Integração clínica ponta a ponta | Concluída | PR #23 |
| 9.1 — Validação da integração clínica | Concluída | PR #24 |

ETAPA 3 — Catálogo de Campos, Infraestrutura, TypeScript e CI (Parcial — PR #19)
Objetivo: Criar infraestrutura formal e rastreável para representar, validar e compartilhar campos clínicos entre módulos (baseado nas Etapas 1 e 2).

1. Catálogo de campos: Mapear campos existentes extraindo do código (sem inventar): ID canônico, nome de exibição, tipo, unidade, domínio/valores permitidos, origem, validação, dependências, consumidores, primário vs. derivado e impacto em segurança clínica. Sinalizar lacunas.

2. Contrato de dados: Formalizar estados de campos e resultados (determinado, indeterminado, não aplicável, erro) e estados de coleta (ausente, não avaliado, desconhecido, inválido), isolando-os estritamente de valores clínicos reais (0, false, negativos).

3. Infraestrutura compartilhada: Centralizar tipos de campos/resultados, validação de entradas, unidades, proveniência e grafo de dependências de derivados.

4. TypeScript e CI: Endurecer tsconfig e workflows de CI (compatíveis com GitHub Pages, sem serviços externos) para validar tipos, testes, build, contratos e integridade dos módulos.

Fora de escopo: Migração geral das calculadoras, motor de elegibilidade, interface unificada ou alteração de cálculos sem prova de erro.

Aceite: Contratos claros, catálogo rastreável e CI bloqueando violações de tipagem e integridade.

ETAPA 4 — Elegibilidade Estruturada das Ferramentas (Parcial — PR #20)
Objetivo: Definir e avaliar formalmente quando cada calculadora/ferramenta pode ser aplicada ao paciente.

Inventário: Auditar todas as ferramentas existentes: população validada, faixa etária, critérios de inclusão/exclusão, variáveis obrigatórias, contraindicações de cálculo, limitações clínicas e fonte científica real (registrar lacunas se houver).

Regra Pediátrica: Calcular idade real via data de nascimento + data de referência (proibido usar rótulos genéricos como "criança"/"adulto"). Se dados forem insuficientes, não presumir elegibilidade.

Implementação: Criar contrato de elegibilidade desacoplado do cálculo com estados: elegível, não elegível, elegibilidade indeterminada, dados insuficientes, erro de avaliação. Ferramenta não elegível não pode gerar resultado válido.

Testes: Limites etários, idades intermediárias, DN ausente, campos obrigatórios ausentes, critérios de exclusão, populações especiais, ferramentas sem critério documentado e mudança de contexto.

Fora de escopo: Seleção automática completa e migração para interface unificada.

Aceite: Nenhuma ferramenta exibida como aplicável sem dados suficientes e critérios documentados.

ETAPA 5 — Motor de Contexto e Seleção Automática de Ferramentas (Parcial — PR #21)
Objetivo: Interpretar o Patient State e selecionar/priorizar dinamicamente as ferramentas aplicáveis usando a elegibilidade da Etapa 4.

1. Contexto: Ler Patient State respeitando proveniência/integridade (idade, sexo, gestação, apresentação clínica, sinais vitais, comorbidades, exames, riscos). Nunca presumir dados ausentes.

2. Classificação: Categorizar ferramentas em: elegíveis, não elegíveis, indeterminadas, pendentes de dados adicionais, já calculadas e com resultados invalidados.

3. Priorização: Ordenar sem transformar em prescrição automática: relevantes para apresentação atual, complementares, condicionais e não pertinentes.

4. Reatividade: Ao mudar o Patient State, reavaliar elegibilidade, invalidar derivados afetados, preservar resultados ainda válidos e evitar recálculos duplicados.

Testes: Contextos variados, ausência de dados, mudança de idade/gestação/sinais vitais, exclusões e invalidação em cascata.

Fora de escopo: Interface unificada definitiva e migração de Gestação, Psiquiatria e Pediatria.

Aceite: Seleção estritamente baseada no contexto real e elegibilidade comprovada.

ETAPA 6 — Nova Interface Unificada em Rota Paralela (Concluída — PR #21)
Objetivo: Construir nova UX integrada em rota paralela usando Patient State, catálogo, contratos, elegibilidade e motor de contexto, mantendo a UI atual intacta.

Auditoria prévia: Mapear navegação, organização, fluxo, compartilhamento, alertas, responsividade, acessibilidade, duplicações e atritos da UI atual.

Funcionalidades: Exibir contexto do paciente, ferramentas aplicáveis (e motivo de indisponibilidade das demais), preenchimento compartilhado, dados ausentes, resultados/limitações e navegação entre ferramentas correlatas.

Semântica Visual: Distinguir claramente determinado, indeterminado, não aplicável, erro e dados insuficientes. Não tratar parciais como definitivos; manter separação entre probabilidade diagnóstica e gravidade/risco iminente.

Testes & UX: Comparar fluxos completos (preenchimento → cálculo → edição → invalidação → navegação) com a UI antiga, priorizando clareza e baixa carga cognitiva.

Fora de escopo: Remover UI antiga, migrar todos os módulos ou alterar regras de cálculo por conveniência visual.

Aceite: Rota paralela funcional sobre a infraestrutura compartilhada sem regressões nos fluxos existentes.

ETAPA 7 — Migração e Integração de Gestação, Psiquiatria e Pediatria (Parcial — PR #22; base pediátrica em PR #25)
Objetivo: Integrar os três módulos especializados à arquitetura compartilhada preservando suas regras e especificidades clínicas.

1. Auditoria: Mapear campos próprios vs. compartilháveis, calculadoras, regras, elegibilidade, derivados, alertas e particularidades populacionais de cada módulo.

2. Dados & Contratos: Conectar dados compartilháveis ao Patient State (com proveniência, validação e invalidação), isolando campos estritamente específicos do módulo e eliminando estruturas paralelas redundantes.

3. Elegibilidade & UI: Integrar regras de idade pediátrica, idade gestacional e critérios/limitações de escalas psiquiátricas ao motor de elegibilidade e à nova UI (mantendo fluxos especializados quando necessário).

Testes: Isolados e integrados ao motor (consistência, elegibilidade, cálculos, alertas e invalidação).

Fora de escopo: Simplificar regras clínicas ou remover funcionalidades específicas sem justificativa.

Aceite: Os 3 módulos operando na arquitetura unificada com integridade clínica preservada.

ETAPA 8 — IDG, Síntese SOAP e Próximos Passos Clínicos (Concluída — PR #22)
Objetivo: Conectar Patient State, ferramentas e raciocínio clínico em uma segunda linha de investigação diagnóstica e síntese estruturada.

1. Contexto & IDG: Reutilizar dados/resultados válidos (sem recalcular) para alimentar classificador de apresentação clínica (ex: dor torácica/abdominal, dispneia, alteração neurológica), entrevista dinâmica, base de hipóteses, motor de hipóteses, exames e síntese.

2. Diagnóstico Diferencial em 2 Eixos: Separar Eixo 1 (Probabilidade diagnóstica) de Eixo 2 (Periculosidade iminente/risco de atraso) — nunca confundir baixa probabilidade com baixo risco.

3. Exames e Próximos Passos: Usar métricas verificáveis (LR, pré-teste, VPP/VPN) quando houver dados. Distinguir explicitamente exame sugerido vs. solicitado vs. realizado vs. resultado disponível/pendente. Estruturar próximos passos (dados faltantes, hipóteses a investigar, exames, riscos e limitações) sem atuar como prescritor automático.

4. Síntese SOAP: Estruturar S, O, A, P fielmente aos dados: proibido converter não avaliados em negativos, hipóteses em diagnósticos confirmados, sugestões em condutas realizadas ou inventar dados.

5. Validação Ponta a Ponta: Testar fluxo Patient State → Ferramentas → Contexto → IDG → Hipóteses → Exames → SOAP → Próximos Passos (proveniência, invalidação, dados ausentes, alertas e semântica).

Aceite: IDG e SOAP operando ponta a ponta sem perda de proveniência ou afirmações clínicas sem sustentação.

ETAPA 9 — Integração Clínica Ponta a Ponta (Concluída — PR #23)
Objetivo: Conectar o estado clínico compartilhado à seleção e ao cálculo das ferramentas na rota unificada.

Implementação: O fluxo de cálculo e a rota unificada usam o contexto clínico atual; testes de integração cobrem a seleção e a apresentação dos resultados.

ETAPA 9.1 — Validação da Integração Clínica (Concluída — PR #24)
Objetivo: Verificar a integração real da rota unificada com o motor clínico e seus resultados.

Implementação: Testes adicionais cobrem a integração da interface com o motor de contexto e a atualização dos resultados.

Próxima etapa: ainda não definida. Antes de planejar novas etapas, concluir a checagem de tipos no CI da Etapa 3 e a integração pediátrica pendente da Etapa 7.
