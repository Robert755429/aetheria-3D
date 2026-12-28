Aetheria.setupControls = function (canvas, onJump, onDash) {
  const state = { keys: {}, joyVec: { x: 0, y: 0 }, camYaw: 0, camPitch: 0.38 };

  window.addEventListener('keydown', (e) => {
    state.keys[e.code] = true;
    if (e.code === 'Space') onJump();
    if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') onDash();
  });
  window.addEventListener('keyup', (e) => (state.keys[e.code] = false));

  const joyZone = document.getElementById('joystickZone');
  const joyStick = document.getElementById('joystickStick');
  let joyTouchId = null;

  function updateJoy(touch) {
    const r = joyZone.getBoundingClientRect();
    let dx = touch.clientX - (r.left + r.width / 2);
    let dy = touch.clientY - (r.top + r.height / 2);
    const maxR = 40, dist = Math.hypot(dx, dy);
    if (dist > maxR) { dx = (dx / dist) * maxR; dy = (dy / dist) * maxR; }
    joyStick.style.transform = `translate(${dx}px, ${dy}px)`;
    state.joyVec.x = dx / maxR; state.joyVec.y = dy / maxR;
  }

  joyZone.addEventListener('touchstart', (e) => { e.preventDefault(); joyTouchId = e.changedTouches[0].identifier; updateJoy(e.changedTouches[0]); }, { passive: false });
  joyZone.addEventListener('touchmove', (e) => { e.preventDefault(); for (const t of e.changedTouches) if (t.identifier === joyTouchId) updateJoy(t); }, { passive: false });
  const resetJoy = (e) => {
    for (const t of e.changedTouches) {
      if (t.identifier === joyTouchId) { joyTouchId = null; state.joyVec.x = state.joyVec.y = 0; joyStick.style.transform = 'translate(0px,0px)'; }
    }
  };
  joyZone.addEventListener('touchend', resetJoy);
  joyZone.addEventListener('touchcancel', resetJoy);

  let lookId = null, lastX = 0, lastY = 0, mouseDrag = false;
  canvas.addEventListener('touchstart', (e) => {
    for (const t of e.changedTouches) if (t.clientX > window.innerWidth * 0.38 && lookId === null) { lookId = t.identifier; lastX = t.clientX; lastY = t.clientY; }
  }, { passive: true });
  canvas.addEventListener('touchmove', (e) => {
    for (const t of e.changedTouches) if (t.identifier === lookId) {
      state.camYaw -= (t.clientX - lastX) * 0.0065;
      state.camPitch = Math.max(0.18, Math.min(1.05, state.camPitch + (t.clientY - lastY) * 0.0045));
      lastX = t.clientX; lastY = t.clientY;
    }
  }, { passive: true });
  canvas.addEventListener('touchend', (e) => { for (const t of e.changedTouches) if (t.identifier === lookId) lookId = null; });

  canvas.addEventListener('mousedown', (e) => { mouseDrag = true; lastX = e.clientX; lastY = e.clientY; });
  window.addEventListener('mousemove', (e) => {
    if (!mouseDrag) return;
    state.camYaw -= (e.clientX - lastX) * 0.005;
    state.camPitch = Math.max(0.18, Math.min(1.05, state.camPitch + (e.clientY - lastY) * 0.004));
    lastX = e.clientX; lastY = e.clientY;
  });
  window.addEventListener('mouseup', () => (mouseDrag = false));

  document.getElementById('jumpBtn').addEventListener('touchstart', (e) => { e.preventDefault(); onJump(); }, { passive: false });
  document.getElementById('jumpBtn').addEventListener('click', onJump);
  document.getElementById('dashBtn').addEventListener('touchstart', (e) => { e.preventDefault(); onDash(); }, { passive: false });
  document.getElementById('dashBtn').addEventListener('click', onDash);

  return state;
};
