# Atlas Autônomo

Fundação de desenvolvimento assistido por agentes. A descoberta cloud é somente leitura; a execução de código é local, explícita e em sandbox Docker.

- Cloud discovery: GitHub Actions, 02:00 BRT, Qwen via Groq em modo de consulta, gera artefato auditável.
- Escopo da descoberta: arquivos reais de engenharia explicitamente listados em `.atlas-autonomous/discovery-allowlist.json`. A allowlist atual autoriza somente `src/components/CustomTitle.astro`.
- Local execution: Qwen Code + Docker + GitHub CLI; clone temporário da main, branch isolada, allowlist, testes e PR.
- Subagentes nativos do Qwen Code em `.qwen/agents/`; cartas de função e políticas em `.atlas-autonomous/`.
- Entrega de mudanças sempre por Pull Request. Nunca merge ou deploy autônomo.

## Requisitos
Git, Docker, Node 22+, npm, GitHub CLI autenticada e chave do provedor.
`npm install -g @qwen-code/qwen-code`
Variáveis: `OPENAI_API_KEY` (ou `QWEN_API_KEY`), `OPENAI_BASE_URL`, `OPENAI_MODEL`.

## Uso
```bash
bash scripts/atlas-autonomous-local.sh --plan
bash scripts/atlas-autonomous-local.sh --execute
```
O modo execute exige árvore original limpa, Docker funcional, `gh auth` e chave do provedor. O agente não recebe token GitHub; o host só faz push/PR depois de validar allowlist e testes.

## Ativar descoberta cloud
Settings → Secrets and variables → Actions: secret `QWEN_API_KEY`; variável `ATLAS_AUTONOMOUS_ENABLED=true`. Execute primeiro manualmente e inspecione o artefato. Sem a variável, o job é ignorado.

## Limites
Sem escrita na main, merge, deploy, exclusão de branch ou alteração de PRs existentes. Sem alteração autônoma de lógica clínica, doses, critérios, cálculos, alertas, schemas, Patient State, IDG ou conteúdo médico. Testes verdes não equivalem a validação clínica.

Consulte [DISCOVERY_SCOPE.md](DISCOVERY_SCOPE.md) para a allowlist, exclusões e processo de expansão.
