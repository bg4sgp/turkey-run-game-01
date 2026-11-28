// Keyboard and mouse state for the game. Movement keys are read as a
// vector; the pointer doubles as an alternative steering method (hold the
// mouse button and the turkey runs toward the cursor) and clicks buttons.

const MOVE_KEYS = {
  left: ['ArrowLeft', 'KeyA'],
  right: ['ArrowRight', 'KeyD'],
  up: ['ArrowUp', 'KeyW'],
  down: ['ArrowDown', 'KeyS'],
};

export function createInput(canvas, toLogical) {
  const held = new Set();
  const pressed = new Set();
  const pointer = { x: 0, y: 0, down: false, clicked: false, seen: false };

  function onKeyDown(event) {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
    if (!held.has(event.code)) pressed.add(event.code);
    held.add(event.code);
  }

  function onKeyUp(event) {
    held.delete(event.code);
  }

  function updatePointer(event) {
    const point = toLogical(event.clientX, event.clientY);
    pointer.x = point.x;
    pointer.y = point.y;
    pointer.seen = true;
  }

  function onPointerDown(event) {
    updatePointer(event);
    pointer.down = true;
    pointer.clicked = true;
  }

  function onPointerUp() {
    pointer.down = false;
  }

  function attach() {
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    canvas.addEventListener('pointermove', updatePointer);
    canvas.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointerup', onPointerUp);
  }

  function detach() {
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
    canvas.removeEventListener('pointermove', updatePointer);
    canvas.removeEventListener('pointerdown', onPointerDown);
    window.removeEventListener('pointerup', onPointerUp);
  }

  function anyHeld(codes) {
    return codes.some((code) => held.has(code));
  }

  function wasPressed(codes) {
    return codes.some((code) => pressed.has(code));
  }

  /** Movement vector from keys, or toward the held pointer if no key is down. */
  function moveVector(turkey) {
    let x = 0;
    let y = 0;
    if (anyHeld(MOVE_KEYS.left)) x -= 1;
    if (anyHeld(MOVE_KEYS.right)) x += 1;
    if (anyHeld(MOVE_KEYS.up)) y -= 1;
    if (anyHeld(MOVE_KEYS.down)) y += 1;
    if (x === 0 && y === 0 && pointer.down && pointer.seen) {
      const dx = pointer.x - turkey.x;
      const dy = pointer.y - turkey.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist > 14) {
        x = dx / dist;
        y = dy / dist;
      }
    }
    return { x, y };
  }

  /** Call once per frame after the game has read the edge-triggered state. */
  function endFrame() {
    pressed.clear();
    pointer.clicked = false;
  }

  return {
    attach,
    detach,
    moveVector,
    endFrame,
    pointer,
    dashHeld: () => anyHeld(['ShiftLeft', 'ShiftRight', 'Space']),
    crouchHeld: () => anyHeld(['KeyC', 'ControlLeft', 'ControlRight']),
    startPressed: () => wasPressed(['Enter', 'Space']),
    pausePressed: () => wasPressed(['KeyP', 'Escape']),
    mutePressed: () => wasPressed(['KeyM']),
    restartPressed: () => wasPressed(['KeyR', 'Enter']),
  };
}
