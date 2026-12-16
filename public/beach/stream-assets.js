// Keep native glTF parsing, materials and animation. Static production builds
// ship lossless gzip; the development server serves the original artist files.
export async function readModel(loader, url) {
  if (!document.documentElement.hasAttribute('data-packed-models')) return loader.loadAsync(url);
  const response = await fetch(url + '.gz');
  if (!response.ok) throw new Error('Model download failed (' + response.status + ')');
  let body = response.body;
  if (response.headers.get('content-encoding')?.includes('gzip')) {
    // A host can mark the file as gzip or apply gzip over the already packed
    // file. Fetch has removed the HTTP encoding before we see these bytes.
    const decoded = await response.arrayBuffer();
    if (new DataView(decoded).getUint32(0, true) === 0x46546c67) {
      return loader.parseAsync(decoded, new URL('.', response.url).href);
    }
    body = new Blob([decoded]).stream();
  }
  let bytes;
  if (typeof DecompressionStream === 'function' && body) {
    bytes = await new Response(body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  } else {
    const { gunzip } = await import('./model-inflate.js');
    const source = new Uint8Array(await (body ? new Response(body) : response).arrayBuffer());
    const inflated = await new Promise((resolve, reject) => gunzip(source, (err, data) => err ? reject(err) : resolve(data)));
    bytes = inflated.buffer;
  }
  return loader.parseAsync(bytes, new URL('.', response.url).href);
}

export function enableMeshWorkers(decoder) {
  if (typeof Worker !== 'function') return;
  try { decoder.useWorkers(Math.min(2, Math.max(1, (navigator.hardwareConcurrency || 2) - 1))); } catch {}
}

// Yield after the browser has presented a frame. Each synchronous render pass
// temporarily borrows the camera, then restores it before gameplay resumes.
const afterPaint = () => new Promise(resolve => requestAnimationFrame(() => setTimeout(resolve, 0)));

export async function warmTitanModel(game, model, compileShadows, waitForPrograms) {
  const { renderer, camera, scene, post } = game;
  const firstProgram = renderer.info.programs?.length || 0;
  function withTarget(target, work) {
    const previous = renderer.getRenderTarget(), layers = camera.layers.mask;
    try {
      camera.layers.enableAll();
      renderer.setRenderTarget(target);
      return work();
    } finally {
      renderer.setRenderTarget(previous);
      camera.layers.mask = layers;
    }
  }
  const lighting = withTarget(game.warmRt, () => renderer.compileAsync(model, camera, scene));
  if (post.nrt) {
    await afterPaint();
    withTarget(post.nrt, () => post.compileNormals(model, camera, scene));
  }
  await afterPaint();
  withTarget(renderer.getRenderTarget(), () => compileShadows(renderer, model, scene, camera));
  await lighting;
  await waitForPrograms(renderer, firstProgram);
  const maps = new Set();
  model.traverse(node => {
    if (!node.material) return;
    for (const material of [].concat(node.material)) {
      for (const value of Object.values(material)) if (value?.isTexture) maps.add(value);
    }
  });
  let until = performance.now() + 3;
  for (const map of maps) {
    renderer.initTexture(map);
    if (performance.now() >= until) {
      await afterPaint();
      until = performance.now() + 3;
    }
  }
}

// Decode a few shoreline cues first. Other sound families start loading as
// gameplay requests them, on the same mixer with the original recordings.
export function sampleBank(audio, groups, loops) {
  const ctx = audio.ctx, jobs = [], queued = new Set(), activeGroups = new Set();
  let workers = 0;
  async function run() {
    workers++;
    while (jobs.length && audio.ctx === ctx) {
      const name = jobs.shift();
      try {
        const response = await fetch('./sfx/' + name + '.mp3');
        if (!response.ok) throw new Error('Sound unavailable');
        let data = await ctx.decodeAudioData(await response.arrayBuffer());
        if (loops.has(name)) data = audio.seamless(data, .18);
        if (audio.ctx === ctx) audio.buffers.set(name, data);
      } catch { queued.delete(name); }
    }
    workers--;
  }
  function enqueue(names) {
    if (audio.ctx !== ctx) return;
    for (const name of names) {
      if (queued.has(name)) continue;
      queued.add(name);
      jobs.push(name);
    }
    while (workers < 3 && jobs.length) void run();
  }
  for (const group of ['wave', 'sand', 'splashS', 'wade', 'pour', 'uiClick', 'uiSelect', 'uiConfirm']) {
    enqueue(groups[group].slice(0, 1));
  }
  return group => {
    if (activeGroups.has(group)) return;
    activeGroups.add(group);
    enqueue(groups[group] || [group]);
  };
}
