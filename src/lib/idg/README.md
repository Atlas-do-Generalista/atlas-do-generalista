# Investigação Diagnóstica Guiada (IDG) — Documentação Técnica Interna

> **Atlas do Generalista — Motor de Decisão Clínica**  
> *Versão:* 1.0.0  
> *Princípio Fundamental:* "Medicina não é sobre estar certo. É sobre minimizar a chance de estar errado e, por consequência, acertar mais."

---

## 1. Missão e Arquitetura do Sistema

A **Investigação Diagnóstica Guiada (IDG)** é uma segunda linha de raciocínio clínico para o médico emergencista e generalista. Seu propósito central é mitigar os vieses cognitivos mais frequentes em medicina de emergência:
1. **Fechamento prematuro (Premature Closure):** Aceitação de um diagnóstico inicial sem considerar alternativas plausíveis.
2. **Viés de ancoragem e confirmação:** Busca seletiva por dados que confirmem a suspeita inicial do médico, negligenciando achados contraditórios.
3. **Omissão de condições catastróficas tempo-dependentes:** Esquecimento de diagnósticos raros ou atípicos cuja mortalidade se eleva a cada hora de atraso.

### Diagrama Arquitetural Modular

```mermaid
graph TD
    UI["Interface do Usuário (idg.astro)"] --> Store["InMemoryIDGStore (Estado estritamente em memória)"]
    Store --> Evaluator["Motor Central (evaluateIDGState)"]
    
    subgraph "Camada de Conhecimento Estruturado"
        Registry["IDGKnowledgeRegistry"]
        M1["Módulo 1: Dor Torácica / Aorta"]
        M2["Módulo 2: Dor Vertebral / Medula"]
        M3["Módulo 3: Dor Abdominal / Isquemia Mesentérica"]
        M4["Módulo 4: Suspeita Infecção / Sepse"]
        Registry --> M1
        Registry --> M2
        Registry --> M3
        Registry --> M4
    end

    subgraph "Motores de Raciocínio"
        Diff["Diagnóstico Diferencial em 2 Eixos (differentials.ts)"]
        Safety["Segurança & Red Flags (safety.ts)"]
        AdaptQ["Perguntas Adaptativas (adaptive-questions.ts)"]
        TestsRec["Recomendação de Exames (test-recommender.ts)"]
        CalcAdapt["Adaptadores de Escores (calc-adapters.ts)"]
        Bayes["Módulo Bayesiano (bayesian/calculator.ts)"]
        Synth["Síntese Clínica Estruturada (synthesis.ts)"]
    end

    Evaluator --> Registry
    Evaluator --> Diff
    Evaluator --> Safety
    Evaluator --> AdaptQ
    Evaluator --> TestsRec
    Evaluator --> CalcAdapt
    Evaluator --> Synth
    Diff --> Bayes
    CalcAdapt --> CalcEngine["calc-engine existente (NEWS2, SOFA-2, etc.)"]
```

---

## 2. Privacidade e Conformidade Offline

A privacidade e o isolamento de dados clínicos são princípios inegociáveis:
- **Zero Transmissão Externa:** Toda a avaliação roda localmente no navegador (`client-side`). Nenhuma requisição de rede, telemetria, analytics ou chamadas a APIs externas são efetuadas com dados clínicos.
- **Estado Exclusivamente em Memória (`InMemoryIDGStore`):** Nenhum dado da investigação da IDG é persistido em `localStorage`, `sessionStorage`, `IndexedDB` ou cookies.
- **Descarte Imediato:** Recarregar a página, fechar a aba ou acionar o botão de reset descarta 100% dos dados.
- **Importação Unidirecional sob Demanda:** É permitida a leitura pontual em memória dos dados existentes do `ContextoPaciente` mediante clique explícito do médico ("Importar dados do ContextoPaciente"), sem gravar de volta os dados da investigação no armazenamento do navegador.
- A importação transfere apenas campos avaliados e coerentes com seus metadados; a proveniência é mantida separada dos valores, e achados derivados da importação são recalculados ou removidos em uma nova importação. Achados editados manualmente na IDG não são sobrescritos.
- **Exportação Ativa:** A cópia da síntese para o prontuário eletrônico ocorre unicamente através de ação explícita do médico.

---

## 3. Modelo Estatístico e Raciocínio Bayesiano

O cálculo de probabilidades respeita regras estritas de responsabilidade clínica:

### 3.1. Fórmulas Implementadas
- **Odds Pré-Teste:**
  $$\text{Odds}_{\text{pré}} = \frac{P_{\text{pré}}}{1 - P_{\text{pré}}}$$
- **Odds Pós-Teste:**
  $$\text{Odds}_{\text{pós}} = \text{Odds}_{\text{pré}} \times \text{RV}$$
- **Probabilidade Pós-Teste:**
  $$P_{\text{pós}} = \frac{\text{Odds}_{\text{pós}}}{1 + \text{Odds}_{\text{pós}}}$$
- **Valores Preditivos (VPP e VPN):**
  $$\text{VPP} = \frac{\text{Sensibilidade} \times \text{Prevalência}}{(\text{Sensibilidade} \times \text{Prevalência}) + ((1 - \text{Especificidade}) \times (1 - \text{Prevalência}))}$$
  $$\text{VPN} = \frac{\text{Especificidade} \times (1 - \text{Prevalência})}{((1 - \text{Sensibilidade}) \times \text{Prevalência}) + (\text{Especificidade} \times (1 - \text{Prevalência}))}$$

### 3.2. Salvaguardas e Dependência Condicional
- **Proibição de Números Simulados:** Se não houver razão de verossimilhança com base em coorte validada na literatura, o sistema utiliza avaliação qualitativa explicável e não gera probabilidades pós-teste artificiais.
- **Sem combinação de RVs não validada:** Uma RV documentada pode ser exibida para o achado observado. RVs de achados múltiplos não são combinadas sem evidência de independência condicional. Sem prevalência explícita da população de validação, não se calcula probabilidade pós-teste nem VPP/VPN.
- **Proveniência visível:** Valores exibidos mantêm fonte, população de validação e limitações disponíveis na definição. A prevalência da coorte não é tratada como prevalência universal do paciente.
- **Pontuação não probabilística:** As pontuações heurísticas de ordenação são relativas e não representam probabilidade diagnóstica calibrada.

### 3.3. Estado das hipóteses

O estado é derivado dos achados relevantes registrados: `nao_investigada`,
`em_investigacao`, `evidencia_favoravel`, `evidencia_contraria`,
`parcialmente_afastada`, `afastada_criterio_validado` ou `indeterminada`.
Evidências favoráveis e contrárias simultâneas produzem indeterminação. Apenas um
critério cadastrado como definitivo pode afastar a hipótese; critérios não
definitivos não removem condições do eixo de segurança. Dados ausentes,
desconhecidos ou não avaliados nunca equivalem a resultado negativo.

---

## 4. Priorização Diagnóstica em Dois Eixos Independentes

A interface não compacta as hipóteses em uma lista linear única. O sistema sustenta dois eixos ortogonais:

### Eixo 1 — O que é mais provável?
- Agrupa hipóteses com maior coerência empírica com os achados relatados.
- Ordenado por pontuação heurística relativa, explicitamente não probabilística.
- Atualizado em tempo real conforme perguntas são respondidas.

### Eixo 2 — O que não posso deixar passar?
- Contém doenças fatais, graves ou tempo-dependentes que **precisam ser investigadas mesmo quando a probabilidade inicial for baixa**.
- **Regra Fundamental de Segurança:** Uma hipótese crítica presente no Eixo 2 **JAMAIS desaparece** simplesmente por perder prioridade no Eixo 1 ou por um exame inespecífico ser normal.
- Só deixa o Eixo 2 caso um **critério formal e definitivo de exclusão** (com alta sensibilidade biológica) seja satisfeito.

---

## 5. Módulos Clínicos de Referência

### Módulo 1 — Dor Torácica / Dissecção Aguda de Aorta
- **Diferencial:** Dissecção aguda de aorta, Síndrome Coronariana Aguda (SCA), Tromboembolismo Pulmonar (TEP), Pneumotórax hipertensivo, Tamponamento cardíaco, Pericardite aguda, Ruptura esofágica (Boerhaave) e dor musculoesquelética.
- **Regras Críticas:**
  - Dor com início em pico instantâneo (segundos) e caráter rasgando para dorso possui LR+ de 5,1 para dissecção aórtica.
  - Assimetria de PA > 20 mmHg ou déficit de pulso dispara alerta vermelho imediato.
  - Radiografia de tórax normal **NÃO exclui dissecção** (requer AngioTC de aorta toracoabdominal ou ETE).

### Módulo 2 — Dor Vertebral / Compressão Medular Aguda
- **Diferencial:** Compressão metastática, abscesso epidural espinhal, hematoma epidural, síndrome da cauda equina, hérnia discal aguda com radiculopatia, fratura vertebral patológica ou traumática.
- **Regras Críticas:**
  - Dor dorsal noturna que piora ao deitar em paciente oncológico alerta para metástase epidural (indicação de corticoterapia imediata e RM de coluna total).
  - Anestesia em sela + retenção urinária aguda define Síndrome da Cauda Equina (janela cirúrgica < 24-48h).
  - Febre + dor vertebral à percussão apofisária alerta para abscesso epidural (hemoculturas + antibioticoterapia imediata).

### Módulo 3 — Dor Abdominal / Isquemia Mesentérica Aguda
- **Diferencial:** Isquemia mesentérica aguda (embolia arterial, trombose arterial, isquemia não oclusiva - NOMI, trombose venosa), perfuração de víscera oca, aneurisma de aorta abdominal roto, obstrução intestinal mecânica, pancreatite aguda, colecistite aguda, apendicite aguda, gravidez ectópica rota.
- **Regras Críticas:**
  - **LACTATO NORMAL NUNCA EXCLUI ISQUEMIA MESENTÉRICA AGUDA:** Em fase inicial reversível, o lactato é normal em até 25-30% dos pacientes. A dor desproporcional ao exame físico em paciente com fibrilação atrial/cardiopatia exige AngioTC trifásica imediata.
  - Toda mulher em idade reprodutiva com dor abdominopélvica deve ter Beta-hCG avaliado para exclusão de gravidez ectópica rota.

### Módulo 4 — Suspeita de Infecção / Sepse Inicial
- **Diferencial:** Sepse/choque séptico de focos diversos (pulmão, urinário, abdominal, cutâneo, neurológico, corrente sanguínea), pneumonia comunitária, meningite bacteriana, fasciite necrotizante, e mimetizadores (anafilaxia, embolia pulmonar maciça).
- **Regras Críticas:**
  - **Separação entre Infecção e Gravidade/Sepse:** Pelo Sepsis-3, a definição operacional de sepse requer infecção suspeita ou comprovada associada a aumento agudo de pelo menos 2 pontos no SOFA. NEWS2 e SIRS podem apoiar reconhecimento e triagem, mas não substituem esse critério.
  - **qSOFA foi removido do catálogo operacional:** Devido à sensibilidade de apenas 50-60%, sua negatividade não afasta sepse. A Surviving Sepsis Campaign 2026 recomenda NEWS/NEWS2, MEWS ou SIRS em preferência ao qSOFA como ferramenta isolada de triagem; o Atlas prioriza NEWS2 e SOFA-2 no rastreio precoce. A menção permanece apenas como registro científico histórico.
  - Alerta imediato da Hora de Ouro (Golden Hour) para coleta de hemoculturas, dosagem de lactato e antibiótico na 1ª hora na presença de choque ou disfunção.

### Módulos 5 a 12 — cobertura das 13 apresentações

| Módulo | Apresentação | Arquivo |
|---|---|---|
| 5 | Palpitações / taquiarritmias | `palpitacoes.ts` |
| 6 | Síncope / perda transitória da consciência | `sincope.ts` |
| 7 | Choque / hipoperfusão tecidual | `choque.ts` |
| 8 | Dispneia / falta de ar | `dispneia.ts` |
| 9 | Alteração de consciência / delirium / coma | `alteracao-consciencia.ts` |
| 10 | Déficit neurológico focal agudo | `deficit-neurologico.ts` |
| 11 | Sangramento agudo | `sangramento.ts` |
| 12 | Cefaleia aguda / trovoada | `cefaleia-aguda.ts` |

Todas as 13 apresentações do catálogo possuem fluxo funcional (hipóteses próprias,
perguntas e exames). O conteúdo clínico novo permanece `pendente_revisao` até
validação médica independente.

O registry considera, além das hipóteses do `presentationId` primário, os IDs de
hipóteses perigosas declarados por cada apresentação, deduplicando hipóteses
compartilhadas antes de uma única avaliação sobre os achados globais. Hipóteses
compartilhadas (ex.: TEP, tamponamento, sepse) são avaliadas uma única vez.

Invariantes cobertos por teste (`registry-integrity.test.ts`): IDs únicos por tipo,
toda hipótese perigosa primária existe, todo achado de hipótese é coletável por uma
pergunta e todo alerta possui gatilho alcançável pela interface.

---

## 6. Validação e Testes Automatizados

A suíte de testes em Vitest (`src/lib/idg/__tests__/`) cobre:
1. `bayesian.test.ts` e `bayesian-oraculos.test.ts`: conversões de probabilidade/odds, VPP/VPN, recusa de combinação de RVs sem independência e oráculos em grade.
2. `safety-engine.test.ts`: ausência de dados nunca equivale a negativo; alertas críticos; hipóteses perigosas permanecem no Eixo 2 até exclusão definitiva.
3. `differentials.test.ts` e `patient-sex-filter.test.ts`: geração de diferenciais, apresentações combinadas, estados de evidência, Cognitive Forcing e supressão por sexo apenas com dado estruturado.
4. `modules.test.ts` e um teste por apresentação (`choque`, `dispneia`, `sincope`, `palpitacoes-arrhythmia`, `alteracao-consciencia`, `deficit-neurologico`, `sangramento`, `cefaleia-aguda`, `endocardite`): cenários típicos, atípicos, incompletos, contraditórios e falsamente tranquilizadores.
5. `registry-integrity.test.ts`: invariantes do conhecimento (IDs únicos, referências resolvíveis, achados coletáveis, alertas alcançáveis).
6. `privacy.test.ts`: nenhuma escrita em `sessionStorage`/`localStorage` durante a investigação.

---

## 7. Diretrizes de Manutenção e Extensão

Para adicionar novos módulos clínicos ou hipóteses:
1. Crie o arquivo em `src/lib/idg/knowledge/modules/<nome-modulo>.ts`.
2. Especifique `ClinicalHypothesisDef` com `dangerLevel`, `isTimeSensitive`, `favorableFindings`, `contraryFindings`, `exclusionCriteria` e referências bibliográficas reais.
3. Registre o módulo em `src/lib/idg/knowledge/registry.ts`.
4. Crie os testes de cenários correspondentes em `src/lib/idg/__tests__/`.
5. **Nunca** introduza armazenamento permanente de dados clínicos nem dependências remotas de telemetria.


### Rastreabilidade das regras clínicas

Alertas críticos e hipóteses podem referenciar o catálogo em `src/lib/clinical-governance/`. O estado inicial é `pendente_revisao`; não classifique uma regra como revisada sem registrar data e revisor. Consulte `docs/governanca-cientifica-clinica.md`.
