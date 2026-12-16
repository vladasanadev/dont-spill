const detailKey = 'dont-spill.detailed-hud';

// Opening the audio device can take hundreds of milliseconds on a cold
// browser. Build the silent mixer while the world loads. Safari can still
// require a tap to resume this context.
export function prepareBeachAudio(audio) {
  const Context = window.AudioContext || window.webkitAudioContext;
  if (!Context || audio.ctx || audio.prepared) return;
  let context;
  try {
    context = new Context({ latencyHint: 'interactive' });
    audio.attach(context);
    audio.prepared = context;
  } catch {
    context?.close().catch(() => {});
  } finally {
    audio.ctx = null;
  }
}

export function beginBeach(game, audio) {
  let detailed = false;
  try { detailed = localStorage.getItem(detailKey) === '1'; } catch {}
  document.body.classList.toggle('hud-compact', !detailed);

  // The beach opens immediately. Browsers unlock sound on the first real input.
  const events = new AbortController();
  function unlock() {
    audio.init();
    audio.resume();
    audio.setStyle(game.style.id);
    audio.music(true);
    if (audio.musicEng) audio.musicEng.beach = game;
    if (audio.ctx?.state === 'running') events.abort();
    else audio.ctx?.addEventListener('statechange', () => {
      if (audio.ctx.state === 'running') events.abort();
    }, { signal: events.signal, once: true });
  }
  for (const event of ['keydown', 'pointerdown', 'pointerup', 'click']) {
    window.addEventListener(event, unlock, { capture: true, signal: events.signal });
  }
  const name = game.eco.name && game.eco.name !== 'Intern'
    ? game.eco.name : 'Intern ' + Math.floor(1000 + Math.random() * 9000);
  return game.start(name);
}

export function wireReceiptName(panel, economy) {
  const details = panel.querySelector('[data-detailed-hud]');
  details.checked = !document.body.classList.contains('hud-compact');
  details.addEventListener('change', () => {
    document.body.classList.toggle('hud-compact', !details.checked);
    try { localStorage.setItem(detailKey, details.checked ? '1' : '0'); } catch {}
  });
  const input = panel.querySelector('[data-receipt-name]');
  input.value = economy.name;
  input.addEventListener('change', () => {
    const name = input.value.trim().slice(0, 16);
    if (name) {
      economy.name = name;
      economy.save();
    }
    input.value = economy.name;
  });
}
