# Módulo Pediátrico do Atlas do Generalista

Documentação de engenharia e governança clínica do núcleo pediátrico. Este diretório
registra a auditoria do módulo existente, as referências usadas, o catálogo de
ferramentas, a matriz de prioridades, as restrições de licença e o plano de testes.

## Princípios

1. **Nada é afirmado sem sustentação.** Dado ausente não é dado normal (ver
   `Especificação Normativa de Segurança Clínica`).
2. **Probabilidade diagnóstica ≠ gravidade.** Um escore de baixo risco nunca
   apaga um sinal de alerta.
3. **Rastreamento ≠ diagnóstico.** Instrumentos de triagem não fecham diagnóstico.
4. **Uma referência por vez.** Curvas, pontos de corte e populações são sempre
   identificados; não há mistura silenciosa de OMS 2006, OMS 2007, Fenton,
   INTERGROWTH ou Caderneta.
5. **Revisão clínica é um portão separado do teste de software.** Toda regra
   importada nasce `pendente_revisao`.

## Legenda de estado

| Estado | Significado |
|---|---|
| `implementado` | Código, testes e fonte documentados; sem pendência clínica conhecida. |
| `implementado · pendente_revisao` | Código e testes presentes; interpretação clínica aguarda revisor pediatra identificado. |
| `planejado` | Desenhado e priorizado, ainda sem implementação. |
| `bloqueado` | Depende de licença, permissão de uso digital, fonte oficial ou decisão clínica. |
| `fora_de_escopo` | Deliberadamente não contemplado nesta etapa. |

## Índice

- [Inventário e arquitetura](./inventario-e-arquitetura.md) — o que existe hoje,
  lacunas, proposta de integração e contrato das novas ferramentas.
- [Referências](./referencias.md) — fontes primárias, benchmarking das plataformas
  pediátricas e proveniência das tabelas LMS incorporadas.
- [Calculadoras](./calculadoras.md) — catálogo estruturado por domínio, com entradas,
  saída, população, método, fonte e estado.
- [Diretrizes clínicas](./diretrizes-clinicas.md) — diretrizes prioritárias,
  divergências entre sociedades e implicações para o Atlas.
- [Matriz de prioridades](./matriz-de-prioridades.md) — impacto, frequência, risco de
  erro, evidência, complexidade e dependência de revisão.
- [Instrumentos e licenças](./instrumentos-e-licencas.md) — o que pode ser
  reproduzido, o que exige autorização e o que não deve ser incorporado.
- [Plano de testes](./plano-de-testes.md) — testes unitários, de integração, de
  navegador e de validação clínica.

## Resumo do estado após esta etapa

- Auditoria do módulo pediátrico existente concluída.
- Núcleo de crescimento OMS 2006/2007 implementado com tabelas LMS oficiais,
  z-score, percentil, faixas etárias separadas e testes de referência.
- Regras de suplementação de ferro e vitamina A do Ministério da Saúde
  implementadas com apresentação, via, intervalo e fonte.
- Classificações e regras de suplementação permanecem `pendente_revisao`.
- Ferramentas de dose, reanimação, bilirrubina, desenvolvimento e vacinação estão
  catalogadas e dependem de revisão clínica, licença ou base de dados oficial.
- Nenhum dado de paciente real foi usado em testes.
