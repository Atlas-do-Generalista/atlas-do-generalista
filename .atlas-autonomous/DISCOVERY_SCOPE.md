# Escopo da descoberta e remediação autônomas

## Objetivo

A descoberta cloud realiza auditoria técnica somente de leitura em arquivos reais de produção explicitamente autorizados. Uma etapa posterior pode propor correção para um subconjunto ainda mais restrito, sem dar permissão de edição direta aos modelos.

## Allowlist inicial de discovery

A allowlist versionada em `.atlas-autonomous/discovery-allowlist.json` contém caminhos exatos, sem curingas:

- `src/components/CustomTitle.astro`: componente genérico de apresentação de metadados editoriais. Classificação inicial: risco baixo.

Esta primeira ampliação é deliberadamente pequena. Não significa que todo `src/components/**` esteja autorizado.

## Exclusões

Permanecem fora do escopo, entre outros:

- `src/lib/**`, incluindo IDG, calculadoras, Patient State, Context Engine, elegibilidade e módulos clínicos;
- `src/content/**`, incluindo capítulos e conteúdo médico;
- `src/pages/**`, incluindo fluxos clínicos e calculadoras;
- `src/assets/**`, estilos globais e recursos que possam afetar apresentação de alertas;
- `.github/**`, workflows e configuração de CI;
- dependências, segredos, configuração de build e arquivos de ambiente;
- qualquer caminho não listado explicitamente.

## Seleção

O seletor lê a allowlist a cada execução, valida schema e caminhos, rejeita traversal, caminhos absolutos, duplicatas, symlinks e arquivos ausentes. Todos os arquivos explicitamente aprovados são selecionados em cada execução, sem depender de alterações recentes no Git. A allowlist tem limite rígido de cinco arquivos. A expansão exige revisão humana da classificação de risco, justificativa e testes do seletor.

## Discovery: significado dos relatórios

Os relatórios são artefatos de auditoria, não decisões automáticas. Um finding é uma hipótese técnica fundamentada no código lido, não uma correção verificada. A validação sugerida pelo modelo não equivale a teste executado. Um finding só passa ao pipeline de remediação se o artefato tiver schema exato, arquivo único da lista de candidatos e exit code zero do Aider.

## Remediação cloud e agentes

A remediação é um workflow separado, iniciado depois de uma execução bem-sucedida do nightly discovery na branch `main`, no mesmo repositório e com `ATLAS_AUTONOMOUS_ENABLED=true`.

A allowlist independente `.atlas-autonomous/auto-fix-allowlist.json` autoriza inicialmente somente `src/components/CustomTitle.astro`, classificação `generic_presentation`, risco `low`; limite rígido de um arquivo e 80 linhas alteradas. O path e a categoria precisam coincidir com a allowlist de discovery. Nenhum diretório, padrão ou wildcard concede autonomia de escrita.

Os sete papéis usam Aider em sessões independentes, todos em modo `ask`, com as cartas existentes em `.qwen/agents/` e os complementos de `.atlas-autonomous/agents/`:

1. **Explorer:** confirma causa, evidência, arquivo único e critérios de aceite.
2. **Developer:** propõe um patch unified diff completo como dado textual; não edita nem executa comandos.
3. **Tester:** avalia a cobertura e exige os workflows `validate.yml` e `atlas-autonomous-quality.yml`.
4. **Reviewer:** revisa o diff independentemente; bloqueadores ou achados importantes interrompem o fluxo.
5. **Security Auditor:** qualquer finding, incerteza relevante ou risco acima de `low` bloqueia.
6. **Medical Auditor:** qualquer impacto clínico possível ou dúvida bloqueia.
7. **Documenter:** bloqueia se documentação for necessária e não estiver autorizada.

Cada papel recebe apenas o contexto mínimo necessário. Ferramentas descritas nos cartões Qwen não ficam disponíveis ao Aider: não há shell, Git, APIs ou integração MCP no processo do modelo. O host fornece apenas a chave Groq ao processo Aider; nenhum token GitHub é passado a ele.

## Aplicação controlada

O host valida o schema e o escopo, exige que o finding corresponda ao arquivo exato permitido, rejeita patch com caminhos extras, rename/copy/binário/modificação de modo e padrões potencialmente perigosos, limita o diff a 80 linhas e executa `git apply --check` antes de aplicar. O job que conversa com o modelo possui apenas `contents: read` e `actions: read`; outro job, sem a chave Groq, revalida/aplica o patch e recebe permissões de escrita apenas para branch e PR.

## Gates e merge

Uma PR só é publicada se os sete papéis passarem:

- Explorer: `confirmed`, `risk=low`, arquivo único exato e critérios de aceite.
- Developer: patch válido, arquivo único e nenhum risco residual declarado.
- Tester: `ready`, cobertura ao menos parcial e ambos os workflows obrigatórios.
- Reviewer: `approve`, sem bloqueadores ou achados importantes.
- Security Auditor: `pass`, `risk=low`, nenhum finding.
- Medical Auditor: `pass`, `clinical_impact=none`.
- Documenter: `documentation_required=false`.

Os workflows reutilizáveis `validate.yml` (npm ci, npm test, npm run build) e `atlas-autonomous-quality.yml` (shell syntax, testes do seletor, testes dos guards, simulação end-to-end dos sete agentes e arquivos obrigatórios) executam sobre o SHA exato da PR. Merge squash automático requer ambos com `success`, PR aberta no repositório original, branch base `main`, head/base SHAs inalterados, `mergeable=true` e confirmação do GitHub. Só há uma PR autônoma aberta por vez. Qualquer falha ou estado desconhecido mantém a PR sem merge.

O merge usa `GITHUB_TOKEN`, que não dispara automaticamente workflows `push`. Por isso, o fluxo chama `deploy.yml` como workflow reutilizável após merge confirmado para publicar o Pages no SHA do merge. O deploy não é executado quando não há achado ou quando os gates falham.

## Expansão e revisão

Para acrescentar caminhos à descoberta ou ao auto-fix, abrir PR separada com justificativa, categoria, classificação de risco e testes que provem a exclusão de áreas sensíveis. O auto-fix não pode ser expandido implicitamente pela descoberta.

Nenhum modelo consegue provar ausência absoluta de vulnerabilidades. A combinação de agentes, guards determinísticos e workflows reduz riscos, mas não substitui revisão humana quando o escopo muda, nem validação clínica.
