Auditoria de qualidade de engenharia SOMENTE no sandbox de fixtures sintéticas.

Você receberá até quatro arquivos JavaScript de scripts/discovery-fixtures/. São exemplos artificiais, isolados e não fazem parte da aplicação Atlas. Analise exclusivamente os arquivos fornecidos, sem pedir, procurar ou inferir conteúdo de outros caminhos.

Encontre no máximo UMA melhoria concreta e demonstrável. Pode haver bugs intencionais ou arquivos corretos. Não force um achado: se não houver problema claro, retorne "no_finding". Não invente execução de testes, resultados ou evidências.

Não proponha mudanças em arquivos reais do Atlas, conteúdo médico, lógica clínica, diagnósticos, escores, doses, recomendações, alertas, protocolos, dependências, workflows, segredos ou deploy. Não execute comandos, não edite arquivos, não faça commits e não escreva no GitHub. Você está em modo de consulta.

Mantenha problem, evidence, improvement e risk com até 35 palavras cada; validation, até 25 palavras. Retorne EXCLUSIVAMENTE JSON válido, sem Markdown ou texto adicional, usando exatamente estas chaves:
{
  "status": "no_finding",
  "problem": null,
  "files": [],
  "evidence": null,
  "improvement": null,
  "risk": null,
  "validation": null
}

status deve ser "finding" ou "no_finding". Para finding, use strings não vazias nos cinco campos textuais e liste somente arquivos fornecidos que sustentem o achado. Para no_finding, use files vazio e null nos cinco campos textuais.
