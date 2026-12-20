# ECG sistemático e módulos de arritmia/síncope no IDG

**Data:** 2026-12-20 · **Branch:** `feat/ecg-arrhythmia-idg`

## 1. Objetivo

- Oferecer ao médico generalista um roteiro de leitura de ECG em ordem fixa, para que mesmo quem tem pouca familiaridade consiga identificar onda P, intervalo PR, QRS, eixo, QT e alterações de ST-T sem pular etapas.
- Completar apresentações do IDG relacionadas a arritmias e síncope, mantendo a filosofia de dois eixos (probabilidade × periculosidade).

## 2. Algoritmo de leitura de ECG

Página: `/calculadora/ecg/` (`src/pages/calculadora/ecg.astro`).

### 2.1 Ordem de leitura (estabelecida)

1. **Calibração e qualidade** — 25 mm/s e 10 mm/mV. Em 25 mm/s: 1 quadradinho = 40 ms; 1 quadrado grande = 200 ms.
2. **Frequência**:
   - Ritmo regular: `FC = 300 / nº de quadrados grandes entre R-R` (ou 1500 / quadradinhos).
   - Ritmo irregular: contar QRS em 10 s e multiplicar por 6.
3. **Ritmo** — regular/irregular; há P antes de cada QRS? A P é positiva em I/II/aVF (ritmo sinusal)?
4. **Onda P** — presente, ausente, serra (flutter), ou algumas P sem QRS.
5. **Intervalo PR** (início da P ao início do QRS):
   - Normal: 120–200 ms (3–5 quadradinhos).
   - >200 ms: bloqueio AV de 1º grau.
   - <120 ms: pré-excitação (WPW) ou ritmo juncional.
   - P com QRS faltando: bloqueio AV de 2º/3º grau.
6. **QRS**:
   - Largura: <120 ms normal; ≥120 ms alargado.
   - Morfologia: V1 rSR' → BRE; V1 QS e V6 R largo entalhado → BRE.
7. **Eixo** (QRS em I e aVF): ambos positivos → normal; I positivo e aVF negativo → esquerda; I negativo e aVF positivo → direita; ambos negativos → extremo.
8. **QT/QTc** (Bazett: QTc = QT / √RR). Normal <440 ms (homens) / <460 ms (mulheres); >500 ms é risco de torsades.
9. **ST-T**:
   - Supradesnivelamento: avaliar IAM, pericardite, padrão de repolarização precoce, Brugada.
   - Infradesnivelamento e inversão de T: isquemia, sobrecarga.
   - Onda Q patológica.
10. **Síntese** — achados, sinais de perigo, comparação com ECG prévio.

### 2.2 Regras de segurança implementadas

- Taquicardia de QRS largo: "TV até prova contrária".
- QRS largo + instabilidade + taquicardia: alerta de cardioversão sincronizada (ACLS); sem pulso → RCP/desfibrilação.
- Supra de ST: alerta de emergência cardiovascular, sem aguardar a leitura completa.
- QTc > 500 ms: alerta de risco de torsades.
- Instabilidade clínica: estabilização tem prioridade sobre a interpretação.

### 2.3 O que a ferramenta NÃO faz

- Não dá laudo nem diagnóstico definitivo.
- Não substitui cardiologista, protocolo institucional ou ACLS/ATLS.
- Não mede o traçado automaticamente (a medida é digitada pelo usuário).

## 3. Módulos do IDG

| Módulo | Apresentação | Hipóteses | Alertas críticos |
|---|---|---|---|
| Palpitações | `palpitacoes` | TV, FA com alta resposta, TSV, bloqueio AV avançado, WPW, extrassistolia benigna | TV instável; bradicardia sintomática; FA pré-excitada (evitar bloqueadores do nó AV) |
| Síncope | `sincope` | Arritmia grave, estrutural cardíaca, hemorrágica/hipovolêmica, reflexa vasovagal | Síncope de esforço/sem pródromo com cardiopatia; síncope com hemorragia |

Princípios mantidos:
- Ausência de dado **não** é evidência negativa.
- Diagnóstico perigoso permanece no Eixo 2 mesmo com baixa probabilidade.
- Nenhuma hipótese é "confirmada" sem critério validado.
- Perguntas e exames próprios de cada módulo satisfazem `hasFunctionalFlow`.

## 4. Referências utilizadas

- Kligfield P, et al. Recommendations for the standardization and interpretation of the electrocardiogram. Circulation. 2007;115(10):1306-1324.
- Thygesen K, et al. Fourth Universal Definition of Myocardial Infarction (2018). Circulation. 2018;138(20):e618-e651.
- Hindricks G, et al. 2020 ESC Guidelines for atrial fibrillation. Eur Heart J. 2021;42(5):373-498.
- Brugada J, et al. 2019 ESC Guidelines on supraventricular tachycardia. Eur Heart J. 2020;41(5):655-720.
- Zeppenfeld K, et al. 2022 ESC Guidelines for ventricular arrhythmias and prevention of sudden cardiac death. Eur Heart J. 2022;43(40):3997-4126.
- Brignole M, et al. 2018 ESC Guidelines for the diagnosis and management of syncope. Eur Heart J. 2018;39(21):1883-1948.
- Shen WK, et al. 2017 ACC/AHA/HRS Guideline for Syncope. Circulation. 2017;136(5):e60-e122.
- Kusumoto FM, et al. 2018 ACC/AHA/HRS Guideline on Bradycardia and Cardiac Conduction Delay. Circulation. 2019;140(8):e382-e482.
- Panchal AR, et al. 2020 AHA Guidelines for CPR and ECC. Circulation. 2020;142(16_suppl_2):S366-S468.
- Bazett HC. An analysis of the time-relations of electrocardiograms. Heart. 1920;7:353-370.

## 5. Limitações e pendências

- **Revisão clínica independente pendente** para o ECG e para os dois módulos (`statusRevisao: pendente_revisao`).
- Sem teste em navegador: a página compila e é renderizada pelo build, mas não houve validação visual/interativa em runtime nesta etapa.
- O algoritmo cobre o ECG convencional de 12 derivações; situações especiais (pediatria, marcapasso, pré-excitação complexa) exigem avaliação especializada.
- Restam 6 apresentações sem módulo dedicado: alteração de consciência, cefaleia aguda, choque, déficit neurológico focal, dispneia e sangramento.

## 6. Testes

- `src/lib/idg/__tests__/palpitacoes-arrhythmia.test.ts`
- `src/lib/idg/__tests__/sincope.test.ts`
- Contrato geral das 13 apresentações: `src/lib/idg/__tests__/sprint16-presentations.test.ts`
- Resultado: **50 arquivos / 523 testes passando**; build gera 17 páginas.
