# Atlas Autônomo

Fundação de desenvolvimento assistido por agentes. Esta entrega não ativa escrita autônoma na nuvem: a descoberta cloud é somente leitura; a execução de código é local, explícita e em sandbox Docker.

## Modos
- Cloud discovery: GitHub Actions, 02:00 BRT, modo Qwen `plan`, gera artefato.
- Local execution: Qwen Code + Docker + GitHub CLI; clone temporário da main, branch isolada, allowlist, testes e PR.
- Entrega sempre por Pull Request. Nunca merge ou deploy.

## Requisitos
Git, Docker, Node 22+, npm, GitHub CLI autenticada e Qwen Code.
`npm install -g @qwen-code/qwen-code`
Variáveis: `OPENAI_API_KEY` (ou `QWEN_API_KEY`), `OPENAI_BASE_URL`, `OPENAI_MODEL`.

## Uso
```bash
bash scripts/atlas-autonomous-local.sh --plan
bash scripts/atlas-autonomous-local.sh --execute
```
O modo execute exige árvore original limpa, Docker funcional, `gh auth` e chave do provedor. O agente não recebe token GitHub; o host só faz push/PR depois de validar allowlist e testes.

## Ativação da descoberta cloud
Settings → Secrets and variables → Actions: secret `QWEN_API_KEY`; variável `ATLAS_AUTONOMOUS_ENABLED=true`. Execute primeiro manualmente e inspecione o artefato. Sem a variável, o job é ignorado.

## Limites
- Sem escrita na main, merge, deploy, exclusão de branch ou alteração de PRs existentes.
- Sem alteração autônoma de lógica clínica, doses, critérios, cálculos, alertas, schemas, Patient State, IDG ou conteúdo médico.
- Orçamento planejado: US$ 3/mês, sem recarga automática. Configure limite real no provedor.
- Testes verdes não equivalem a validação clínica.

## Próximas fases
1. Reconciliar PRs #26, #34, #35 e #36.
2. Validar autenticação e custo.
3. Testar uma tarefa não clínica pequena.
4. Ampliar allowlist após revisão.
5. Considerar execução cloud de código somente depois de validar isolamento.
