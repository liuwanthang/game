// Bàn phím, chuột, cảm ứng (joystick ảo ở nửa trái màn hình).

const JOY_R = 55;
let joyId = -1, joyX = 0, joyY = 0, mouseHeld = false;

function tapWorld(sx: number, sy: number) {
  const p = G.player;
  if (!p || p.dead) return;
  const w = screenToWorld(sx, sy);
  // ưu tiên quái
  let best: Mon = null, bd = 1e9;
  for (const m of G.mons) {
    if (m.state === 'dead') continue;
    const cy = m.y - m.size * (m.def.shape === 'flyer' ? 1.6 : 0.8);
    const d = dist(w.x, w.y, m.x, cy);
    if (d < m.size + 18 && d < bd) { bd = d; best = m; }
  }
  if (best && !G.map.def.safe) {
    G.input.targetId = best.id; G.input.moveTo = null;
    if (G.auto.on) { G.auto.targetId = best.id; G.auto.state = 'fight'; }
    return;
  }
  for (const n of G.map.npcs) {
    if (dist(w.x, w.y, n.x, n.y - 30) < 45) { G.input.moveTo = { x: n.x, y: n.y + 30 }; G.input.targetId = 0; return; }
  }
  G.input.targetId = 0;
  G.input.moveTo = { x: clamp(w.x, 30, G.map.w - 30), y: clamp(w.y, 40, G.map.h - 30) };
  G.fx.push({ kind: 'ring', x: G.input.moveTo.x, y: G.input.moveTo.y, t: 0, life: 0.35, color: '#ffffff', r: 14 });
  if (G.auto.on) { G.auto.anchorX = G.input.moveTo.x; G.auto.anchorY = G.input.moveTo.y; G.auto.state = 'find'; G.auto.targetId = 0; }
}

function initInput() {
  const canvas = document.getElementById('game');
  if (matchMedia('(pointer: coarse)').matches) document.body.classList.add('touch');

  canvas.addEventListener('pointerdown', (e) => {
    if (!G.running) return;
    e.preventDefault();
    if (e.pointerType === 'touch' && e.clientX < window.innerWidth * 0.45 && joyId < 0) {
      joyId = e.pointerId; joyX = e.clientX; joyY = e.clientY;
      const j = $('joy');
      j.style.left = joyX + 'px'; j.style.top = joyY + 'px';
      j.classList.remove('hidden');
      ($('knob') as HTMLElement).style.transform = 'translate(0px,0px)';
      G.input.joyActive = true; G.input.jx = 0; G.input.jy = 0;
      return;
    }
    if (e.pointerType === 'mouse') mouseHeld = true;
    tapWorld(e.clientX, e.clientY);
  });
  window.addEventListener('pointermove', (e) => {
    if (e.pointerId === joyId) {
      let dx = e.clientX - joyX, dy = e.clientY - joyY;
      const d = Math.hypot(dx, dy);
      if (d > JOY_R) { dx = dx / d * JOY_R; dy = dy / d * JOY_R; }
      ($('knob') as HTMLElement).style.transform = `translate(${dx}px,${dy}px)`;
      G.input.jx = dx / JOY_R; G.input.jy = dy / JOY_R;
      return;
    }
    if (mouseHeld && G.running && e.pointerType === 'mouse' && !G.input.targetId) {
      const w = screenToWorld(e.clientX, e.clientY);
      G.input.moveTo = { x: clamp(w.x, 30, G.map.w - 30), y: clamp(w.y, 40, G.map.h - 30) };
    }
  });
  const endJoy = (e: PointerEvent) => {
    if (e.pointerId === joyId) {
      joyId = -1; G.input.joyActive = false; G.input.jx = 0; G.input.jy = 0;
      $('joy').classList.add('hidden');
    }
    if (e.pointerType === 'mouse') mouseHeld = false;
  };
  window.addEventListener('pointerup', endJoy);
  window.addEventListener('pointercancel', endJoy);

  const atk = $('btn-atk');
  const atkOn = (e: Event) => { e.preventDefault(); G.input.atkHeld = true; atk.classList.add('pressed'); };
  const atkOff = () => { G.input.atkHeld = false; atk.classList.remove('pressed'); };
  atk.addEventListener('pointerdown', atkOn);
  atk.addEventListener('pointerup', atkOff);
  atk.addEventListener('pointerleave', atkOff);
  atk.addEventListener('pointercancel', atkOff);
  $('btn-hp').addEventListener('pointerdown', (e) => { e.preventDefault(); usePotion('hp'); });
  $('btn-mp').addEventListener('pointerdown', (e) => { e.preventDefault(); usePotion('mp'); });
  $('btn-auto').addEventListener('click', () => setAuto(!G.auto.on));
  $('btn-pick').addEventListener('click', () => pickNearby());

  window.addEventListener('keydown', (e) => {
    const tag = (e.target as HTMLElement).tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    if (!G.running) return;
    G.input.keys[e.code] = true;
    if (e.repeat) return;
    const p = G.player;
    switch (e.code) {
      case 'Space': case 'KeyJ': G.input.atkHeld = true; e.preventDefault(); break;
      case 'Digit1': case 'Digit2': case 'Digit3': case 'Digit4': {
        const id = CLASSES[p.cls].skills[Number(e.code.slice(5)) - 1];
        if (id) castSkill(id, monById(G.input.targetId));
        break;
      }
      case 'KeyQ': usePotion('hp'); break;
      case 'KeyE': usePotion('mp'); break;
      case 'KeyZ': setAuto(!G.auto.on); break;
      case 'KeyF': pickNearby(); break;
      case 'KeyI': openPanel('bag'); break;
      case 'KeyC': openPanel('char'); break;
      case 'KeyK': openPanel('skills'); break;
      case 'KeyO': openPanel('auto'); break;
      case 'KeyM': openPanel('maps'); break;
      case 'Escape': if (!$('modal').classList.contains('hidden')) hideModal(); else closePanel(); break;
    }
  });
  window.addEventListener('keyup', (e) => {
    G.input.keys[e.code] = false;
    if (e.code === 'Space' || e.code === 'KeyJ') G.input.atkHeld = false;
  });
  window.addEventListener('blur', () => { G.input.keys = {}; G.input.atkHeld = false; });

  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') saveNow(); });
  window.addEventListener('pagehide', () => saveNow());
  document.addEventListener('contextmenu', (e) => { if ((e.target as HTMLElement).id === 'game') e.preventDefault(); });
}
