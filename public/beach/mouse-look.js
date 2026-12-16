// A click acts, a drag looks, and a stationary hold still charges a throw.
// This also works in embedded previews where pointer lock may be unavailable.
export function installMouseLook(input) {
  document.addEventListener('pointerlockerror', () => { input.dragLook = true; });
  let drag = null;
  const canvas = input.canvas;
  function finish() {
    if (!drag) return;
    clearTimeout(drag.hold);
    if (drag.acting) input.release('primary');
    drag = null;
    input.edgeTurn = 0;
  }
  canvas.addEventListener('pointerdown', event => {
    if (drag || event.pointerType === 'touch' || ![0, 2].includes(event.button) ||
        input.locked || !input.enabled || !input.wantsLock) return;
    const x = event.clientX, y = event.clientY;
    drag = { id: event.pointerId, x, y, startX: x, startY: y, primary: event.button === 0,
      bounds: canvas.getBoundingClientRect(), moved: false, acting: false };
    canvas.setPointerCapture(event.pointerId);
    if (drag.primary) {
      drag.hold = setTimeout(() => {
        if (!input.enabled || !input.wantsLock || input.locked) return;
        drag.acting = true;
        input.press('primary');
      }, 150);
    }
  });
  canvas.addEventListener('pointermove', event => {
    if (!drag || event.pointerId !== drag.id || input.locked || !input.enabled || !input.wantsLock) return;
    if (!drag.moved && Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) < 5) return;
    drag.moved = true;
    clearTimeout(drag.hold);
    const box = drag.bounds;
    input.look.dx += (event.clientX - drag.x) * (2 * Math.PI / (.0022 * Math.max(1, box.width)));
    input.look.dy += (event.clientY - drag.y) * (2.5 / (.0022 * Math.max(1, box.height)));
    input.edgeTurn = event.clientX <= box.left + 8 ? 1 : event.clientX >= box.right - 8 ? -1 : 0;
    drag.x = event.clientX;
    drag.y = event.clientY;
  });
  canvas.addEventListener('pointerup', event => {
    if (!drag || event.pointerId !== drag.id) return;
    const click = drag.primary && !drag.moved && input.enabled && input.wantsLock;
    if (click && !drag.acting) {
      input.press('primary');
      input.release('primary');
    }
    finish();
    if (click && !input.dragLook && !input.locked) input.requestLock();
  });
  for (const name of ['pointercancel', 'lostpointercapture']) {
    canvas.addEventListener(name, event => { if (drag?.id === event.pointerId) finish(); });
  }
  window.addEventListener('blur', finish);
  canvas.addEventListener('contextmenu', event => {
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
  look.yaw += (held('Comma') - held('Period') + (input.edgeTurn || 0)) * 2.4 * dt;
  look.pitch += (held('PageUp') - held('PageDown')) * 1.55 * dt;
}

export function swipeLook(input, dx, dy) {
  // A sweep of the right half of the display turns half a circle at default sensitivity.
  input.addTouchLook(dx * Math.PI / (0.0022 * innerWidth * .5), dy * 2.5 / (0.0022 * innerHeight));
}

// CSS arrows point right at zero. A player facing north sees positive world Z behind them.
export function waypointAngle(dx, dz, yaw) {
  return Math.atan2(dz, dx) + yaw;
}

export function slideAtShore(player, nextX, nextZ, floor) {
  const { x, y, z } = player.pos;
  function passable(toX, toZ, distance) {
    if (!distance) return false;
    const ground = player.groundAt(toX, toZ);
    const rise = ground - Math.max(y, floor);
    const depth = player.ocean.surfaceAt(toX, toZ) - ground;
    return (rise <= .3 || rise <= distance * 1.1) && (depth <= 1.25 || depth <= player.wadeDepth);
  }
  const dx = Math.abs(nextX - x), dz = Math.abs(nextZ - z);
  const alongX = passable(nextX, z, dx), alongZ = passable(x, nextZ, dz);
  if (alongX && (!alongZ || dx >= dz)) {
    player.pos.x = nextX;
    player.vel.z *= .2;
  } else if (alongZ) {
    player.pos.z = nextZ;
    player.vel.x *= .2;
  } else {
    player.vel.x *= .2;
    player.vel.z *= .2;
  }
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
