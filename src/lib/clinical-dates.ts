/**
 * Interpreta `YYYY-MM-DD` como data UTC estrita.
 *
 * Retorna `null` para formato inválido ou data de calendário inexistente
 * (por exemplo, `2026-02-31`, que `Date` normalizaria para março).
 * Não aplicar a timestamps com hora/fuso: use os parsers específicos desses formatos.
 */
export function parseDateOnlyStrict(value: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));

  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }

  return date;
}
