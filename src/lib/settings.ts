/**
 * A value from the admin settings counts only once the shop has filled it in: the seed's bracketed
 * placeholders, its stand-in hotline and the bare zalo.me / maps.google.com links are not contacts.
 */
const SEED_DEFAULTS = new Set([
  '0900 000 000',
  '0900000000',
  'https://zalo.me',
  'https://zalo.me/',
  'https://maps.google.com',
  'https://maps.google.com/',
]);

export function filled(value?: string | null): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed || trimmed.startsWith('[')) return null;
  if (SEED_DEFAULTS.has(trimmed)) return null;
  return trimmed;
}
