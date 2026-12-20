# 07 - AUDITORIA-SEGURANCA-PRIVACIDADE.md

# Auditoria de Segurança da Aplicação e Privacidade de Dados — Atlas do Generalista

## 1. Método e limite

Auditoria defensiva, sem exploração destrutiva, sem testes contra terceiros, sem operação que comprometa o ambiente. Evidências baseadas em inspeção estática do `src/`, configurações de build/CI e testes de privacidade existentes.

---

## 2. Segurança da aplicação (FASE 7)

### 2.1 Vetores de injeção

| Vetor | Presença no `src/` | Observação | Risco |
|---|---|---|---|
| `innerHTML` | Sim (idg.astro, gestacao.astro, condicao-atual.astro, unificada.astro, psiquiatria.astro) | Usado para renderizar resultados. Em `condicao-atual.astro` e na síntese SOAP do IDG, dados clínicos/usuários passam por `escapeHtml` antes. Em `renderAlerts` do IDG (`idg.astro:595`), o conteúdo de alertas é injetado sem `escapeHtml` (fonte hardcoded hoje; defense-in-depth quebrado). | Baixo hoje / médio se conteúdo futuro vier do usuário (AUD-03) |
| `eval()` | Não encontrado | — | Ausente |
| Injeção em Markdown | Não há renderização de Markdown fornecido pelo usuário | O Markdown do site vem do repositório (conteúdo editorial), não de entrada de usuário | Ausente |
| Manipulação de parâmetros | Não há parâmetros de URL lidos como dados clínicos nas páginas inspecionadas | As páginas leem estado do Patient State (sessionStorage) e do store em memória da IDG, não query strings | Baixo |
| Serialização/desserialização | `JSON.parse` do sessionStorage em `session-store.ts` com `validateAndSanitizeSessionState` | Dados só originam do próprio navegador da mesma aba (mesma origem). Não há desserialização de dados externos remotos. | Baixo |
| Importação de arquivos | Não há `<input type="file">` nem leitura de arquivos locais no `src/` | A psiquiatria exporta/importa JSON via área de transferência/cópia manual, não leitura de arquivo do disco | Baixo |
| Links externos | Referências bibliográficas com `url` em Markdown/astro | Links são do repositório/configuração, não gerados a partir de input do usuário | Baixo |

### 2.2 Validação exclusivamente no cliente

Todas as calculadoras e a IDG executam no navegador. Não há backend que revalide. Isso é declarado e intencional (site estático). O risco é de usuário contornar validações do cliente, mas como não há servidor que consuma esses dados para tomada de decisão assistida remota, o impacto se limita ao próprio usuário do navegador.

### 2.3 Políticas de segurança e headers

- `astro.config.mjs` não configura headers de segurança explícitos (CSP, CORS, X-Frame-Options, etc.). Como é um site estático hospedado em GitHub Pages, os headers vêm do GitHub Pages. Não foi verificado dinamicamente.
- Não há configuração de CSP no repositório.
- Não há CORS relevante (não há API).

### 2.4 Dependências

| Dependência | Uso observado | Nota |
|---|---|---|
| `dompurify ^3.5.1` | Instalada, mas **não encontrada em uso** no `src/` (grep sem correspondência) | Dependência potencialmente desnecessária |
| `mermaid ^12.4.1`, `astro-mermaid` | Diagramas (mermaid) | Usado via integração Astro |
| `katex ^0.19.1` | Fórmulas matemáticas | — |
| `semver ^7.8.6` | Possivelmente usada por dependências transitivas | — |
| `sharp ^0.35.3 | Processamento de imagem (Astro) | — |

Não foi possível executar `npm audit` para varrer vulnerabilidades conhecidas (não executado para evitar alterações; pode ser feito em seguida). Não há varredura de dependências (Dependabot/Code Scanning) identificada nos workflows lidos.

### 2.5 Segredos e tokens

Não foram encontrados segredos, tokens, arquivos `.env` ou credenciais no `src/`, workflows ou configuração. O `.gitignore` exclui arquivos de ambiente. Declaração no README proíbe credenciais no repositório.

### 2.6 Conclusão de segurança

Nenhuma vulnerabilidade explorável foi confirmada: não há XSS com dados de usuário, não há `eval`, não há transmissão de dados clínicos pela rede, não há segredos expostos. A principal lacuna é o uso inconsistente de `innerHTML` sem escape em `renderAlerts` do IDG (defense-in-depth) e a ausência de headers de segurança/CSP configurados e de varredura automatizada de dependências.

---

## 3. Privacidade e dados (FASE 8)

### 3.1 Armazenamento

| Mecanismo | Usado? | Dados | Escopo | Declaração |
|---|---|---|---|---|
| `sessionStorage` | Sim | Patient State (sinais vitais, demografia, lab, escores, linha do tempo, conflitos) | Aba da sessão; não sincroniza entre abas/dispositivos | Declarante no README e `session-store.ts` |
| `localStorage` | Não | — | — | IDG declara não usá-lo |
| `IndexedDB` | Não | — | — | IDG declara não usá-lo |
| Cookies | Não | — | — | — |
| Memória (RAM) | Sim | Estado da IDG (`InMemoryIDGStore`) | Aba, perdido ao recarregar | Declarado no `in-memory-store.ts` e `README.md` |

### 3.2 Requisições externas, telemetria e analytics

Não há `fetch`, `XMLHttpRequest`, `analytics`, `gtag`, cookies ou requisições de rede com dados clínicos no `src/` (grep confirmado). O site é estático. A IDG é explicitamente "zero transmissão externa" (`README.md` do IDG, linha 61-62).

### 3.3 Exportação e compartilhamento

- Psiquiatria: exportação/importação JSON — **texto aberto, sem criptografia**. Declarado no README ("O JSON exportado é texto aberto, sem criptografia. Não utilizar essas funções com dados identificáveis de pacientes em ambientes não autorizados.").
- IDG: cópia da síntese SOAP para a área de transferência (`navigator.clipboard.writeText`). Conteúdo permanece no dispositivo do usuário.
- Não há funcionalidade de compartilhamento pela rede (sem envio para servidor, sem link compartilhável com dados).

### 3.4 Logs

Não há logging de dados clínicos para servidor. `console.warn`/`console.error` são usados localmente no navegador para erros de sessão/renderização (não contêm dados clínicos sensíveis de forma estruturada).

### 3.5 Conformidade com a arquitetura declarada

A política declara: "ferramentas que devem funcionar no navegador, sem persistência local não autorizada" e "estado clínico mantido no navegador, não em um backend do Atlas".

**Comportamento real condiz com a declaração:**
- Patient State em `sessionStorage` (autorizado, tab-scoped, expirado com a aba).
- IDG somente em memória (não persiste).
- Não há analytics/telemetria.
- Não há exportação para rede.

**Divergências:** nenhuma identificada entre política de privacidade/documentação e comportamento real.

### 3.6 Dados identificáveis de pacientes

O repositório e o site não devem receber dados identificáveis de pacientes (declaração no README). A exportação JSON aberta da psiquiatria é um risco se o usuário colar dados identificáveis; isso é mitigado por aviso explícito na documentação, não por controle técnico (sem criptografia, sem aviso na interface no momento da exportação — não verificado dinamicamente).

---

## 4. Achados de segurança e privacidade

| ID | Categoria | Problema | Arquivo | Gravidade | Confiança |
|---|---|---|---|---|---|
| AUD-03 | Segurança (defense-in-depth) | `innerHTML` sem `escapeHtml` em `renderAlerts` da IDG | `idg.astro:595` | P2 | Confirmado |
| AUD-19 | Segurança operacional | `dompurify` instalada mas não usada no `src/` | `package.json:18` | P3 | Confirmado |
| AUD-20 | Segurança operacional | Sem headers de segurança/CSP configurados; sem varredura automatizada de dependências (Dependabot/Code Scanning) nos workflows lidos | `astro.config.mjs`, `.github/workflows/` | P3 | Confirmado (leitura) |
| AUD-21 | Privacidade | Exportação JSON da psiquiatria é texto aberto sem criptografia e sem aviso técnico na interface no momento da exportação | `psiquiatria.astro`, README | P3 | Confirmado (documentação declara; controle técnico ausente) |
| AUD-22 | Privacidade | Nenhum dado clínico sai do navegador (conforme declarado) — não há divergência | — | Informativo | Confirmado |

---

## 5. Conclusão

A postura de segurança e privacidade do Atlas é coerente com sua arquitetura estática: dados clínicos permanecem no navegador, não há backend, não há analytics, não há transmissão de rede. Não há vulnerabilidades exploráveis confirmadas. As recomendações são de hardening (escape consistente em `innerHTML`, headers de segurança, varredura de dependências, criptografia ou aviso mais visível na exportação JSON psiquiátrica).
