# Escopo da descoberta autônoma

## Objetivo

A descoberta cloud realiza auditoria técnica somente de leitura em arquivos de produção explicitamente autorizados. O agente não altera arquivos, não executa comandos e não possui permissão de escrita no GitHub.

## Allowlist inicial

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

O seletor lê a allowlist a cada execução, valida o schema e os caminhos, rejeita traversal, caminhos absolutos, duplicatas, symlinks e arquivos ausentes. Todos os arquivos explicitamente aprovados são selecionados em cada execução, sem depender de alterações recentes no Git.

A allowlist tem limite rígido de cinco arquivos. A expansão exige revisão humana da classificação de risco, justificativa e testes do seletor.

## Relatórios

Os relatórios são artefatos de auditoria, não decisões automáticas. Um finding é uma hipótese técnica fundamentada no código lido, não uma correção verificada. A validação sugerida pelo modelo não equivale a teste executado.

## Revisão e evolução

1. Inspecionar o artefato e confirmar o comportamento relatado.
2. Reproduzir ou testar o achado em ambiente controlado.
3. Decidir aceitar, rejeitar ou adiar.
4. Se aceito, abrir uma tarefa/PR separada com escopo e testes próprios.
5. Nunca permitir que a descoberta cloud modifique ou publique código.

Para adicionar um arquivo, abrir PR alterando a allowlist, documentar sua natureza não clínica, justificar o risco e acrescentar testes que provem a exclusão de caminhos sensíveis relacionados.
