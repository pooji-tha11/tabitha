const $ = (id) => document.getElementById(id);
const { PARTS, COLORS, SNACKS } = Chars;
const send = (type, data = {}) => chrome.runtime.sendMessage({ type, ...data });
const DEFAULTS = { corner: 'br', visible: true, sound: true, shell: 'yellow', roam: true, videoMins: 20, curtainMins: 10, snoozeUntil: 0, quietUntil: 0 };
const TABS = { kind: ['Who', 'skin'], hair: ['Hair', 'hairC'], eyes: ['Eyes'], mouth: ['Mouth'], face: ['Face'], hat: ['Hat'], top: ['Outfit', 'topC'], item: ['Holding'] };
let pet, settings, look = Chars.random(1), part = 'kind', audio, armed = false, drawn = '', drawnMaker = '';

const sheet = new CSSStyleSheet(); sheet.replaceSync(Chars.CSS); document.adoptedStyleSheets = [sheet];

function beep(notes) {
  if (!settings.sound) return;
  audio ??= new AudioContext();
  notes.forEach((f, i) => {
    const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + i * 0.09;
    o.type = 'square'; o.frequency.value = f; g.gain.setValueAtTime(0.04, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.1);
    o.connect(g).connect(audio.destination); o.start(t); o.stop(t + 0.11);
  });
}
const mood = () => pet.fainted ? 'faint' : pet.cat === 'bad' && pet.streak > 60_000 ? (pet.health > 50 ? 'sweat' : 'dizzy') : pet.health < 30 ? 'dizzy' : pet.cat === 'good' ? 'focus' : 'happy';
const mins = (ms) => `${Math.floor(ms / 60_000)}m`;
const TEXT = { happy: 'Hanging out', focus: 'Studying', sweat: 'Sweating', dizzy: 'Dizzy', faint: 'Fainted! Feed it or go study' };
const level = () => pet?.level ?? 1;

function item(art, label, onclick, { pressed, disabled, aria } = {}) {
  const b = document.createElement('button'); b.type = 'button'; b.className = 'item'; b.append(art, label); b.onclick = onclick; b.disabled = !!disabled;
  if (pressed !== undefined) b.setAttribute('aria-pressed', pressed);
  if (aria) b.setAttribute('aria-label', aria);
  return b;
}
function change(patch) { look = Chars.fix({ ...look, ...patch }, level()); if (pet) { pet.look = look; send('restyle', { look }); } render(); beep([587]); }

function renderMaker() {
  const key = JSON.stringify([look, part, level()]); if (key === drawnMaker) return; drawnMaker = key;
  document.querySelectorAll('#parts button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.part === part));
  const cKey = TABS[part][1]; $('swatches').hidden = !cKey;
  if (cKey) $('swatches').replaceChildren(...Object.entries(COLORS[cKey]).map(([id, hex]) => {
    const b = document.createElement('button'); b.type = 'button'; b.style.background = hex; b.title = id; b.setAttribute('aria-label', id); b.setAttribute('aria-pressed', look[cKey] === id); b.onclick = () => change({ [cKey]: id }); return b;
  }));
  const top = $('options').scrollTop;
  $('options').replaceChildren(...Object.entries(PARTS[part]).map(([id, o]) => {
    const locked = part === 'hat' && o.level > level();
    // Faces are easier to compare without a hat or shades in the way.
    const show = { ...(part === 'kind' ? Chars.become(look, id) : { ...look, [part]: id }), ...(part === 'hair' && { hat: 'none' }), ...(part === 'eyes' && { face: 'none' }) };
    return item(Chars.draw(show, { still: true, crop: !['top', 'item', 'kind'].includes(part) }), locked ? `Lv ${o.level}` : o.label, () => change(part === 'kind' ? Chars.become(look, id) : { [part]: id }), { pressed: look[part] === id, disabled: locked, aria: locked ? `${o.label}, unlocks at level ${o.level}` : o.label });
  }));
  $('options').scrollTop = top;
}
function render() {
  $('shell').className = `shell ${settings.shell}`; $('tabs').hidden = !pet; $('bars').hidden = $('status').hidden = !pet || !$('maker').hidden;
  document.querySelectorAll('#shells button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.shell === settings.shell));
  $('nameGo').textContent = pet ? 'Rename' : 'Adopt'; $('petName').placeholder = pet ? pet.name : 'Give it a name';
  if (!pet) show('maker'); else if (![...document.querySelectorAll('.panel')].some((p) => !p.hidden)) show('snacks');
  $('shuffle').hidden = $('maker').hidden;
  const m = pet ? mood() : 'happy', key = JSON.stringify([look, m]);
  if (key !== drawn) { drawn = key; $('stage').replaceChildren(Chars.draw(look, { mood: m })); }
  renderMaker();
  if (!pet) { $('name').textContent = 'Make your pet'; $('level').textContent = $('status').textContent = ''; return; }

  $('name').textContent = pet.name; $('level').textContent = `Lv ${pet.level}`;
  $('hp').style.transform = `scaleX(${pet.health / 100})`; $('xp').style.transform = `scaleX(${pet.xp / (60 * pet.level)})`;
  $('status').textContent = m === 'faint' ? TEXT.faint : `${TEXT[m]}: ${mins(pet.goodMs)} study, ${mins(pet.badMs)} scroll today`;
  const note = document.createElement('p'); note.className = 'empty';
  const snacks = Object.entries(SNACKS).filter(([id]) => pet.snacks[id] > 0).map(([id, s]) => item(Chars.snack(id), `×${pet.snacks[id]}`, async () => { if ((await send('feed', { id })).ok) beep([523, 659, 784]); }, { aria: `Feed ${s.label}, ${pet.snacks[id]} left` }));
  note.textContent = snacks.length ? 'Earn one for every 10 study minutes.' : 'All eaten. Study for 10 minutes to earn a snack.';
  $('snacks').replaceChildren(...snacks, note);
}
function show(tab) {
  document.querySelectorAll('.panel').forEach((p) => { p.hidden = p.id !== tab; });
  document.querySelectorAll('nav button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.tab === tab));
  $('shuffle').hidden = tab !== 'maker'; $('bars').hidden = $('status').hidden = !pet || tab === 'maker';
}

$('parts').append(...Object.entries(TABS).map(([id, [label]]) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.dataset.part = id; b.onclick = () => { part = id; $('options').scrollTop = 0; renderMaker(); beep([440]); }; return b; }));
$('shuffle').onclick = () => { change(Chars.random(level())); beep([392, 523, 659]); };
document.querySelectorAll('nav button').forEach((b) => { b.onclick = () => { show(b.dataset.tab); beep([440]); }; });
document.querySelectorAll('#shells button').forEach((b) => { b.onclick = () => save({ shell: b.dataset.shell }); });
$('nameForm').onsubmit = async (e) => {
  e.preventDefault(); const name = $('petName').value.trim(); $('petName').value = '';
  if (pet) await send('restyle', { name }); else { await send('adopt', { look, name }); show('snacks'); beep([523, 659, 784, 1047]); }
};

// Accepts pasted URLs too: strips protocol, www and query strings.
const parse = (text) => [...new Set(text.split('\n').map((l) => l.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/[?#].*$/, '').replace(/\/+$/, '')).filter((l) => /^[^\s/]+\.[^\s/]+/.test(l)))];
$('saveSites').onclick = async () => {
  const rules = { good: parse($('good').value), bad: parse($('bad').value) };
  await chrome.storage.local.set({ rules });
  $('good').value = rules.good.join('\n'); $('bad').value = rules.bad.join('\n');
  $('saveSites').textContent = 'Saved'; setTimeout(() => { $('saveSites').textContent = 'Save sites'; }, 1200);
};
function save(patch) { settings = { ...settings, ...patch }; chrome.storage.local.set({ settings }); render(); }
for (const id of ['visible', 'roam', 'sound']) $(id).onchange = (e) => save({ [id]: e.target.checked });
$('corner').onchange = (e) => save({ corner: e.target.value });
for (const id of ['videoMins', 'curtainMins']) $(id).onchange = (e) => save({ [id]: Number(e.target.value) });
$('release').onclick = () => {
  armed = !armed; $('release').textContent = armed ? 'Click again to say goodbye forever' : 'Release this pet';
  if (!armed) send('release');
};

chrome.storage.onChanged.addListener((c) => {
  if (c.settings) { settings = { ...DEFAULTS, ...c.settings.newValue }; $('corner').value = settings.corner; }
  if (c.pet) { pet = c.pet.newValue; if (pet?.look) look = Chars.fix(pet.look); }
  if (c.pet || c.settings) render();
});
chrome.storage.local.get({ pet: null, settings: DEFAULTS, rules: { good: [], bad: [] } }).then((s) => {
  pet = s.pet; settings = { ...DEFAULTS, ...s.settings }; if (pet) look = Chars.fix(pet.look);
  $('good').value = s.rules.good.join('\n'); $('bad').value = s.rules.bad.join('\n');
  for (const id of ['visible', 'roam', 'sound']) $(id).checked = settings[id];
  $('corner').value = settings.corner; for (const id of ['videoMins', 'curtainMins']) $(id).value = String(settings[id]);
  render();
});
