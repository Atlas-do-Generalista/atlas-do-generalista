# 05 - AUDITORIA-CLINICA.md

# Auditoria de Conteúdo Clínico e Instrumentos — Atlas do Generalista

## 1. Método e limite de escopo

Esta auditoria **não substitui revisão científica independente**. Conforme as regras da missão, não confio em interpretação de modelo de linguagem para validar conteúdo médico. O que está aqui é:

- **Inventário** dos instrumentos clínicos implementados e dos capítulos publicados.
- **Verificação rastreável** do que está no código: população declarada, componentes, referências bibliográficas citadas, versão, data da última revisão e estado de revisão (`statusRevisao`).
- **Classificação de confirmação:** quando não foi possível confirmar uma informação contra fonte primária independente, classifico como **pendência de revisão clínica independente**.

Todos os instrumentos abaixo constam do código-fonte (`src/lib/calc-engine/calculadoras/`, `src/lib/idg/knowledge/`, `src/pages/calculadora/`, `docs/pediatria/`).

---

## 2. Instrumentos de cálculo (calc-engine) — verificação de metadados

Para cada instrumento, listei: população de aplicação, referência primária citada, versão, última revisão e estado de revisão. A confirmação clínica (doses, pontos de corte, interpretação contra diretrizes) está **pendente de revisão clínica independente** salvo indicação em contrário.

| Instrumento | População declarada | Referência primária citada | Versão | Última revisão | statusRevisao |
|---|---|---|---|---|---|
| NEWS2 | Adultos com doença aguda | RCP — NEWS2 final report / scoring chart | 2 | 2026-11-14 | pendente_revisao |
| qSOFA | Adultos com suspeita de infecção fora de UTI | Sepsis-3 (Singer et al., JAMA 2016) | Sepsis-3 2016 | 2026-11-14 | pendente_revisao |
| SOFA-2 | Adultos criticamente enfermos, UTI | Moreno et al., JAMA Netw Open 2025; Ranzani et al., JAMA 2025 | 2 (Consenso 2025/2026) | 2026-10-29 | pendente_revisao |
| APACHE II | Adultos em terapia intensiva | Knaus et al., Crit Care Med 1985 | Knaus 1985 canônico | 2026-10-29 | (não informado) |
| CIWA-Ar | Adultos com suspeita/monitorização de abstinência alcoólica | Sullivan et al., Br J Addict 1989; ASAM 2020 | CIWA-Ar 1989 | 2026-12-19 | pendente_revisao |
| COWS | Adultos com suspeita/monitorização de abstinência de opioides | Wesson & Ling, J Psychoactive Drugs 2003; NIDA | COWS 2003 | 2026-09-22 | (não informado) |
| HISS | Adultos com TCE/lesão craniana aguda | Stein & Spettell, Brain Inj 1995; Scandinavian guidelines | HISS / Stein-Spettell | 2026-09-22 | (não informado) |
| Pádua | Adultos clínicos hospitalados (risco TEV) | Barbar et al., J Thromb Haemost 2010; Queensland Health | Padua 2010 | 2026-12-19 | (não informado) |
| RCRI | Adultos pré-operatório cirurgia não cardíaca | Lee et al., Circulation 1999; 2024 AHA/ACC | RCRI / Lee | 2026-09-22 | (não informado) |
| CKD-EPI 2021 | Adultos ≥18 anos | Inker et al., NEJM 2021; KDIGO 2024 | 2021 (sem coeficiente racial) | 2026-11-14 | (não informado) |
| Cockcroft-Gault | Adultos (ajuste posológico renal) | Cockcroft & Gault, Nephron 1976; FDA guidance | 1976 | 2026-11-14 | (não informado) |
| MELD 3.0 | Adultos cirrose/lista de transplante hepático | Kim et al., Gastroenterology 2021 | 3.0 (2021) | 2026-11-14 | (não informado) |
| Child-Pugh | Adultos cirrose/doença hepática crônica | Pugh et al., Br J Surg 1973 | Pugh 1973 | 2026-11-14 | (não informado) |
| ALBI | Adultos (hepatocarcinoma, ressecção hepática) | Johnson et al., J Clin Oncol 2015 | ALBI | 2026-09-19 | (não informado) |
| Gasometria (análise) | Adultos com gasometria arterial | Harrison's PIM 21ª ed. Cap. 58; Kraut & Madias, CJASN 2007 | Harrison 21st / Winter | 2026-11-14 | (não informado) |
| Osmolaridade plasmática | Adultos (Na, glicemia, ureia) | mdcalc (equação clínica) | 1 | 2026-09-22 | (não informado) |
| Osmolaridade efetiva | Adultos (Na, glicemia) | mdcalc | 1 | 2026-09-22 | (não informado) |
| Ânion gap | Adultos (eletrólitos + bicarbonato) | StatPearls (NCBI) | Na − (Cl + HCO₃) | 2026-09-22 | (não informado) |
| Ânion gap corrigido albumina | (embutido na gasometria) | — | — | — | — |
| Delta gap | (embutido na gasometria) | — | — | — | — |
| Sódio corrigido glicemia | Adultos com hiperglicemia | Hillier et al., Am J Med 1999 | Hillier 2,4 | 2026-09-22 | (não informado) |
| Cálcio corrigido albumina | Adultos (cálcio total + albumina) | Payne et al., BMJ 1973 | Payne 1973 | 2026-11-14 | (não informado) |
| Déficit de água livre | Adultos com hipernatremia | Adrogué & Madias, NEJM 2000 | Adrogué-Madias 2000 | 2026-11-14 | (não informado) |
| PAM | Adultos (PA sistólica e diastólica) | Surviving Sepsis Campaign 2021 | 1 | 2026-11-14 | (não informado) |
| Pressão de pulso | Adultos | Franklin et al., Circulation 1997 | 1 | 2026-11-14 | (não informado) |
| Shock Index | Adultos | Allgöwer, Dtsch Med Wochenschr 1967; Rady, Ann Emerg Med 1994 | Allgöwer 1967 | 2026-11-14 | (não informado) |
| IMC | Adultos (interpretação categórica considera população) | WHO | 1 | 2026-09-22 | (não informado) |
| Superfície corporal | Adultos e crianças | Mosteller, NEJM 1987 | Mosteller 1987 | 2026-09-22 | (não informado) |
| Peso ideal (Devine) | Adultos | Devine, Drug Intell Clin Pharm 1974 | Devine 1974 | 2026-09-22 | (não informado) |
| Peso ajustado | Adultos sobrepeso/obesidade (peso > peso ideal) | Bauer et al. 1983; Pai & Paloucek 2000; Devine 1974 | Devine + fator 0,4 | 2026-10-29 | (não informado) |
| Peso predito (PBW) | Adultos ventilação mecânica | ARDSNet, NEJM 2000 | ARDSNet 2000 | 2026-11-14 | (não informado) |
| FeNa / FeUreia | Função renal | (referências não detalhadas nos arquivos lidos) | — | — | — |

### Observações sobre revisão clínica
- Apenas **NEWS2**, **qSOFA**, **SOFA-2** e **CIWA-Ar** declaram `statusRevisao: 'pendente_revisao'` explicitamente. As demais não preenchem o campo `statusRevisao` (tipo opcional no `Calculadora`), de modo que seu estado de revisão **não é rastreável no código**.
- Nenhum instrumento declara um **revisor individual nomeado** com data e ORCID no contrato de calculadora (o `Calculadora` tipo não tem campo `revisor`).
- Conclusão: **todos os instrumentos estão pendência de revisão clínica independente** quanto à correção de pontos de corte, doses e interpretação contra fontes primárias. Isso não é um defeito de código confirmado, mas uma lacuna de governança científica (ver AUD-07 no executivo).

---

## 3. IDG — instrumentos de apoio ao raciocínio (base de conhecimento)

| Módulo | Apresentação | Hipóteses | Referências citadas | Última revisão | Revisor declarado | statusRevisao |
|---|---|---|---|---|---|---|
| Dor torácica | dor_toracica | disseccao_aorta, sca, tep, pneumotorax_hipertensivo, tamponamento_cardiaco, ruptura_esofagica, pericardite_aguda, dor_musculoesqueletica_torax | ESC 2014 aorta; ACC/AHA 2022 aorta; ADvISED 2018; ESC 2023 SCA; AHA/ACC 2021 dor torácica; ESC 2019 TEP; Freund 2018 PERC; Volpicelli 2012 POCUS; Adler 2015 pericardite; ESMO 2020 esôfago | 2026-09-22 | Comitês clínicos (cardiologia, emergências, pneumologia, cirurgia torácica) | pendente_revisao |
| Dor vertebral | dor_vertebral | compressao_medular_metastatica, abscesso_epidural, hematoma_epidural, sindrome_cauda_equina, fratura_vertebral_instavel, mielite_aguda | (referências no módulo) | 2026-09-22 | Comitê Neurologia e Oncologia | pendente_revisao |
| Dor abdominal | dor_abdominal | isquemia_mesenterica_aguda, aneurisma_aorta_abdominal_roto, perfuracao_viscera_oca, obstrucao_intestinal_estrangulada, gravidez_ectopica_rota | (referências no módulo) | 2026-09-22 | Comitê Cirurgia do Abdome Agudo e Vascular | pendente_revisao |
| Suspeita de infecção/sepse | febre | sepse_choque_septico, meningite_bacteriana_aguda, endocardite_infecciosa, fasciite_necrotizante | (referências no módulo) | 2026-09-22 | Comitê Terapia Intensiva e Infectologia | pendente_revisao |

**Alertas de segurança IDG:** 3 alertas em dor torácica (dissecação com pulsos/PA, pneumotórax hipertensivo, ruptura esofágica), todos `severity: 'critica'`. Dois com `statusRevisao: 'pendente_revisao'`; o de pneumotórax hipertensivo sem `statusRevisao` declarado.

**Pendência de revisão clínica independente:** todos os módulos IDG, hipóteses, razões bayesianas (LR, sensibilidade, especificidade) e alertas.

---

## 4. Páginas clínicas especializadas

### 4.1 Gestação (`src/pages/calculadora/gestacao.astro`)
- Datação por DUM e/ou USG, idade gestacional, DPP.
- IMC pré-gestacional e atual com classificação Atalah por semana gestacional.
- Pressão arterial: classificação de crise hipertensiva (≥160/110 → encaminhamento imediato), elevada (≥140/90).
- MEOWS (Early Obstetric Warning Score) com limites: PAS <80 ou ≥160, PAD ≥110, FC <60 ou ≥150, FR <10 ou ≥30, temp <34 ou ≥39, O2 ≥5 L/min, consciência rebaixada → alerta vermelho.
- Critérios de gravidade para resolução imediata (eclâmpsia, HELLP, edema pulmonar, IR aguda, coagulopatia, comprometimento fetal).
- Cronograma gestacional por trimestre (suplementação: ácido fólico, ferro 40 mg/dia a partir de 20 semanas, AAS 100 mg se indicado, cálcio 1,5–2 g/dia, anti-D 300 µg).
- Vacinação 2026: influenza, COVID-19, dT/hepatite B, dTpa (a partir de 20 semanas), VSR (a partir de 28 semanas), febre amarela (excepcionais).
- Exames rotineiros por fase gestacional.
- Referências citadas na página: Linha de Cuidado do MS, Manual de Gestação de Alto Risco, Caderneta da Gestante (curvas P10–P90).

**Pendência de revisão clínica independente:** doses, pontos de corte de MEOWS (não é o MEOWS oficial publicado — é uma adaptação local), critérios de resolução, calendário vacinal 2026.

### 4.2 Psiquiatria (`src/pages/calculadora/psiquiatria.astro`)
- Exame do estado mental estruturado, prontuário narrativo.
- PHQ-9 e EGPA em versões para adultos.
- Avaliação estruturada de segurança/suicidabilidade: **não calcula risco nem determina alta/internação**.
- Histórico por sessão com exportação/importação JSON (texto aberto, sem criptografia — declarado no README).
- Declaração: instrumentos não estabelecem diagnóstico isoladamente.

**Pendência de revisão clínica independente:** pontos de corte e interpretação de PHQ-9/EGPA.

### 4.3 Pediatria (`src/pages/calculadora/crianca.astro` + `docs/pediatria/`)
- Idade por data de nascimento e avaliação; idade corrigida para prematuridade.
- Antropometria e sinais vitais; z-scores e percentis de crescimento pelas tabelas LMS da OMS (2006 para 0–5 anos; 2007 para 5–19 anos).
- Regras de suplementação de ferro e vitamina A do Ministério da Saúde.
- Manutenção hídrica pelo método Holliday–Segar.
- Sinais de alerta registrados explicitamente.
- Declarações de limitações: classificações de crescimento e regras de suplementação exibidas como `pendente_revisao` até revisão clínica independente; não aplica faixas pediátricas de sinais vitais além dos critérios NICE de febre; não sugere doses de emergência; não integra ao Patient State nem ao Motor de Contexto.

**Pendência de revisão clínica independente:** todas as regras pediátricas (crescimento OMS, suplementação MS, Holliday-Segar, sinais vitais).

### 4.4 Emergência pediátrica ABCDE (`emergencia-pediatrica.astro`)
- Avaliação inicial ABCDE e sinais de ameaça imediata à vida.
- Referências aproximadas de sinais vitais por idade.

**Pendência de revisão clínica independente:** referências de sinais vitais pediátricos por idade.

---

## 5. Capítulos de conteúdo publicados (Livros)

| Capítulo | Livro | Metadados | DOI | Revisor | Observação |
|---|---|---|---|---|---|
| xABCDE do ATLS | II | Autoria, data, DOI Zenodo 10.5281/zenodo.22166802 | Sim | Não preenchido | Único tema da grade marcado como publicado |
| Rastreamento câncer de mama na APS | III | Autoria, data, DOI Zenodo 10.5281/zenodo.22983444 | Sim | Não preenchido | Publicação complementar |
| SOMP | V | Autoria, data; frontmatter sem DOI | Não | Não preenchido | Publicação complementar |

**Lacuna de rastreabilidade:** os três capítulos publicados não preenchem o campo `revisor` no frontmatter, impedindo atribuição pública do revisor na página (documentado no README). O capítulo SOMP não apresenta DOI.

---

## 6. Verificação de itens exigidos pela missão

| Item | Presente no código? | Referência / evidência | Status clínico |
|---|---|---|---|
| NEWS2 | Sim | `news2.ts`, escala SpO2 1 | Pendência de revisão clínica independente |
| SOFA-2 | Sim | `sofa-2.ts`, Moreno 2025 / Ranzani 2025 | Pendência de revisão clínica independente |
| APACHE II | Sim | `apache2.ts`, Knaus 1985 | Pendência de revisão clínica independente |
| CIWA-Ar | Sim | `ciwa-ar.ts`, Sullivan 1989 / ASAM 2020 | Pendência de revisão clínica independente |
| COWS | Sim | `cows.ts`, Wesson 2003 | Pendência de revisão clínica independente |
| HISS | Sim | `hiss.ts`, Stein 1995 | Pendência de revisão clínica independente |
| Pádua | Sim | `padua.ts`, Barbar 2010 | Pendência de revisão clínica independente |
| RCRI | Sim | `rcri.ts`, Lee 1999 / 2024 AHA-ACC | Pendência de revisão clínica independente |
| PHQ-9 | Sim (psiquiatria) | `psiquiatria.astro`, versão adulto | Pendência de revisão clínica independente |
| Instrumentos pediátricos | Sim (crianca) | OMS LMS 2006/2007, MS Fe/VitA, Holliday-Segar | Pendência de revisão clínica independente |
| Ferramentas gestacionais | Sim (gestacao) | MEOWS (adaptação local), Linha de Cuidado do MS | Pendência de revisão clínica independente |

**Nenhuma recomendação categórica excessiva foi identificada como defeito confirmado** nesta auditoria estática; contudo, a confirmação de doses, contraindicações e pontos de corte exige revisão clínica independente que este escopo não realiza.

---

## 7. Conclusão da auditoria clínica

O conteúdo clínico do Atlas declara referências apropriadas para a grande maioria dos instrumentos e é transparente quanto a limitações e versões. As principais lacunas são governança científica (estado de revisão não rastreável para a maioria das calculadoras, sem revisor nomeado) e a necessidade de revisão clínica independente de todos os instrumentos, doses e pontos de corte antes de uso em contexto assistencial real. Nenhum erro de transcrição de fórmula ou unidade foi confirmado nesta auditoria estática; a validação clínica de conteúdo permanece como pendência explícita.
