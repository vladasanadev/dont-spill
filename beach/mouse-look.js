// Right-drag also works in embedded previews and on browsers that decline pointer lock.
export function installMouseLook(input) {
  document.addEventListener('pointerlockerror', () => { input.dragLook = true; });
  let drag = null;
  input.canvas.addEventListener('pointerdown', event => {
    if (event.pointerType === 'touch' || event.button !== 2 || input.locked || !input.wantsLock) return;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
    input.canvas.setPointerCapture(event.pointerId);
    event.preventDefault();
  });
  input.canvas.addEventListener('pointermove', event => {
    if (!drag || event.pointerId !== drag.id || input.locked || !input.wantsLock) return;
    input.look.dx += event.clientX - drag.x;
    input.look.dy += event.clientY - drag.y;
    drag.x = event.clientX;
    drag.y = event.clientY;
  });
  input.canvas.addEventListener('lostpointercapture', () => { drag = null; });
  input.canvas.addEventListener('contextmenu', event => {
    if (input.wantsLock) event.preventDefault();
  });
}

export function requestMouseLook(input) {
  if (!input.canvas.requestPointerLock) {
    input.dragLook = true;
    return;
  }
  try {
    input.canvas.requestPointerLock()?.catch(() => { input.dragLook = true; });
  } catch {
    input.dragLook = true;
  }
}

export function keyboardLook(input, dt, look) {
  if (!input.enabled) return;
  const held = code => Number(input.keys.has(code));
  look.yaw += (held('ArrowLeft') - held('ArrowRight')) * 2.4 * dt;
  look.pitch += (held('PageUp') - held('PageDown')) * 1.55 * dt;
}

export function swipeLook(input, dx, dy, factor) {
  // A sweep of the right half of the display turns half a circle at default sensitivity.
  input.addTouchLook(dx * Math.PI / (0.0022 * innerWidth * .5) * factor,
    dy * 2.5 / (0.0022 * innerHeight) * factor);
}

export function turnAround(game, pending, frameLook) {
  if (game.paused || game.shop.open || game.chatOpen || game.player.frozen) return;
  pending.yaw = frameLook.yaw = 0;
  pending.pitch = frameLook.pitch = 0;
  game.player.look(Math.PI, -game.player.pitch);
}

export function installFallbackPause(game) {
  window.addEventListener('keydown', event => {
    if (event.code !== 'Escape' || event.repeat || game.input.locked ||
        game.mode !== 'play' || game.touch || game.shop.open || game.chatOpen ||
        document.querySelector('dialog[open]')) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    game.setPaused(!game.paused);
  }, true);
}
