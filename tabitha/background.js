importScripts('chars.js');

// The only writer of pet state. Pages send a heartbeat; there are no timers here.
const DEFAULTS = {
  pet: null,
  settings: { corner: 'br', visible: true, sound: true, shell: 'yellow', roam: true, videoMins: 20, curtainMins: 10, snoozeUntil: 0, quietUntil: 0 },
  rules: {
    good: ['github.com', 'gitlab.com', 'stackoverflow.com', 'developer.mozilla.org', 'leetcode.com', 'hackerrank.com', 'docs.google.com', 'notion.so', 'overleaf.com', 'coursera.org', 'edx.org', 'khanacademy.org', 'udemy.com', 'freecodecamp.org', 'w3schools.com', 'geeksforgeeks.org', 'arxiv.org', 'scholar.google.com', 'classroom.google.com', 'instructure.com', 'docs.python.org', 'wikipedia.org'],
    bad: ['youtube.com/shorts', 'instagram.com', 'facebook.com', 'x.com', 'twitter.com', 'threads.com', 'threads.net', 'bsky.app', 'tumblr.com', 'tiktok.com', 'reddit.com', 'netflix.com', 'twitch.tv', '9gag.com', 'pinterest.com', 'snapchat.com', 'primevideo.com', 'hotstar.com'],
  },
};
const MINUTE = 60_000;
const TICK_CAP = 22_000;      // most time one heartbeat can account for
const GRACE = 1 * MINUTE;     // distraction allowed before the pet starts to suffer
const { SNACKS, PARTS } = Chars;
const SNACK_IDS = Object.keys(SNACKS);
const unlockAt = (level) => Object.keys(PARTS.hat).find((id) => level > 1 && PARTS.hat[id].level === level) || null;

let queue = Promise.resolve();
const serial = (fn) => {
  const run = queue.then(fn);
  queue = run.catch((e) => console.error(e));
  return run;
};

async function load() {
  const s = await chrome.storage.local.get(DEFAULTS);
  s.settings = { ...DEFAULTS.settings, ...s.settings };
  if (s.pet && !s.pet.look) { s.pet.look = { ...Chars.DEFAULT }; delete s.pet.hero; delete s.pet.outfit; } // pets from version 1
  return s;
}
const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
const xpFor = (level) => 60 * level; // XP needed to finish this level
const today = () => new Date().toLocaleDateString('en-CA');

function matches(rule, host, path) {
  const cut = rule.indexOf('/');
  const rHost = cut < 0 ? rule : rule.slice(0, cut);
  const rPath = cut < 0 ? '' : rule.slice(cut).replace(/\/+$/, '');
  if (host !== rHost && !host.endsWith('.' + rHost)) return false;
  return !rPath || path === rPath || path.startsWith(rPath + '/');
}
function classify(rules, host, path) {
  // Bad first, so "youtube.com/shorts" wins over a broader "youtube.com" in the good list.
  if (rules.bad.some((r) => matches(r, host, path))) return 'bad';
  if (rules.good.some((r) => matches(r, host, path))) return 'good';
  return 'neutral';
}

function heal(pet, amount) {
  pet.health = clamp(pet.health + amount, 0, 100);
  if (pet.health <= 0) pet.fainted = true;
  else if (pet.fainted && pet.health >= 30) { pet.fainted = false; pet.event = { type: 'revive', at: Date.now() }; }
}

function addXp(pet, amount) {
  pet.xp += amount;
  while (pet.xp >= xpFor(pet.level)) {
    pet.xp -= xpFor(pet.level);
    pet.level++;
    pet.event = { type: 'level', at: Date.now(), level: pet.level, unlock: unlockAt(pet.level) };
  }
}

async function tick({ host, path, active, paused }, tabId) {
  const { pet, rules } = await load();
  const cat = classify(rules, host, path);
  const { badTabs = {} } = await chrome.storage.session.get('badTabs');
  if (tabId != null && !!badTabs[tabId] !== (cat === 'bad')) {
    if (cat === 'bad') badTabs[tabId] = true; else delete badTabs[tabId];
    await chrome.storage.session.set({ badTabs });
  }
  if (!pet) return { cat };

  const now = Date.now(), gap = Math.max(0, now - pet.lastAt), dt = Math.min(gap, TICK_CAP), min = dt / MINUTE;
  pet.lastAt = now;
  if (pet.day !== today()) { pet.day = today(); pet.goodMs = 0; pet.badMs = 0; }

  // Time away from the browser is rest, as long as no distracting tab was left open.
  if (gap > dt && !Object.keys(badTabs).length) { heal(pet, ((gap - dt) / MINUTE) * 1.5); pet.streak = 0; }

  if (gap > 30 * MINUTE) pet.streak = 0; // a long break is a fresh start, whatever was left open

  if (cat === 'bad' && !paused) { // time behind the closed curtain is not scrolling
    pet.badMs += dt;
    const before = pet.streak;
    pet.streak += dt;
    const over = pet.streak - Math.max(GRACE, before);
    if (over > 0) heal(pet, -(over / MINUTE) * 6);
  } else {
    pet.streak = Math.max(0, pet.streak - dt * 2);
    if (cat === 'good' && active) {
      pet.goodMs += dt;
      heal(pet, min * 4);
      if (!pet.fainted) {
        addXp(pet, min * 10);
        pet.toSnack += dt;
        if (pet.toSnack >= 10 * MINUTE) {
          pet.toSnack = 0;
          const id = SNACK_IDS[Math.floor(Math.random() * SNACK_IDS.length)];
          pet.snacks[id] = Math.min(9, (pet.snacks[id] || 0) + 1);
          pet.event = { type: 'snack', at: now, id };
        }
      }
    } else heal(pet, min * 1.5);
  }
  pet.cat = cat;
  await chrome.storage.local.set({ pet });
  return { cat };
}

const ACTIONS = {
  tick: (m, s) => tick({ host: String(m.host), path: String(m.path), active: !!m.active, paused: !!m.paused }, s.tab?.id),
  async adopt({ look, name }) {
    const pet = {
      look: Chars.fix(look, 1), name: String(name || 'Tabitha').slice(0, 12), xp: 0, level: 1, health: 80, fainted: false, streak: 0,
      snacks: { pizza: 2 }, toSnack: 0, goodMs: 0, badMs: 0, day: today(), cat: 'neutral', lastAt: Date.now(), event: null,
    };
    await chrome.storage.local.set({ pet });
  },
  async feed({ id }) {
    const { pet } = await load();
    if (!pet || !Object.hasOwn(SNACKS, id) || !pet.snacks[id]) return { ok: false };
    pet.snacks[id]--;
    heal(pet, SNACKS[id].heal);
    await chrome.storage.local.set({ pet });
    return { ok: true };
  },
  // A new look keeps the same pet: level, snacks and health carry over.
  async restyle({ look, name }) {
    const { pet } = await load();
    if (!pet) return;
    if (look) pet.look = Chars.fix(look, pet.level);
    if (typeof name === 'string' && name.trim()) pet.name = name.trim().slice(0, 12);
    await chrome.storage.local.set({ pet });
  },
  // Only ever closes the tab the pet was asked to close.
  async closeTab(_, sender) { if (sender.tab) await chrome.tabs.remove(sender.tab.id); },
  async release() { await chrome.storage.local.set({ pet: null }); },
};

chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  if (sender.id !== chrome.runtime.id || !Object.hasOwn(ACTIONS, msg?.type)) return;
  // Our widget on a page may do these three things. Everything else must come from the popup.
  if (!['tick', 'feed', 'closeTab'].includes(msg.type) && !sender.url?.startsWith(chrome.runtime.getURL(''))) return;
  serial(() => ACTIONS[msg.type](msg, sender)).then((r) => reply(r ?? {}), () => reply({}));
  return true;
});

chrome.tabs.onRemoved.addListener((tabId) => serial(async () => {
  const { badTabs = {} } = await chrome.storage.session.get('badTabs');
  if (!badTabs[tabId]) return;
  delete badTabs[tabId];
  await chrome.storage.session.set({ badTabs });
  const { pet } = await load();
  if (!pet || pet.streak < GRACE) return; // no farming health by opening and closing tabs
  pet.streak = 0;
  heal(pet, 15);
  if (pet.event?.type !== 'revive') pet.event = { type: 'relief', at: Date.now() };
  await chrome.storage.local.set({ pet });
}));

chrome.runtime.onInstalled.addListener(() => serial(async () => {
  const { pet, settings, rules } = await load();
  if (!['yellow', 'red', 'blue'].includes(settings.shell)) settings.shell = 'yellow';
  // Sites added to the defaults later still reach people who installed earlier, once, without undoing their own choices.
  const { sitesAdded = 0 } = await chrome.storage.local.get('sitesAdded');
  if (sitesAdded < 1) for (const site of ['threads.com', 'threads.net', 'bsky.app', 'tumblr.com']) if (![...rules.good, ...rules.bad].includes(site)) rules.bad.push(site);
  await chrome.storage.local.set({ pet, settings, rules, sitesAdded: 1 });
}));
