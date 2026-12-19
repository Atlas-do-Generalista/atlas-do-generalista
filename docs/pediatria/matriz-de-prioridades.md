# Matriz de prioridades do módulo pediátrico

## 1. Critérios

| Critério | Escala | Peso conceitual |
|---|---|---|
| Impacto clínico | 1 (baixo) – 5 (pode mudar desfecho) | alto |
| Frequência de uso | 1 (raro) – 5 (diário) | médio |
| Risco de erro | 1 (baixo) – 5 (erro grave provável) | alto |
| Qualidade da evidência | 1 (frágil/controverso) – 5 (forte/padronizado) | médio |
| Complexidade de implementação | 1 (simples) – 5 (muito complexa) | inverso |
| Dependência de validação especializada | 1 (baixa) – 5 (obrigatória) | inverso |

Prioridade resultante:

- **P0** — alto impacto, evidência padronizada, baixa dependência clínica. Implementar agora.
- **P1** — alto impacto, mas exige revisão clínica ou fonte adicional. Implementar com revisão.
- **P2** — útil, menor frequência ou maior complexidade. Planejar.
- **P3 / bloqueado** — licença, dados proprietários, algoritmo de alto risco sem fonte reproduzível.

## 2. Matriz

| Funcionalidade | Impacto | Frequência | Risco de erro | Evidência | Complexidade | Dependência de revisão | Prioridade |
|---|---|---|---|---|---|---|---|
| Crescimento OMS 0–19 (z/percentil) | 5 | 5 | 4 | 5 | 3 | 3 | **P0 (implementado)** |
| Idade cronológica/corrigida | 5 | 5 | 4 | 5 | 1 | 1 | **P0 (implementado)** |
| Sinais de alerta explícitos (presente/ausente/não avaliado) | 5 | 5 | 4 | 4 | 2 | 2 | **P0 (implementado)** |
| Critérios NICE NG143 <5 anos | 5 | 4 | 4 | 4 | 3 | 3 | **P0 (implementado)** |
| Manutenção Holliday–Segar com restrição de aplicação | 4 | 4 | 4 | 3 | 2 | 3 | **P1 (implementado; pendente decisão do teto)** |
| Classificação por pontos de corte de crescimento | 5 | 5 | 4 | 3 | 2 | 5 | **P1** |
| Ajuste de posição da medida (±0,7 cm) | 4 | 4 | 3 | 4 | 2 | 2 | **P1 (implementado)** |
| Velocidade de crescimento e cruzamento de canais | 4 | 3 | 4 | 3 | 4 | 4 | **P1** |
| Estatura-alvo familiar | 3 | 3 | 2 | 3 | 2 | 3 | **P2** |
| Avaliação de desidratação (OMS/RCH) | 5 | 5 | 4 | 4 | 3 | 4 | **P1** |
| Plano de hidratação oral | 5 | 5 | 4 | 4 | 2 | 4 | **P1** |
| Déficit e reposição de perdas | 4 | 4 | 5 | 3 | 3 | 5 | **P1** |
| Peso estimado em emergência | 5 | 4 | 5 | 3 | 2 | 5 | **P1** |
| Sinais vitais por idade | 5 | 5 | 4 | 4 | 3 | 5 | **P1 (núcleo inicial implementado · pendente revisão)** |
| Avaliação ABCDE estruturada | 5 | 4 | 4 | 4 | 3 | 4 | **P1 (núcleo inicial implementado · pendente revisão)** |
| Hipoglicemia neonatal | 5 | 4 | 5 | 4 | 2 | 5 | **P1** |
| Classificação PIG/AIG/GIG | 4 | 3 | 4 | 4 | 3 | 5 | **P1** |
| Bilirrubina neonatal (AAP 2022) | 5 | 4 | 5 | 4 | 5 | 5 | **P1 (arquitetura implementada; limiares bloqueados)** |
| Doses de emergência (por peso) | 5 | 4 | 5 | 3 | 5 | 5 | **P1 (bloqueado até banco revisado)** |
| Conversão mg→mL / diluição | 5 | 5 | 5 | 4 | 2 | 5 | **P1 (infraestrutura segura)** |
| Infusão contínua | 5 | 3 | 5 | 3 | 3 | 5 | **P1** |
| Superfície corporal | 4 | 4 | 3 | 5 | 1 | 1 | **P0 (fórmula já existe no motor adulto)** |
| Reanimação PALS | 5 | 2 | 5 | 4 | 5 | 5 | **P1 (bloqueado)** |
| Sepse pediátrica | 5 | 4 | 5 | 3 | 5 | 5 | **P1 (bloqueado)** |
| Bronquiolite | 4 | 5 | 3 | 4 | 3 | 5 | **P1** |
| Asma aguda | 4 | 5 | 4 | 4 | 3 | 5 | **P1** |
| Febre em lactente jovem | 5 | 4 | 5 | 4 | 3 | 5 | **P1** |
| Convulsão/estado de mal | 4 | 3 | 5 | 4 | 3 | 5 | **P1** |
| TCE | 4 | 3 | 5 | 4 | 3 | 5 | **P1** |
| Anafilaxia | 4 | 2 | 5 | 4 | 2 | 5 | **P1** |
| DKA | 4 | 2 | 5 | 4 | 4 | 5 | **P1** |
| Intoxicações | 3 | 2 | 5 | 3 | 4 | 5 | **P1** |
| Exantemas | 3 | 4 | 3 | 3 | 2 | 3 | **P2** |
| Dor abdominal/apendicite | 4 | 4 | 4 | 3 | 3 | 4 | **P2** |
| ITU | 4 | 4 | 3 | 4 | 3 | 4 | **P2** |
| Cefaleia | 3 | 4 | 3 | 3 | 3 | 4 | **P2** |
| Síncope | 3 | 2 | 4 | 3 | 2 | 4 | **P2** |
| Dor torácica | 3 | 2 | 4 | 3 | 3 | 4 | **P2** |
| Marcos de desenvolvimento (Caderneta) | 5 | 5 | 3 | 4 | 4 | 5 | **P1** |
| M-CHAT-R/F | 4 | 4 | 3 | 4 | 3 | 5 | **bloqueado (licença/uso digital)** |
| ASQ-3 / Denver II | 4 | 3 | 3 | 4 | 4 | 5 | **bloqueado (proprietário)** |
| Vacinação PNI/SBP | 5 | 5 | 5 | 4 | 5 | 5 | **P1 (base oficial volátil)** |
| Suplementação de ferro/vitamina A | 5 | 5 | 5 | 3 | 2 | 5 | **P1 (implementado · pendente_revisao)** |
| Puericultura estruturada | 5 | 5 | 2 | 3 | 5 | 3 | **P1** |
| Fenton 2025 | 4 | 2 | 4 | 4 | 4 | 5 | **P1 (curva + licença)** |
| INTERGROWTH-21st | 4 | 2 | 4 | 4 | 5 | 5 | **P2** |
| Condições específicas (Down, Turner, Noonan etc.) | 3 | 1 | 4 | 3 | 4 | 5 | **P2** |

## 3. Lista imediata (P0/P1 sem bloqueio)

1. Classificação de crescimento revisada por pediatra.
2. Velocidade de crescimento e cruzamento de canais.
3. Desidratação e hidratação oral (com revisão).
4. Superfície corporal pediátrica reaproveitando a fórmula existente.
5. Peso estimado e sinais vitais por idade (com revisão).
6. Marcos de desenvolvimento da Caderneta (sem instrumentos proprietários).
7. Puericultura estruturada como formulário longitudinal.

## 4. Depende de revisão clínica antes de usar

- Toda dose de medicamento.
- Reanimação, ritmos, desfibrilação e cardioversão.
- Bilirrubina e fototerapia/exsanguineotransfusão.
- Classificação PIG/AIG/GIG e curvas neonatais.
- Sepse, DKA, anafilaxia, TCE e convulsão.
- Pontos de corte de crescimento e de pressão arterial.
- Vacinação e suplementação.

## 5. Bloqueado nesta etapa

| Item | Motivo |
|---|---|
| M-CHAT-R/F, ASQ-3, Denver II, SWYC | licença/uso digital não verificado |
| Fenton/INTERGROWTH como dados embarcados | licença e extração de tabelas |
| Algoritmos PALS completos | direito autoral AHA + revisão clínica |
| Bilirrubina neonatal | tabelas por hora/IG e revisão neonatal (arquitetura implementada; limiares bloqueados) |
| Doses de emergência | banco revisado e dupla checagem |
| Calendário vacinal operacional | fonte oficial muda com frequência; precisa de versão e data |


## 6. Atualização após o núcleo inicial de emergência (2026-12-19)

Foi criada a primeira implementação técnica de avaliação ABCDE e sinais vitais por idade em
`src/lib/pediatrics/emergency.ts`, com interface própria em
`/calculadora/emergencia-pediatrica/`.

O núcleo usa âncoras aproximadas da ERC 2025 para FC, FR e PAS (P5/P10/P50), com interpolação
linear entre idades publicadas. A implementação não cobre menores de 1 mês, não contém
algoritmos PALS nem doses, e permanece `pendente_revisao` até revisão por pediatra/emergencista.
A interpolação, os pontos de corte de alerta e o conteúdo da interface exigem validação clínica.

### Ampliação ABCDE (branch de continuação, PR #58 já integrada)

- 33 achados explícitos em cinco domínios, com estados presente/ausente/não avaliado/não aplicável.
- Agregação por domínio e alertas críticos independentes por domínio.
- Registro de SpO₂ (com contexto), temperatura, peso, AVPU e dor; SpO₂ e temperatura sem limite
  universal automático.
- Incompletude inclui achados não avaliados e sinais vitais essenciais ausentes (FC, FR, PAS,
  AVPU).
- `pendente_revisao` mantido. A lista de achados e a agregação ainda não foram validadas por
  pediatra/emergencista.
