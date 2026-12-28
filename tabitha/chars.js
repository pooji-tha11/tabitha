// Original mix-and-match characters, drawn as SVG from small parts. Shared by the page, popup and worker.
// Nothing here touches the DOM until draw() is called, so the service worker can load it too.
globalThis.Chars = (() => {
  const INK = '#17131c', NS = 'http://www.w3.org/2000/svg';
  const S = (tag, attrs = {}, ...kids) => {
    const n = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) if (v !== undefined) n.setAttribute(k, v);
    n.append(...kids.flat(Infinity).filter(Boolean)); return n;
  };
  const P = (d, fill = 'none', stroke = INK, w = 3.6) => S('path', { d, fill, stroke, 'stroke-width': w, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
  const L = (d, stroke = INK, w = 3) => P(d, 'none', stroke, w);
  const C = (cx, cy, r, fill, w = 3.6, ry) => S('ellipse', { cx, cy, rx: r, ry: ry ?? r, fill, stroke: w ? INK : 'none', 'stroke-width': w });
  const G = (cls, ...kids) => S('g', { class: cls }, ...kids);
  const flip = (...kids) => S('g', { transform: 'translate(120 0) scale(-1 1)' }, ...kids);
  const both = (make) => [make(), flip(make())];
  /** Circles merged into one outlined shape. */
  const puff = (list, fill) => [...list.map(([x, y, r]) => S('circle', { cx: x, cy: y, r: r + 3.4, fill: INK })), ...list.map(([x, y, r]) => S('circle', { cx: x, cy: y, r, fill }))];
  const limb = (x1, y1, x2, y2, fill, w = 8) => [w + 7, w].map((sw, i) => S('line', { x1, y1, x2, y2, stroke: i ? fill : INK, 'stroke-width': sw, 'stroke-linecap': 'round' }));

  const SKIN = { porcelain: '#ffe6d9', peach: '#ffd2bd', rose: '#f9b79c', honey: '#efbf8e', tan: '#dd9f72', brown: '#a86b45', deep: '#7a4b2f', ebony: '#50321f' };
  const COLOR = { ink: '#2b2833', brown: '#8a5236', blonde: '#f3c969', ginger: '#ff8a3c', grey: '#aab0ba', yellow: '#ffce32', red: '#f04438', pink: '#ff85bb', purple: '#9a78d6', blue: '#3b6cf0', aqua: '#2fb4ea', green: '#12b77a', white: '#fbf8f2' };
  const LINES = (d) => (hair) => L(d, hair === COLOR.ink ? '#fff' : INK, 2.6); // hair shine marks, readable on dark hair

  const HEAD = 'M60 30C82 30 93 41 93 58C93 77 81 87 61 87C40 87 27 77 27 58C27 41 39 30 60 30Z';

  const roundEar = (skin) => both(() => C(26, 61, 7, skin, 3.6, 8));
  /* sx, sy: body width and height. The starter suits the person until you change those parts yourself. */
  const KIND = {
    boy: { label: 'Boy', sx: 1, sy: 1, starter: { hair: 'messy', eyes: 'bold', top: 'jersey' } },
    girl: { label: 'Girl', sx: 0.93, sy: 1, starter: { hair: 'tail', eyes: 'lashes', top: 'dress' } },
    child: { label: 'Child', sx: 0.86, sy: 0.76, starter: { hair: 'bowl', eyes: 'dots', top: 'dungarees' } },
    man: { label: 'Man', sx: 1.1, sy: 1.18, starter: { hair: 'tidy', eyes: 'bold', top: 'suit' } },
    woman: { label: 'Woman', sx: 0.95, sy: 1.15, starter: { hair: 'long', eyes: 'lashes', top: 'vest' } },
    elder: { label: 'Elder', sx: 1, sy: 0.92, starter: { hair: 'puffs', eyes: 'happy', top: 'cardigan' }, lines: true },
  };

  /* ---------- hair: back sits behind the body, front over the face ---------- */
  const FRINGE = 'M25 60C20 33 38 19 60 19C84 19 100 33 95 60C89 57 87 52 86 46C77 49 71 47 67 41C60 50 45 53 35 48C33 54 30 58 25 60Z';
  const HAIR = {
    none: { label: 'None' },
    messy: { label: 'Messy', front: (c) => [P('M26 58L18 50L24 46L16 36L27 33L25 21L38 23L43 11L54 18L64 8L72 17L85 12L87 24L100 26L95 37L104 45L95 58C90 55 88 50 87 45L78 50L72 42L63 50L56 42L47 50L41 43L33 48C32 53 30 56 26 58Z', c), LINES('M45 26L41 31M53 23L50 28')(c)] },
    buzz: { label: 'Buzz cut', front: (c) => [P('M28 55C22 32 40 24 60 24C82 24 98 34 92 55Q90 47 86 43Q60 34 35 43Q31 47 28 55Z', c), LINES('M46 29L43 33M54 27L52 31')(c)] },
    bun: { label: 'Top bun', back: (c) => puff([[60, 11, 11]], c), front: (c) => [P('M25 58C21 34 38 21 60 21C84 21 99 34 95 58C88 52 82 42 60 40C40 42 32 52 25 58Z', c), LINES('M56 6Q61 4 65 8M44 30L41 35M52 28L50 32')(c)] },
    tidy: { label: 'Tidy', front: (c) => [P(FRINGE, c), LINES('M42 28L38 33M49 25L46 30')(c)] },
    bowl: { label: 'Bowl', front: (c) => [P('M22 63C17 32 37 18 60 18C85 18 103 32 98 63H88V50H32V63Z', c), LINES('M46 42V49M59 41V49M73 42V49')(c)] },
    bob: { label: 'Bob', back: (c) => P('M60 19C98 18 107 48 103 84Q102 92 93 91H27Q18 92 17 84C13 48 22 18 60 19Z', c), front: (c) => [P(FRINGE, c), LINES('M80 27L84 33M86 25L90 31')(c)] },
    long: { label: 'Long', back: (c) => P('M60 19C98 18 106 46 103 78Q101 104 108 118Q96 126 84 119H36Q24 126 12 118Q19 104 17 78C14 46 22 18 60 19Z', c), front: (c) => [P('M25 62C18 34 38 18 59 20C84 18 102 34 95 62Q82 56 76 38Q58 54 38 46Q34 56 25 62Z', c), LINES('M40 28L36 34M47 25L44 31')(c)] },
    wavy: { label: 'Wavy', back: (c) => puff([[60, 38, 26], [28, 48, 14], [92, 48, 14], [21, 68, 13], [99, 68, 13], [18, 88, 13], [102, 88, 13], [28, 104, 13], [92, 104, 13], [60, 88, 32]], c), front: (c) => [...puff([[38, 36, 9], [52, 29, 10], [68, 29, 10], [83, 36, 9]], c), LINES('M48 26L45 31M55 24L53 29')(c)] },
    cloud: { label: 'Cloud', back: (c) => puff([[60, 20, 17], [36, 25, 15], [84, 25, 15], [19, 43, 14], [101, 43, 14], [15, 64, 12], [105, 64, 12], [60, 45, 36]], c), front: (c) => [...puff([[38, 35, 8], [50, 30, 9], [64, 29, 9], [78, 33, 9]], c), LINES('M52 10L47 15M60 9L56 14')(c)] },
    buns: { label: 'Buns', back: (c) => both(() => puff([[25, 18, 13]], c)), front: (c) => [P('M25 60C20 33 38 20 60 20C84 20 100 33 95 60L87 49L78 53L72 44L64 52L56 44L48 52L40 45L33 53Z', c), LINES('M20 13Q24 10 28 12M100 13Q96 10 92 12')(c)] },
    spikes: { label: 'Spikes', front: (c) => [P('M27 55L13 43L27 38L17 20L36 24L38 5L53 18L63 1L71 18L88 7L85 25L105 22L94 38L108 46L93 55C84 42 74 41 60 41C46 41 36 43 27 55Z', c), LINES('M58 14L60 22L55 24L57 32')(c)] },
    swoop: { label: 'Swoop', front: (c) => [P('M26 57C17 34 27 17 48 16C62 14 76 21 92 9C112 1 117 29 101 39C88 47 61 45 47 38C40 42 36 49 34 57Z', c), LINES('M88 19Q95 18 98 12M91 26Q99 25 104 18')(c)] },
    curtain: { label: 'Curtain', back: (c) => P('M60 19C98 18 107 48 104 80Q100 90 90 86H30Q20 90 16 80C13 48 22 18 60 19Z', c), front: (c) => [P('M26 64C16 35 35 17 62 18C92 19 105 42 98 74C95 84 86 84 80 78C62 70 52 55 51 40C45 53 35 60 26 64Z', c), LINES('M74 30L79 36M81 27L86 33')(c)] },
    braids: { label: 'Braids', back: (c) => both(() => [puff([[23, 74, 7], [18, 85, 6.5], [15, 96, 6], [13, 106, 5]], c), C(13, 113, 3.4, '#f04438', 2.4)]), front: (c) => [P(FRINGE, c), LINES('M42 28L38 33M49 25L46 30')(c)] },
    ropes: { label: 'Ropes', back: (c) => puff([[23, 50, 7], [18, 60, 7], [15, 71, 7], [97, 50, 7], [102, 60, 7], [105, 71, 7]], c), front: (c) => [[[60, 24], [71, 18], [83, 15], [94, 17]], [[58, 22], [46, 16], [34, 14], [23, 18]], [[56, 27], [46, 32], [37, 39], [31, 48]], [[63, 27], [74, 31], [83, 38], [90, 47]], [[59, 28], [57, 38], [54, 47]]].flatMap((r) => puff(r.map(([x, y]) => [x, y, 6.5]), c)) },
    tail: { label: 'Ponytail', back: (c) => [P('M70 20Q80 2 98 8Q117 16 109 40Q102 56 113 74Q104 88 92 78Q86 62 93 46Q96 30 82 28Z', c), LINES('M97 17L102 22M100 58L105 61')(c)], front: (c) => [P('M25 58C22 34 38 20 60 20C84 20 98 34 95 58L88 48H32Z', c), C(72, 20, 4.5, '#ffce32'), LINES('M48 39V47M60 38V47M72 39V47')(c)] },
    mohawk: { label: 'Mohawk', front: (c) => [P('M46 36Q38 12 48 2Q52 8 56 1Q61 8 66 1Q70 8 76 4Q84 16 74 36Q60 30 46 36Z', c), LINES('M54 14V21M64 13V20')(c)] },
    puffs: { label: 'Side puffs', front: (c) => [both(() => puff([[22, 42, 9], [18, 54, 9], [30, 33, 6]], c)), LINES('M50 38Q55 35 60 38T70 38')(COLOR.white)] },
  };

  /* ---------- eyes: pupils live in .look so they can follow the pointer ---------- */
  const EL = 48, ER = 74, EY = 60;
  const pair = (fn) => [fn(EL, 1), fn(ER, -1)];
  const look = (...k) => G('look', ...k);
  const EYES = {
    bold: { label: 'Bold', draw: (k) => [look(pair((x) => [C(x, EY + 1, 5, INK, 0, 7), S('circle', { cx: x + 1.6, cy: EY - 2, r: 1.7, fill: '#fff' })])), pair((x, d) => L(`M${x - 6} ${EY - 11 - 1.5 * d}L${x + 5} ${EY - 11 + 1.5 * d}`, k.brow, 3.6))] },
    dots: { label: 'Dots', draw: () => look(pair((x) => C(x, EY, 3.8, INK, 0, 4.6))) },
    wide: { label: 'Wide', draw: () => [pair((x) => C(x, EY, 8.5, '#fff', 3)), look(pair((x) => C(x, EY, 3.6, INK, 0)))] },
    sleepy: { label: 'Meh', draw: (k) => [pair((x) => [C(x, EY, 8.5, '#fff', 3), look(C(x, EY + 2.5, 3.2, INK, 0)), P(`M${x - 8.5} ${EY}A8.5 8.5 0 0 1 ${x + 8.5} ${EY}Z`, k.skin, INK, 3)])] },
    happy: { label: 'Happy', draw: () => pair((x) => L(`M${x - 6} ${EY + 2}Q${x} ${EY - 7} ${x + 6} ${EY + 2}`, INK, 3.6)) },
    angry: { label: 'Grumpy', draw: () => [pair((x, d) => [P(`M${x - 8} ${EY - 2 - 3 * d}L${x + 8} ${EY - 2 + 3 * d}Q${x + 7} ${EY + 8} ${x} ${EY + 8}Q${x - 7} ${EY + 8} ${x - 8} ${EY - 2 - 3 * d}Z`, '#fff', INK, 3)]), look(pair((x) => C(x + 1, EY + 3, 2.8, INK, 0)))] },
    lashes: { label: 'Lashes', draw: () => [look(pair((x) => C(x, EY, 4, INK, 0, 5))), pair((x, d) => L(`M${x - 5 * d} ${EY - 4}L${x - 9 * d} ${EY - 7}M${x - 5 * d} ${EY}L${x - 10 * d} ${EY - 1}`, INK, 2.4))] },
    worried: { label: 'Worried', draw: () => [pair((x) => C(x, EY, 8, '#fff', 3)), look(pair((x) => C(x, EY - 3, 3.4, INK, 0))), pair((x, d) => L(`M${x - 6} ${EY - 12 + 2 * d}L${x + 5} ${EY - 12 - 2 * d}`, INK, 3))] },
    star: { label: 'Starry', draw: () => pair((x) => P(`M${x} ${EY - 8}l2.4 5 5.6.6-4.2 3.8 1.2 5.6-5-2.8-5 2.8 1.2-5.6-4.2-3.8 5.6-.6z`, '#ffce32', INK, 2.4)) },
    hearts: { label: 'Hearts', draw: () => pair((x) => P(`M${x} ${EY + 8}C${x - 14} ${EY - 2} ${x - 6} ${EY - 11} ${x} ${EY - 4}C${x + 6} ${EY - 11} ${x + 14} ${EY - 2} ${x} ${EY + 8}Z`, '#f04438', INK, 2.6)) },
    side: { label: 'Side eye', draw: () => [pair((x) => C(x, EY, 8.5, '#fff', 3)), pair((x) => S('path', { d: `M${x} ${EY - 7}A7 7 0 0 1 ${x} ${EY + 7}Z`, fill: INK }))] },
  };
  const MOUTH = {
    smile: { label: 'Smile', draw: () => L('M54 75Q61 81 68 75') },
    smirk: { label: 'Smirk', draw: () => L('M57 77Q64 78 69 73') },
    flat: { label: 'Flat', draw: () => L('M53 77H69') },
    oh: { label: 'Oh', draw: () => C(61, 77, 3.6, '#c92a3a', 2.8, 4.8) },
    grin: { label: 'Grin', draw: () => [P('M48 72H74Q73 84 61 84Q49 84 48 72Z', '#fff', INK, 3), L('M55 73V82M61 73V83M67 73V82', INK, 2)] },
    laugh: { label: 'Laugh', draw: () => [P('M50 72H72Q71 84 61 84Q51 84 50 72Z', '#7c1f33', INK, 3), S('path', { d: 'M55 81Q61 76 67 81Q61 84 55 81Z', fill: '#ff85bb' })] },
    tongue: { label: 'Tongue', draw: () => [L('M52 74H70'), P('M57 74H67V82Q62 88 57 82Z', '#f04438', INK, 2.8), L('M62 75V80', INK, 1.8)] },
    teeth: { label: 'Buck teeth', draw: () => [P('M56 75H61V82H56ZM61 75H66V82H61Z', '#fff', INK, 2.4), L('M51 73Q61 78 71 73')] },
    kiss: { label: 'Smooch', draw: () => P('M57 73Q61 70 62 74Q68 75 65 78Q68 82 62 83Q58 84 57 80Q60 78 57 73Z', '#f04438', INK, 2.6) },
    wobble: { label: 'Wobbly', draw: () => L('M51 77Q54 73 57 77T63 77T69 77') },
  };
  const FACE = {
    none: { label: 'None' },
    blush: { label: 'Blush', draw: () => both(() => S('rect', { x: 32, y: 68, width: 12, height: 6, rx: 3, fill: '#ff6f6f', opacity: 0.8 })) },
    freckles: { label: 'Freckles', draw: () => both(() => [[36, 69], [41, 71], [38, 74]].map(([x, y]) => S('circle', { cx: x, cy: y, r: 1.4, fill: '#a8512f' }))) },
    specs: { label: 'Specs', draw: () => [pair((x) => C(x, EY, 11.5, 'rgba(255,255,255,.25)', 3)), L('M59.5 59H62.5')] },
    shades: { label: 'Shades', draw: () => [P('M34 54H59V60Q58 69 47 69Q36 69 34 60ZM63 54H88V60Q86 69 75 69Q64 69 63 60Z', '#2b2833', INK, 3), L('M59 56H63'), L('M41 63L46 58M70 63L75 58', '#fff', 2.4)] },
    patch: { label: 'Eyepatch', draw: () => [L('M34 44L90 54', INK, 3), P('M64 53H85Q86 70 74 70Q63 69 64 53Z', '#2b2833', INK, 3)] },
    plaster: { label: 'Plaster', draw: () => [P('M76 66L87 72L84 78L73 72Z', '#f3c89a', INK, 2.4)] },
    beard: { label: 'Beard', draw: (k) => P('M29 64Q34 72 46 71Q61 67 76 71Q88 72 92 64Q96 88 78 97Q61 106 44 97Q25 88 29 64Z', k.hair) },
    tache: { label: 'Moustache', draw: (k) => S('g', { transform: 'translate(61 67) scale(.82 .72) translate(-61 -71)' }, P('M61 71Q52 66 44 72Q40 75 37 71Q39 81 49 79Q57 79 61 74Q65 79 73 79Q83 81 85 71Q82 75 78 72Q70 66 61 71Z', k.hair, INK, 2.8)) },
  };
  const HAT = {
    none: { label: 'None', level: 1 },
    bow: { label: 'Bow', level: 1, draw: () => [P('M82 24L68 13V33ZM82 24L97 14V34Z', '#f04438'), C(82, 24, 4.6, '#ffce32')] },
    cap: { label: 'Cap', level: 1, draw: () => [P('M27 40C25 20 40 11 60 11C82 11 95 21 94 40Z', '#3b6cf0'), P('M62 33Q98 28 115 39Q110 46 92 44L62 42Z', '#3b6cf0'), C(60, 11, 4, '#f04438')] },
    cowboy: { label: 'Cowboy', level: 1, draw: () => [P('M34 36Q30 6 46 5Q60 12 74 5Q92 6 88 36Z', '#a5693d'), P('M34 28Q60 34 88 28V37H34Z', '#f04438', INK, 3), P('M2 30Q12 42 34 35Q60 42 88 35Q110 42 119 30Q116 47 88 46Q60 50 34 46Q6 47 2 30Z', '#a5693d')] },
    frog: { label: 'Frog', level: 2, draw: () => [both(() => C(48, 7, 7, '#12b77a')), C(60, 17, 20, '#12b77a', 3.6, 12), both(() => S('circle', { cx: 48, cy: 7, r: 2.8, fill: INK })), L('M51 19Q60 25 69 19', INK, 2.8)] },
    beanie: { label: 'Beanie', level: 3, draw: () => [C(60, 7, 6.5, '#fff'), P('M28 34Q29 11 60 11Q92 11 93 34Z', '#ff85bb'), P('M25 32Q60 23 96 32V44Q60 35 25 44Z', '#fff'), L('M42 31V37M60 29V35M78 31V37', INK, 2.4)] },
    shroom: { label: 'Mushroom', level: 4, draw: () => [P('M19 41Q17 6 60 5Q104 6 102 41Q60 31 19 41Z', '#f04438'), C(42, 21, 6.5, '#fff', 2.8), C(68, 14, 5, '#fff', 2.8), C(85, 28, 6, '#fff', 2.8)] },
    band: { label: 'Headband', level: 5, draw: () => [P('M27 47Q60 34 94 47V37Q60 24 27 37Z', '#ffce32'), L('M27 42L14 38M27 43L15 49', INK, 5)] },
    phones: { label: 'Headphones', level: 6, draw: () => [L('M24 58C20 4 100 4 96 58', INK, 10), L('M24 58C20 4 100 4 96 58', '#ffce32', 4), both(() => S('rect', { x: 16, y: 50, width: 13, height: 24, rx: 5, fill: '#f04438', stroke: INK, 'stroke-width': 3.6 }))] },
    beret: { label: 'Beret', level: 7, draw: () => [P('M88 22Q98 -6 114 -8Q112 12 94 28Z', '#fff'), P('M22 38Q12 10 54 9Q104 10 98 36Q60 28 22 38Z', '#f04438'), L('M56 9L58 3', INK, 4)] },
    sailor: { label: 'Sailor cap', level: 8, draw: () => [P('M22 24Q30 4 60 4Q92 4 100 24L93 34H28Z', '#fff'), P('M28 32H93V42Q60 36 28 42Z', '#3b6cf0'), C(60, 23, 5, '#ffce32', 2.6)] },
    straw: { label: 'Straw hat', level: 9, draw: () => [P('M32 34Q32 6 60 6Q90 6 90 34Z', '#f3cf74'), P('M32 25Q60 31 90 25V35H32Z', '#f04438', INK, 3), C(60, 38, 54, '#f3cf74', 3.6, 8), L('M18 38L26 40M40 41L48 42M74 42L82 41M94 40L102 38', '#b98a2f', 2.4)] },
    wizard: { label: 'Wizard hat', level: 10, draw: () => [P('M32 36Q48 24 54 2Q66 -10 82 -4Q72 2 78 14Q82 28 90 36Z', '#6a4fb8'), C(60, 37, 47, '#6a4fb8', 3.6, 7), P('M58 14l2 4 4.4.5-3.2 3 .9 4.4-4.1-2.2-4 2.2.8-4.4-3.2-3 4.4-.5z', '#ffce32', INK, 2)] },
    goggles: { label: 'Goggles', level: 11, draw: () => [L('M27 40Q60 26 94 40', INK, 8), L('M27 40Q60 26 94 40', '#8a5236', 3.4), both(() => [C(47, 32, 10, '#ffce32'), C(47, 32, 5.5, '#9fe0ff', 2.6)])] },
    crown: { label: 'Crown', level: 12, draw: () => [P('M34 38L28 10L45 21L60 4L75 21L92 10L87 38Q60 30 34 38Z', '#ffce32'), C(60, 26, 4, '#f04438', 2.6), C(43, 29, 2.8, '#2fb4ea', 2.2), C(77, 29, 2.8, '#2fb4ea', 2.2)] },
  };

  /* ---------- outfits ---------- */
  const TORSO = 'M46 85H74L80 117Q60 124 40 117Z', SKIRT = 'M46 85H74L78 104L88 131Q60 141 32 131L42 104Z';
  const TOP = {
    jersey: { label: 'Jersey', draw: (c) => [P(TORSO, c), S('path', { d: 'M44 108H76L77.6 115.6Q60 121 42.4 115.6Z', fill: 'rgba(23,19,28,.22)' }), P('M53 85L60 94L67 85Z', '#fff', INK, 2.4), S('rect', { x: 55, y: 99, width: 10, height: 8, rx: 1.5, fill: '#fff' }), P(TORSO)], short: true },
    tee: { label: 'Tee', draw: (c) => P(TORSO, c), short: true },
    stripes: { label: 'Stripes', draw: (c) => [P(TORSO, '#fff'), S('path', { d: 'M46 92H75L76 98H44ZM43 104H77.5L78.5 110H42Z', fill: c }), P(TORSO)] },
    hoodie: { label: 'Hoodie', draw: (c) => [P(TORSO, c), P('M44 88Q60 100 76 88Q72 82 60 83Q48 82 44 88Z', c), L('M55 95V103M65 95V103', '#fff', 2.4), L('M50 116L52 108H68L70 116', INK, 2.6)] },
    dungarees: { label: 'Overalls', draw: (c) => [P(TORSO, '#fff'), P('M49 98H71L80 117Q60 124 40 117Z', c), L('M50 98L47 86M70 98L73 86', c, 5), C(51, 100, 2, '#ffce32', 1.8), C(69, 100, 2, '#ffce32', 1.8)], legs: true, sleeve: '#fff' },
    suit: { label: 'Shirt & tie', draw: (c) => [P(TORSO, '#fff'), P('M57 87H63L66 107L60 113L54 107Z', c, INK, 2.8), L('M50 86L60 92L70 86', INK, 2.6)], sleeve: '#fff' },
    vest: { label: 'Vest', draw: (c) => [P(TORSO, '#fff6e2'), P('M46 85H54L56 119Q47 119 40 117ZM74 85H66L64 119Q73 119 80 117Z', c), L('M54 90L66 94M54 97L66 101', INK, 2)], sleeve: '#fff6e2' },
    cardigan: { label: 'Cardigan', draw: (c) => [P(TORSO, c), P('M52 85H68L63 119Q60 120 57 119Z', '#fff', INK, 2.6), C(66, 104, 1.6, '#ffce32', 1.6), C(65, 111, 1.6, '#ffce32', 1.6)] },
    scarf: { label: 'Scarf', draw: (c) => [P(TORSO, '#3a5a8c'), P('M42 84Q60 94 78 84L80 92Q60 103 40 92Z', c, INK, 3), P('M66 95L76 93L79 114L69 115Z', c, INK, 3), L('M70 108L78 107', '#fff', 2.4)], sleeve: '#3a5a8c' },
    dress: { label: 'Dress', draw: (c) => [P(SKIRT, c), L('M43 104Q60 109 77 104', INK, 3), L('M52 112L48 130M68 112L72 130', INK, 2.2)], short: true },
    robe: { label: 'Robe', draw: (c) => [P(SKIRT, c), P('M53 85H67L62 101L66 135H54L58 101Z', '#ffe9b0', INK, 2.6), L('M43 104Q60 109 77 104', '#7a4a2e', 4.5)] },
    armour: { label: 'Armour', draw: (c) => [P(TORSO, '#b9c1d1'), L('M60 88V110M46 100Q60 108 75 100', INK, 2.6), P('M42 110H78L80 118Q60 124 40 118Z', c, INK, 3), C(60, 115, 3, '#ffce32', 2)], sleeve: '#8f99ae' },
    apron: { label: 'Apron', draw: (c) => [P(SKIRT, c), P('M48 100H72L75 126Q60 131 45 126Z', '#fff', INK, 3), P('M54 110H66Q66 119 60 119Q54 119 54 110Z', '#ff8a3c', INK, 2.4)], short: true },
    cape: { label: 'Cape', draw: () => [P(TORSO, '#2b2833'), P('M54 98L60 93L66 98L64 105H56Z', '#ffce32', INK, 2.2)], back: (c) => P('M44 84H76L96 132Q78 124 60 132Q42 124 24 132Z', c), sleeve: '#2b2833' },
  };

  // Held in the right hand, so it swings with the arm.
  const ITEM = {
    none: { label: 'Nothing' },
    flower: { label: 'Flower', draw: () => [L('M87 122V92', INK, 6), L('M87 122V92', '#12b77a', 2.4), [[87, 78], [95, 84], [92, 93], [82, 93], [79, 84]].map(([x, y]) => C(x, y, 5, '#ff85bb', 2.6)), C(87, 87, 4, '#ffce32', 2.4)] },
    balloon: { label: 'Balloon', draw: () => [L('M87 110Q95 90 100 70', INK, 2), C(103, 50, 15, '#f04438', 3.4, 18), P('M99 69H107L103 65Z', '#f04438', INK, 2.6), L('M108 42Q111 46 110 51', '#fff', 2.6)] },
    guitar: { label: 'Guitar', draw: () => [L('M80 112L108 82', INK, 9), L('M80 112L108 82', '#8a5236', 4), P('M104 78L112 86L117 80L109 73Z', '#5b3423', INK, 2.6), C(80, 111, 10, '#e79a45', 3.4), C(68, 121, 12, '#e79a45', 3.4), C(75, 115, 4, '#5b3423', 2.2)] },
    sword: { label: 'Sword', draw: () => [P('M84 104L106 72L113 68L112 76L91 108Z', '#dfe5ef', INK, 3), L('M80 100L95 111', INK, 7), L('M80 100L95 111', '#ffce32', 3), L('M86 107L81 114', INK, 6)] },
    shield: { label: 'Shield', draw: () => [P('M72 98Q86 98 91 92Q96 98 109 98Q111 122 91 132Q70 122 72 98Z', '#dfe5ef'), P('M91 100V123M81 109H101', 'none', '#ffce32', 5)] },
    flask: { label: 'Potion', draw: () => [P('M83 90H93V102L102 118Q102 124 96 124H80Q74 124 74 118L83 102Z', '#e8f6ff', INK, 3), S('path', { d: 'M79 112H97L100 118Q100 122 96 122H80Q76 122 76 118Z', fill: '#ff85bb' }), L('M81 90H95', INK, 4)] },
    staff: { label: 'Staff', draw: () => [L('M82 144L105 84', INK, 7.5), L('M82 144L105 84', '#8a5236', 3), P('M112 58L119 72L107 84L99 71Z', '#6fd6ff', INK, 3), L('M107 70L111 65', '#fff', 2.2)] },
    mug: { label: 'Coffee', draw: () => [L('M96 106Q105 105 103 112Q101 117 95 116', INK, 3), P('M80 101H97L95 120H82Z', '#fff', INK, 3), S('path', { d: 'M81.6 107H95.6L95 113H82.2Z', fill: '#3b6cf0' }), L('M86 96Q84 93 87 90M92 96Q90 93 93 90', '#8b93a7', 2.2)] },
  };

  const SNACKS = {
    pizza: { label: 'Pizza', heal: 10, draw: () => [P('M5 9Q20 1 35 9L20 37Z', '#ffe2a0', INK, 2.6), L('M5 9Q20 1 35 9', '#c9803e', 5), [[16, 15], [25, 16], [20, 25]].map(([x, y]) => S('circle', { cx: x, cy: y, r: 3, fill: '#f04438' }))] },
    coffee: { label: 'Coffee', heal: 14, draw: () => [L('M28 17Q38 16 36 23Q34 29 26 28'), P('M7 14H30L27 34Q18 37 10 34Z', '#fff', INK, 2.6), S('path', { d: 'M8.6 20H28.6L27.6 27H9.8Z', fill: '#3b6cf0' }), L('M14 9Q12 6 15 3M22 9Q20 6 23 3', '#8b93a7', 2.4)] },
    donut: { label: 'Donut', heal: 18, draw: () => [C(20, 20, 15, '#e2b57f', 2.6), C(20, 19, 12, '#ff85bb', 0), C(20, 20, 4.5, '#fffdf6', 2.6), L('M12 14L14 16M26 12L25 15M29 22L26 22M13 25L15 23', '#fff', 2)] },
    burger: { label: 'Burger', heal: 24, draw: () => [P('M5 17Q6 5 20 5Q34 5 35 17Z', '#f0a94f', INK, 2.6), L('M5 20H35', '#12b77a', 4.5), L('M5 25H35', '#6b3a24', 5), P('M6 29H34Q34 35 28 35H12Q6 35 6 29Z', '#f0a94f', INK, 2.6)] },
  };

  const PARTS = { kind: KIND, hair: HAIR, eyes: EYES, mouth: MOUTH, face: FACE, hat: HAT, top: TOP, item: ITEM };
  const COLORS = { skin: SKIN, hairC: COLOR, topC: COLOR };
  const DEFAULT = { kind: 'boy', skin: 'peach', hair: 'messy', hairC: 'brown', eyes: 'bold', mouth: 'smile', face: 'blush', hat: 'none', top: 'jersey', topC: 'red', item: 'none' };
  /** Returns a complete, valid look whatever it is given. */
  function fix(look, level = Infinity) {
    const out = {};
    for (const k in DEFAULT) { const set = PARTS[k] || COLORS[k], v = look?.[k]; out[k] = typeof v === 'string' && Object.hasOwn(set, v) ? v : DEFAULT[k]; }
    if (HAT[out.hat].level > level) out.hat = 'none';
    return out;
  }
  /** Switch person: parts still on the previous person's starter change too; anything customised stays. */
  function become(look, kind) {
    const from = KIND[look.kind].starter, to = KIND[kind].starter, out = { ...look, kind };
    for (const k in to) if (look[k] === from[k]) out[k] = to[k];
    if (kind === 'elder' && COLORS.hairC[look.hairC] && look.hairC === DEFAULT.hairC) out.hairC = 'grey';
    return out;
  }
  function random(level = 1) {
    const pick = (o) => { const k = Array.isArray(o) ? o : Object.keys(o); return k[Math.floor(Math.random() * k.length)]; }, out = {}, odds = (n) => Math.random() < n;
    for (const k in DEFAULT) out[k] = pick(PARTS[k] || COLORS[k]);
    if (out.hair === 'none' && odds(0.7)) out.hair = pick(HAIR);
    if (odds(0.6)) out.hairC = out.kind === 'elder' ? pick(['grey', 'white']) : pick(['ink', 'brown', 'blonde', 'ginger']);
    if (HAT[out.hat].level > level || odds(0.5)) out.hat = 'none';
    if (odds(0.5)) out.item = 'none';
    if (['girl', 'child', 'woman'].includes(out.kind) && ['beard', 'tache'].includes(out.face) || (out.kind === 'boy' && out.face === 'beard')) out.face = 'blush';
    return out;
  }

  const spiral = (x) => G('spin', L(`M${x} ${EY}c2.6-3.4-4.4-5-5 0c-.8 6.6 10 6.6 10-.8c0-10-16-9.4-15 1.6`, INK, 2.8));
  /** mood: happy | focus | sweat | dizzy | faint | sleep.  crop: head only, for thumbnails. */
  function draw(raw, { mood = 'happy', still = false, crop = false } = {}) {
    const k = fix(raw), kind = KIND[k.kind], hair = HAIR[k.hair], top = TOP[k.top], hat = HAT[k.hat], face = FACE[k.face];
    const item = ITEM[k.item], col = { skin: SKIN[k.skin], hair: COLOR[k.hairC], top: COLOR[k.topC], brow: k.hairC === 'white' ? COLOR.grey : k.hairC === 'ink' || k.skin === 'ebony' ? INK : COLOR[k.hairC] }, sleeve = top.sleeve || col.top, trousers = top.legs ? col.top : '#3a3648';
    const eyes = mood === 'dizzy' ? pair(spiral) : mood === 'faint' ? pair((x) => L(`M${x - 5} ${EY - 5}L${x + 5} ${EY + 5}M${x + 5} ${EY - 5}L${x - 5} ${EY + 5}`, INK, 3.6))
      : mood === 'sleep' ? pair((x) => L(`M${x - 6} ${EY}Q${x} ${EY + 6} ${x + 6} ${EY}`, INK, 3.4)) : EYES[k.eyes].draw(col);
    const mouth = MOUTH[mood === 'sleep' ? 'oh' : k.mouth]; // moods show in the eyes and sweat drops, so the chosen mouth stays;

    const { sx, sy } = kind, dy = 60 * (1 - sy);
    const inBody = (...n) => S('g', { transform: `translate(${60 * (1 - sx)} ${146 * (1 - sy)}) scale(${sx} ${sy})` }, ...n), onNeck = (...n) => S('g', { transform: `translate(0 ${dy})` }, ...n);
    const headFront = G('head', roundEar(col.skin), P(HEAD, col.skin), L('M63 65Q58 66 60 70', INK, 2.6),
      kind.lines && both(() => L('M37 69L41 71M38 73L42 74', INK, 1.8)),
      face.draw && (k.face === 'beard' || k.face === 'blush' || k.face === 'freckles') && face.draw(col),
      G('eyes', eyes), S('g', { transform: 'translate(61 77) scale(1.22) translate(-61 -76.5)' }, mouth.draw()),
      hair.front?.(col.hair),
      face.draw && !['beard', 'blush', 'freckles'].includes(k.face) && face.draw(col),
      mood === 'focus' && k.face !== 'specs' && FACE.specs.draw(),
      hat.draw?.());
    const arm = (side) => G(`arm ${side}`, side === 'l' ? [limb(45, 92, 35, 109, top.short ? col.skin : sleeve), top.short && limb(45, 92, 42, 97, sleeve), !top.short && C(34, 111, 4.4, col.skin, 3)] : [limb(75, 92, 85, 109, top.short ? col.skin : sleeve), top.short && limb(75, 92, 78, 97, sleeve), !top.short && C(86, 111, 4.4, col.skin, 3), item.draw && G('item', item.draw())]);
    const leg = (side, x) => G(`leg ${side}`, limb(x, 118, x, 137, trousers, 6), P(`M${x - 6} 137H${x + 5}Q${x + 11} 139 ${x + 11} 145H${x - 6}Z`, '#17131c'));
    const book = G('book', P('M38 104L60 109L82 104V123L60 128L38 123Z', '#3b6cf0'), P('M42 102L60 107L78 102V119L60 124L42 119Z', '#fff', INK, 2.6), L('M60 107V124M47 109L55 111M47 114L55 116M65 111L73 109M65 116L73 114', INK, 1.8));

    return S('svg', { viewBox: crop ? `4 ${dy - 8} 112 112` : '0 -14 120 164', class: `char ${mood} ${still ? 'still' : ''}`, 'aria-hidden': 'true' },
      G('all', inBody(top.back?.(col.top)), onNeck(G('head', hair.back?.(col.hair))),
        inBody(leg('l', 51), leg('r', 69)),
        G('trunk', G('brolly', L('M85 80V-18', INK, 4), P('M36 -14Q40 -52 85 -54Q130 -52 134 -14Q122 -24 110 -14Q98 -24 85 -14Q72 -24 60 -14Q48 -24 36 -14Z', '#f04438'), L('M85 -54Q64 -40 60 -14M85 -54Q106 -40 110 -14', INK, 2.6)),
          inBody(arm('l'), top.draw(col.top), arm('r')), onNeck(headFront), inBody(book)),
      ),
      mood === 'sweat' && G('drops', [[14, 34], [106, 40], [12, 62]].map(([x, y], i) => G(`drop d${i}`, P(`M${x} ${y}q-5 8 0 10q5-2 0-10z`, '#6cc3ff', INK, 2.2)))),
      mood === 'sleep' && G('zzz', L('M96 24H106L96 36H106', INK, 3), L('M108 6H115L108 15H115', INK, 2.6)));
  }
  const snack = (id) => S('svg', { viewBox: '0 0 40 40', 'aria-hidden': 'true' }, SNACKS[id].draw());

  /* Poses are classes on any ancestor: walk, run, sit, read, nap, wave, knock, jump, held, lie, climb, dangle, float; swing combines with any resting pose */
  const CSS = `
    .char { display: block; overflow: visible; }
    .char .book, .char .brolly { display: none; } .read .char .item, .held .char .item, .climb .char .item, .float .char .item, .nap .char .item { display: none; }
    .char .all, .char .trunk { transform-origin: 60px 146px; }
    .char .leg { transform-box: view-box; } .char .leg.l { transform-origin: 51px 118px; } .char .leg.r { transform-origin: 69px 118px; }
    .char .arm.l { transform-origin: 45px 92px; } .char .arm.r { transform-origin: 75px 92px; }
    .char .head { transform-origin: 60px 86px; } .char .eyes { transform-origin: 60px 60px; }
    .char .leg, .char .arm, .char .all { transition: transform .22s; }
    .char .look { transform: translate(var(--lx, 0px), var(--ly, 0px)); transition: transform .12s; }
    .char .trunk { animation: c-breathe 2.6s ease-in-out infinite; }
    .char .eyes { animation: c-blink 5s infinite; }
    .char.dizzy .eyes, .char.faint .eyes, .char.sleep .eyes { animation: none; }
    .char.dizzy .head { animation: c-sway 1.4s ease-in-out infinite; }
    .char .drop { animation: c-drip 1.2s ease-in infinite; } .char .d1 { animation-delay: .4s; } .char .d2 { animation-delay: .8s; }
    .char .zzz { animation: c-zzz 2.4s ease-in-out infinite; }
    .walk .char .leg.l, .run .char .leg.l { animation: c-step .5s linear infinite; } .walk .char .leg.r, .run .char .leg.r { animation: c-step .5s linear -.25s infinite; }
    .walk .char .arm.l, .run .char .arm.l { animation: c-swing .5s linear -.25s infinite; } .walk .char .arm.r, .run .char .arm.r { animation: c-swing .5s linear infinite; }
    .walk .char .trunk, .run .char .trunk { animation: c-bounce .25s ease-in-out infinite alternate; }
    .run .char .leg, .run .char .arm { animation-duration: .26s !important; }
    .sit .char .all, .read .char .all, .nap .char .all { transform: translateY(12px); }
    .sit .char .leg.l, .read .char .leg.l, .nap .char .leg.l { transform: rotate(58deg); } .sit .char .leg.r, .read .char .leg.r, .nap .char .leg.r { transform: rotate(-66deg); }
    .read .char .book { display: inline; } .read .char .arm.l { transform: rotate(-48deg); } .read .char .arm.r { transform: rotate(48deg); }
    .read .char .head { animation: c-read 7s ease-in-out infinite; }
    .nap .char .head { animation: c-nod 3s ease-in-out infinite; }
    .wave .char .arm.r { animation: c-wave .42s ease-in-out infinite alternate; }
    .knock .char .arm.r { animation: c-knock .24s ease-in-out infinite alternate; } .knock .char .arm.l { transform: rotate(35deg); }
    .jump .char .arm.l, .held .char .arm.l { transform: rotate(118deg); } .jump .char .arm.r, .held .char .arm.r { transform: rotate(-118deg); }
    .held .char .leg.l { animation: c-step .34s linear infinite; } .held .char .leg.r { animation: c-step .34s linear -.17s infinite; }
    .climb .char .arm.l { animation: c-reach .6s ease-in-out infinite alternate; } .climb .char .arm.r { animation: c-reach2 .6s ease-in-out infinite alternate; }
    .climb .char .leg.l { animation: c-step .6s ease-in-out infinite; } .climb .char .leg.r { animation: c-step .6s ease-in-out -.3s infinite; }
    .dangle .char .arm.l, .dangle .char .arm.r, .dangle .char .leg { animation-play-state: paused; }
    .float .char .brolly { display: inline; } .float .char .arm.r { transform: rotate(-125deg); }
    .float .char .leg.l, .swing .char .leg.l { animation: c-kick 1.7s ease-in-out infinite; transform: none; } .float .char .leg.r, .swing .char .leg.r { animation: c-kick 1.7s ease-in-out -.35s infinite; transform: none; }
    .swing .char .all { transform: none; }
    .lie .char .all { transform: translate(84px, -22px) rotate(-84deg); } .lie .char .trunk { animation: none; }
    .char.still * { animation: none !important; }
    @keyframes c-breathe { 50% { transform: scale(1.012, .982); } }
    @keyframes c-blink { 0%, 95%, 100% { transform: none; } 97.5% { transform: scaleY(.1); } }
    @keyframes c-sway { 0%, 100% { transform: rotate(-7deg); } 50% { transform: rotate(7deg); } }
    @keyframes c-drip { 0% { transform: none; opacity: 0; } 20% { opacity: 1; } 100% { transform: translateY(26px); opacity: 0; } }
    @keyframes c-zzz { 0% { transform: translate(-6px, 8px); opacity: 0; } 40% { opacity: 1; } 100% { transform: translate(4px, -8px); opacity: 0; } }
    @keyframes c-step { 0%, 100% { transform: rotate(30deg); } 50% { transform: rotate(-30deg); } }
    @keyframes c-reach { from { transform: rotate(150deg); } to { transform: rotate(196deg); } }
    @keyframes c-reach2 { from { transform: rotate(-196deg); } to { transform: rotate(-150deg); } }
    @keyframes c-kick { 0%, 100% { transform: rotate(16deg); } 50% { transform: rotate(-18deg); } }
    @keyframes c-swing { 0%, 100% { transform: rotate(28deg); } 50% { transform: rotate(-28deg); } }
    @keyframes c-bounce { to { transform: translateY(-3px); } }
    @keyframes c-read { 0%, 60%, 100% { transform: rotate(5deg); } 70%, 90% { transform: rotate(-4deg); } }
    @keyframes c-nod { 0%, 100% { transform: rotate(6deg); } 50% { transform: rotate(12deg) translateY(2px); } }
    @keyframes c-wave { from { transform: rotate(-105deg); } to { transform: rotate(-145deg); } }
    @keyframes c-knock { from { transform: rotate(-62deg); } to { transform: rotate(-92deg); } }
    @media (prefers-reduced-motion: reduce) { .char * { animation: none !important; transition: none !important; } }`;

  return { PARTS, COLORS, SNACKS, DEFAULT, CSS, fix, random, become, draw, snack };
})();
