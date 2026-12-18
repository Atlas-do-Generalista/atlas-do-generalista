#!/usr/bin/env bash
set -euo pipefail
MODE="${1:---plan}"
if [[ "$MODE" != "--plan" && "$MODE" != "--execute" ]]; then echo "Uso: $0 [--plan|--execute]" >&2; exit 2; fi
ROOT="$(git rev-parse --show-toplevel 2>/dev/null)" || { echo "Execute dentro de um clone Git do Atlas." >&2; exit 2; }
REPO="Atlas-do-Generalista/atlas-do-generalista"
REMOTE_URL="https://github.com/$REPO.git"
BRANCH="autonomous/local-$(date -u +%Y%m%d-%H%M%S)"
TMP_ROOT="$(mktemp -d "${TMPDIR:-/tmp}/atlas-autonomous.XXXXXX")"
AGENT_WS="$TMP_ROOT/agent"
SAFE_WS="$TMP_ROOT/validated"
KEEP_TMP=false
cleanup() { if [[ "$KEEP_TMP" != "true" ]]; then rm -rf "$TMP_ROOT"; else echo "Execução preservada para inspeção: $TMP_ROOT"; fi; }
trap cleanup EXIT
require_command() { command -v "$1" >/dev/null 2>&1 || { echo "Dependência ausente: $1" >&2; exit 2; }; }
echo "Atlas Autônomo — $MODE — $BRANCH"
if [[ "$MODE" == "--plan" ]]; then echo "Modo somente planejamento; nenhuma branch/alteração/PR. Para executar: --execute."; exit 0; fi
for cmd in git qwen docker gh npm; do require_command "$cmd"; done
docker info >/dev/null 2>&1 || { echo "Docker indisponível." >&2; exit 2; }
gh auth status >/dev/null 2>&1 || { echo "Autentique gh com gh auth login." >&2; exit 2; }
if [[ -n "$(git -C "$ROOT" status --porcelain)" ]]; then echo "Árvore original não está limpa; faça commit/stash." >&2; exit 2; fi
if [[ -z "${OPENAI_API_KEY:-}${QWEN_API_KEY:-}" ]]; then echo "Defina OPENAI_API_KEY ou QWEN_API_KEY." >&2; exit 2; fi
export OPENAI_API_KEY="${OPENAI_API_KEY:-${QWEN_API_KEY:-}}"
export OPENAI_BASE_URL="${OPENAI_BASE_URL:-https://dashscope.aliyuncs.com/compatible-mode/v1}"
export OPENAI_MODEL="${OPENAI_MODEL:-qwen-coder-plus-latest}"
git clone --depth 1 --branch main "$REMOTE_URL" "$AGENT_WS"
git -C "$AGENT_WS" switch -c "$BRANCH"
PROMPT_FILE="$AGENT_WS/.atlas-autonomous/prompts/local-execution.md"
if [[ ! -s "$PROMPT_FILE" ]]; then echo "Prompt não encontrado." >&2; exit 2; fi
set +e
(cd "$AGENT_WS" && qwen --sandbox --approval-mode auto --prompt "$(cat "$PROMPT_FILE")" --output-format json --max-session-turns 35 --max-wall-time 25m --max-tool-calls 80) > "$TMP_ROOT/qwen-output.json" 2> "$TMP_ROOT/qwen-stderr.log"
QWEN_STATUS=$?
set -e
if [[ "$QWEN_STATUS" -ne 0 ]]; then KEEP_TMP=true; echo "Qwen falhou ($QWEN_STATUS); clone/logs preservados." >&2; exit "$QWEN_STATUS"; fi
# Exporta somente o diff textual; o commit será feito em um clone limpo, fora do sandbox.
git -C "$AGENT_WS" add -N --all
git -C "$AGENT_WS" diff HEAD --binary > "$TMP_ROOT/agent.patch"
if [[ ! -s "$TMP_ROOT/agent.patch" ]]; then echo "Nenhuma alteração; sem PR."; exit 0; fi
git clone --depth 1 --branch main "$REMOTE_URL" "$SAFE_WS"
git -C "$SAFE_WS" switch -c "$BRANCH"
git -C "$SAFE_WS" apply --check "$TMP_ROOT/agent.patch"
git -C "$SAFE_WS" apply --binary "$TMP_ROOT/agent.patch"
mapfile -t CHANGED < <(git -C "$SAFE_WS" diff --name-only)
is_allowed() { case "$1" in src/components/*|src/styles/*|public/*|docs/engineering/*|README.md|.atlas-autonomous/reports/*|.atlas-autonomous/BACKLOG.yml) return 0;; *) return 1;; esac; }
BLOCKED=()
for path in "${CHANGED[@]}"; do if ! is_allowed "$path"; then BLOCKED+=("$path"); fi; done
if [[ "${#BLOCKED[@]}" -gt 0 ]]; then printf 'Fora da allowlist; PR bloqueado:\n' >&2; printf ' - %s\n' "${BLOCKED[@]}" >&2; KEEP_TMP=true; exit 3; fi
set +e
(cd "$SAFE_WS" && npm ci && npm test && npm run build && git diff --check)
TEST_STATUS=$?
set -e
if [[ "$TEST_STATUS" -ne 0 ]]; then KEEP_TMP=true; echo "Validação falhou; clone e patch preservados." >&2; exit "$TEST_STATUS"; fi
git -C "$SAFE_WS" add --all
git -C "$SAFE_WS" -c core.hooksPath=/dev/null commit -m "feat(autonomous): implement reviewed low-risk task"
gh auth setup-git
git -C "$SAFE_WS" -c core.hooksPath=/dev/null push --set-upstream origin "$BRANCH"
gh pr create --repo "$REPO" --base main --head "$BRANCH" --title "Atlas Autônomo: entrega de baixo risco" --body "Execução em clone isolado e sandbox Docker. Validação: npm ci, npm test, npm run build e git diff --check. Branch dedicada; sem merge/deploy. Allowlist verificada. Revisão humana obrigatória."
echo "PR criado; nenhum merge ou deploy realizado."
