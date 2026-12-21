#!/usr/bin/env node
/**
 * Smoke test do site estático já construído (`dist/`).
 *
 * Uso: npm run build && npm run smoke
 *
 * Verifica, sem navegador:
 * - todas as páginas HTML têm documento e título;
 * - nenhum texto renderizado contém "undefined", "NaN" ou template literal cru;
 * - a rota reservada redireciona para o índice do motor respeitando o BASE_URL.
 */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const DIST = 'dist';

if (!existsSync(DIST)) {
  console.error('dist/ ausente: execute `npm run build` antes do smoke test.');
  process.exit(1);
}

function htmlFiles(dir) {
  const result = [];
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) result.push(...htmlFiles(path));
    else if (path.endsWith('.html')) result.push(path);
  }
  return result;
}

const problems = [];
const pages = htmlFiles(DIST);

for (const page of pages) {
  const html = readFileSync(page, 'utf8');
  const label = relative(DIST, page);
  // Arquivos de verificação de domínio (ex.: googleXXXX.html) não são páginas.
  if (/^google[0-9a-f]+\.html$/i.test(label)) continue;
  const isRedirect = /http-equiv="refresh"/i.test(html);
  if (!isRedirect && !/<html[\s>]/i.test(html)) problems.push(`${label}: sem elemento <html>`);
  if (!isRedirect && !/<html[^>]*\blang="pt-BR"/i.test(html)) {
    problems.push(`${label}: idioma do documento ausente ou diferente de pt-BR`);
  }
  if (!/<title>[^<]+<\/title>/i.test(html)) problems.push(`${label}: sem <title> não vazio`);
  // Texto visível não deve expor valores não resolvidos.
  const visible = html
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<[^>]+>/g, ' ');
  for (const token of ['undefined', 'NaN', '${']) {
    if (visible.includes(token)) problems.push(`${label}: texto visível contém "${token}"`);
  }

  // IDs duplicados quebram rótulos/aria e navegação por âncora.
  const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((match) => match[1]);
  const duplicated = ids.filter((id, index) => ids.indexOf(id) !== index);
  for (const id of new Set(duplicated)) problems.push(`${label}: id duplicado "${id}"`);

  // Toda imagem precisa de texto alternativo (inclusive decorativa: alt="").
  for (const match of html.matchAll(/<img\b([^>]*)>/g)) {
    if (!/\balt=/.test(match[1])) problems.push(`${label}: <img> sem atributo alt`);
  }

  const semScript = html.replace(/<script[\s\S]*?<\/script>/gi, '');

  // Um único landmark principal por página.
  const mains = (semScript.match(/<main\b/gi) ?? []).length;
  if (!isRedirect && mains !== 1) problems.push(`${label}: esperado 1 <main>, encontrado(s) ${mains}`);

  // Páginas do motor: exatamente um h1 (título do Starlight), sem duplicação.
  if (label.startsWith('calculadora/') && !isRedirect) {
    const h1 = (semScript.match(/<h1\b/gi) ?? []).length;
    if (h1 !== 1) problems.push(`${label}: esperado 1 <h1>, encontrado(s) ${h1}`);
  }

  // Âncoras internas (#id) precisam de destino no mesmo documento.
  const idsNoDocumento = new Set(ids);
  for (const match of semScript.matchAll(/href="#([^"]+)"/g)) {
    if (!idsNoDocumento.has(match[1])) problems.push(`${label}: âncora quebrada #${match[1]}`);
  }

  // Links precisam de texto ou nome acessível.
  for (const match of semScript.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/g)) {
    const texto = match[2].replace(/<[^>]+>/g, '').trim();
    if (!texto && !/aria-label=|aria-labelledby=|\btitle=/.test(match[1])) {
      problems.push(`${label}: <a> sem texto acessível`);
    }
  }

  // Controles de formulário renderizados no HTML precisam de nome acessível.
  const labelFor = new Set([...semScript.matchAll(/<label[^>]*\bfor="([^"]+)"/g)].map((m) => m[1]));
  for (const match of semScript.matchAll(/<(input|textarea|select)\b([^>]*)>/g)) {
    const attrs = match[2];
    // Controles desabilitados (ex.: checkboxes decorativos de listas Mermaid) não são interativos.
    if (/type="(hidden|button|submit|reset)"/.test(attrs) || /\bhidden\b/.test(attrs) || /\bdisabled\b/.test(attrs)) continue;
    const id = /\bid="([^"]+)"/.exec(attrs)?.[1];
    if (/aria-label=|aria-labelledby=|\btitle=/.test(attrs) || (id && labelFor.has(id))) continue;
    const before = semScript.slice(0, match.index);
    const after = semScript.slice(match.index);
    const insideLabel = before.lastIndexOf('<label') > before.lastIndexOf('</label>') && after.includes('</label>');
    if (!insideLabel) problems.push(`${label}: <${match[1]}> sem nome acessível`);
  }
}

const redirect = join(DIST, 'calculadora', 'quadro-especifico', 'index.html');
if (!existsSync(redirect)) {
  problems.push('calculadora/quadro-especifico: página de redirecionamento ausente');
} else {
  const html = readFileSync(redirect, 'utf8');
  if (!/http-equiv="refresh"/i.test(html)) problems.push('quadro-especifico: sem meta refresh');
  const destino = /content="[^"]*url=([^"]+)"/i.exec(html)?.[1] ?? '';
  if (!/\/calculadora\/$/.test(destino)) problems.push(`quadro-especifico: destino inesperado (${destino})`);
}

if (problems.length > 0) {
  console.error(`Smoke test falhou (${problems.length}):`);
  for (const problem of problems) console.error(' - ' + problem);
  process.exit(1);
}

// Links internos devem apontar para algo realmente construído.
const BASE = '/atlas-do-generalista';
for (const page of pages) {
  const html = readFileSync(page, 'utf8');
  const label = relative(DIST, page);
  for (const match of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
    const url = match[1].split('#')[0].split('?')[0];
    if (!url.startsWith(BASE + '/') && url !== BASE && url !== BASE + '/') continue;
    const rel = url.slice(BASE.length).replace(/^\//, '');
    const candidatos = rel === '' || rel.endsWith('/')
      ? [join(DIST, rel, 'index.html')]
      : [join(DIST, rel), join(DIST, rel, 'index.html')];
    if (!candidatos.some((c) => existsSync(c))) {
      problems.push(`${label}: link interno quebrado -> ${url}`);
    }
  }
}

if (problems.length > 0) {
  console.error(`Smoke test falhou (${problems.length}):`);
  for (const problem of problems) console.error(' - ' + problem);
  process.exit(1);
}

console.log(`Smoke test OK: ${pages.length} página(s) HTML verificadas.`);
