import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const DEFAULT_DEST = 'dist/models/santa.glb';

/**
 * Downloads the licensed, git-ignored santa.glb into the build output. Without a URL it logs and skips, so the build
 * still passes and live mode shows the sleigh cone.
 */
export const fetchSantaModel = async ({
  url = process.env.SANTA_MODEL_URL,
  dest = DEFAULT_DEST,
  fetchImpl = fetch,
  log = console.log
} = {}) => {
  if (!url) {
    log('SANTA_MODEL_URL is not set; skipping santa.glb (live mode shows the sleigh cone).');
    return false;
  }
  const res = await fetchImpl(url);
  if (!res.ok) throw new Error(`Downloading santa.glb failed: HTTP ${res.status}`);
  const bytes = Buffer.from(await res.arrayBuffer());
  if (bytes.subarray(0, 4).toString('latin1') !== 'glTF') throw new Error('Downloaded santa.glb is not a binary glTF');
  await mkdir(dirname(dest), { recursive: true });
  await writeFile(dest, bytes);
  log(`Wrote ${dest} (${bytes.length} bytes).`);
  return true;
};

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  fetchSantaModel().catch((e) => {
    console.error(e.message);
    process.exit(1);
  });
}
