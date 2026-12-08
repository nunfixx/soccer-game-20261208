// input.js — keyboard and mouse, read by the match each frame. The canvas
// listens itself so the page needs no focus tricks.
export function makeInput(canvas) {
  const input = {
    up: false,
    down: false,
    left: false,
    right: false,
    sprint: false,
    shootPressed: false, // edge-triggered: consumed by the match
    passPressed: false, // edge-triggered: consumed by the match
    shootFromMouse: false, // true when the last shot came from a click
    mouseX: 0,
    mouseY: 0,
    mouseSeen: false,
    mouseDown: false,
    anyKey: false, // edge-triggered: consumed by the match
  };

  const keys = new Set();
  const update = () => {
    input.up = keys.has('KeyW') || keys.has('ArrowUp');
    input.down = keys.has('KeyS') || keys.has('ArrowDown');
    input.left = keys.has('KeyA') || keys.has('ArrowLeft');
    input.right = keys.has('KeyD') || keys.has('ArrowRight');
    input.sprint = keys.has('ShiftLeft') || keys.has('ShiftRight');
  };

  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
      e.preventDefault();
    }
    if (!e.repeat) {
      input.anyKey = true;
      if (e.code === 'Space') {
        input.shootPressed = true;
        input.shootFromMouse = false;
      }
      if (e.code === 'KeyX' || e.code === 'KeyF') input.passPressed = true;
    }
    keys.add(e.code);
    update();
  });
  window.addEventListener('keyup', (e) => {
    keys.delete(e.code);
    update();
  });
  window.addEventListener('blur', () => {
    keys.clear();
    update();
  });

  const toGame = (clientX, clientY) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * canvas.width,
      y: ((clientY - rect.top) / rect.height) * canvas.height,
    };
  };
  canvas.addEventListener('mousemove', (e) => {
    const p = toGame(e.clientX, e.clientY);
    input.mouseX = p.x;
    input.mouseY = p.y;
    input.mouseSeen = true;
  });
  canvas.addEventListener('mousedown', (e) => {
    const p = toGame(e.clientX, e.clientY);
    input.mouseX = p.x;
    input.mouseY = p.y;
    input.mouseDown = true;
    input.shootPressed = true; // click shoots toward the cursor
    input.shootFromMouse = true;
    input.anyKey = true;
  });
  canvas.addEventListener('mouseup', () => {
    input.mouseDown = false;
  });
  return input;
}
