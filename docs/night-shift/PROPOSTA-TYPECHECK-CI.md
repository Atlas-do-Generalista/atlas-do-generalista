# Proposta: typecheck no CI (AA-005)

Status: **aguardando aprovação humana**. O workflow não foi alterado.

## Problema

O projeto não tinha checagem de tipos. Ao introduzi-la (`tsc`), foram encontrados
**33 erros** (7 em código de produção) que o build do Astro não detectava porque
o Vite apenas remove os tipos. Todos foram corrigidos no Night Shift.

## Comando proposto

```bash
npm run typecheck
# executa: tsc --noEmit -p tsconfig.check.json
```

`tsconfig.check.json` estende o `tsconfig.json` (Astro strict) e cobre
`src/**/*.ts` + `.astro/types.d.ts`, excluindo `node_modules`, `dist` e `scripts`.

## Impacto medido

| Item | Valor |
|---|---|
| Tempo local | ~7 s |
| Erros atuais | **0** |
| Cobertura | todo o TypeScript de `src/` (produção e testes) |
| Dependências | `typescript` (devDependency) |

## Limitação conhecida

`astro check` não roda neste ambiente porque o Node instalado (22.23.2) é
inferior ao mínimo exigido pelo Astro para o servidor de verificação
(≥22.23.4). Por isso o comando usa `tsc` diretamente, que valida os arquivos
`.ts` mas não o interior dos `.astro`. Quando o Node for atualizado, `astro check`
pode ser adotado para cobrir também os componentes.

## Como integrar (sugestão, não aplicada)

Em `.github/workflows/validate.yml`, após o checkout/setup/install:

```yaml
      - name: Typecheck
        run: npm run typecheck
```

## Riscos

- Aumenta o tempo do job em poucos segundos.
- Falhas de tipo passam a bloquear merges; é o comportamento desejado, mas exige
  que contribuidores rodem o comando localmente.
- `tsconfig.check.json` precisa ser mantido quando novos diretórios de código
  forem criados fora de `src/`.

## Decisão

Requer aprovação humana conforme a política do `.atlas-autonomous`. Após
aprovação, basta adicionar o passo acima ao workflow.
