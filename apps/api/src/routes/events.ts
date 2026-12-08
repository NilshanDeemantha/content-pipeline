import { Router } from 'express';
import { hashToken, readSessionToken } from '../auth/sessions';
import type { Events } from '../services/events';

const HEARTBEAT_MS = 25_000;

export function eventsRouter(events: Events) {
  const r = Router();
  r.get('/', (req, res) => {
    res.set({
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    });
    res.flushHeaders();
    res.write('retry: 3000\n\n');

    const token = readSessionToken(req);
    const sessionHash = token ? hashToken(token) : undefined;
    // A comment line keeps proxies from closing an idle connection; unref so shutdown never waits on it.
    const beat = setInterval(() => {
      if (!res.writableEnded) res.write(': hb\n\n');
    }, HEARTBEAT_MS);
    beat.unref();

    let closed = false;
    let off = () => {};
    const cleanup = () => {
      if (closed) return;
      closed = true;
      clearInterval(beat);
      off();
    };

    off = events.subscribe(
      req.user!.id,
      (e) => {
        if (!res.writableEnded) res.write(`event: item.changed\ndata: ${JSON.stringify(e)}\n\n`);
      },
      () => {
        cleanup();
        if (!res.writableEnded) res.end();
      },
      sessionHash,
    );
    req.on('close', cleanup);
    res.on('close', cleanup);
  });
  return r;
}
