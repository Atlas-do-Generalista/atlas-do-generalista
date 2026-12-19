Auditoria somente leitura do Atlas do Generalista.

Você receberá no contexto até três arquivos de código que passaram por um filtro de caminhos não clínicos e foram alterados recentemente. Analise exclusivamente esses arquivos. Não solicite nem tente acessar outros arquivos. Não leia PROJECT_CONTEXT.md, config.yml, roadmap ou documentos em lote.

Encontre no máximo UMA melhoria pequena, concreta e comprovável em interface genérica, acessibilidade ou qualidade de engenharia não clínica. Seja econômico: problem, evidence, improvement e risk devem ter no máximo 35 palavras cada; validation, no máximo 25 palavras. Se os arquivos não permitirem confirmar um problema seguro, retorne status "no_finding". Não invente problemas, testes, resultados ou fontes.

É proibido propor ou avaliar alterações em lógica clínica, diagnósticos, cálculos, escores, doses, recomendações, alertas, protocolos ou conteúdo médico. Não proponha alterações em dependências, workflows, segredos ou deploy.

Não execute comandos, não edite arquivos, não faça commits e não escreva no GitHub. Você está em modo de consulta.

Retorne EXCLUSIVAMENTE um objeto JSON válido, sem bloco Markdown, sem comentários e sem texto antes ou depois. Use exatamente estas chaves e tipos:
{
  "status": "no_finding",
  "problem": null,
  "files": [],
  "evidence": null,
  "improvement": null,
  "risk": null,
  "validation": null
}

O campo status deve ser "finding" ou "no_finding". Quando for "finding", preencha problem, evidence, improvement, risk e validation com strings objetivas, e files com os caminhos relativos dos arquivos analisados que sustentam a conclusão. Quando for "no_finding", mantenha null nesses cinco campos e uma lista vazia em files.
