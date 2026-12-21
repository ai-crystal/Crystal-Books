/**
 * 输入：桌面（指针锁定 + WASD）与移动端（左摇杆 + 右滑动视角 + 轻点交互）。
 * 对外只暴露 { move:{x,z}, run, jump, look:{dx,dy}, tap }，主循环每帧读一次。
 */
export function createInput({ canvas, app, onInteract, onToggleMap, onEscape }) {
  const isTouch = matchMedia('(pointer: coarse)').matches || /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

  const keys = new Set();
  const state = {
    move: { x: 0, z: 0 },
    run: false,
    jump: false,
    look: { dx: 0, dy: 0 },
    isTouch,
    locked: false,
  };

  // ---------- 桌面 ----------
  function onKeyDown(e) {
    if (e.repeat) return;
    const k = e.key.toLowerCase();
    if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'shift', ' '].includes(k)) {
      keys.add(k);
      if (k === ' ') e.preventDefault();
      if (k === ' ') state.jump = true;
    }
    if (k === 'e') onInteract && onInteract();
    if (k === 'm') onToggleMap && onToggleMap();
    if (k === 'escape') onEscape && onEscape();
  }
  function onKeyUp(e) {
    keys.delete(e.key.toLowerCase());
  }
  function applyKeys() {
    let x = 0;
    let z = 0;
    if (keys.has('w') || keys.has('arrowup')) z += 1;
    if (keys.has('s') || keys.has('arrowdown')) z -= 1;
    if (keys.has('a') || keys.has('arrowleft')) x -= 1;
    if (keys.has('d') || keys.has('arrowright')) x += 1;
    state.move.x = x;
    state.move.z = z;
    state.run = keys.has('shift');
  }

  function onMouseMove(e) {
    if (!state.locked) return;
    const s = 0.0022;
    state.look.dx += e.movementX * s;
    state.look.dy += e.movementY * s;
  }

  function requestLock() {
    if (isTouch) return;
    if (document.pointerLockElement === canvas) return;
    canvas.requestPointerLock && canvas.requestPointerLock();
  }

  function onLockChange() {
    state.locked = document.pointerLockElement === canvas;
    canvas.classList.toggle('is-locked', state.locked);
  }

  canvas.addEventListener('click', () => {
    if (isTouch) return;
    if (!state.locked) requestLock();
    else onInteract && onInteract();
  });
  document.addEventListener('pointerlockchange', onLockChange);
  document.addEventListener('mousemove', onMouseMove);
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);

  // ---------- 移动端 ----------
  const stick = document.createElement('div');
  stick.className = 'ex-stick';
  stick.innerHTML = '<i class="ex-stick-base"></i><i class="ex-stick-knob"></i>';
  app.appendChild(stick);

  const touchLook = { id: null, x: 0, y: 0 };
  const touchStick = { id: null, ox: 0, oy: 0 };
  let tapCandidate = null;

  function stickRect() {
    return stick.getBoundingClientRect();
  }

  function onTouchStart(e) {
    for (const t of e.changedTouches) {
      const r = stickRect();
      const inStick = t.clientX >= r.left - 40 && t.clientX <= r.right + 40
        && t.clientY >= r.top - 40 && t.clientY <= r.bottom + 40;
      if (inStick && touchStick.id === null) {
        touchStick.id = t.identifier;
        touchStick.ox = r.left + r.width / 2;
        touchStick.oy = r.top + r.height / 2;
        stick.classList.add('is-active');
      } else if (touchLook.id === null) {
        touchLook.id = t.identifier;
        touchLook.x = t.clientX;
        touchLook.y = t.clientY;
        tapCandidate = { x: t.clientX, y: t.clientY, t: performance.now(), moved: 0 };
      }
    }
  }

  function onTouchMove(e) {
    for (const t of e.changedTouches) {
      if (t.identifier === touchStick.id) {
        const dx = t.clientX - touchStick.ox;
        const dy = t.clientY - touchStick.oy;
        const max = 54;
        const len = Math.hypot(dx, dy) || 1;
        const k = Math.min(len, max) / max;
        const nx = (dx / len) * k;
        const ny = (dy / len) * k;
        state.move.x = nx;
        state.move.z = -ny;
        state.run = k > 0.86;
        stick.style.setProperty('--kx', (nx * max).toFixed(1) + 'px');
        stick.style.setProperty('--ky', (ny * max).toFixed(1) + 'px');
      } else if (t.identifier === touchLook.id) {
        const dx = t.clientX - touchLook.x;
        const dy = t.clientY - touchLook.y;
        touchLook.x = t.clientX;
        touchLook.y = t.clientY;
        const s = 0.0038;
        state.look.dx += dx * s;
        state.look.dy += dy * s;
        if (tapCandidate) tapCandidate.moved += Math.abs(dx) + Math.abs(dy);
      }
    }
  }

  function onTouchEnd(e) {
    for (const t of e.changedTouches) {
      if (t.identifier === touchStick.id) {
        touchStick.id = null;
        state.move.x = 0;
        state.move.z = 0;
        state.run = false;
        stick.classList.remove('is-active');
        stick.style.setProperty('--kx', '0px');
        stick.style.setProperty('--ky', '0px');
      } else if (t.identifier === touchLook.id) {
        touchLook.id = null;
        if (tapCandidate && tapCandidate.moved < 14 && performance.now() - tapCandidate.t < 320) {
          onInteract && onInteract();
        }
        tapCandidate = null;
      }
    }
  }

  if (isTouch) {
    document.body.classList.add('is-touch');
    canvas.addEventListener('touchstart', onTouchStart, { passive: true });
    canvas.addEventListener('touchmove', onTouchMove, { passive: true });
    canvas.addEventListener('touchend', onTouchEnd, { passive: true });
    canvas.addEventListener('touchcancel', onTouchEnd, { passive: true });
  }

  return {
    state,
    requestLock,
    update() {
      if (!isTouch) applyKeys();
      state.jump = false;
    },
    /** 主循环取完增量后清零，避免鼠标不动也持续转视角 */
    consumeLook() {
      const dx = state.look.dx;
      const dy = state.look.dy;
      state.look.dx = 0;
      state.look.dy = 0;
      return { dx, dy };
    },
    dispose() {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('pointerlockchange', onLockChange);
      stick.remove();
    },
  };
}
