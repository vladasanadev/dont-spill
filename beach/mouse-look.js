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
