# Governança científica e rastreabilidade clínica

Este mecanismo documenta a origem e o estado de revisão de regras clínicas sem
alterar os resultados dos cálculos. Ele não cria um fluxo externo de revisão
nem substitui o julgamento profissional ou os protocolos institucionais.

## Registros de evidência

Os registros ficam em `src/lib/clinical-governance/registry.ts`. Cada registro
deve informar:

- nome do critério ou regra;
- referência bibliográfica;
- DOI ou URL, quando disponível;
- população de validação;
- contexto clínico;
- limitações;
- data de revisão;
- versão da regra.

O cadastro de uma referência não comprova que o código foi validado contra ela. O estado `revisado` exige revisão documentada com data e revisor. Todos os registros incluídos nesta integração permanecem `pendente_revisao`.

Não invente referências. Quando uma fonte não puder ser verificada, mantenha
o conteúdo como `pendente_revisao` ou `evidencia_insuficiente`, conforme o caso.

## Estados de revisão

- `revisado`: a regra e a referência foram verificadas, com data e revisor registrados;
- `pendente_revisao`: a revisão ainda não foi concluída;
- `desatualizado`: existe necessidade conhecida de atualização;
- `evidencia_insuficiente`: a evidência disponível não sustenta uma associação robusta.

`pendente_revisao` ou `evidencia_insuficiente` não significam que a regra esteja
incorreta. São estados de governança separados da correção clínica.

## Associar critérios e calculadoras

Para uma calculadora, preencha opcionalmente:

- `evidenciaIds`;
- `statusRevisao`;
- `criticidadeRegra`.

Para uma hipótese ou alerta da IDG, use opcionalmente:

- `evidenciaIds`;
- `statusRevisao`.

Cadastre a regra em `clinicalRuleRegistry` e suas referências em
`evidenceRegistry`. Depois use `validateEvidenceAssociations()` para garantir
que todos os IDs existem.

Regras críticas são prioritariamente: definições diagnósticas, critérios de
gravidade, contraindicações, cálculos com potencial de dano e alertas de
emergência.

## Testes obrigatórios

Ao adicionar ou alterar uma regra crítica, adicione testes que cubram:

1. limites e pontos de corte;
2. entradas faltantes e entradas inválidas;
3. ausência de dados não deve virar falso negativo;
4. alertas críticos e recomendações não podem desaparecer silenciosamente;
5. toda associação de evidência deve apontar para um registro existente.

Execute:

```bash
npm test
npm run build
```
