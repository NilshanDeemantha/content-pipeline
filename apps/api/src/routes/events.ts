import { Router } from 'express';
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
    const off = events.subscribe(
      req.user!.id,
      (e) => res.write(`event: item.changed\ndata: ${JSON.stringify(e)}\n\n`),
      () => res.end(),
    );
    // A comment line keeps proxies from closing an idle connection.
    const beat = setInterval(() => res.write(': hb\n\n'), HEARTBEAT_MS);
    req.on('close', () => {
      clearInterval(beat);
      off();
    });
  });
  return r;
}
