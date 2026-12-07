import request from 'supertest';
import { afterEach, describe, expect, it } from 'vitest';
import { MAX_IMAGE_BYTES } from '@upview/shared';
import { sniffType } from '../src/services/uploads';
import { makeTestApp, type TestApp } from './helpers';

let t: TestApp;
afterEach(() => t?.close());

const png = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  Buffer.alloc(64),
]);
const mp4 = Buffer.concat([
  Buffer.from([0, 0, 0, 0x18]),
  Buffer.from('ftypmp42'),
  Buffer.alloc(64),
]);

async function creator() {
  t = makeTestApp();
  const sam = await t.factory.user({ role: 'creator' });
  return t.agentFor(sam);
}
const upload = (a: Awaited<ReturnType<typeof creator>>, body: Buffer, type: string) =>
  a.post('/api/v1/uploads').set('Content-Type', type).send(body);

describe('uploads', () => {
  it('stores an image, returns its path, and serves it back publicly', async () => {
    const a = await creator();
    const res = await upload(a, png, 'image/png');
    expect(res.status).toBe(201);
    expect(res.body.url).toMatch(/^\/api\/v1\/uploads\/[0-9a-f-]{36}\.png$/);

    const file = await request(t.app).get(res.body.url);
    expect(file.status).toBe(200);
    expect(file.headers['content-type']).toBe('image/png');
    expect(Buffer.compare(file.body as Buffer, png)).toBe(0);
  });

  it('returned paths are accepted as item assets, and the first is the cover', async () => {
    const a = await creator();
    const { body } = await upload(a, mp4, 'video/mp4');
    const created = await a
      .post('/api/v1/items')
      .send({
        title: 'Launch video',
        description: '',
        assetUrls: [body.url, 'https://cdn.x/b.png'],
      });
    expect(created.status).toBe(201);
    expect(created.body.assetUrls).toEqual([body.url, 'https://cdn.x/b.png']);
    expect(created.body.assetUrl).toBe(body.url);
  });

  it('judges the type by the file bytes, not the header', async () => {
    const a = await creator();
    const res = await upload(
      a,
      Buffer.from('<svg onload="alert(1)"></svg>'.padEnd(64)),
      'image/png',
    );
    expect(res.status).toBe(400);
    expect(res.body.code).toBe('VALIDATION_FAILED');
  });

  it('rejects content types that are not allowed', async () => {
    const a = await creator();
    expect((await upload(a, png, 'image/svg+xml')).status).toBe(403);
  });

  it('rejects an image over the image limit', async () => {
    const a = await creator();
    const big = Buffer.concat([png, Buffer.alloc(MAX_IMAGE_BYTES)]);
    const res = await upload(a, big, 'image/png');
    expect(res.status).toBe(400);
    expect(res.body.detail).toMatch(/too large/);
  });

  it('needs a signed-in user and our Origin to upload', async () => {
    t = makeTestApp();
    const anon = request(t.app).post('/api/v1/uploads').set('Content-Type', 'image/png');
    expect((await anon.set('Origin', t.config.WEB_ORIGIN).send(png)).status).toBe(401);
    const foreign = request(t.app).post('/api/v1/uploads').set('Content-Type', 'image/png');
    expect((await foreign.set('Origin', 'https://evil.example').send(png)).status).toBe(403);
  });

  it('a missing file is a 404 and paths cannot escape the folder', async () => {
    t = makeTestApp();
    expect((await request(t.app).get('/api/v1/uploads/nope.png')).status).toBe(404);
    expect((await request(t.app).get('/api/v1/uploads/..%2F..%2Fpackage.json')).status).toBe(404);
  });

  it('sniffType recognises each allowed format', () => {
    const pad = (b: Buffer) => Buffer.concat([b, Buffer.alloc(16)]);
    expect(sniffType(pad(Buffer.from([0xff, 0xd8, 0xff])))).toBe('image/jpeg');
    expect(sniffType(pad(Buffer.from('GIF89a')))).toBe('image/gif');
    expect(sniffType(pad(Buffer.from('RIFF\0\0\0\0WEBP')))).toBe('image/webp');
    expect(sniffType(pad(Buffer.from([0x1a, 0x45, 0xdf, 0xa3])))).toBe('video/webm');
    expect(sniffType(pad(Buffer.from('hello')))).toBe(null);
  });
});
