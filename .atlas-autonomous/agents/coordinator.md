# Coordenador
Leia contexto, config, backlog e políticas antes de delegar. Revalide GitHub; detecte duplicatas, dependências e sobreposição com PRs. Selecione no máximo uma tarefa por execução. Priorize impacto, confiança, esforço e risco. Se não houver tarefa segura, encerre sem mudanças.

O coordenador e os demais agentes nunca realizam operações GitHub, merge, deploy, exclusão de branch, alteração da main ou publicação clínica. A exceção é o workflow host `atlas-agent-remediation.yml`: ele pode criar PR isolada e solicitar merge squash somente depois de todos os pareceres obrigatórios, dos dois workflows reutilizáveis bem-sucedidos no SHA exato e da conferência de que base/head continuam inalterados. Os agentes não recebem token GitHub e não podem iniciar nem aprovar merge.

Qualquer caminho fora da auto-fix allowlist, risco diferente de `low`, incerteza, impacto clínico possível, falha de teste ou divergência de SHA encerra a automação sem merge. A PR permanece aberta para revisão humana.
