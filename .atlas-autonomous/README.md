# Atlas Autônomo

Fundação de desenvolvimento assistido por agentes. A descoberta cloud é somente leitura; a execução de código local é explícita e em sandbox Docker. Uma segunda etapa cloud separada agora pode preparar correções de risco baixo e mesclá-las somente após os gates definidos abaixo.

- Cloud discovery: GitHub Actions, 02:00 BRT, Aider via Groq em modo de consulta, gera artefato auditável.
- Escopo da descoberta: arquivos reais de engenharia explicitamente listados em `.atlas-autonomous/discovery-allowlist.json`. A allowlist atual autoriza somente `src/components/CustomTitle.astro`.
- Cloud remediation: após finding válido, sete papéis especializados são executados em sessões Aider independentes, reutilizando os cartões existentes em `.qwen/agents/` e `.atlas-autonomous/agents/`.
- Local execution: Qwen Code + Docker + GitHub CLI; clone temporário da main, branch isolada, allowlist, testes e PR. O executor local permanece manual e nunca faz merge.
- Entrega da remediação cloud: branch e PR isoladas; merge squash automático apenas após pareceres aprovados, dois workflows reutilizáveis bem-sucedidos e verificação de SHA/mergeability.

## Requisitos

Git, Docker, Node 22+, npm, GitHub CLI autenticada e chave do provedor.

```bash
npm install -g @qwen-code/qwen-code
```

Variáveis para a execução local: `OPENAI_API_KEY` (ou `QWEN_API_KEY`), `OPENAI_BASE_URL`, `OPENAI_MODEL`.

Para cloud: Actions secret `QWEN_API_KEY` (chave Groq), Actions variable `OPENAI_MODEL` (atualmente `qwen/qwen3.8-27b`) e `ATLAS_AUTONOMOUS_ENABLED=true`. Permitir que GitHub Actions crie Pull Requests em Settings → Actions → General, caso essa opção ainda esteja desabilitada.

## Uso local

```bash
bash scripts/atlas-autonomous-local.sh --plan
bash scripts/atlas-autonomous-local.sh --execute
```

O modo execute exige árvore original limpa, Docker funcional, `gh auth` e chave do provedor. O agente não recebe token GitHub; o host só faz push/PR depois de validar allowlist e testes.

## Pipeline cloud de remediação

1. Nightly discovery gera um finding read-only e só inicia a remediação se o JSON for válido e o Aider discovery tiver exit code zero.
2. Explorer confirma causa e evidência no código-alvo.
3. Developer retorna patch unificado como dado, sem editar arquivos nem executar comandos.
4. Tester, Reviewer, Security Auditor, Medical Auditor e Documenter avaliam a proposta em sessões separadas.
5. O host revalida o patch, aplica-o e publica uma PR de um único arquivo.
6. `validate.yml` executa `npm ci`, `npm test` e `npm run build`; `atlas-autonomous-quality.yml` executa sintaxe do runner, testes dos seletores e guards, simulação end-to-end dos sete agentes e verificação dos arquivos obrigatórios.
7. Se ambos passarem no SHA exato, a PR e a base permanecerem inalteradas e o GitHub informar mergeability, o host faz merge squash. Em seguida, chama `deploy.yml` explicitamente para publicar o Pages.

O job que executa Aider possui apenas permissões de leitura. O job de publicação não recebe a chave Groq. Nenhum agente recebe token GitHub, shell ou operações Git. Qualquer dúvida ou falha deixa a PR sem merge.

## Validação de dependências e cálculos

A instalação continua usando `npm ci` estrito, sem `--legacy-peer-deps` ou `--force`. A integração foi alinhada com versões compatíveis: `astro-mermaid@2.2.2` aceita Mermaid 12, e o projeto fixa a faixa `mermaid@^12.4.1`. O lockfile mantém as dependências transitivas isoladas quando necessário, inclusive a versão de KaTeX exigida pelo Mermaid, sem alterar a dependência KaTeX usada diretamente pelo Atlas.

O teste de Holliday-Segar agora verifica o teto de manutenção já implementado de 2.400 mL/dia, em vez de esperar 7.100 mL/dia para um peso fora da faixa pediátrica habitual. A lógica de cálculo não foi modificada nesta correção. Referência: [Royal Children's Hospital, Intravenous fluids](https://www.rch.org.au/clinicalguide/guideline_index/Intravenous_fluids/).

A configuração isolada do Aider usa um mapeamento YAML válido. O Explorer também recebe o schema de conteúdo como contexto de leitura ao investigar o componente de metadados, para considerar a coerção de datas antes de classificar problemas de parsing. A correção do orquestrador é coberta pela simulação de integração sem chamadas externas.

Os checks desta PR continuam sendo a validação definitiva: até que `npm ci`, a suíte completa, o build e os testes da fundação terminem com sucesso, o merge automático permanece bloqueado.

## Limites clínicos e de segurança

A auto-fix allowlist autoriza inicialmente apenas `src/components/CustomTitle.astro`, com risco baixo, um arquivo e no máximo 80 linhas alteradas. Não é uma autorização para todo `src/components/**`. Permanecem excluídos `src/lib/**`, `src/content/**`, `src/pages/**`, `.github/**`, dependências, manifests, configuração, segredos, cálculos, IDG, Patient State, doses, alertas, recomendações, critérios, elegibilidade e conteúdo médico.

A revisão por agentes, os padrões determinísticos e os dois workflows reduzem risco, mas não provam ausência de toda vulnerabilidade. Testes verdes não equivalem a validação clínica. A expansão da allowlist exige PR revisada por humanos.

Consulte [DISCOVERY_SCOPE.md](DISCOVERY_SCOPE.md) para detalhes de seleção, remediação, exclusões e gates.
