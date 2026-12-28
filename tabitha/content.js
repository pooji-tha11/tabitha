(() => {
  if (globalThis.__tabitha) return;
  globalThis.__tabitha = true;

  const TICK = 20_000, W = 84, H = 115, MIN = 60_000, TOP = 34; // TOP: where it sits on its swing
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const SETTINGS = { corner: 'br', visible: true, sound: true, roam: true, videoMins: 20, curtainMins: 10, snoozeUntil: 0, quietUntil: 0 };
  let pet = null, settings = SETTINGS, cat = 'neutral', lastInput = Date.now(), seenEvent = Date.now();
  let host, root, box, rig, flip, svgSlot, bubble, bubbleTimer, brain, ticker, motion, drawn = '', pose = '';
  let x = null, y = 0, perch = '', busy = false, dragging = false, napping = false, greeted = false;
  let curtain = null, typedAt = 0, watched = 0, lastBeat = 0, snooze = 0, nextQuip = 0, token = 0;

  const alive = () => !!chrome.runtime?.id;
  const el = (tag, cls, ...kids) => { const n = document.createElement(tag); if (cls) n.className = cls; n.append(...kids); return n; };
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const pick = (list) => list[Math.floor(Math.random() * list.length)];
  const clamp = (n, lo, hi) => Math.min(Math.max(n, lo), Math.max(lo, hi));
  const floor = () => innerHeight - H - 2;
  // corner is two letters: t/b for top or bottom, then l/r
  const atLeft = () => settings.corner[1] === 'l', atTop = () => settings.corner[0] === 't';
  const homeX = () => (atLeft() ? 14 : document.documentElement.clientWidth - W - 14);
  const hushed = () => Date.now() < settings.quietUntil;

  const CSS = `
    :host { all: initial; }
    .pet { position: fixed; left: 0; top: 0; width: ${W}px; height: ${H}px; font: 700 13px/1.35 "Avenir Next", "Segoe UI", system-ui, sans-serif; color: #17131c; user-select: none; -webkit-user-select: none; }
    .rig { position: relative; width: 100%; height: 100%; transition: rotate .28s; }
    .rope, .plank { display: none; position: absolute; pointer-events: none; }
    .rope { left: calc(50% - 3px); bottom: 24px; width: 6px; height: 200vh; background: repeating-linear-gradient(160deg, #d9a35f 0 6px, #b97c3a 6px 9px); border: 2px solid #17131c; border-width: 0 2px; }
    .plank { left: 8px; right: 8px; top: 94px; height: 6px; background: #c98545; border: 3px solid #17131c; border-radius: 4px; }
    .plank::before, .plank::after { content: ''; position: absolute; bottom: 100%; width: 3px; height: 200vh; background: #17131c; } .plank::before { left: 2px; } .plank::after { right: 2px; }
    .on-rope .rope, .on-swing .plank { display: block; }
    .on-swing .rig { transform-origin: 50% -40px; animation: sway 3.6s ease-in-out infinite; } .on-rope .rig { transform-origin: 50% -300px; animation: sway 2.8s ease-in-out infinite; }
    @keyframes sway { 0%, 100% { transform: rotate(-1.6deg); } 50% { transform: rotate(1.6deg); } }
    .flip { all: unset; display: block; width: 100%; height: 100%; cursor: grab; pointer-events: auto; touch-action: none; transform-origin: 50% 100%; transition: transform .25s; }
    .flip:focus-visible { outline: 3px solid #3b6cf0; outline-offset: 4px; border-radius: 12px; }
    .held .flip { cursor: grabbing; }
    .flip svg { width: 100%; height: 100%; pointer-events: none; }
    .bubble { position: absolute; bottom: calc(100% + var(--lift, 4px)); left: 50%; width: max-content; max-width: 210px; box-sizing: border-box; padding: 8px 12px; background: #fff; border: 3px solid #17131c; border-radius: 15px;
      transform: translate(var(--shift, -50%), 6px); opacity: 0; visibility: hidden; transition: opacity .15s, transform .15s, visibility .15s; }
    .bubble.on { opacity: 1; visibility: visible; transform: translate(var(--shift, -50%), 0); pointer-events: auto; }
    .bubble::after { content: ''; position: absolute; top: 100%; left: var(--tail, calc(50% - 7px)); border: 7px solid transparent; border-top: 9px solid #17131c; border-bottom: 0; }
    .bubble.below { bottom: auto; top: calc(100% + 12px); } .bubble.below::after { top: auto; bottom: 100%; border-top: 0; border-bottom: 9px solid #17131c; }
    .acts { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 7px; }
    .acts button { all: unset; cursor: pointer; padding: 4px 10px; border: 2px solid #17131c; border-radius: 10px; background: #ffce32; font-size: 12px; }
    .acts button + button { background: #fff; }
    .acts button:hover { background: #ffe07a; } .acts button:focus-visible { outline: 3px solid #3b6cf0; outline-offset: 1px; }
    .heart { position: absolute; left: 34px; top: -6px; width: 18px; pointer-events: none; animation: heart .9s ease-out forwards; }
    @keyframes heart { from { transform: scale(.4); } 30% { transform: translateY(-8px) scale(1.15); opacity: 1; } to { transform: translateY(-34px); opacity: 0; } }
    .curtain { all: unset; position: fixed; inset: 0; width: 100vw; height: 100vh; overflow: hidden; overscroll-behavior: none; pointer-events: auto; color: #17131c; font: 600 16px/1.45 "Avenir Next", "Segoe UI", system-ui, sans-serif; user-select: none; -webkit-user-select: none; }
    .curtain::backdrop { background: none; } .curtain:not([open]) { display: none; }
    .drape { position: absolute; top: 0; bottom: 0; width: calc(50% + 6px); background: repeating-linear-gradient(90deg, #a81d16 0 10px, #d9332a 24px, #f04438 38px, #c5281f 54px, #a81d16 64px); transition: transform .55s ease-in; }
    .drape.l { left: 0; border-right: 4px solid #17131c; animation: drape-l .8s cubic-bezier(.3, 1.25, .5, 1); } .drape.r { right: 0; animation: drape-r .8s cubic-bezier(.3, 1.25, .5, 1); }
    .pelmet { position: absolute; left: 0; right: 0; top: 0; height: 46px; background: radial-gradient(circle at 32px 0, #d9332a 0 36px, #ffce32 36px 42px, #17131c 42px 45px, transparent 45px) 0 0 / 64px 46px repeat-x; transition: transform .4s; animation: pelmet .5s ease-out; }
    .stage { position: absolute; left: 0; right: 0; bottom: 0; height: 26px; background: repeating-linear-gradient(90deg, #c98545 0 86px, #17131c 86px 89px); border-top: 4px solid #17131c; transition: transform .4s; animation: stage .5s ease-out; }
    .card { position: absolute; left: 50%; top: max(58px, calc(44% - 150px)); width: min(340px, calc(100vw - 40px)); box-sizing: border-box; padding: 20px 22px 22px; text-align: center; background: #fff; border: 4px solid #17131c; border-radius: 20px; transform: translateX(-50%); transition: opacity .2s; animation: card .45s .55s cubic-bezier(.3, 1.6, .5, 1) backwards; }
    .card h2 { all: unset; display: block; font: 900 32px/1.15 "Avenir Next", "Segoe UI", system-ui, sans-serif; letter-spacing: -.5px; } .card p { margin: 6px 0 16px; }
    .card button { all: unset; box-sizing: border-box; display: block; width: 100%; margin-top: 9px; padding: 10px; font-weight: 800; border: 3px solid #17131c; border-radius: 12px; cursor: pointer; } .card .go { background: #ffce32; } .card .go:hover { background: #ffe07a; }
    .card button:focus-visible { outline: 3px solid #3b6cf0; outline-offset: 2px; } .card button:disabled { cursor: default; color: #5f5a68; border-color: #b9b5c0; }
    .up { pointer-events: none; } .up .drape.l { transform: translateX(-102%); } .up .drape.r { transform: translateX(102%); } .up .pelmet { transform: translateY(-110%); } .up .stage { transform: translateY(110%); } .up .card { opacity: 0; }
    @keyframes drape-l { from { transform: translateX(-102%); } } @keyframes drape-r { from { transform: translateX(102%); } } @keyframes pelmet { from { transform: translateY(-110%); } } @keyframes stage { from { transform: translateY(110%); } } @keyframes card { from { opacity: 0; transform: translateX(-50%) scale(.7); } }
    @media (prefers-reduced-motion: reduce) { *, *::before { animation: none !important; transition: none !important; } .heart { display: none; } }
    @media print { .pet, .curtain { display: none; } }` + Chars.CSS;

  /* ---------- body ---------- */
  function build() {
    host = el('div');
    // A manual popover can be raised into the top layer, which is the only way to appear over a fullscreen video.
    host.setAttribute('popover', 'manual');
    host.style.cssText = 'all:initial;position:fixed;inset:0 auto auto 0;width:0;height:0;margin:0;padding:0;border:0;overflow:visible;background:none;z-index:2147483647;pointer-events:none';
    root = host.attachShadow({ mode: 'closed' }); const sheet = new CSSStyleSheet();
    sheet.replaceSync(CSS); root.adoptedStyleSheets = [sheet];
    svgSlot = el('button', 'flip'); flip = svgSlot; flip.setAttribute('aria-label', 'Your pet. Press to interact.');
    bubble = el('div', 'bubble'); bubble.setAttribute('role', 'status');
    rig = el('div', 'rig', el('div', 'rope'), el('div', 'plank'), flip); box = el('div', 'pet', rig, bubble); root.append(box);
    document.documentElement.append(host);
    x = clamp(x ?? homeX(), 0, innerWidth - W); perch = atTop() ? 'swing' : ''; y = perch ? TOP : floor(); place(); handle();
  }
  const place = () => { box.style.transform = `translate(${x}px, ${y}px)`; };
  const raise = () => { try { if (host.matches(':popover-open')) host.hidePopover(); host.showPopover(); } catch { /* older browser: stays under fullscreen */ } };
  const lower = () => { try { host.hidePopover(); } catch { /* not open */ } };
  function dress() { box.className = `pet ${perch === 'swing' ? 'swing' : ''} ${perch === 'swing' && pose === 'sit' ? '' : pose} ${perch && `on-${perch}`}`; }
  const setPose = (p) => { pose = p; dress(); };
  const setPerch = (p) => { perch = p; rig.style.rotate = ''; dress(); };
  function face(dir, size = 1) { flip.style.transform = `scale(${dir * size}, ${size})`; box.style.setProperty('--lift', `${4 + (size - 1) * H}px`); }

  function mood() {
    if (pet.fainted) return 'faint';
    if (napping) return 'sleep';
    if (cat === 'bad' && pet.streak > MIN) return pet.health > 50 ? 'sweat' : 'dizzy';
    if (pet.health < 30) return 'dizzy';
    return cat === 'good' ? 'focus' : 'happy';
  }
  function paint() {
    const m = mood(), key = JSON.stringify([pet.look, m]);
    if (key !== drawn) { drawn = key; svgSlot.replaceChildren(Chars.draw(pet.look, { mood: m })); }
  }

  /* ---------- movement: the compositor does the work, no frame loop ---------- */
  function stopMotion() {
    if (!motion) return;
    const m = new DOMMatrix(getComputedStyle(box).transform); x = m.e; y = m.f;
    motion.cancel(); motion = null; place();
  }
  async function animate(frames, opts) {
    stopMotion();
    const a = motion = box.animate(frames, { fill: 'forwards', ...opts });
    try { await a.finished; } catch { return false; }
    return motion === a;
  }
  /** Move in a straight line at `speed` px per ms, then settle there. */
  async function glide(toX, toY, speed, easing = 'linear') {
    const dist = Math.hypot(toX - x, toY - y);
    if (dist < 2 || calm.matches) { x = toX; y = toY; place(); return true; }
    const ok = await animate([{ transform: `translate(${x}px, ${y}px)` }, { transform: `translate(${toX}px, ${toY}px)` }], { duration: dist / speed, easing });
    if (!ok) return false;
    x = toX; y = toY; place(); motion.cancel(); motion = null; return true;
  }
  /** Up a rope that hangs from the top of the window, from wherever it stands. */
  async function climb(toY) {
    setPerch('rope'); face(1); setPose('climb');
    if (!(await glide(x, toY, 0.075, 'ease-in-out'))) return false;
    setPose('dangle'); return true;
  }
  /** Straight up the side of the window, feet on the edge. */
  async function wallWalk(left, toY) {
    if (!(await walk(left ? 4 : innerWidth - W - 4))) return false;
    const mid = (H - W) / 2; // the box is taller than wide, so turning it sideways shifts its feet
    setPose(''); rig.style.transformOrigin = '50% 50%'; rig.style.rotate = left ? '90deg' : '-90deg';
    if (!(await glide(left ? mid : innerWidth - W - mid, floor() - mid, 0.12))) return false;
    face(left ? -1 : 1); setPose('walk');
    const ok = await glide(x, toY, 0.085);
    rig.style.transformOrigin = ''; rig.style.rotate = ''; return ok;
  }
  async function goTop(toX) {
    toX = clamp(toX, 6, innerWidth - W - 6);
    if (perch === 'swing' && Math.abs(toX - x) < 8) return true;
    if (!calm.matches) {
      const left = toX < innerWidth / 2, side = Math.min(toX, innerWidth - W - toX);
      if (perch === 'swing' && !(await comeDown())) return false;
      if (side < 260) { if (!(await wallWalk(left, TOP + 40))) return false; }
      else { if (!(await walk(toX))) return false; if (!(await climb(TOP))) return false; }
      if (Math.abs(toX - x) > 8 && !(await hop(toX, TOP))) return false;
    }
    x = toX; y = TOP; place(); setPerch('swing'); setPose('sit'); face(left01(toX)); return true;
  }
  const left01 = (px) => (px < innerWidth / 2 ? 1 : -1); // face the middle of the page
  /** Back to the floor under an umbrella. */
  async function comeDown() {
    setPerch('');
    const f = floor(); if (f - y < 3) { y = f; place(); return true; }
    if (calm.matches) { y = f; place(); return true; }
    if (f - y < 120) return drop();
    setPose('float'); const sway = x > innerWidth / 2 ? -34 : 34, x0 = x, y0 = y, t = (dx, k) => `translate(${x0 + dx}px, ${y0 + (f - y0) * k}px)`;
    const ok = await animate([{ transform: t(0, 0), easing: 'ease-in-out' }, { transform: t(sway, 0.33), easing: 'ease-in-out' }, { transform: t(0, 0.66), easing: 'ease-in-out' }, { transform: t(sway, 1) }], { duration: (f - y0) / 0.13 });
    if (!ok) return false;
    x = x0 + sway; y = f; place(); motion.cancel(); motion = null; setPose(''); return true;
  }
  async function walk(toX, run = false) {
    if ((perch || y < floor() - 3) && !(await comeDown())) return false;
    toX = clamp(toX, 4, innerWidth - W - 4);
    const dist = Math.abs(toX - x); if (dist < 6) return true;
    if (calm.matches) { x = toX; place(); return true; }
    face(toX > x ? 1 : -1); setPose(run ? 'run' : 'walk');
    const ok = await animate([{ transform: `translate(${x}px, ${y}px)` }, { transform: `translate(${toX}px, ${y}px)` }], { duration: dist / (run ? 0.26 : 0.075), easing: 'linear' });
    if (!ok) return false;
    x = toX; place(); motion.cancel(); motion = null; setPose(''); return true;
  }
  async function hop(toX, toY) {
    if (calm.matches) { x = toX; y = toY; place(); return true; }
    if (Math.abs(toX - x) > 4) face(toX > x ? 1 : -1);
    setPerch(''); setPose('jump');
    const top = Math.min(y, toY) - 46, t = (px, py) => `translate(${px}px, ${py}px)`;
    const ok = await animate([{ transform: t(x, y), easing: 'cubic-bezier(.2,.7,.5,1)' }, { transform: t((x + toX) / 2, top), easing: 'cubic-bezier(.5,0,.8,.4)' }, { transform: t(toX, toY) }], { duration: 420 + Math.abs(toY - y) * 0.7 });
    if (!ok) return false;
    x = toX; y = toY; place(); motion.cancel(); motion = null; setPose(''); return true;
  }
  async function drop() {
    setPerch('');
    const f = floor(), h = f - y; if (h < 3) { y = f; place(); return true; }
    if (calm.matches) { y = f; place(); return true; }
    const t = (py) => `translate(${x}px, ${py}px)`;
    const ok = await animate([{ transform: t(y), easing: 'cubic-bezier(.5,0,.9,.5)' }, { transform: t(f), offset: 0.55, easing: 'cubic-bezier(.1,.6,.5,1)' }, { transform: t(f - Math.min(40, h * 0.18)), offset: 0.76, easing: 'cubic-bezier(.5,0,.9,.5)' }, { transform: t(f) }], { duration: 380 + h * 0.75 });
    if (!ok) return false;
    y = f; place(); motion.cancel(); motion = null; return true;
  }

  /* ---------- talking ---------- */
  function say(text, { ms = 4200, acts = [] } = {}) {
    if (!box) return;
    bubble.replaceChildren(text);
    if (acts.length) bubble.append(el('div', 'acts', ...acts.map(([label, fn]) => { const b = el('button', '', label); b.onclick = (e) => { e.stopPropagation(); hush(); fn(); }; return b; })));
    // Keep the bubble on screen near the edges.
    const cx = x + W / 2, side = cx < 115 ? 'l' : cx > innerWidth - 115 ? 'r' : 'c';
    bubble.style.setProperty('--shift', { l: `-${Math.min(cx - 6, 36)}px`, r: `calc(-100% + ${Math.min(innerWidth - cx - 6, 36)}px)`, c: '-50%' }[side]);
    bubble.style.setProperty('--tail', { l: '22px', r: 'calc(100% - 36px)', c: 'calc(50% - 7px)' }[side]);
    bubble.classList.toggle('below', y < 190);
    bubble.classList.add('on');
    clearTimeout(bubbleTimer); bubbleTimer = setTimeout(hush, ms);
  }
  const hush = () => { clearTimeout(bubbleTimer); bubble?.classList.remove('on'); };
  function chirp(notes) {
    if (!settings.sound || hushed() || !navigator.userActivation?.hasBeenActive) return;
    const ac = new AudioContext();
    notes.forEach((f, i) => {
      const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + i * 0.08;
      o.type = 'square'; o.frequency.value = f; g.gain.setValueAtTime(0.035, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
      o.connect(g).connect(ac.destination); o.start(t); o.stop(t + 0.1);
    });
    setTimeout(() => ac.close(), notes.length * 80 + 200);
  }
  function love() {
    const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    s.setAttribute('viewBox', '0 0 20 18'); s.setAttribute('class', 'heart');
    p.setAttribute('d', 'M10 16C-4 7 3-1 10 5C17-1 24 7 10 16Z'); p.setAttribute('fill', '#f04438'); p.setAttribute('stroke', '#17131c'); p.setAttribute('stroke-width', '2');
    s.append(p); box.append(s); setTimeout(() => s.remove(), 950);
  }

  /* ---------- being touched ---------- */
  function handle() {
    let sx, sy, ox, oy, moved;
    flip.addEventListener('pointerdown', (e) => {
      if (e.button || curtain) return;
      e.preventDefault(); flip.setPointerCapture(e.pointerId); token++; busy = false; stopMotion();
      dragging = true; moved = false; [sx, sy, ox, oy] = [e.clientX, e.clientY, x, y];
    });
    flip.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const dx = e.clientX - sx, dy = e.clientY - sy;
      if (!moved && Math.hypot(dx, dy) < 6) return;
      if (!moved) { moved = true; napping = false; paint(); face(1); setPerch(''); setPose(pet.fainted ? 'lie' : 'held'); if (!pet.fainted) say(pick(Quips.held), { ms: 1800 }); }
      x = clamp(ox + dx, 0, innerWidth - W); y = clamp(oy + dy, 0, floor()); place();
    });
    const up = async () => {
      if (!dragging) return;
      dragging = false;
      if (!moved) return tapped();
      const mine = ++token, high = y < innerHeight * 0.28 && !pet.fainted;
      busy = true;
      if (high) { y = TOP; place(); setPerch('swing'); face(left01(x)); } // let go near the top and it hangs a swing there
      else if (!(await drop()) || mine !== token) return;
      // Wherever you put it down decides which corner it calls home.
      const corner = (high ? 't' : 'b') + (x + W / 2 < innerWidth / 2 ? 'l' : 'r');
      if (corner !== settings.corner) saveSettings({ corner });
      if (!pet.fainted) { setPose('sit'); say(pick(high ? Quips.top : Quips.landed), { ms: 1600 }); chirp([300, 200]); }
      busy = false; think(9000);
    };
    flip.addEventListener('pointerup', up); flip.addEventListener('pointercancel', up);
    flip.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tapped(); } });
  }
  const saveSettings = async (patch) => { const { settings: s } = await chrome.storage.local.get({ settings: SETTINGS }); settings = { ...SETTINGS, ...s, ...patch }; await chrome.storage.local.set({ settings }); };
  function tapped() {
    if (!alive()) return stop();
    if (curtain) return;
    const snack = Object.keys(pet.snacks || {}).find((id) => pet.snacks[id] > 0), woke = napping;
    napping = false; paint();
    if (pet.fainted) setPose('lie'); else { love(); chirp([660, 880, 1175]); setPose(cat === 'good' ? 'read' : 'wave'); }
    const acts = [];
    if (snack) acts.push([`Feed ${Chars.SNACKS[snack].label.toLowerCase()}`, async () => { const r = await chrome.runtime.sendMessage({ type: 'feed', id: snack }); if (r?.ok) { love(); say(pick(Quips.fed), { ms: 2500 }); chirp([523, 659, 784]); } }]);
    acts.push(hushed() ? ['You can talk', () => { saveSettings({ quietUntil: 0 }); say('Finally.', { ms: 2000 }); }] : ['Shh, 30 min', () => { saveSettings({ quietUntil: Date.now() + 30 * MIN }); setPose('sit'); }]);
    say(pick(pet.fainted ? Quips.faint : woke ? Quips.wake : cat === 'good' ? Quips.studyPat : Quips.pat), { ms: 6000, acts });
    think(7000);
  }

  /* ---------- brain ---------- */
  function think(ms) { clearTimeout(brain); if (box && !document.hidden) brain = setTimeout(decide, ms); }
  /** Run one little scene. Anything newer (a drag, another scene) cancels it. */
  async function scene(fn, next) {
    const mine = ++token; busy = true; napping = false; paint();
    const on = () => mine === token && !!box && !document.hidden;
    try { await fn(on); } finally { if (mine === token) { busy = false; think(next); } }
  }
  async function goHome(on) {
    face(1);
    if (atTop()) return (await goTop(homeX())) && on();
    if (!(await walk(homeX()))) return false;
    face(atLeft() ? 1 : -1); return on();
  }

  function decide() {
    if (!alive()) return stop();
    if (!box || document.hidden) return;
    if (busy || dragging) return think(3000);
    paint();
    if (curtain) return onStage();
    const nag = cat === 'bad' && pet.streak > MIN && Date.now() > Math.max(snooze, settings.snoozeUntil);
    if (pet.fainted && !nag) return scene(async () => { await drop(); setPose('lie'); }, 30_000);
    if (y < floor() - 3 && perch !== 'swing') return scene(async (on) => { if (await goHome(on)) setPose(cat === 'good' ? 'read' : 'sit'); }, 6000); // left hanging mid-air
    if (cat === 'good') {
      // Studying: sit in the corner with a book and leave you alone.
      return scene(async (on) => { if (pose !== 'read' && !(await goHome(on))) return; setPose('read'); if (!greeted) { greeted = true; if (!hushed()) say(pick(Quips.study), { ms: 3500 }); } }, MIN);
    }
    if (nag) return heckle();
    if (Date.now() - lastInput > 90_000) return scene(async (on) => { if (perch !== 'swing' && !(await goHome(on))) return; napping = true; paint(); setPose('nap'); }, 45_000);
    const roll = Math.random();
    const anyX = Math.random() * (innerWidth - W), later = 14_000 + Math.random() * 12_000, roomy = innerHeight > 420;
    if (settings.roam && perch === 'swing' && roll < 0.35) return scene(async (on) => { if (await comeDown() && on()) setPose('sit'); }, later);
    if (settings.roam && perch !== 'swing') {
      if (roll < 0.28) return scene(async (on) => { if (await walk(anyX) && on()) setPose('sit'); }, later);
      if (roomy && roll < 0.5) return scene(async (on) => { if (await goTop(anyX) && on() && !hushed() && Date.now() > nextQuip) { nextQuip = Date.now() + 4 * MIN; say(pick(Quips.top)); } }, later * 1.6);
      if (roomy && roll < 0.62) return scene(async (on) => { // hang about halfway up a rope for a bit
        if (!(await walk(anyX)) || !on() || !(await climb(innerHeight * (0.3 + Math.random() * 0.25))) || !on()) return;
        await wait(6000); if (on() && await comeDown() && on()) setPose('sit');
      }, later);
    }
    if (roll < 0.75) { setPose('wave'); if (!hushed() && Date.now() > nextQuip) { nextQuip = Date.now() + 4 * MIN; say(pick(Quips.neutral)); } return think(3500); }
    setPose(roll < 0.92 || perch ? 'sit' : ''); think(15_000 + Math.random() * 12_000);
  }

  /** Doomscrolling: politely curious, then pacing, then right in your face. */
  function heckle() {
    const mins = pet.fainted ? 99 : pet.streak / MIN, quiet = hushed(); // worn out: one last effort, straight to the middle
    if (mins < 4 || (!settings.roam && mins < 8)) return scene(async (on) => {
      if (settings.roam && !(await walk(Math.random() * (innerWidth - W)))) return;
      if (on()) { setPose('wave'); if (!quiet) say(pick(Quips.scroll1)); await wait(3000); if (on()) setPose('sit'); }
    }, 25_000);
    if (mins < 8) return scene(async (on) => {
      for (const to of [innerWidth * 0.2, innerWidth * 0.75, innerWidth * 0.45]) if (!on() || !(await walk(to, true))) return;
      if (!on()) return; setPose('knock'); if (!quiet) { say(pick(Quips.scroll2), { ms: 5000 }); chirp([330, 330]); } await wait(3000); if (on()) setPose('sit');
    }, 30_000);
    return scene(async (on) => {
      if (!(await walk(innerWidth / 2 - W / 2, true)) || !on()) return;
      if (!(await hop(innerWidth / 2 - W / 2, innerHeight / 2 - H / 2 + 60)) || !on()) return;
      face(1, 1.8); setPose('knock'); chirp([392, 330, 262]);
      if (!quiet) say(pick(pet.fainted ? Quips.lastWords : Quips.scroll3), { ms: 12_000, acts: [['Close this tab', () => chrome.runtime.sendMessage({ type: 'closeTab' })], ['5 more minutes', () => { saveSettings({ snoozeUntil: Date.now() + 5 * MIN }); token++; busy = false; scene(goHome, 20_000); }]] });
      await wait(quiet ? 4000 : 12_000); if (on()) { hush(); await goHome(on); if (on()) setPose(pet.fainted ? 'lie' : 'sit'); }
    }, 40_000);
  }

  /* ---------- the curtain ---------- */
  const scrolling = () => cat === 'bad' && settings.curtainMins > 0 && Date.now() > settings.snoozeUntil && !hushed();
  /** Close it when time is up (never while you are typing), and open it again once there is no reason for it. */
  function checkCurtain() {
    if (!box || !pet || document.hidden) return;
    if (curtain) { if (!scrolling() || pet.streak <= MIN) openCurtain(); }
    else if (scrolling() && pet.streak >= settings.curtainMins * MIN && !dragging && Date.now() - typedAt > 15_000) closeCurtain();
  }
  function onStage() {
    stopMotion(); setPerch(''); x = innerWidth / 2 - W / 2; y = floor(); place();
    face(1, innerHeight > 560 ? 1.6 : 1); setPose(pet.fainted ? 'lie' : 'wave');
  }
  // Keys and media the page would still react to. Attached only while the curtain is closed.
  const blockKeys = (e) => { if (e.target !== host && !e.metaKey && !e.ctrlKey && !e.altKey) { e.preventDefault(); e.stopImmediatePropagation(); } };
  const blockPlay = (e) => { if (e.target instanceof HTMLMediaElement) e.target.pause(); };
  function closeCurtain() {
    token++; busy = napping = false; clearTimeout(brain); hush(); lower();
    const title = el('h2', '', 'Show’s over.'), go = el('button', 'go', 'Close this tab'), more = el('button', '', '5 more minutes in 10');
    title.id = 'title'; more.disabled = true;
    const dlg = el('dialog', 'curtain', el('div', 'drape l'), el('div', 'drape r'), el('div', 'pelmet'), el('div', 'stage'), el('div', 'card', title, el('p', '', `That was ${Math.round(pet.streak / MIN)} minutes of scrolling. ${pick(Quips.curtain)}`), go, more));
    dlg.tabIndex = -1; dlg.setAttribute('aria-labelledby', 'title'); // focus starts on the curtain, so a stray space bar presses nothing
    const media = [...document.querySelectorAll('video, audio')].filter((m) => !m.paused); media.forEach((m) => m.pause());
    let left = 10;
    const timer = setInterval(() => { // only counts while you are looking at it
      if (!alive()) return stop();
      if (document.hidden || left <= 0) return;
      left--; more.disabled = left > 0; more.textContent = left ? `5 more minutes in ${left}` : '5 more minutes';
    }, 1000);
    curtain = { dlg, timer, media };
    go.onclick = () => chrome.runtime.sendMessage({ type: 'closeTab' });
    more.onclick = () => { saveSettings({ snoozeUntil: Date.now() + 5 * MIN }); openCurtain(); media.forEach((m) => m.play().catch(() => {})); };
    for (const t of ['wheel', 'touchmove']) dlg.addEventListener(t, (e) => e.preventDefault(), { passive: false });
    dlg.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key !== 'Tab' && !((e.key === 'Enter' || e.key === ' ') && e.target.localName === 'button') && !e.metaKey && !e.ctrlKey && !e.altKey) e.preventDefault(); });
    dlg.addEventListener('cancel', (e) => e.preventDefault());
    dlg.addEventListener('close', () => { if (curtain?.dlg === dlg) { dlg.showModal(); dlg.focus(); } }); // a second Escape closes any dialog
    addEventListener('keydown', blockKeys, true); document.addEventListener('play', blockPlay, true);
    root.append(dlg); dlg.append(box); dlg.showModal(); dlg.focus(); // a modal dialog covers fullscreen video too
    paint(); onStage(); chirp([523, 440, 349, 262]);
  }
  function dropCurtain() {
    if (!curtain) return null;
    const { dlg, timer } = curtain; curtain = null; clearInterval(timer);
    removeEventListener('keydown', blockKeys, true); document.removeEventListener('play', blockPlay, true);
    return dlg;
  }
  async function openCurtain() {
    const dlg = dropCurtain(); if (!dlg) return;
    dlg.classList.add('up'); await wait(calm.matches ? 0 : 560);
    if (box && dlg.contains(box)) { root.append(box); place(); }
    dlg.close(); dlg.remove();
    if (box && !curtain) scene(async (on) => { face(1); if (pet.fainted) return; await goHome(on); if (on()) setPose(cat === 'good' ? 'read' : 'sit'); }, 15_000);
  }

  /* ---------- long videos ---------- */
  function mainVideo() {
    let best = null, area = 60_000; // ignore thumbnails and little previews
    for (const v of document.querySelectorAll('video')) {
      if (v.paused || v.ended) continue;
      const r = v.getBoundingClientRect(), a = r.width * r.height;
      if (a > area && r.bottom > 0 && r.top < innerHeight) { best = v; area = a; }
    }
    return best;
  }
  function interruptVideo(v) {
    const mins = Math.max(1, Math.round(watched / MIN)); snooze = Date.now() + 5 * MIN;
    return scene(async (on) => {
      if (document.fullscreenElement) raise();
      const r = v.getBoundingClientRect(), tx = clamp(r.left + r.width / 2 - W / 2, 4, innerWidth - W - 4), ty = clamp(r.bottom - H - 34, 80, floor());
      if (settings.roam) {
        if (!(await walk(tx, true)) || !on()) return;
        if (!(await hop(tx, ty)) || !on()) return;
        face(1, Math.min(1.7, Math.max(1.2, r.height / 320)));
      }
      setPose('knock'); chirp([523, 523]);
      if (hushed()) { await wait(5000); if (on()) await goHome(on); lower(); return; }
      let answered = false;
      const done = (fn) => () => { answered = true; token++; busy = false; fn(); };
      say(pick(Quips.video).replace('{m}', mins), { ms: 15_000, acts: [
        ['Pause it', done(() => { v.pause(); watched = 0; scene(async (go) => { love(); chirp([523, 659, 784, 1047]); say(pick(Quips.paused), { ms: 3500 }); await hop(x, y); await wait(1200); if (go()) await goHome(go); if (go()) setPose('sit'); lower(); }, 15_000); })],
        ['10 more minutes', done(() => { snooze = Date.now() + 10 * MIN; scene(async (go) => { await goHome(go); lower(); if (go()) setPose('sit'); }, 15_000); })],
      ] });
      await wait(15_000);
      if (answered || !on()) return;
      // Ignored: make itself comfortable on the video for a bit.
      face(1, 1); napping = true; paint(); setPose('nap'); say(pick(Quips.videoIgnored), { ms: 4000 });
      await wait(20_000); napping = false; if (on()) { paint(); await goHome(on); if (on()) setPose('sit'); lower(); }
    }, 10_000);
  }

  /* ---------- heartbeat ---------- */
  async function beat() {
    if (!alive()) return stop();
    if (document.hidden || !document.hasFocus()) { lastBeat = 0; return; }
    const now = Date.now(), dt = lastBeat ? Math.min(now - lastBeat, TICK + 2000) : 0, video = mainVideo(); lastBeat = now;
    if (cat === 'good') watched = 0; // lectures are allowed to be long
    else if (video) watched += dt; else watched = Math.max(0, watched - dt); // short pauses do not reset the count, real breaks do
    try {
      const r = await chrome.runtime.sendMessage({ type: 'tick', host: location.hostname, path: location.pathname, active: !!video || now - lastInput < 3 * MIN, paused: !!curtain });
      if (r?.cat && r.cat !== cat) { cat = r.cat; if (box && !dragging) { paint(); if (!busy) think(600); } }
      checkCurtain();
    } catch { /* worker restarting; the next beat will land */ }
    if (box && !curtain && video && cat !== 'good' && !busy && !dragging && !pet.fainted && settings.videoMins > 0 && watched >= settings.videoMins * MIN && Date.now() > snooze) interruptVideo(video);
  }
  function render() {
    if (!pet?.look || !settings.visible) return remove();
    const fresh = !box; if (fresh) build();
    paint();
    if (fresh) { setPose(cat === 'good' ? 'read' : 'sit'); face(atLeft() ? 1 : -1); think(4000); }
    if (pet.fainted && pose !== 'lie' && !dragging && !busy) think(0);
    checkCurtain();
    if (!pet.fainted && pose === 'lie' && !dragging) { setPose('sit'); think(3000); }
    const e = pet.event;
    if (e && e.at > seenEvent) {
      seenEvent = e.at; if (hushed() || (bubble.classList.contains('on') && bubble.querySelector('.acts'))) return; // never cover a question
      const hat = e.unlock && Chars.PARTS.hat[e.unlock];
      say({ level: hat ? `Level ${e.level}! I can wear a ${hat.label.toLowerCase()} now.` : `Level ${e.level}!`, snack: `We earned a ${Chars.SNACKS[e.id]?.label.toLowerCase()}!`, relief: 'Phew. Thank you.', revive: 'I live again!' }[e.type], { ms: 4500 });
    }
  }
  function remove() { dropCurtain(); clearTimeout(brain); clearTimeout(bubbleTimer); token++; busy = dragging = false; motion?.cancel(); motion = null; host?.remove(); host = box = null; drawn = pose = perch = ''; }
  function start() { if (document.hidden) return; if (!ticker) { ticker = setInterval(beat, TICK); beat(); } render(); if (box) { if (!busy) settle(); think(3000); } }
  /** After an interruption: back onto the swing or the floor, never stuck between. */
  function settle() { stopMotion(); if (perch !== 'swing') setPerch(''); else rig.style.rotate = ''; rig.style.transformOrigin = ''; y = perch ? TOP : floor(); x = clamp(x, 0, innerWidth - W); place(); }
  function pause() { clearInterval(ticker); ticker = null; lastBeat = 0; clearTimeout(brain); token++; busy = false; if (box) { settle(); hush(); if (!pet.fainted) setPose('sit'); face(1); } }
  function stop() { clearInterval(ticker); ticker = null; remove(); }

  /* ---------- listeners ---------- */
  let lookAt = 0;
  const poke = () => { lastInput = Date.now(); };
  for (const t of ['pointerdown', 'keydown', 'wheel', 'scroll']) addEventListener(t, poke, { passive: true, capture: true });
  addEventListener('keydown', (e) => { const t = e.composedPath()[0]; if (t?.isContentEditable || /^(input|textarea)$/i.test(t?.localName)) typedAt = Date.now(); }, { passive: true, capture: true });
  addEventListener('pointermove', (e) => {
    const now = Date.now(); lastInput = now;
    if (!box || now - lookAt < 120 || napping || dragging) return; // eyes follow the pointer, at most 8 times a second
    lookAt = now;
    const dx = e.clientX - (x + W / 2), dy = e.clientY - (y + 50), d = Math.hypot(dx, dy) || 1, sign = flip.style.transform.startsWith('scale(-') ? -1 : 1;
    box.style.setProperty('--lx', `${((dx / d) * 2.6 * sign).toFixed(1)}px`); box.style.setProperty('--ly', `${((dy / d) * 2.2).toFixed(1)}px`);
  }, { passive: true, capture: true });
  addEventListener('resize', () => { if (box && !dragging) { token++; busy = false; settle(); face(1); setPose(pet.fainted ? 'lie' : cat === 'good' ? 'read' : 'sit'); think(2500); } }, { passive: true });
  document.addEventListener('visibilitychange', () => (document.hidden ? pause() : start()));
  addEventListener('focus', beat);
  globalThis.navigation?.addEventListener('currententrychange', () => { greeted = false; beat(); });

  chrome.storage.onChanged.addListener((c, area) => {
    if (area !== 'local' || !(c.pet || c.settings)) return;
    if (c.pet) pet = c.pet.newValue;
    if (c.settings) { const old = settings.corner; settings = { ...SETTINGS, ...c.settings.newValue }; if (box && old !== settings.corner && !busy && !dragging) scene(async (on) => { await goHome(on); if (on()) setPose(cat === 'good' ? 'read' : 'sit'); }, 8000); }
    if (!document.hidden) render();
  });
  chrome.storage.local.get({ pet: null, settings: SETTINGS }).then((s) => { pet = s.pet; settings = { ...SETTINGS, ...s.settings }; start(); });
})();
