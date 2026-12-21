# Verificação no navegador (a11y, contraste e fluxos)

Método usado no ciclo Night Shift para verificar a interface real, já que o CI
não tem navegador. Requer as ferramentas de browser do OpenCode (Chromium do app).

## 1. Servir o build localmente

```bash
npm run build
mkdir -p /tmp/opencode/site
ln -sfn "$PWD/dist" /tmp/opencode/site/atlas-do-generalista
python3 -m http.server 8765 --directory /tmp/opencode/site &
```

Abrir `http://localhost:8765/atlas-do-generalista/calculadora/idg/` em uma aba.

> `astro preview` não roda em Node < 22.23.4; o servidor estático acima contorna isso.

## 2. axe-core na página

Em `execute` (Code Mode), com o `tabID` da aba:

```js
const r = (await tools.browser.evaluate({ tabID, script: `
  const resp = await fetch('https://unpkg.com/axe-core@4/axe.min.js');
  (0, eval)(await resp.text());
  const res = await axe.run(document, { resultTypes: ['violations'] });
  return res.violations.map((v) => ({ id: v.id, impacto: v.impact, nos: v.nodes.length }));
` })).value;
```

Repetir com `document.documentElement.dataset.theme='light'` e `'dark'`, aguardando
~700 ms após a troca (há transições de cor).

## 3. Varredura de contraste própria

Cobre texto visível com fundo efetivo (sobe a árvore até um fundo opaco):

```js
const script = `
(() => {
  const parse = (c) => { const m = String(c).match(/rgba?\\(([^)]+)\\)/); if (!m) return null;
    const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number);
    return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 }; };
  const over = (fg, bg) => ({ r: fg.r*fg.a+bg.r*(1-fg.a), g: fg.g*fg.a+bg.g*(1-fg.a), b: fg.b*fg.a+bg.b*(1-fg.a), a: 1 });
  const lum = (c) => { const f = (v) => { v/=255; return v <= 0.03928 ? v/12.92 : ((v+0.055)/1.055)**2.4; };
    return 0.2126*f(c.r)+0.7152*f(c.g)+0.0722*f(c.b); };
  const ratio = (a, b) => { const [l1, l2] = [lum(a), lum(b)].sort((x, y) => y-x); return (l1+0.05)/(l2+0.05); };
  const bgOf = (el) => { let n = el; while (n) { const c = parse(getComputedStyle(n).backgroundColor);
    if (c && c.a > 0.95) return c; if (c && c.a > 0) return null; n = n.parentElement; }
    return parse(getComputedStyle(document.body).backgroundColor); };
  const out = [];
  for (const el of document.querySelectorAll('h1,h2,h3,h4,h5,p,span,strong,small,label,button,a,li,th,td')) {
    if (!(el.textContent || '').trim()) continue;
    if (el.offsetParent === null && getComputedStyle(el).position !== 'fixed') continue;
    const st = getComputedStyle(el);
    if (st.display === 'none' || st.visibility === 'hidden' || Number(st.opacity) < 0.9) continue;
    const fgRaw = parse(st.color), bg = bgOf(el); if (!fgRaw || !bg) continue;
    const r = ratio(over(fgRaw, bg), bg);
    const size = parseFloat(st.fontSize), bold = Number(st.fontWeight) >= 700;
    const min = size >= 24 || (size >= 18.66 && bold) ? 3 : 4.5;
    if (r < min) out.push({ texto: el.textContent.trim().slice(0, 40), r: Number(r.toFixed(2)), min });
  }
  return out;
})()`;
```

Atenção: elementos com `display:none` (ex.: texto escondido dentro de botões-ícone)
não são violações. Filtrar antes de concluir.

## 4. Fluxos funcionais verificados

- IDG: selecionar apresentação → perguntas → responder → hipóteses reordenadas.
- IDG: um único red flag dispara o alerta crítico (ex.: instabilidade em Sangramento).
- `condicao-atual`: IMC 70 kg/175 cm = 22,90; peso 0 mostra erro de faixa.
- Psiquiatria: PHQ-9 todo 3 → 27/27 grave + alerta do item 9.
- ECG: R-R 4 → 75 bpm; PR 4 → 160 ms; QRS 2 → 80 ms; QT 400/RR 800 → QTc 447 ms.
- Gestação: DUM 01/06/2026 → IG pela data local (não UTC).

## 5. Encerrar

Fechar a aba (`tools.browser.tabs.close`) e o servidor (`pkill -f "http.server 8765"`).

## Limitações

- Viewport do app: 320×498 (não há redimensionamento); demais tamanhos não foram testados.
- A troca de tema é feita pelo atributo `data-theme`; aguardar as transições antes de medir.
- axe não substitui leitor de tela real nem revisão clínica.
