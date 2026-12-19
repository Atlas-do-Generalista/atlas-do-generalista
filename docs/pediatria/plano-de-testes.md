# Plano de testes do módulo pediátrico

## 1. Níveis de validação

| Nível | O que prova | O que não prova |
|---|---|---|
| Unitário (`vitest`) | fórmulas, limites, validações, tabelas de referência | correção clínica da interpretação |
| Integração | função + dados + interface + Patient State | usabilidade em consulta real |
| Navegador | renderização, acessibilidade, entradas inválidas | validade do conteúdo clínico |
| Revisão clínica | população, pontos de corte, conduta | ausência de erro de software |

Aprovação em testes automatizados **não** é validação clínica (Especificação Normativa de
Segurança Clínica, §14).

## 2. Execução no repositório

```bash
npm test          # vitest run
npm run build     # astro build estático
```

Não há `tsc` instalado como binário próprio; a checagem de tipos ocorre na cadeia do Astro
durante o build. `astro check` não está instalado neste repositório.

## 3. Inventário de testes existentes

| Arquivo | Cobertura |
|---|---|
| `src/lib/pediatrics/__tests__/assessment.test.ts` | idade, datas inválidas, idade corrigida, IMC, Holliday–Segar, aplicabilidade, NICE NG143, limites exatos de FC/SpO₂/TEC, sinais de alerta |
| `src/lib/pediatrics/__tests__/growth.test.ts` | LMS exato e interpolado, z na mediana e no DP1, ajuste de z extremo, percentil, separação OMS 2006/2007, transição de 24 meses, ajuste de 0,7 cm, não presunção de posição, medida inválida não vira resultado, circunferência braquial, classificação pendente, limites de idade, integridade das tabelas |
| `src/lib/pediatrics/__tests__/supplements.test.ts` | dose, volume por concentração, faixa etária, apresentação incompatível, vitamina A por faixa, conversão com unidade incompatível |

Demais testes do projeto: 32 arquivos (vitest), incluindo patient-state, IDG, calc-engine e
clinical-summary.

## 4. Matriz de testes por ferramenta

### 4.1. Crescimento

| Cenário | Requisito | Estado |
|---|---|---|
| Mediana publicada | z = 0 | coberto |
| DP1 publicado | z ≈ 1 | coberto |
| Valores extremos | ajuste OMS além de ±3 DP | coberto |
| Idade < 0 / > 228 meses | erro / indeterminado | coberto |
| Idade 60–61 meses | transição explícita | coberto |
| 24 meses | troca comprimento → estatura | coberto |
| Sexo não informado | não escolher curva | coberto na UI |
| Medida fora da tabela (ex.: 40 cm para peso/comprimento) | não extrapolar | coberto por `lmsAt` |
| Posição contrária à idade | ±0,7 cm registrado | coberto |
| Posição não informada | nenhum ajuste + limitação | coberto |
| Falta de medida | indicador ausente, não “normal” | coberto |
| Tabelas monotônicas e M/S > 0 | integridade dos dados | coberto |
| Circunferência braquial: faixa, corte e <6 meses | z, classificação e limites | coberto |
| Classificação | rótulo e `pendingReview` | coberto |
| Entradas não numéricas/NaN | sem resultado clínico | parcial; ampliar |
| Peso 0 / negativo | sem resultado | parcial; ampliar |

### 4.2. Idade e prematuridade

Já coberto no teste de `assessment.ts`: datas ausentes, inválidas, futuras, idade corrigida e limites de IG.

### 4.3. Hidratação

| Cenário | Requisito | Estado |
|---|---|---|
| Peso 15 kg | 1.250 mL/dia | coberto |
| Peso 300 kg | teto de 2.400 mL/dia | coberto (decisão: manter o teto) |
| Peso 60 kg | 2.300 mL/dia (sem teto) | coberto |
| Peso 70 kg | 2.400 mL/dia (teto) | coberto |
| NaN / infinito / >300 kg | erro | coberto |
| Neonato / ≥18 anos | não estimar | coberto |
| Via enteral possível | não estimar | coberto |
| Contexto especializado | não estimar | coberto |

### 4.4. Febre <5 anos

Coberto: faixa etária, doença febril obrigatória, limites exatos (FC 160/161, SpO₂ 95, TEC 2,9/3),
sinais de alto risco, dados incompletos sem “baixo risco” e sinais de alerta não suprimidos.

## 5. Testes a criar nas próximas ferramentas

Para cada calculadora:

1. Limites etários (início e fim exatos).
2. Limites de peso, estatura, PC e IMC.
3. Entradas ausentes, vazias, nulas e não avaliadas.
4. Entradas inválidas (texto, NaN, infinito, negativo, fora da faixa).
5. Conversões de unidade (g↔kg, cm↔m, mg↔mL).
6. Arredondamento e precisão intermediária.
7. Valores extremos e ajuste de z.
8. Casos de referência publicados.
9. Casos clínicos sintéticos (sem dados reais).
10. Cenários de risco, contraindicação e dose máxima.
11. Não aplicação fora da população.
12. Preservação de proveniência no Patient State.
13. Invalidação de derivados quando a entrada muda ou é removida.
14. Ausência de resultado “normal” quando falta dado.

### Casos sintéticos mínimos para emergência e doses

- Lactente de 2 meses, febre, sem foco, aparência bem — deve exigir avaliação por idade, não liberar como baixo risco.
- Criança de 5 anos com anafilaxia e peso 20 kg — só pode exibir dose se o banco estiver revisado e mostrar unidade, concentração, via e intervalo.
- Criança com desidratação grave e choque — manutenção não se soma automaticamente à expansão.
- Neonato com icterícia em horas de vida — não usar tabela de outra IG.
- Prematuro de 32 semanas com idade cronológica de 3 meses — exibir idade corrigida separada e não aplicar curva OMS como se fosse 3 meses de termo.

## 6. Testes de interface

- Teclado e foco.
- Leitor de tela para alertas `aria-live`.
- Campo inválido não vira resultado.
- Ausência de indicador verde/normal quando não há avaliação.
- Atualização dos resultados a cada mudança.
- Mensagens longas de z/percentil legíveis em tela pequena.
- Nenhum dado do formulário sai do navegador.

## 7. Validação clínica

Cada ferramenta sensível precisa de revisor pediatra identificado, data e registro de aprovação.
Sem isso, permanece `pendente_revisao`. A revisão deve responder:

1. A população e a faixa etária estão corretas?
2. Os pontos de corte e as unidades estão corretos?
3. A classificação pode ser sustentada?
4. Há diagnóstico grave que não pode ser perdido?
5. A conduta sugerida é segura no contexto brasileiro?
6. As limitações estão visíveis?

## 8. Dívidas e falhas conhecidas

1. **Sem validação em navegador** nesta etapa.
2. **Sem revisor clínico registrado** para nenhuma ferramenta.
3. **Cobertura parcial de entradas inválidas** no crescimento.

O teto de 2.400 mL/dia da manutenção de Holliday–Segar foi mantido por decisão explícita; o teste foi atualizado para o comportamento implementado (60 kg = 2.300 mL/dia; 70 kg = 2.400 mL/dia).
