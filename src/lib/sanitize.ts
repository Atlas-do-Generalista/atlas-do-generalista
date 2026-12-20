/**
 * Escapa texto para interpolação segura em HTML.
 *
 * Deve ser aplicado a TODO valor dinâmico interpolado em `innerHTML`,
 * independentemente da origem aparente do dado (defesa em profundidade).
 */
export function escapeHtml(value: unknown): string {
  return String(value ?? '').replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    };
    return entities[character] ?? character;
  });
}
