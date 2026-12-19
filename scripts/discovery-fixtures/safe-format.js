// Synthetic test fixture: intentionally straightforward and safe.
export function formatCount(value) {
  if (!Number.isFinite(value) || value < 0) return "0";
  return Math.trunc(value).toLocaleString("en-US");
}
