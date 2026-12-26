export function uid(prefix = ''): string {
  const id = typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `id_${Date.now()}_${Math.random().toString(16).slice(2)}`;
  return prefix ? `${prefix}_${id}` : id;
}
