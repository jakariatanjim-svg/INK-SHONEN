// Input for keyboard (PC) and on-screen buttons (touch devices).
// The touch layer is shown automatically when the device uses touch as its main input.

const KEY_MAP = {
  ArrowUp: 'throttle', KeyW: 'throttle',
  ArrowDown: 'brake', KeyS: 'brake',
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  Space: 'handbrake',
  KeyR: 'reset', KeyE: 'shiftUp', KeyQ: 'shiftDown', KeyC: 'toggleAuto',
};

// Actions that happen once per press (not while held).
const PULSE = new Set(['reset', 'shiftUp', 'shiftDown', 'toggleAuto']);

const coarsePointer = window.matchMedia('(pointer: coarse)');
const finePointer = window.matchMedia('(any-pointer: fine)');

export function isTouchDevice() {
  return coarsePointer.matches || (navigator.maxTouchPoints > 0 && !finePointer.matches);
}

export function createControls(root) {
  const held = { throttle: false, brake: false, left: false, right: false, handbrake: false };
  const pulses = { reset: false, shiftUp: false, shiftDown: false, toggleAuto: false };
  const controls = { throttle: 0, brake: 0, steer: 0, handbrake: false };
  const pulse = (action) => {
    pulses[action] = true;
  };

  // Keyboard
  const onKeyDown = (e) => {
    const action = KEY_MAP[e.code];
    if (!action) return;
    e.preventDefault();
    if (PULSE.has(action)) {
      if (!e.repeat) pulse(action);
      return;
    }
    held[action] = true;
  };
  const onKeyUp = (e) => {
    const action = KEY_MAP[e.code];
    if (!action || PULSE.has(action)) return;
    held[action] = false;
  };
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', () => {
    for (const k of Object.keys(held)) held[k] = false;
  });

  // Touch overlay
  const overlay = document.createElement('div');
  overlay.className = 'touch-controls';
  overlay.innerHTML = `
    <div class="pad pad-steer">
      <button type="button" data-action="left" aria-label="Steer left">◀</button>
      <button type="button" data-action="right" aria-label="Steer right">▶</button>
    </div>
    <div class="pad pad-pedals">
      <button type="button" data-action="brake" aria-label="Brake / reverse">BRAKE</button>
      <button type="button" data-action="throttle" aria-label="Accelerate">GAS</button>
    </div>
    <div class="pad pad-extra">
      <button type="button" data-action="handbrake" data-kind="hold" aria-label="Handbrake">HAND</button>
      <button type="button" data-action="shiftDown" data-kind="pulse" aria-label="Gear down">−</button>
      <button type="button" data-action="toggleAuto" data-kind="pulse" aria-label="Toggle automatic gears">AUTO</button>
      <button type="button" data-action="shiftUp" data-kind="pulse" aria-label="Gear up">+</button>
      <button type="button" data-action="reset" data-kind="pulse" aria-label="Reset car to road">RESET</button>
    </div>
  `;
  root.appendChild(overlay);

  const buttons = overlay.querySelectorAll('button');
  const press = (btn, down) => {
    const action = btn.dataset.action;
    if (btn.dataset.kind === 'pulse') {
      if (down) pulse(action);
      btn.classList.toggle('active', down);
      return;
    }
    held[action] = down;
    btn.classList.toggle('active', down);
  };
  for (const btn of buttons) {
    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      btn.setPointerCapture(e.pointerId);
      press(btn, true);
    });
    const release = (e) => {
      e.preventDefault();
      if (btn.dataset.kind === 'pulse') btn.classList.remove('active');
      else press(btn, false);
    };
    btn.addEventListener('pointerup', release);
    btn.addEventListener('pointercancel', release);
    btn.addEventListener('lostpointercapture', release);
    btn.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  const applyVisibility = () => {
    overlay.hidden = !isTouchDevice();
  };
  applyVisibility();
  coarsePointer.addEventListener('change', applyVisibility);
  finePointer.addEventListener('change', applyVisibility);

  // Turn held keys into the values the car uses. Pulses (reset, gear, auto) are returned once.
  const update = () => {
    controls.throttle = held.throttle ? 1 : 0;
    controls.brake = held.brake ? 1 : 0;
    controls.steer = (held.left ? -1 : 0) + (held.right ? 1 : 0);
    controls.handbrake = held.handbrake;
    controls.reset = pulses.reset;
    controls.shiftUp = pulses.shiftUp;
    controls.shiftDown = pulses.shiftDown;
    controls.toggleAuto = pulses.toggleAuto;
    for (const k of Object.keys(pulses)) pulses[k] = false;
    return controls;
  };

  return {
    update,
    dispose() {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      overlay.remove();
    },
  };
}
