# 03 - AUDITORIA-CALCULADORAS.md

# Auditoria do Motor de Calculadoras — Atlas do Generalista

## 1. Escopo e método

- **Objeto:** todas as calculadoras registradas no `registry` central (`src/lib/calc-engine/registry.ts`).
- **Inventário completo:** 33 calculadoras (conforme documentação e confirmado por teste diagnóstico D7).
- **Critérios auditados por calculadora:** tipagem de entradas, validação de obrigatórios, valores ausentes/nulos/não finitos/negativos, limites inferiores e superiores, unidades, conversões, arredondamentos, precisão, tratamento de erros, resultados impossíveis/não finitos, consistência entre adaptadores e interface, entradas antigas/importadas, compatibilidade com formulários.
- **Regras específicas verificadas:** preservação de `0`; `false` não confundido com ausência; bloqueio de `NaN`/`Infinity`; strings numéricas; datas inválidas; resultados inválidos nunca apresentados como sucesso; mensagens de erro identificam o campo.
- **Evidência:** leitura estática de todos os 33 arquivos de calculadora + `engine.ts` + `types.ts` + testes diagnósticos reproduzíveis (`src/lib/calc-engine/__tests__/audit-diagnostico.test.ts`).

## 2. Inventário completo das 33 calculadoras

| # | ID | Nome | Categoria | Tipo | Domínio | Revisão |
|---|---|---|---|---|---|---|
| 1 | imc | IMC | antropometria | índice | antropometria | — |
| 2 | superficie-corporal | Superfície corporal (Mosteller) | antropometria | medida_calculada | antropometria | — |
| 3 | peso-ideal | Peso ideal (Devine) | antropometria | medida_calculada | antropometria | — |
| 4 | peso-ajustado | Peso ajustado (fator 0,4) | antropometria | medida_calculada | antropometria | — |
| 5 | peso-predito | Peso predito (PBW/ARDSNet) | antropometria | medida_calculada | antropometria | — |
| 6 | news2 | NEWS2 | gravidade | escore | gravidade | pendente_revisao |
| 7 | qsofa | qSOFA | gravidade | escore | gravidade | pendente_revisao |
| 8 | sofa-2 | SOFA-2 | gravidade | escore | gravidade | pendente_revisao |
| 9 | apache-2 | APACHE II | gravidade | escore | gravidade | — |
| 10 | pam | PAM | hemodinâmica | medida_calculada | cardiovascular | — |
| 11 | pressao-pulso | Pressão de Pulso | hemodinâmica | medida_calculada | cardiovascular | — |
| 12 | shock-index | Shock Index | hemodinâmica | índice | cardiovascular | — |
| 13 | ckd-epi-2021 | CKD-EPI 2021 | função renal | medida_calculada | renal | — |
| 14 | cockcroft-gault | Cockcroft-Gault | função renal | medida_calculada | renal | — |
| 15 | fena | FeNa | função renal | medida_calculada | renal | — |
| 16 | fe-ureia | FeUreia | função renal | medida_calculada | renal | — |
| 17 | child-pugh | Child-Pugh (CTP) | função hepática | classificação | hepática | — |
| 18 | meld-3 | MELD 3.0 | função hepática | escore | hepática | — |
| 19 | albi | ALBI | função hepática | classificação | hepática | — |
| 20 | analise-gasometria | Gasometria e equilíbrio ácido-base | gasometria | classificação | gasometria | — |
| 21 | osmolaridade-plasmatica | Osmolaridade plasmática calculada | metabolismo | medida_calculada | metabolismo | — |
| 22 | osmolaridade-efetiva | Osmolaridade efetiva (tonicidade) | metabolismo | medida_calculada | metabolismo | — |
| 23 | anion-gap | Ânion gap | metabolismo | medida_calculada | gasometria | — |
| 24 | anion-gap-albumina | Ânion gap corrigido albumina | metabolismo | medida_calculada | metabolismo | — |
| 25 | delta-gap | Delta gap | metabolismo | medida_calculada | metabolismo | — |
| 26 | sodio-corrigido-glicemia | Sódio corrigido pela glicemia | metabolismo | medida_calculada | metabolismo | — |
| 27 | calcio-corrigido | Cálcio corrigido pela albumina | metabolismo | medida_calculada | metabolismo | — |
| 28 | deficit-agua-livre | Déficit de água livre | metabolismo | medida_calculada | metabolismo | — |
| 29 | rcri | RCRI | risco/profilaxia | escore | específicas | — |
| 30 | padua | Pádua (risco TEV) | risco/profilaxia | escore | específicas | — |
| 31 | hiss | HISS | específicas | classificação | específicas | — |
| 32 | ciwa-ar | CIWA-Ar | específicas | escore | específicas | pendente_revisao |
| 33 | cows | COWS | específicas | escore | específicas | — |

## 3. Resultados gerais do engine (aplicáveis a todas)

O engine (`calcularDisponiveis`) impõe, para **todas** as calculadoras:
- Contexto vazio → nenhuma retorna `ok` (confirmado pelo teste `contracts.test.ts` e diagnóstico D8).
- Entrada declarada com `NaN` / `Infinity` / `-Infinity` → tratada como indisponível (`resolverEntradasFaltantes`).
- Entrada declarada com sentinela textual (`'true'`, `'false'`, `'NaN'`, `'Infinity'`, `'-Infinity'`) → erro explícito de contrato clínico (`resolverEntradasComTipoInvalido`).
- `0` e `false` preservados como presentes (`isAbsentClinicalValue` não os trata como ausentes) — confirmado por `contracts.test.ts`.
- Resultado não numérico ou não finito → erro (nunca apresentado como sucesso).

**Isso é um ponto forte da arquitetura:** o contrato transversal impede resultados enganosos em nível de engine, independentemente da qualidade de cada `validar`.

## 4. Achados por calculadora

### AUD-01 (P1, Confirmado) — Déficit de Água Livre: idade default 40 não declarada

**Arquivo:** `src/lib/calc-engine/calculadoras/deficit-agua-livre.ts`
**Local:** linha 14: `const idade = typeof dados.idade === 'number' ? dados.idade : 40;`
**Entradas declaradas:** `['sodio', 'peso', 'sexo']` (idade NÃO está entre elas).
**Comportamento observado:** com `{ sodio: 155, peso: 70, sexo: 'masculino' }` (sem idade), o engine retorna `ok` e calcula déficit com fator ACT 0,6 (adulto 40 anos): resultado ≈ 4,5 L (teste diagnóstico D1 aprovado).
**Comportamento esperado:** `idade` deveria ser uma entrada obrigatória, ou o resultado deveria ser marcado como incompleto/alertar quando a idade não for informada, pois o fator ACT muda para >65 anos (masculino 0,5, feminino 0,45).
**Impacto clínico:** para um idoso (ex. 85 anos) sem idade preenchida, o cálculo superestima o déficit de água livre em ~20% (0,6 vs 0,5), podendo levar a reposição hídrica excessiva na correção de hipernatremia.
**Evidência:** teste diagnóstico D1 aprovado.
**Recomendação:** adicionar `idade` a `entradas` e torná-la obrigatória, ou remover o default 40 e tratar idade ausente como dado faltante.
**Teste de confirmação:** calcular com `{ sodio: 155, peso: 70, sexo: 'masculino', idade: 85 }` deve usar fator 0,5; sem idade deve retornar `incompleto`.

### AUD-02 (P1, Confirmado) — qSOFA infere GCS automaticamente a partir de consciencia

**Arquivo:** `src/lib/calc-engine/calculadoras/qsofa.ts`
**Local:** linha 25: `const gcs = typeof dados.gcs === 'number' ? dados.gcs : (dados.consciencia === 'alerta' ? 15 : 14);`
**Comportamento observado:** com `{ fr: 22, pas: 90, consciencia: 'confusao' }` (sem GCS numérico), `obterEntradasFaltantes` aceita (exige gcs OU consciencia) e o cálculo infere GCS = 14 → qSOFA = 3 pontos (fr≥22=1, pas≤100=1, gcs<15=1) (teste diagnóstico D2 aprovado).
**Comportamento esperado:** a ausência de GCS numérico não deveria gerar uma pontuação baseada em inferência de consciencia; ou pelo menos deveria ser sinalizado como inferência. O qSOFA clínico requer GCS mensurado.
**Impacto clínico:** pontuação qSOFA inflada por inferência automática, podendo acionar protocolo de sepse sem base em dado objetivo.
**Evidência:** teste diagnóstico D2 aprovado. Teste D3 confirma que quando ambos (gcs e consciencia) estão ausentes, o resultado é `incompleto` (consistente).
**Recomendação:** exigir `gcs` numérico explícito para pontuação do eixo neurológico, ou marcar claramente o resultado como "inferido" quando derivado de `consciencia`.

### Outras calculadoras — observações (não defeitos confirmados de saída errada)

| Calculadora | Observação | Classificação |
|---|---|---|
| `apache-2.ts` | `pontosSaudeCronica` usado corretamente; `pH`/`hco3` bem tratados; `fio2` fora [0,21,1] rejeitado. Não foram encontrados erros de saída. | — |
| `news2.ts` | Validação de temperatura [25,45], SpO2 [0,100], PAS > 0, FC ≥ 0. Escala SpO2 1 declarada. | — |
| `sofa-2.ts` | Domínio respiratório não inventa zero; exige PaO2 quando SpO2 ≥ 98 (engine bloqueia antes — D6 aprovado). FiO2 resolvida de o2_suplementar=false → 0,21. | — |
| `ciwa-ar.ts` | Ausência de fator invalidante → 'desconhecida' (ausência ≠ normalidade, D4 aprovado). Fatores não-booleanos quando informados rejeitados por `validar`. | — |
| `cockcroft-gault.ts` | `sexo === 'outro'` ou ausente rejeitado por `validar` (D5 aprovado). Fator sexo default 1 apenas se não feminino, mas validar impede 'outro'. | — |
| `ckd-epi-2021.ts` | `sexo` não feminino/masculino rejeitado. Idade < 18 rejeitado. | — |
| `padua.ts` | Todos os critérios booleanos exigidos explicitamente; ausência ≠ não. IMC derivado internamente. | — |
| `rcri.ts` | Creatinina ausente bloqueada por `obterEntradasFaltantes` (default sobre entradas). | — |
| `analise-gasometria.ts` | Abrangente (Winter, delta ratio, PaO2/FiO2, A-aDO2, lactato). | — |
| `osmolaridade-plasmatica.ts` | Usa ureia (não BUN), alerta explícito. | — |
| `anion-gap.ts` | Fórmula sem potássio, declara convenção. | — |
| `calcio-corrigido.ts` | Fórmula Payne, validação `typeof` adequada. | — |
| `sodio-corrigido-glicemia.ts` | Fator Hillier 2,4, declaração de variação entre fontes. | — |
| `pam.ts` | Valida PAS > 0, PAD ≥ 0, PAS > PAD. | — |
| `pressao-pulso.ts` | Valida PAS > 0, PAD ≥ 0, PAS > PAD. | — |
| `shock-index.ts` | Valida PAS > 0, FC ≥ 0. | — |
| `imc.ts` | Valida peso > 0, altura > 0. Classificação OMS adulta. | — |
| `superficie-corporal.ts` | Mosteller, sem `validar` (depende do engine para não-finito). | — |
| `peso-ideal.ts` / `peso-predito.ts` | Fórmula Devine sem limite mínimo de altura (152,4 cm) — ver AUD-05. | P2 |
| `peso-ajustado.ts` | Salvaguarda TBW ≤ IBW (usa peso real), alerta altura < 152,4 cm. Boa prática. | — |
| `meld-3.ts` / `child-pugh.ts` / `albi.ts` | Validações de parâmetros positivos e logaritmo adequadas. | — |
| `fe-ureia.ts` / `fena.ts` / `delta-gap.ts` / `anion-gap-albumina.ts` / `hiss.ts` / `cows.ts` | Revisadas estaticamente; sem erros de saída identificados. | — |

### AUD-04 (P2, Confirmado) — Validadores inconsistentes: não rejeitam `undefined` explicitamente

Vários `validar` usam o padrão `(dados.campo as number) <= 0` (ou `< 0`) sem `typeof` prévio. Como `undefined <= 0` é `false` em JavaScript, o campo `undefined` **não é rejeitado** por esses validadores. Embora o engine bloqueie o resultado final (não-finito → erro) e o `obterEntradasFaltantes` bloqueie campos ausentes quando estão em `entradas`, a validação de campo não é explícita e inconsistente entre calculadoras.

**Arquivos afetados:**
- `osmolaridade-plasmatica.ts:69-71` (sodio, glicemia, ureia)
- `osmolaridade-efetiva.ts:62-63` (sodio, glicemia)
- `sodio-corrigido-glicemia.ts:59-60` (sodio, glicemia)
- `anion-gap.ts:65-67` (sodio, cloro, hco3)
- `imc.ts:80-81` (peso, altura)
- `shock-index.ts:78-79` (pas, fc)
- `meld-3.ts:88` (bilirrubina, inr, creatinina, sodio, albumina)
- `rcri.ts:76` (creatinina)

**Calculadoras com validação explícita de `typeof` (boas práticas):** `calcio-corrigido.ts:63-64`, `pam.ts:61-62`, `pressao-pulso.ts:62-63`, `peso-ajustado.ts:106-113`, `peso-predito.ts:54`, `peso-ideal.ts:54`, `apache-2.ts`, `news2.ts`, `qsofa.ts`, `sofa-2.ts`, `ciwa-ar.ts`, `padua.ts`, `ckd-epi-2021.ts`, `cockcroft-gault.ts`, `child-pugh.ts`, `albi.ts`.

**Impacto:** inconsistência técnica; um validador que não rejeita `undefined` é menos defensivo. Como o engine compensa, o risco de saída errada é baixo, mas a contrato de validação não é uniforme.
**Recomendação:** padronizar todos os `validar` para verificar `typeof` antes de comparações numéricas.

### AUD-05 (P2, Confirmado por leitura) — Peso Ideal e Peso Predito sem limite mínimo de altura

**Arquivos:** `src/lib/calc-engine/calculadoras/peso-ideal.ts`, `src/lib/calc-engine/calculadoras/peso-predito.ts`
**Problema:** a fórmula de Devine é válida para estaturas ≥ 152,4 cm (5 pés), mas nenhum dos dois valida um limite mínimo de altura. Com altura 100 cm:
- `peso-ideal`: 50 + 2,3 × (39,37 − 60) ≈ 2,6 kg (absurdo).
- `peso-predito`: 50 + 0,91 × (100 − 152,4) ≈ 2,3 kg (absurdo).
**Impacto:** volumes de ventilação (4-8 mL/kg) calculados com base em peso predito absurdo para estaturas muito baixas.
**Recomendação:** adicionar validação de altura ≥ 152,4 cm (ou ao menos alertar), consistente com o já feito em `peso-ajustado.ts:107`.

### AUD-06 (P2, Confirmado) — Ausência de oráculos matemáticos independentes

**Local:** `src/lib/calc-engine/__tests__/characterization/` (11 arquivos de teste por calculadora).
**Observação:** todos os testes de calculadoras são de **caracterização**: reproduzem a própria implementação (valores de entrada → resultado esperado calculado pela mesma lógica). Não há testes que validem o resultado contra um oráculo independente (valor de referência publicado, cálculo manual verificável, ou implementação alternativa).
**Impacto:** se a implementação contiver um erro de fórmula, o teste passa porque espelha o erro. Não há detecção de regressão contra evidência externa.
**Recomendação:** acrescentar, para cada calculadora de escore/medida, um teste com valores de entrada e resultado esperado extraídos de referência publicada (ex: exemplo numérico do artigo original, MDCalc, calculadora de referência institucional).

## 5. Consistência entre adaptadores e interface

- O engine garante consistência transversal (não-finito, sentinelas, `0`/`false`).
- A página `condicao-atual.astro` renderiza resultados via `calc.interpretar(resultado)` e `resultado.detalhamento`, usando `escapeHtml` consistentemente para valores clínicos.
- A IDG integra escores via `calc-adapters.ts` (`ScoreAdapterResult`), expondo `status: 'ok' | 'incompleto' | 'erro'` e `missingFields`.
- Não foram encontradas divergências entre interface e motor que produzam resultados diferentes para os mesmos dados.

## 6. Conclusão da auditoria de calculadoras

O motor de cálculo é robusto no nível do engine (abstenção, não-finito, sentinelas, preservação de `0`/`false`). As falhas encontradas são pontuais e clínicas: **inferência silenciosa de idade no Déficit de Água Livre (AUD-01)** e **inferência automática de GCS no qSOFA (AUD-02)**, ambas com potencial de produzir resultados clínicos incorretos sem alertar o usuário. Além disso, há inconsistências de validação (AUD-04) e ausência de oráculos independentes (AUD-06).

Nenhuma calculadora produz resultado silenciosamente errado para entradas válidas dentro do contrato; os resultados incorretos decorrem de **dados ausentes tratados com default** ou **inferência automática**, não de erro de aritmética.
