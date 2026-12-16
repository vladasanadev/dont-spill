// Embedded previews and browsers without pointer lock can still play with a mouse.
export function installMouseLook(input) {
  document.addEventListener('pointerlockerror', () => { input.dragLook = true; });
  input.canvas.addEventListener('mousemove', event => {
    if (input.dragLook && input.wantsLock && !input.locked && (event.buttons & 2)) {
      input.look.dx += event.movementX;
      input.look.dy += event.movementY;
    }
  });
  input.canvas.addEventListener('contextmenu', event => {
    if (input.dragLook && input.wantsLock) event.preventDefault();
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

export function turnAround(game, pending, frameLook) {
  if (game.paused || game.shop.open || game.chatOpen || game.cinematic.on || game.player.frozen) return;
  // A half-turn from a downward scoop should bring the funnels back to eye level.
  pending.yaw = frameLook.yaw = 0;
  pending.pitch = frameLook.pitch = 0;
  game.player.look(Math.PI, -game.player.pitch);
}

export function installFallbackPause(game) {
  // In drag-look mode Escape never generates the native pointer-unlock event.
  window.addEventListener('keydown', event => {
    if (event.code !== 'Escape' || event.repeat || !game.input.dragLook || game.input.locked ||
        game.mode !== 'play' || game.touch || game.shop.open || game.chatOpen ||
        document.querySelector('dialog[open]')) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    game.setPaused(!game.paused);
  }, true);
}
