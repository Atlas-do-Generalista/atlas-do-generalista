# Pesquisa — Água Corporal Total e Déficit de Água Livre na Hipernatremia

**Sprint 16 / Frente A2 · Atlas do Generalista · 2026-12-20**

## 1. Pergunta clínica

Em adultos com hipernatremia, qual estimativa de **água corporal total (ACT)** deve ser usada no cálculo do **déficit de água livre (FWD)**, e qual é a incerteza associada? A idade pode ser presumida? O coeficiente fixo de 0,6 é adequado?

## 2. Estratégia de busca

- **Bases pretendidas:** PubMed/MEDLINE, PMC, Google Scholar, diretrizes institucionais.
- **Termos:** `hypernatremia`, `free water deficit`, `total body water`, `Watson equation`, `Adrogue Madias`, `fluid management`, `hypernatremia elderly`, `body composition total body water`.
- **Critérios de inclusão:** estudos ou revisões em adultos sobre ACT, FWD ou correção de hipernatremia; equações antropométricas validadas.
- **Critérios de exclusão:** conteúdo pediátrico isolado; material não revisado.
- **LIMITAÇÃO DE EXECUÇÃO:** a busca web não pôde ser executada nesta auditoria (ferramenta de busca indisponível no ambiente, HTTP 402). Foram utilizadas as referências fornecidas no briefing do projeto e a literatura primária clássica já rastreável no repositório. Nenhuma referência foi inventada. As referências de 2026 marcadas como "fornecida" **não tiveram seu conteúdo verificado** nesta auditoria e permanecem pendentes de leitura independente.

## 3. Referências bibliográficas

| # | Referência | Origem | Verificada nesta auditoria? |
|---|---|---|---|
| R1 | Tomkins M, et al. Diagnosis and treatment of hypernatremia. 2026. DOI: 10.1016/j.beem.2025.102065. | Fornecida pelo briefing | Não (sem acesso online) |
| R2 | Gunasekaran D. Updated Free Water Deficit in Hypernatremia. MDCalc Journal. 2026. DOI: 10.65357/001c.169695. | Fornecida pelo briefing | Não (sem acesso online) |
| R3 | Yun et al. Evaluation and management of hypernatremia in adults: clinical perspectives. 2023. PMC10175862. | Fornecida pelo briefing | Não (sem acesso online) |
| R4 | Adrogué HJ, Madias NE. Hypernatremia. N Engl J Med. 2000;342(20):1493-1499. | Já citada no código | Referência clássica |
| R5 | Watson PE, Watson ID, Batt RD. Total body water volumes for adult males and females estimated from simple anthropometric measurements. Am J Clin Nutr. 1980;33(1):27-39. | Literatura primária clássica | Referência clássica |
| R6 | Edelman IS, Leibman J, O'Meara MP, Birkenfeld LW. Interrelations between serum sodium concentration, serum osmolarity and total exchangeable sodium, total exchangeable potassium and total body water. J Clin Invest. 1958;37(9):1236-1256. | Literatura primária clássica | Referência clássica |

> Grau de certeza **baixo** para R1–R3 (não lidas na íntegra nesta auditoria); **alto** para R4–R6 como referências fundamentais consagradas.

## 4. Comparação das fórmulas

### 4.1 Déficit de água livre convencional

```
FWD = ACT × (Na_atual / 140 − 1)          (mEq/L; fator 140 é uma convenção)
ACT = coeficiente × peso (kg)
```

Coeficientes convencionais: `0,60` homem adulto; `0,50` mulher adulta; `0,50` homem idoso; `0,45` mulher idosa.

### 4.2 Equações antropométricas de Watson (1980)

```
Homem:  ACT (L) = 2,447 − 0,09516 × idade (anos) + 0,1074 × altura (cm) + 0,3362 × peso (kg)
Mulher: ACT (L) = −2,097 + 0,1069 × altura (cm) + 0,2466 × peso (kg)
```

Observação técnica relevante: **a equação feminina de Watson não contém termo de idade**; a masculina contém. Portanto o efeito da idade sobre a ACT estimada é assimétrico entre sexos nas equações publicadas.

### 4.3 Adrogué–Madias (variação esperada do sódio)

```
ΔNa por litro de infusato = (Na_infusato − Na_sérico) / (ACT + 1)
```

A fórmula depende diretamente da ACT: subestimar a ACT superestima a queda de sódio por litro e vice-versa.

### 4.4 Relação de Edelman

```
Na_sérico ≈ (Na_e + K_e) / ACT
```

Demonstra que o sódio sérico depende da soma dos cátions trocáveis e da ACT, não apenas de "déficit de água". O FWD é uma inversão simplificada com alvo fixo de 140 mEq/L e pressupõe cátions trocáveis constantes.

## 5. Comparação dos coeficientes (exemplos ilustrativos, aritmética própria)

Peso e altura conforme indicado; ACT em litros e coeficiente equivalente em L/kg.

| Cenário | Coeficiente convencional | ACT convencional | ACT Watson | Coef. Watson |
|---|---|---|---|---|
| Homem 40 a, 170 cm, 70 kg | 0,60 | 42,0 L | 40,4 L | 0,578 |
| Homem 80 a, 170 cm, 70 kg | 0,50 | 35,0 L | 36,6 L | 0,523 |
| Homem 40 a, 170 cm, 120 kg (obesidade) | 0,60 | 72,0 L | 57,2 L | 0,477 |
| Mulher 40 a, 160 cm, 60 kg | 0,50 | 30,0 L | 29,8 L | 0,497 |
| Mulher 40 a, 160 cm, 100 kg | 0,50 | 50,0 L | 39,7 L | 0,397 |

Exemplo de impacto no FWD (Na 155 mEq/L): homem de 120 kg → convencional 7,7 L vs Watson 6,1 L (diferença ≈ 1,6 L, ~26%).

## 6. Populações estudadas

- **Watson (1980):** adultos para estimativa de ACT por antropometria simples.
- **Adrogué–Madias (2000):** revisão clínica de hipernatremia em adultos.
- **Yun (2023, R3):** revisão clínica de manejo da hipernatremia em adultos (não lida na íntegra).
- **Ausentes/insuficientes na literatura disponível:** pacientes críticos, edema/ascite, obesidade mórbida, sarcopenia/fragilidade, diálise, gestantes e queimados. Nesses grupos a ACT é sistematicamente mal estimada por qualquer coeficiente fixo.

## 7. Limitações

1. Coeficiente fixo ignora composição corporal: tecido adiposo é pobre em água (~0,2 L/kg) e massa magra é rica (~0,7 L/kg); em obesidade o coeficiente superestima a ACT.
2. Edema, ascite e retenção volêmica expandem a ACT medida, mas não necessariamente a água osmoticamente ativa; o FWD pode superestimar.
3. Fragilidade, sarcopenia e desnutrição reduzem a massa magra: coeficientes de 0,45–0,5 para idosos aproximam Watson, mas não individualizam.
4. O alvo fixo de 140 mEq/L é uma convenção; pacientes com disnatremia crônica podem ter alvos diferentes.
5. O FWD não é prescrição: não considera perdas em curso, aporte, estado hemodinâmico, correção máxima (8–10 mEq/L/24 h) nem tempo de correção.
6. A fórmula de Adrogué–Madias assume ACT constante e mistura completa do infusato.
7. Incerteza em pacientes críticos: capilares com extravasamento, diurese osmótica, reposição em bolus.

## 8. Grau de certeza

| Afirmação | Certeza |
|---|---|
| O sódio sérico se relaciona com ACT e cátions trocáveis (Edelman) | Alto |
| Coeficiente fixo é aproximação e erra em obesidade/edema | Alto |
| Watson é mais individualizada que coeficiente fixo quando há altura/peso/idade | Moderado |
| A idade é indispensável para a estimativa masculina e para a faixa etária de coeficiente | Alto |
| Alguma fórmula específica melhora desfechos clínicos (mortalidade, tempo de correção) | Baixo — não há ECR disponível nas referências |
| As recomendações de R1/R2 (2026) | Não verificadas |

## 9. Recomendação técnica

1. **Nunca presumir idade.** O coeficiente depende de idade e sexo; a ausência deve tornar o cálculo incompleto.
2. **Exibir a ACT estimada, o coeficiente e o método** junto ao resultado.
3. **Preferir Watson** quando idade, sexo, altura e peso estiverem disponíveis, apresentando-a como estimativa e não como dose.
4. **Em obesidade, edema, sarcopenia e paciente crítico**, tratar qualquer valor como aproximação e titular pela resposta do sódio sérico.
5. **Limitar a correção** a 8–10 mEq/L/24 h e monitorar sódio seriado.
6. **Não substituir** o FWD pela prescrição de volume; usar Adrogué–Madias para estimar variação por litro.

## 10. Recomendação para implementação no Atlas

**Decisão provisória (implementada nesta sprint):**
- `idade` passou a ser entrada obrigatória do Déficit de Água Livre (nunca presumida).
- O resultado exibe o coeficiente, a ACT estimada e a fórmula.
- O texto declara explicitamente "estimativa, não prescrição de volume".
- Os coeficientes fixos permanecem, documentados como aproximação.

**Decisão definitiva pendente de revisão clínica independente:**
- Adicionar a equação de Watson como método principal (ou exibir ambos com teste de sensibilidade).
- Definir a conduta para obesidade/edema/crítico.
- Validar R1 e R2 antes de alterar pontos de corte.

Não houve troca unilateral de 0,6 por 0,5: a mudança de coeficiente por faixa etária já existente foi apenas explicitada.
