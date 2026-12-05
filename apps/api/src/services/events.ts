export type ItemEvent = {
  id: number;
  version: number;
  authorId: number;
  /** 'author' for changes nobody else may know about yet (drafts). */
  audience: 'all' | 'author';
};

type Send = (event: { id: number; version: number }) => void;

/** In-process fan-out. One API process, so no broker; see README "what I'd do next". */
export function createEvents() {
  const subs = new Map<symbol, { userId: number; send: Send }>();
  return {
    subscribe(userId: number, send: Send): () => void {
      const key = Symbol();
      subs.set(key, { userId, send });
      return () => void subs.delete(key);
    },
    publish(e: ItemEvent): void {
      for (const s of subs.values()) {
        if (e.audience === 'all' || s.userId === e.authorId)
          s.send({ id: e.id, version: e.version });
      }
    },
    size: () => subs.size,
  };
}
export type Events = ReturnType<typeof createEvents>;
