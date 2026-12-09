import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
// @ts-expect-error plain Node script with no type declarations
import { fetchSantaModel } from '../../../scripts/fetch-santa-model.mjs';

const dirs: string[] = [];
const tempDest = async () => {
  const dir = await mkdtemp(join(tmpdir(), 'santa-'));
  dirs.push(dir);
  return join(dir, 'models', 'santa.glb');
};
const response = (body: Uint8Array, status = 200) => new Response(body as BodyInit, { status });

afterEach(async () => {
  await Promise.all(dirs.splice(0).map((d) => rm(d, { recursive: true, force: true })));
});

describe('fetchSantaModel', () => {
  it('skips with a log line when no URL is set', async () => {
    const log = vi.fn();
    const fetchImpl = vi.fn();
    expect(await fetchSantaModel({ url: '', dest: await tempDest(), fetchImpl, log })).toBe(false);
    expect(fetchImpl).not.toHaveBeenCalled();
    expect(log).toHaveBeenCalledWith(expect.stringContaining('skipping'));
  });

  it('downloads the model to the destination', async () => {
    const dest = await tempDest();
    const glb = new Uint8Array([0x67, 0x6c, 0x54, 0x46, 2, 0, 0, 0]);
    const done = await fetchSantaModel({
      url: 'https://example.test/santa.glb',
      dest,
      fetchImpl: async () => response(glb),
      log: vi.fn()
    });
    expect(done).toBe(true);
    expect(new Uint8Array(await readFile(dest))).toEqual(glb);
  });

  it('fails on an HTTP error or a non-glTF body', async () => {
    const base = { url: 'https://example.test/santa.glb', log: vi.fn() };
    await expect(
      fetchSantaModel({ ...base, dest: await tempDest(), fetchImpl: async () => response(new Uint8Array(), 403) })
    ).rejects.toThrow('HTTP 403');
    await expect(
      fetchSantaModel({
        ...base,
        dest: await tempDest(),
        fetchImpl: async () => response(new TextEncoder().encode('<html>'))
      })
    ).rejects.toThrow('not a binary glTF');
  });
});
