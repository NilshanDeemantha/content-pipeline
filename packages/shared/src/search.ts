/** One search rule shared by the client and the server: trim, lowercase, drop one leading '#'. */
export function normalizeQuery(q: string): string {
  const t = q.trim().toLowerCase();
  return t.startsWith('#') ? t.slice(1).trim() : t;
}

/** `nq` must already be normalized. Matches the title or the CMP-<id> code. */
export function matchesSearch(item: { code: string; title: string }, nq: string): boolean {
  return item.title.toLowerCase().includes(nq) || item.code.toLowerCase().includes(nq);
}
