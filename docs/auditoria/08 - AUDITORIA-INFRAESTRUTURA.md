# 08 - AUDITORIA-INFRAESTRUTURA.md

# Auditoria de Infraestrutura, CI/CD e Operações — Atlas do Generalista

## 1. Workflows do GitHub Actions

Inventário dos workflows em `.github/workflows/`:

| Workflow | Gatilho | `permissions` | Ambiente | Observações |
|---|---|---|---|---|
| `validate.yml` | `pull_request` a `main`, `push` a `main`, `workflow_call` | `contents: read` (nível de workflow) | — | Executa `npm ci`, `npm test` (vitest), `npm run build`. Reutilizável via `checkout_ref`. |
| `deploy.yml` | `push` a `main`, `workflow_dispatch`, `workflow_call` | `contents: read` (job build); `pages: write`, `id-token: write` (job deploy) | `github-pages` | Build, `upload-pages-artifact`, `deploy-pages`. Recusa SHA estaleiro via `git ls-remote` vs `EXPECTED_SHA`. |
| `atlas-autonomous-quality.yml` | `pull_request` a `main` (caminhos autônomos), `workflow_call`, `workflow_dispatch` | `contents: read` | — | Lint com `actionlint` (baixado via `curl` com verificação SHA-256), testes Python dos agentes autônomos, verifica existência de arquivos de fundação (`.atlas-autonomous/`, `QWEN.md`, scripts). |
| `atlas-agent-remediation.yml` | (não lido na íntegra) | — | — | — |
| `atlas-nightly-discovery.yml` | (não lido na íntegra) | — | — | — |

### 2. Verificações exigidas pela missão

| Pergunta | Resposta | Evidência |
|---|---|---|
| Testes bloqueiam merges quando falham? | **Sim** (para PRs a `main`) | `validate.yml` dispara em `pull_request: branches: [main]` e executa `npm test` + `npm run build`. Se falhar, o check do PR não passa. |
| Build reproduzível funciona? | **Sim** | `npm run build` concluído com sucesso localmente (16 páginas, 2.5 s). O workflow usa `npm ci` (instalação determinística a partir do `package-lock.json`). |
| Validação não ignora arquivos relevantes? | Não há evidência de ignorar arquivos | `validate.yml` faz checkout completo e roda testes/build sobre a árvore inteira. |
| Dependências instaladas de maneira segura? | Parcial | `npm ci` usa `package-lock.json`. O workflow `atlas-autonomous-quality.yml` baixa `actionlint` via `curl` com verificação de hash SHA-256 (boa prática). Não há varredura de vulnerabilidades (npm audit / Dependabot / Code Scanning) nos workflows lidos. |
| Workflows possuem permissões mínimas? | **Sim** | `contents: read` em `validate.yml`; `pages: write` + `id-token: write` apenas no job de deploy com ambiente de proteção `github-pages`. |
| Deploy não ocorre a partir de branches indevidas? | **Sim** | `deploy.yml` só faz deploy em `push` a `main` (além de `workflow_dispatch` e `workflow_call` com `checkout_ref`). Verifica que o SHA check-out equivale ao SHA mais recente de `main` (`git ls-remote ... refs/heads/main`), recusando revisão estaleira. |
| Erros são reportados adequadamente? | Parcial | O `deploy.yml` usa `::error::` e `exit 1` para revisão estaleira. O `validate.yml` não tem passo de notificação explícita além da falha natural do job (padrão do GitHub Actions). |

### 3. Pontos fortes da infraestrutura

- Testes e build são executados em todo PR para `main` e push para `main`, bloqueando o merge quando falham (GitHub requer checks aprovados — padrão da plataforma, configurado no workflow).
- Deploy usa OIDC (`id-token: write`) e ambiente de proteção `github-pages`, sem credenciais no fluxo de trabalho.
- Reutilização via `workflow_call` com `checkout_ref` permite validar/deployar um SHA exato.
- `npm ci` (não `npm install`) garante árvore de dependências travada pelo `package-lock.json`.

### 4. Pontos de atenção e achados

| ID | Categoria | Problema | Arquivo | Gravidade | Confiança |
|---|---|---|---|---|---|
| AUD-20 | Segurança operacional | Sem varredura automatizada de dependências (npm audit, Dependabot, Code Scanning) nos workflows lidos | `.github/workflows/` | P3 | Confirmado (leitura) |
| AUD-23 | CI/CD | `atlas-autonomous-quality.yml` baixa `actionlint` via `curl` do GitHub (dependência externa no pipeline, ainda que com verificação de hash SHA-256) | `atlas-autonomous-quality.yml:47-50` | P3 | Confirmado |
| AUD-24 | Operacional | Os workflows `atlas-agent-remediation.yml` e `atlas-nightly-discovery.yml` não foram lidos na íntegra nesta auditoria | — | Não verificável | — |
| AUD-25 | Operacional | Não há passo de notificação explícita (ex. comentário no PR, envio de alerta) além da falha nativa do job em `validate.yml` | `validate.yml` | P4 | Confirmado (leitura) |

### 5. Oportunidades de automação (sem complexidade desnecessária)

1. Adicionar `npm audit` (ou Dependabot/Code Scanning) ao `validate.yml` para varrer vulnerabilidades de dependências.
2. Adicionar um job de teste de acessibilidade (axe-core) e responsividade (Playwright) ao CI, dado que a cobertura de interface é atualmente nula.
3. Habilitar proteção de branch `main` (exigir aprovação de PR e checks aprovados) se ainda não estiver ativa — não verificado nas configurações do repositório (requer acesso à UI do GitHub).

### 6. Conclusão

A infraestrutura de CI/CD é adequada para um site estático: testes e build bloqueiam PRs, deploy é controlado e restrito a `main`, permissões são mínimas e o build usa instalação travada (`npm ci`). As lacunas são de observabilidade e segurança de supply chain (sem varredura de dependências, sem testes de interface automatizados).
