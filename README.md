# Atlas do Generalista

**Manual aberto de medicina para o generalista.** Um projeto colaborativo de educação médica voltado à prática clínica, com conteúdo organizado para consulta rápida na emergência, enfermaria e atenção primária.

🌐 **Site:** https://atlas-do-generalista.github.io/atlas-do-generalista/

## Sobre o Atlas

O Atlas do Generalista reúne conteúdo médico prático, raciocínio clínico, procedimentos, protocolos e ferramentas de apoio à decisão. A proposta é transformar conhecimento médico em material de consulta **claro, acionável, verificável e fácil de atualizar**.

O projeto é organizado em oito Livros:

| Livro | Tema                                                             |
| ----- | ---------------------------------------------------------------- |
| I     | Raciocínio Clínico e Tomada de Decisão                           |
| II    | Procedimentos Médicos, Habilidades Invasivas & Trauma            |
| III   | Oncologia Prática, Emergências Oncológicas & Paliativismo        |
| IV    | Pediatria e Emergências Pediátricas para o Generalista           |
| V     | Ginecologia, Obstetrícia & Urgências Gineco-Obstétricas          |
| VI    | Toxicologia Clínica e Envenenamentos                             |
| VII   | Medicina Legal, Atestados, Documentação & Deontologia            |
| VIII  | Gestão do Plantão, Carreira, Prescrição & Ferramentas de Suporte |

O roadmap editorial prevê **144 temas** distribuídos nesses oito Livros. Na grade atual, 143 estão disponíveis e um está marcado como publicado. A chamada também registra duas publicações complementares que não encerram integralmente temas mais amplos do roadmap.

## Estado atual do projeto

<sub>Retrato do repositório em 16 de dezembro de 2026.</sub>

| Área | Situação verificável |
|---|---|
| Roadmap editorial | 144 temas distribuídos em 8 Livros |
| Chamada de capítulos | 143 disponíveis e 1 marcado como publicado na grade |
| Conteúdo publicado | 3 capítulos completos em src/content/docs/livroN/ |
| Motor de cálculo | 33 calculadoras registradas |
| Investigação Diagnóstica Guiada | 12 módulos clínicos — 13 apresentações do catálogo |
| Testes automatizados | 32 arquivos Vitest, 241 casos |

O capítulo xABCDE é o único dos 144 temas da grade que já está marcado como publicado. Dois outros textos completos também estão disponíveis no site, mas são publicações complementares e não correspondem integralmente a títulos da grade. A [Chamada de Capítulos](https://github.com/Atlas-do-Generalista/atlas-do-generalista/blob/main/Chamada%20de%20Cap%C3%ADtulos.md) discrimina essa situação para evitar contagem duplicada ou a falsa conclusão de que um tema amplo foi encerrado por um texto de escopo mais estreito.

**Publicações atuais:** [xABCDE do ATLS — DOI 10.5281/zenodo.22166802](https://doi.org/10.5281/zenodo.22166802); [rastreamento do câncer de mama na APS — DOI 10.5281/zenodo.22983444](https://doi.org/10.5281/zenodo.22983444); e [SOMP — arquivo publicado no repositório](https://github.com/Atlas-do-Generalista/atlas-do-generalista/blob/main/src/content/docs/livro5/sindrome-ovariana-metabolica-poliendocrina-somp-abordagem-clinica-e-manejo-1792537688000.md), cujo frontmatter atual não informa DOI.

## Princípios editoriais

O Atlas prioriza:

* **Utilidade clínica:** o leitor deve encontrar rapidamente a informação necessária para conduzir um caso.
* **Evidência:** recomendações, doses, critérios e algoritmos devem ser sustentados por referências adequadas.
* **Atualização:** guidelines e literatura relevante devem ser revisadas periodicamente.
* **Rastreabilidade:** capítulos publicados mantêm autoria, ORCID, revisão científica, data e DOI quando disponível.
* **Originalidade:** textos e diagramas devem ser produzidos originalmente para o Atlas.
* **Revisão científica:** o fluxo editorial prevê curadoria e revisão antes da publicação; a identificação do revisor deve constar dos metadados para que essa atribuição seja auditável pelo leitor.

O Atlas é uma ferramenta educacional e de consulta. **Não substitui diretrizes oficiais, protocolos institucionais, avaliação clínica ou julgamento profissional.**

## Motor de Decisão Clínica

O Motor reúne calculadoras e ferramentas estruturadas de apoio à decisão, executadas no navegador. A arquitetura possui catálogo de campos clínicos, contratos compartilhados, critérios de elegibilidade, motor de contexto e uma rota paralela de avaliação unificada. **A integração entre os módulos ainda é parcial**: não se deve presumir que todo dado inserido em uma página seja automaticamente reutilizado em todas as outras.

### Condição atual: 33 calculadoras registradas

| Domínio | Ferramentas |
|---|---|
| Antropometria (5) | IMC, superfície corporal, peso ideal, peso ajustado e peso predito |
| Gravidade e hemodinâmica (6) | NEWS2, SOFA-2, APACHE II, PAM, pressão de pulso e Shock Index |
| Função renal (4) | CKD-EPI 2021, Cockcroft–Gault, FeNa e FeUreia |
| Função hepática (3) | Child-Pugh, MELD 3.0 e ALBI |
| Gasometria e ácido-base (1) | Análise de gasometria arterial |
| Metabolismo e hidroeletrolítico (8) | Osmolaridade plasmática calculada, osmolaridade efetiva, ânion gap, ânion gap corrigido pela albumina, delta gap, sódio corrigido pela glicemia, cálcio corrigido e déficit de água livre |
| Risco e profilaxia (2) | RCRI e escore de Pádua |
| Específicas/neurológicas (3) | HISS, CIWA-Ar e COWS |

O engine identifica quais calculadoras têm entradas suficientes, aplica validações específicas e apresenta componentes do cálculo. As definições podem declarar população-alvo, limitações, referências, versão e data da última revisão.

### Investigação Diagnóstica Guiada (IDG)

A IDG funciona como uma segunda linha de raciocínio clínico para reduzir ancoragem, fechamento prematuro e esquecimento de condições graves ou tempo-dependentes. A base atual cobre as **13 apresentações do catálogo**: dor torácica, dor vertebral, dor abdominal, obstipação, febre/suspeita de infecção, dispneia, alteração de consciência, déficit neurológico focal, cefaleia aguda, síncope, sangramento, choque e palpitações/taquiarritmias.

As hipóteses são organizadas em dois eixos independentes: **o que é mais provável** e **o que não posso deixar passar**. Há alertas de segurança, perguntas adaptativas, recomendação de exames, adaptadores para escores e geração de síntese SOAP. O motor reutiliza e deduplica hipóteses perigosas cadastradas em apresentações combinadas; toda apresentação do catálogo possui fluxo funcional, com conteúdo clínico marcado `pendente_revisao` até validação médica independente. O raciocínio é estruturado e baseado em regras/conhecimento cadastrado; o texto livre complementa o caso e aciona regras locais limitadas, mas não existe interpretação generativa irrestrita de linguagem natural.

A IDG mantém o caso em memória no navegador. Recarregar a página ou reiniciar a investigação descarta os dados. A importação do contexto geral é uma ação explícita e unidirecional; os exames e condutas sugeridos não são ações executadas.

### Gestação

A página de pré-natal inclui datação por DUM/USG, idade gestacional e DPP, antropometria e ganho ponderal, pressão arterial, alerta precoce materno (MEOWS) e orientações de rotina, suplementação, vacinação e exames conforme a fase gestacional. A ferramenta não decide automaticamente internação, resolução da gestação ou prescrição.

### Psiquiatria

Inclui exame do estado mental estruturado, prontuário narrativo, PHQ-9 para sintomas depressivos, EGPA para acompanhamento de ansiedade, avaliação estruturada de segurança/suicidabilidade e histórico por sessão com exportação/importação JSON. PHQ-9 e EGPA são apresentados em versões para adultos. Os instrumentos não estabelecem diagnóstico isoladamente; a seção de suicidabilidade não calcula risco nem determina alta ou internação. O JSON exportado é texto aberto, sem criptografia.

### Pediatria

A página **Criança** oferece coleta de idade por data de nascimento e avaliação, idade corrigida para prematuridade, registro de antropometria e sinais vitais, z-scores e percentis de crescimento pelas tabelas LMS oficiais da OMS (2006 para 0–5 anos; 2007 para 5–19 anos), conferência das regras de suplementação de ferro e vitamina A do Ministério da Saúde, manutenção hídrica pelo método Holliday–Segar e registro explícito de sinais de alerta. As classificações de crescimento e as regras de suplementação são exibidas como `pendente_revisao` até revisão clínica independente. A implementação ainda não aplica faixas pediátricas de sinais vitais além dos critérios NICE de febre, não sugere doses de emergência e não integra os dados ao Patient State ou ao Motor de Contexto. Não deve ser interpretada como uma avaliação pediátrica completa. A documentação do módulo está em [`docs/pediatria/`](docs/pediatria/README.md).

### Rota ainda reservada

A rota **Quadro específico** permanece vazia e não é uma ferramenta funcional. Sua presença na navegação/estrutura não indica implementação clínica.



## Arquitetura do Motor

A arquitetura de cálculo é modular: cada ferramenta declara suas entradas, população-alvo, limitações, referências e versão; o registry central fornece a lista de calculadoras e o engine verifica dados faltantes, validações e resultados.

~~~text
ContextoPaciente
      │
      ├── demografia e antropometria
      ├── sinais vitais e suporte
      ├── laboratório e gasometria
      └── variáveis específicas
               │
               ▼
         Engine de cálculo
               │
            Registry
               │
               ▼
          Calculadoras
~~~

Os principais arquivos ficam em `src/lib/calc-engine/`: calculadoras individuais em `calculadoras/`, registro central em `registry.ts`, execução em `engine.ts` e contratos em `types.ts`. O catálogo de campos, a avaliação de elegibilidade e a seleção contextual ficam, respectivamente, em `src/lib/clinical-fields/`, `src/lib/eligibility/` e `src/lib/context-engine/`.

A camada `src/lib/patient-state/` mantém dados gerais, obstétricos, pediátricos e avaliações específicas em `sessionStorage` durante a sessão da aba. A linha do tempo clínica registra alterações, proveniência e reavaliações explicitamente salvas na mesma aba; não substitui prontuário nem sincroniza dispositivos. O Motor de Contexto consome dados gerais avaliados e coerentes com seus metadados; os estados obstétrico e pediátrico ainda não têm validação/proveniência por campo no mesmo contrato. A IDG utiliza um store em memória separado, e a integração entre páginas permanece parcial.



### Governança científica e rastreabilidade

O catálogo em `src/lib/clinical-governance/` associa calculadoras e alertas a referências, contexto de uso, limitações e estado de revisão. Os registros adicionados nesta integração permanecem como **pendentes de revisão**: cadastrar uma referência não equivale a validar clinicamente uma implementação. Para marcar uma regra como revisada, registre data e revisor, além de atualizar os testes de limites e entradas ausentes.

## Conteúdo médico

O conteúdo editorial é carregado pelo Astro/Starlight por meio de src/content.config.ts. A navegação lateral está preparada para oito Livros, mas, em 16/12/2026, os capítulos completos estão concentrados nos diretórios livro2, livro3 e livro5. Os outros Livros continuam no roadmap editorial, não como conjuntos de capítulos já publicados.

### Metadados acadêmicos

Os capítulos podem registrar autoria, ORCID, revisor, data e DOI. O componente `src/components/CustomTitle.astro` usa esses metadados para apresentar as informações acadêmicas no topo do capítulo.

Exemplo de frontmatter:

```yaml
---
title: "Título do Capítulo"
autores:
  - nome: "Nome Completo"
    orcid: "0000-0000-0000-0000"
revisor: "Nome do Revisor (https://orcid.org/0000-0000-0000-0000)"
date: "2026-01-01"
doi: "10.5281/zenodo.0000000"
---
```

O campo doi deve conter o identificador do DOI; o componente do Atlas monta o link correspondente. Os três arquivos de capítulos atualmente publicados não têm o campo revisor preenchido no frontmatter. Essa lacuna impede a atribuição pública do revisor na página, mas não permite inferir, isoladamente, se houve ou não revisão. O capítulo SOMP também não apresenta DOI no frontmatter atual.

## Como contribuir

### Autores

Quem deseja escrever um capítulo deve consultar Chamada de Capítulos.md, escolher um tema disponível e ler o Manual do Autor. O status disponível não representa reserva automática: confirme o escopo com a equipe editorial para evitar duplicidade e depois envie o manuscrito pelo formulário de autores.

Formulário: https://tally.so/r/2EG5X9

O `Manual do Autor.md` descreve o formato da submissão, padrão de escrita, referências, uso de diagramas, uso responsável de IA e responsabilidades do autor.

### Revisores

A revisão científica é realizada diretamente no GitHub. Depois da candidatura e da triagem, o revisor recebe acesso adequado ao repositório e utiliza Pull Requests e/ou Issues para registrar comentários, sugestões e pareceres.

Formulário: https://tally.so/r/VLOAA6

O `Manual do Revisor.md` apresenta os critérios para atualidade, correção, referência, coerência e originalidade.

### Fluxo editorial

```text
Submissão
   ↓
Triagem editorial
   ↓
Revisão científica
   ↓
Ajustes pelo autor, quando necessários
   ↓
Aprovação
   ↓
Publicação
```

A equipe editorial organiza o processo, mas a responsabilidade pelo conteúdo clínico permanece com os autores e revisores responsáveis pelo capítulo.

## Stack técnica

* **Astro** — geração do site.
* **Starlight** — documentação, navegação e infraestrutura editorial do site.
* **TypeScript** — tipos e lógica do Motor de Decisão Clínica.
* **GitHub** — versionamento, colaboração e fluxo editorial.
* **GitHub Pages** — hospedagem do site.
* **GitHub Actions** — build e deploy automáticos.

O site é estático e não depende de um servidor próprio para publicação.

## Estrutura do repositório

~~~text
.
├── .github/workflows/
│   ├── deploy.yml
│   └── validate.yml
├── src/
│   ├── components/
│   │   └── CustomTitle.astro
│   ├── content/docs/
│   │   ├── index.mdx
│   │   ├── livro2/
│   │   ├── livro3/
│   │   └── livro5/
│   ├── lib/
│   │   ├── calc-engine/
│   │   ├── clinical-assessment/
│   │   ├── clinical-summary/
│   │   ├── idg/
│   │   └── patient-state/
│   └── pages/calculadora/
│       ├── index.astro
│       ├── condicao-atual.astro
│       ├── gestacao.astro
│       ├── idg.astro
│       ├── psiquiatria.astro
│       ├── crianca.astro
│       └── quadro-especifico.astro
├── AGENTS.md
├── Chamada de Capítulos.md
├── Manual do Autor.md
├── Manual do Revisor.md
├── README.md
├── astro.config.mjs
└── package.json
~~~



## Desenvolvimento local

O projeto utiliza Node.js e npm.

```bash
npm ci
npm run dev
```

O servidor local fica disponível por padrão em `localhost:4321`.

### Comandos principais

| Comando             | Função                               |
| ------------------- | ------------------------------------ |
| `npm run dev`       | Inicia o servidor de desenvolvimento |
| `npm run build`     | Gera o build de produção             |
| `npm run smoke`     | Valida o site construído (documento, links internos, texto não resolvido) |
| `npm test`          | Executa a suíte de testes (Vitest)    |
| `npm run test:coverage` | Executa os testes com cobertura v8 |
| `npm run preview`   | Pré-visualiza o build de produção    |
| `npm run astro ...` | Executa comandos da CLI do Astro     |

Antes de enviar mudanças para `main`, execute a suíte de testes, o build e o smoke test:

```bash
npm test
npm run build
npm run smoke
git status
git add .
git commit -m "Descrição da mudança"
git push
```

## Deploy

O deploy é automático. Um `push` para a branch `main` dispara o workflow `.github/workflows/deploy.yml`, que:

1. faz checkout do repositório;
2. instala Node.js;
3. instala as dependências;
4. executa `npm run build`;
5. publica `dist/` no GitHub Pages.

## Segurança e manutenção

O estado clínico é mantido no navegador, não em um backend do Atlas. A Condição atual e parte das avaliações usam sessionStorage durante a sessão da aba; a IDG mantém seu próprio estado em memória. A exportação JSON da página psiquiátrica é texto aberto, sem criptografia. Não utilizar essas funções com dados identificáveis de pacientes em ambientes não autorizados.

O site estático funciona sem dependências externas de autenticação (Netlify Identity foi removido).

O repositório não deve receber:

* credenciais;
* tokens;
* arquivos `.env`;
* dados identificáveis de pacientes;
* documentos clínicos reais;
* arquivos gerados de build.

O `.gitignore` já exclui, entre outros, `node_modules/`, `dist/`, `.astro/` e arquivos de ambiente.

Mudanças em ferramentas médicas devem ser tratadas como código clínico: fórmula, pontos de corte, unidade, população, versão e referência precisam ser verificáveis antes da publicação.

## Licença e citação

O repositório atualmente não declara um arquivo `LICENSE` na raiz. Portanto, não se deve assumir automaticamente uma licença de software específica para todo o código e conteúdo do projeto.

Os capítulos que receberem DOI podem ser citados individualmente conforme os seus metadados bibliográficos. Para contribuições sem DOI, utilize os dados de autoria, título, data e endereço do capítulo publicados pelo Atlas.

## Governança

O Atlas do Generalista é um projeto independente e aberto de educação médica. A coordenação editorial é responsável pela organização do processo, manutenção da plataforma e publicação; autores e revisores permanecem responsáveis pelo conteúdo científico sob sua autoria ou revisão.

---

**Atlas do Generalista**
Manual aberto de medicina para o generalista.

Construído com Astro + Starlight.
