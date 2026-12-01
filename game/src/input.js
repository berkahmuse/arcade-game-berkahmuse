// Keyboard + mouse input. The ship answers in the same frame: keys set a thrust
// direction, the mouse sets a steer target, Space or a click fires the pulse,
// and every press is edge-triggered so a held key never double-fires.
export function createInput(canvas) {
  const keys = new Set();
  const input = {
    up: false,
    down: false,
    left: false,
    right: false,
    mouseX: null,
    mouseY: null,
    mouseDown: false,
    pulsePressed: false,
    startPressed: false,
    restartPressed: false,
    anyKeyPressed: false,
  };

  function press(code) {
    if (code === 'Space' || code === 'Enter') {
      input.pulsePressed = true;
      input.startPressed = true;
    }
    if (code === 'KeyR') input.restartPressed = true;
    input.anyKeyPressed = true;
  }

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    keys.add(event.code);
    press(event.code);
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
  });
  window.addEventListener('keyup', (event) => {
    keys.delete(event.code);
  });
  window.addEventListener('blur', () => {
    keys.clear();
  });

  function updateMouse(event) {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = ((event.clientX - rect.left) / rect.width) * canvas.width;
    input.mouseY = ((event.clientY - rect.top) / rect.height) * canvas.height;
  }
  canvas.addEventListener('mousemove', updateMouse);
  canvas.addEventListener('mousedown', (event) => {
    updateMouse(event);
    input.mouseDown = true;
    input.pulsePressed = true;
    input.startPressed = true;
    input.anyKeyPressed = true;
  });
  window.addEventListener('mouseup', () => {
    input.mouseDown = false;
  });

  input.poll = function pollKeys() {
    input.up = keys.has('ArrowUp') || keys.has('KeyW');
    input.down = keys.has('ArrowDown') || keys.has('KeyS');
    input.left = keys.has('ArrowLeft') || keys.has('KeyA');
    input.right = keys.has('ArrowRight') || keys.has('KeyD');
  };

  // Edge-triggered presses are consumed by the loop once per frame.
  input.consumeEdges = function consumeEdges() {
    const edges = {
      pulse: input.pulsePressed,
      start: input.startPressed,
      restart: input.restartPressed,
      any: input.anyKeyPressed,
    };
    input.pulsePressed = false;
    input.startPressed = false;
    input.restartPressed = false;
    input.anyKeyPressed = false;
    return edges;
  };

  return input;
}
