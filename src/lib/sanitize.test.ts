import { describe, expect, it } from 'vitest';
import { escapeHtml } from './sanitize';

describe('escapeHtml (sanitização de saída para innerHTML)', () => {
  it('escapa os cinco caracteres perigosos', () => {
    expect(escapeHtml(`<script>alert("x&y")</script>`)).toBe(
      '&lt;script&gt;alert(&quot;x&amp;y&quot;)&lt;/script&gt;',
    );
  });

  it('escapa aspas simples', () => {
    expect(escapeHtml("' onmouseover='alert(1)")).toBe(
      '&#39; onmouseover=&#39;alert(1)',
    );
  });

  it('neutraliza payload de injeção de atributo', () => {
    const payload = `"><img src=x onerror=alert(1)>`;
    const escaped = escapeHtml(payload);
    expect(escaped).not.toContain('<img');
    expect(escaped).not.toContain('"><');
    expect(escaped).toBe('&quot;&gt;&lt;img src=x onerror=alert(1)&gt;');
  });

  it('trata null, undefined e números sem lançar', () => {
    expect(escapeHtml(null)).toBe('');
    expect(escapeHtml(undefined)).toBe('');
    expect(escapeHtml(0)).toBe('0');
    expect(escapeHtml(42)).toBe('42');
  });

  it('preserva texto sem caracteres especiais', () => {
    expect(escapeHtml('Dor torácica súbita')).toBe('Dor torácica súbita');
  });
});
