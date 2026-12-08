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
  const subs = new Map<
    symbol,
    { userId: number; sessionHash?: string; send: Send; end: () => void }
  >();
  return {
    subscribe(
      userId: number,
      send: Send,
      end: () => void = () => {},
      sessionHash?: string,
    ): () => void {
      const key = Symbol();
      subs.set(key, { userId, sessionHash, send, end });
      return () => void subs.delete(key);
    },
    /** Ends all of a user's open streams (deactivation, password change); reconnect then gets 401. */
    disconnect(userId: number): void {
      for (const [key, s] of subs) {
        if (s.userId !== userId) continue;
        subs.delete(key);
        s.end();
      }
    },
    /** Ends open streams for one revoked session (sign-out) without kicking other devices. */
    disconnectSession(sessionHash: string): void {
      for (const [key, s] of subs) {
        if (s.sessionHash !== sessionHash) continue;
        subs.delete(key);
        s.end();
      }
    },
    /** Ends every open stream so graceful shutdown does not hang waiting on SSE sockets. */
    disconnectAll(): void {
      for (const [key, s] of subs) {
        subs.delete(key);
        s.end();
      }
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
