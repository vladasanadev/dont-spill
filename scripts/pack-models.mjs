// GitHub Pages serves GLB as an uncompressed binary. Keep the editable export
// intact and compress each model independently in the published directory.
import { copyFile, readFile, readdir, rename, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { createRequire } from 'node:module';
import { gzipSync } from 'node:zlib';

export async function packModels(dist) {
  const beach = path.join(dist, 'beach');
  const models = path.join(beach, 'models');
  const files = (await readdir(models)).filter(name => name.endsWith('.glb'));
  let raw = 0, packed = 0;
  for (const name of files) {
    const src = path.join(models, name);
    const original = await readFile(src);
    const compressed = gzipSync(original, { level: 9 });
    const output = src + '.gz';
    await writeFile(output + '.tmp', compressed);
    await rename(output + '.tmp', output);
    await unlink(src);
    raw += original.length;
    packed += compressed.length;
  }
  const require = createRequire(import.meta.url);
  await copyFile(require.resolve('three/addons/libs/fflate.module.js'), path.join(beach, 'model-inflate.js'));
  const entry = path.join(beach, 'play.html');
  const html = await readFile(entry, 'utf8');
  await writeFile(entry, html.replace('<html lang="en">', '<html lang="en" data-packed-models>'));
  console.log('Packed ' + files.length + ' models, ' + (raw / 1e6).toFixed(2) + ' → ' + (packed / 1e6).toFixed(2) + ' MB');
}
