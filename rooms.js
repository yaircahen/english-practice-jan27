// The rooms, the things in them and every drawing in the game. Strings only, no DOM access.
// Coordinates: a thing is drawn around its bottom centre (0,0), about 60-110 units wide.
// The front feet of all furniture stand on y=BASE. Behind it is smaller y, in front of it is larger y.
(function (root) {
  'use strict';
  let uidN = 0;
  const BASE = 485, FLOOR = 395;
  const r1 = n => Math.round(n * 10) / 10;

  // ---------- pen: one per svg, keeps gradients and the black-and-white mapping ----------
  const rgb = h => { h = h.slice(1); if (h.length === 3) h = h.replace(/./g, '$&$&'); return [0, 2, 4].map(i => parseInt(h.substr(i, 2), 16)); };
  const hex = a => '#' + a.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  const mix = (a, b, t) => { const x = rgb(a), y = rgb(b); return hex(x.map((v, i) => v + (y[i] - v) * t)); };
  const dk = (c, t) => mix(c, '#04121c', t === undefined ? 0.5 : t);
  const lt = (c, t) => mix(c, '#fff3d6', t === undefined ? 0.35 : t);
  const lum = c => { const x = rgb(c); return (0.3 * x[0] + 0.59 * x[1] + 0.11 * x[2]) / 255; };

  // The whole game is an ink painting: every colour is thinned to a wash. `wash` is for furniture and walls, nearly grey;
  // the things he is asked about keep more of their colour, so that they stand out and are told apart.
  const inks = {};
  const ink = (c, wash) => {
    if (typeof c !== 'string' || c[0] !== '#') return c;
    const k = c + (wash ? 'w' : ''); if (inks[k]) return inks[k];
    const l = lum(c), grey = mix('#22282b', '#f6f3ec', Math.pow(l, wash ? .62 : .8));
    return (inks[k] = mix(grey, lt(c, .1), wash ? .2 : .62));
  };

  function Pen(bw) {
    const id = 'rm' + (++uidN) + '_', defs = [], seen = {};
    const g = { bw: !!bw, id, wash: false }, k = c => (bw ? c : ink(c, g.wash));
    g.def = s => { defs.push(s); };
    g.defs = () => '<defs>' + defs.join('') + '</defs>';
    const grey = c => hex(Array(3).fill(212 + 43 * lum(c)));
    // fill: '#hex' | [from, to] top to bottom | [from, to, 'r'] a lit ball | [from, to, 'h'] left to right
    g.f = fill => {
      if (fill === 'none') return 'none';
      const a = Array.isArray(fill);
      if (bw) return grey(a ? fill[0] : fill);
      if (!a) return k(fill);
      const q = [k(fill[0]), k(fill[1]), fill[2]].join();
      if (!seen[q]) {
        seen[q] = id + 'g' + defs.length;
        const st = `<stop offset="0" stop-color="${k(fill[0])}"/><stop offset="1" stop-color="${k(fill[1])}"/>`;
        defs.push(fill[2] === 'r'
          ? `<radialGradient id="${seen[q]}" cx=".36" cy=".28" r=".8">${st}</radialGradient>`
          : `<linearGradient id="${seen[q]}" x1="0" y1="0" x2="${fill[2] === 'h' ? 1 : fill[2] === 'd' ? .6 : 0}" y2="${fill[2] === 'h' ? 0 : 1}">${st}</linearGradient>`);
      }
      return `url(#${seen[q]})`;
    };
    const paint = (fill, o) => {
      o = o || {};
      if (o.dark) return ` fill="${bw ? '#222' : k(fill)}"`;
      const c = Array.isArray(fill) ? fill[1] : fill;
      const w = o.w === undefined ? 1.8 : o.w;
      const st = w ? ` stroke="${bw ? '#222' : mix(k(o.s || dk(c, .55)), '#1d2326', .55)}" stroke-width="${bw ? Math.max(1.6, w) : w}" stroke-linejoin="round"` : '';
      return ` fill="${g.f(fill)}"${st}`;
    };
    g.p = (d, fill, o) => `<path d="${d}"${paint(fill, o)}/>`;
    g.c = (x, y, r, fill, o) => `<circle cx="${r1(x)}" cy="${r1(y)}" r="${r1(r)}"${paint(fill, o)}/>`;
    g.e = (x, y, rx, ry, fill, o) => `<ellipse cx="${r1(x)}" cy="${r1(y)}" rx="${r1(rx)}" ry="${r1(ry)}"${paint(fill, o)}${o && o.rot ? ` transform="rotate(${o.rot} ${r1(x)} ${r1(y)})"` : ''}/>`;
    g.r = (x, y, w, h, rx, fill, o) => `<rect x="${r1(x)}" y="${r1(y)}" width="${r1(w)}" height="${r1(h)}" rx="${rx}"${paint(fill, o)}/>`;
    // light and shade: colour only
    g.sh = (d, c, op) => bw ? '' : `<path d="${d}" fill="${k(c)}" opacity="${op}"/>`;
    g.se = (x, y, rx, ry, c, op, rot) => bw ? '' : `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${k(c)}" opacity="${op}"${rot ? ` transform="rotate(${rot} ${x} ${y})"` : ''}/>`;
    g.l = (d, c, w, op) => `<path d="${d}" fill="none" stroke="${bw ? '#444' : k(c)}" stroke-width="${bw ? Math.min(w, 1.8) : w}" stroke-linecap="round" stroke-linejoin="round"${op ? ` opacity="${op}"` : ''}/>`;
    g.tube = (d, c, w) => `<path d="${d}" fill="none" stroke="${bw ? '#222' : mix(k(dk(c, .55)), '#1d2326', .55)}" stroke-width="${w + 3}" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${g.f(c)}" stroke-width="${w}" stroke-linecap="round"/>`;
    g.shadow = (x, y, rx, ry, op) => bw ? `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#ddd"/>` : `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#22282b" opacity="${r1((op || .45) * 55) / 100}"/>`;
    g.eye = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${bw ? '#111' : '#1c1420'}"/><circle cx="${x - r * .3}" cy="${y - r * .35}" r="${r1(r * .35)}" fill="#fff"/>`;
    return g;
  }
  const framed = (w, h, g, body) => { g.def(`<clipPath id="${g.id}fr"><rect width="${w}" height="${h}"/></clipPath>`); return svg(w, h, g, `<g clip-path="url(#${g.id}fr)">${body}</g>`); };
  const at = (x, y, s, body, extra) => `<g transform="translate(${r1(x)} ${r1(y)})${s && s !== 1 ? ` scale(${s})` : ''}${extra || ''}">${body}</g>`;
  const svg = (w, h, g, body, label) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" role="img"${label ? ` aria-label="${label}"` : ''}>${g.defs()}${body}</svg>`;

  // ---------- things ----------
  const T = (id, noun, word, n, he) => ({ id, noun, word, n, plural: n > 1, he });
  const things = {
    clock: T('clock', 'clock', 'clock', 1, 'שעון'),
    ball: T('ball', 'ball', 'ball', 1, 'כדור'),
    balls: T('balls', 'ball', 'balls', 3, 'כדורים'),
    book: T('book', 'book', 'book', 1, 'ספר'),
    books: T('books', 'book', 'books', 3, 'ספרים'),
    pillow: T('pillow', 'pillow', 'pillow', 1, 'כרית'),
    sock: T('sock', 'sock', 'sock', 1, 'גרב'),
    socks: T('socks', 'sock', 'socks', 2, 'גרביים'),
    car: T('car', 'car', 'car', 1, 'מכונית'),
    toy: T('toy', 'toy', 'toy', 1, 'צעצוע'),
    toys: T('toys', 'toy', 'toys', 3, 'צעצועים'),
    bag: T('bag', 'bag', 'bag', 1, 'תיק'),
    mouse: T('mouse', 'mouse', 'mouse', 1, 'עכבר')
  };
  const refs = {
    bed: { id: 'bed', word: 'bed', he: 'מיטה' },
    shelf: { id: 'shelf', word: 'shelf', he: 'מדף' },
    box: { id: 'box', word: 'box', he: 'קופסה' },
    mat: { id: 'mat', word: 'mat', he: 'שטיח' },
    wall: { id: 'wall', word: 'wall', he: 'קיר' },
    table: { id: 'table', word: 'table', he: 'שולחן' },
    chair: { id: 'chair', word: 'chair', he: 'כיסא' }
  };
  // drawn size at scale 1: [width, height]
  const SIZE = {
    clock: [82, 90], ball: [74, 74], balls: [98, 88], book: [66, 82], books: [94, 64], pillow: [104, 66], sock: [46, 62], socks: [72, 62],
    car: [106, 60], toy: [62, 92], toys: [122, 90], bag: [76, 92], mouse: [100, 60]
  };
  const SIZE_IN = { balls: [112, 76], books: [96, 82], toys: [122, 90], sock: [46, 74], socks: [72, 74] };

  const A = {}; // the art itself
  A.ball1 = (g, x, r, c) => {
    const k = r / 36, y = -r;
    return at(x, y, k, g.c(0, 0, 36, [lt(c, .35), dk(c, .25), 'r'], { s: dk(c, .6) })
      + g.p('M-34.5 -10Q0 -26 34.5 -10Q37 0 34.5 10Q0 -6 -34.5 10Q-37 0 -34.5 -10Z', ['#fff6e0', '#dcc39a'], { w: 1.2, s: dk(c, .6) })
      + g.p('M0 -30L4 -21L13 -20L6 -14L8 -5L0 -10L-8 -5L-6 -14L-13 -20L-4 -21Z', '#ffd257', { w: 1, s: '#8a5410' })
      + g.sh('M34 -12A36 36 0 1 1 -30 20A40 40 0 0 0 34 -12Z', '#2a0a18', .28)
      + g.se(-14, -23, 8, 4.5, '#fff', .7, -32));
  };
  A.ball = g => A.ball1(g, 0, 36, '#ee5a48');
  A.balls = (g, m) => m === 'in'
    ? at(0, -34, 1, A.ball1(g, 0, 21, '#4aa7e8')) + at(0, -26, 1, A.ball1(g, -35, 21, '#ee5a48') + A.ball1(g, 35, 21, '#8fce5a'))
    : at(0, -39, 1, A.ball1(g, 0, 24, '#4aa7e8')) + A.ball1(g, -24.5, 24, '#ee5a48') + A.ball1(g, 24.5, 24, '#8fce5a');
  A.book1 = (g, c, w, h) => // standing, cover to us, pages on the right edge
    g.p(`M${-w / 2} ${-h + 5}L${w / 2 - 8} ${-h + 5}L${w / 2} ${-h}L${w / 2} -6L${w / 2 - 8} 0L${-w / 2} 0Z`, ['#fff3d4', '#cfb98d'], { s: '#5b4524' })
    + g.l(`M${w / 2 - 5} ${-h + 5}V-4M${w / 2 - 2.5} ${-h + 4}V-6`, '#a58d5e', 1)
    + g.p(`M${-w / 2 + 4} ${-h + 4}H${w / 2 - 8}V0H${-w / 2 + 4}Q${-w / 2 - 1} 0 ${-w / 2 - 1} -5V${-h + 9}Q${-w / 2 - 1} ${-h + 4} ${-w / 2 + 4} ${-h + 4}Z`, [lt(c, .2), dk(c, .22)])
    + g.l(`M${-w / 2 + 8} ${-h + 5}V-1`, dk(c, .45), 2);
  A.book = g => A.book1(g, '#2fa777', 64, 82)
    + g.r(-17, -66, 36, 46, 3, 'none', { s: '#ffdf8c', w: 2 })
    + g.p('M-10 -36Q-6 -46 1 -46Q11 -46 11 -37L16 -42V-30L11 -34Q8 -28 0 -28Q-7 -28 -10 -36Z', '#ffd257', { w: 1.2 }) + g.c(-3, -38, 1.7, '#222', { dark: 1 })
    + g.sh('M-24 -74H-12L-28 -20V-70Z', '#fff', .16);
  A.books = (g, m) => {
    if (m === 'in') return [['#e4574a', -31, 76], ['#3f8fd6', 0, 84], ['#f0ae3a', 31, 72]].map(b => at(b[1], 0, 1,
      g.r(-14, -b[2], 28, b[2], 4, [lt(b[0], .25), dk(b[0], .2), 'h']) + g.l(`M-13 ${-b[2] + 14}H13M-13 ${-b[2] + 20}H13`, '#fff0c4', 2.5))).join('');
    const one = (y, w, x, c, h) => g.r(x - w / 2 + 6, -y - h + 3, w - 8, h - 6, 1, ['#fff6de', '#cdb78a'], { s: '#5b4524', w: 1.4 })
      + g.l(`M${x - w / 2 + 14} ${-y - h / 2 - 1}H${x + w / 2 - 4}M${x - w / 2 + 14} ${-y - h / 2 + 3}H${x + w / 2 - 4}`, '#b49c6c', 1)
      + g.p(`M${x + w / 2} ${-y - h}H${x - w / 2 + 8}Q${x - w / 2} ${-y - h} ${x - w / 2} ${-y - h / 2}Q${x - w / 2} ${-y} ${x - w / 2 + 8} ${-y}H${x + w / 2}V${-y - 4}H${x - w / 2 + 10}Q${x - w / 2 + 5} ${-y - 4} ${x - w / 2 + 5} ${-y - h / 2}Q${x - w / 2 + 5} ${-y - h + 4} ${x - w / 2 + 10} ${-y - h + 4}H${x + w / 2}Z`, [lt(c, .3), c], { w: 1.5 });
    return one(0, 92, 0, '#e4574a', 22) + one(22, 80, -3, '#3f8fd6', 20) + one(42, 86, 3, '#f0ae3a', 21);
  };
  A.pillow = g => // plump, soft corners, the seam of its case at one end and one crease
    g.p('M-40 -1Q-53 0 -51 -13Q-47 -32 -51 -51Q-53 -64 -40 -62Q0 -72 40 -62Q53 -64 51 -51Q47 -32 51 -13Q53 0 40 -1Q0 5 -40 -1Z', ['#ffffff', '#a9c8e2'], { s: '#3c5a78', w: 2.2 })
    + g.sh('M-49 -20Q-53 0 -40 -1Q0 5 40 -1Q53 0 49 -20Q30 -10 0 -10Q-30 -10 -49 -20Z', '#5b84aa', .32) + g.se(-12, -50, 24, 7, '#fff', .9, -4)
    + g.l('M31 -63Q25 -32 31 0', '#6f95b6', 2) + g.l('M-32 -26Q-14 -34 2 -25', '#6f95b6', 2.6);
  A.sock1 = (g, c, c2) => g.p('M-22 -70H14V-42Q15 -31 26 -26Q40 -20 38 -9Q36 0 24 0H-4Q-22 -1 -22 -22Z', [lt(c, .22), dk(c, .2)])
    + g.p('M-22 -56H14V-46H-22Z', c2, { w: 0 }) + g.p('M-22 -38H15Q17 -32 21 -29H-22Z', c2, { w: 0 })
    + g.p('M26 -26Q40 -20 38 -9Q36 0 24 0H18Q16 -16 26 -26Z', c2, { w: 1.2 }) + g.p('M-22 -20Q-10 -18 -7 0H-4Q-22 -1 -22 -20Z', c2, { w: 1.2 })
    + g.r(-25, -86, 42, 18, 5, [lt(c2, .3), c2]) + g.l('M-17 -83V-72M-9 -83V-72M-1 -83V-72M7 -83V-72', dk(c2, .3), 1.6)
    + g.sh('M4 -68H14V-42Q15 -31 26 -26L20 -20Q4 -26 4 -44Z', '#04121c', .16);
  A.sock = (g, m) => at(-5, m === 'in' ? -12 : 0, .72, A.sock1(g, '#22a6b8', '#ffc94f'));
  A.socks = (g, m) => at(0, m === 'in' ? -12 : 0, .72, at(-26, 0, 1, A.sock1(g, '#22a6b8', '#ffc94f')) + at(24, 0, 1, A.sock1(g, '#22a6b8', '#ffc94f'), ' rotate(4)'));
  A.car = g => g.p('M-28 -34Q-22 -58 -10 -58H12Q24 -58 34 -34Z', ['#ffe07a', '#e0a020'])
    + g.p('M-20 -35Q-16 -51 -8 -51H0V-35Z', ['#d9f6ff', '#6fb4cc'], { w: 1.4 }) + g.p('M5 -51H11Q19 -51 26 -35H5Z', ['#d9f6ff', '#6fb4cc'], { w: 1.4 })
    + g.p('M-52 -14V-26Q-51 -35 -38 -36H34Q50 -35 52 -22V-14Q52 -10 47 -10H-47Q-52 -10 -52 -14Z', ['#ffd44d', '#d98a16'])
    + g.l('M2 -35V-14M-50 -22H50', '#9a5c08', 1.4) + g.c(48, -25, 4, '#fff7cf', { w: 1.2 }) + g.r(-53, -28, 5, 8, 2, '#e4452f', { w: 1 })
    + g.sh('M-34 -34H30Q40 -34 45 -30H-42Q-40 -34 -34 -34Z', '#fff', .45)
    + [-29, 29].map(x => g.c(x, -12, 12, ['#4a5058', '#15191f'], { s: '#0a0c10' }) + g.c(x, -12, 5, '#dfe6ea', { w: 1 })).join('');
  A.toy = g => A.robot(g);
  A.teddy = g =>
    g.c(-21, -78, 10, ['#d99a55', '#a5642a'], {}) + g.c(21, -78, 10, ['#d99a55', '#a5642a'], {}) + g.c(-21, -77, 5, '#f7cf9c', { w: 0 }) + g.c(21, -77, 5, '#f7cf9c', { w: 0 })
    + g.e(0, -22, 25, 23, ['#dd9f5a', '#9c5c26', 'r']) + g.e(0, -20, 14, 14, '#f7cf9c', { w: 0 })
    + g.e(-26, -28, 8, 14, ['#d99a55', '#a5642a'], { rot: 28 }) + g.e(26, -28, 8, 14, ['#d99a55', '#a5642a'], { rot: -28 })
    + g.e(-22, -10, 14, 11, ['#d99a55', '#a5642a']) + g.e(22, -10, 14, 11, ['#d99a55', '#a5642a']) + g.e(-24, -9, 7, 6, '#f7cf9c', { w: 0 }) + g.e(24, -9, 7, 6, '#f7cf9c', { w: 0 })
    + g.e(0, -61, 27, 23, ['#e6ab66', '#a8662b', 'r']) + g.e(0, -53, 12, 9, '#ffe3bd', { w: 1 }) + g.eye(-10, -65, 3.6) + g.eye(10, -65, 3.6)
    + g.e(0, -57, 4.5, 3, '#4a2412', { dark: 1 }) + g.l('M0 -54V-50M-5 -49Q0 -45 5 -49', '#4a2412', 1.8)
    + g.p('M0 -37L-12 -43V-30ZM0 -37L12 -43V-30Z', '#e4452f', { w: 1.4 }) + g.c(0, -37, 3.5, '#ff7a5c', { w: 1.2 });
  A.robot = g => g.l('M0 -74V-84', '#cfd8dc', 2.5) + g.c(0, -86, 4, '#ff6a4d', { w: 1.2 }) + g.r(-14, -14, 11, 14, 2, ['#8fa3ad', '#56666f']) + g.r(3, -14, 11, 14, 2, ['#8fa3ad', '#56666f'])
    + g.tube('M-20 -40L-28 -24M20 -40L28 -24', '#8fa3ad', 5) + g.r(-19, -46, 38, 34, 5, ['#7fe0c4', '#2d9a84']) + g.r(-16, -75, 32, 27, 6, ['#a6f0d8', '#3aa88f'])
    + g.c(-7, -62, 5, '#fff7cf', { w: 1.2 }) + g.c(7, -62, 5, '#fff7cf', { w: 1.2 }) + g.eye(-7, -62, 2.4) + g.eye(7, -62, 2.4) + g.r(-8, -55, 16, 3.5, 1, '#174c42', { dark: 1 })
    + g.r(-11, -38, 22, 13, 2, '#0f3f4a', { w: 1 }) + g.c(-5, -31.5, 2.6, '#ffd257', { w: 0 }) + g.c(4, -31.5, 2.6, '#ff6a4d', { w: 0 });
  A.duck = g => g.p('M-28 -20Q-30 -34 -24 -32Q-16 -24 -2 -28Q-10 -36 -6 -46Q0 -56 12 -54Q24 -50 22 -38Q20 -32 18 -28Q28 -22 24 -10Q18 0 -4 0Q-26 0 -28 -20Z', ['#ffe680', '#e8a51e'])
    + g.p('M21 -46Q32 -46 34 -41Q30 -36 21 -38Z', '#ff8436', { w: 1.3 }) + g.eye(12, -45, 3) + g.p('M-14 -20Q-2 -26 8 -18Q2 -6 -10 -10Q-16 -14 -14 -20Z', '#f2b93a', { w: 1.2 });
  A.toys = (g, m) => at(38, 0, .92, A.robot(g)) + at(-30, 0, .98, A.teddy(g)) + at(9, m === 'in' ? -30 : 0, .74, A.duck(g));
  A.bag = g => g.tube('M-11 -80Q-11 -90 0 -90Q11 -90 11 -80', '#7c2146', 5)
    + g.p('M-34 -8L-31 -56Q-29 -82 0 -82Q29 -82 31 -56L34 -8Q34 0 26 0H-26Q-34 0 -34 -8Z', ['#e8588a', '#a02a5c'])
    + g.sh('M14 -80Q30 -76 31 -56L34 -8Q34 0 26 0H18Q26 -40 14 -80Z', '#2a0418', .22)
    + g.p('M-31 -56Q-29 -82 0 -82Q29 -82 31 -56Q16 -46 0 -46Q-16 -46 -31 -56Z', ['#f78bb0', '#c23f74'])
    + g.r(-23, -36, 46, 28, 7, ['#f27ba4', '#b83a6c']) + g.l('M-19 -28H19', '#7c2146', 1.8)
    + g.r(-5, -54, 10, 15, 3, ['#ffe08a', '#d79a2a'], { w: 1.3 }) + g.se(-14, -70, 8, 4, '#fff', .35, -25);
  A.mouse = g => g.l('M-34 -10Q-58 -6 -52 -26Q-48 -40 -38 -34', '#e79aa0', 4)
    + g.e(-12, 0, 8, 4, '#f3b0b2', { w: 1.2 }) + g.e(16, 0, 8, 4, '#f3b0b2', { w: 1.2 })
    + g.p('M-40 -4Q-44 -44 -8 -46Q14 -46 26 -38Q48 -30 49 -18Q46 -6 26 -2Q0 3 -40 -4Z', ['#e3e0e6', '#8f8c9c'])
    + g.sh('M-40 -4Q0 3 26 -2Q46 -6 49 -18Q30 -10 -6 -12Q-28 -12 -41 -18Z', '#22203a', .2)
    + g.c(8, -45, 13, ['#d6d2dc', '#8f8c9c']) + g.c(9, -44, 7.5, '#f6b3b8', { w: 0 }) + g.c(24, -42, 9, ['#e3e0e6', '#9a97a6']) + g.c(25, -41, 5, '#f6b3b8', { w: 0 })
    + g.eye(31, -26, 4) + g.c(49, -19, 4, '#ff7d86', { w: 1.2 }) + g.l('M42 -16L54 -11M42 -18L56 -18M36 -10Q40 -7 44 -10', '#4d495c', 1.3);
  A.clock = (g, m) => (m === 'wall' ? '' : g.tube('M-20 -10L-28 -1M20 -10L28 -1', '#b8791e', 6) + g.tube('M-6 -84Q0 -93 6 -84', '#b8791e', 4))
    + at(0, -45, 1, g.c(0, 0, 39, ['#ffd977', '#a8661a', 'r']) + g.c(0, 0, 31, ['#fffbea', '#ecd6a4', 'r'], { w: 1.6 })
      + Array.from({ length: 12 }, (_, i) => { const a = i * Math.PI / 6, q = i % 3 ? 25 : 22; return `M${r1(q * Math.sin(a))} ${r1(-q * Math.cos(a))}L${r1(28 * Math.sin(a))} ${r1(-28 * Math.cos(a))}`; }).map((d, i) => g.l(d, '#4a3010', i % 3 ? 1.4 : 3)).join('')
      + g.l('M0 0L-11 -9', '#3a2410', 4) + g.l('M0 0L8 -20', '#3a2410', 3) + g.c(0, 0, 3.5, '#e4452f', { w: 1 }) + g.se(-16, -28, 11, 4, '#fff', .6, -30));

  // ---------- finds: what comes up from the deep, each in a diving helmet ----------
  // Rewards for his own cabin. They stay out of `things` and out of every `fits`: those feed the test cards.
  const Q = (id, noun, word, n, he) => ({ ['f-' + id]: { id: 'f-' + id, noun, word, n, plural: n > 1, he } });
  const finds = Object.assign({},
    Q('sheep', 'sheep', 'sheep', 3, 'שלוש כבשים'), Q('geese', 'goose', 'geese', 2, 'שני אווזים'), Q('children', 'child', 'children', 3, 'שלושה ילדים'),
    Q('men', 'man', 'men', 2, 'שני גברים'), Q('women', 'woman', 'women', 3, 'שלוש נשים'), Q('teeth', 'tooth', 'teeth', 4, 'ארבע שיניים'),
    Q('feet', 'foot', 'feet', 2, 'שתי כפות רגליים'), Q('monkeys', 'monkey', 'monkeys', 3, 'שלושה קופים'), Q('babies', 'baby', 'babies', 4, 'ארבעה תינוקות'),
    Q('tomatoes', 'tomato', 'tomatoes', 3, 'שלוש עגבניות'), Q('potatoes', 'potato', 'potatoes', 4, 'ארבעה תפוחי אדמה'), Q('foxes', 'fox', 'foxes', 2, 'שני שועלים'),
    Q('deer', 'deer', 'deer', 1, 'אייל'), Q('crab', 'crab', 'crab', 1, 'סרטן'), Q('turkey', 'turkey', 'turkey', 1, 'תרנגול הודו'),
    Q('princess', 'princess', 'princess', 1, 'נסיכה'), Q('bunny', 'bunny', 'bunny', 1, 'ארנבון'), Q('hero', 'hero', 'hero', 1, 'גיבור'),
    Q('witch', 'witch', 'witch', 1, 'מכשפה'), Q('wolf', 'wolf', 'wolf', 1, 'זאב'), Q('butterfly', 'butterfly', 'butterfly', 1, 'פרפר'),
    Q('cowboy', 'cowboy', 'cowboy', 1, 'קאובוי'), Q('sandwich', 'sandwich', 'sandwich', 1, 'כריך'), Q('pony', 'pony', 'pony', 1, 'פוני'));
  // the emoji are the ones in stock.js; the goose is our own drawing
  const FACE = { sheep: '🐑', children: '🧒', men: '👨', women: '👩', teeth: '🦷', feet: '🦶', monkeys: '🐒', babies: '👶', tomatoes: '🍅', potatoes: '🥔', foxes: '🦊', deer: '🦌', crab: '🦀', turkey: '🦃',
    princess: '👸', bunny: '🐰', hero: '🦸', witch: '🧙‍♀️', wolf: '🐺', butterfly: '🦋', cowboy: '🤠', sandwich: '🥪', pony: '🐴' };
  const look = t => things[t] || finds[t];
  // by how many: the radius of its round, and where each one stands, the ones at the back first
  const PACK = { 1: [38, [[0, 0]]], 2: [27, [[-27.5, 0], [27.5, 0]]], 3: [26, [[0, -40], [-26.5, 0], [26.5, 0]]], 4: [24.5, [[-25, -43], [25, -43], [-25, 0], [25, 0]]] };
  const PACK_SIZE = { 1: [78, 84], 2: [110, 62], 3: [106, 98], 4: [100, 98] }, LIFT = 26;
  Object.values(finds).forEach(f => { const z = PACK_SIZE[f.n]; SIZE[f.id] = z; SIZE_IN[f.id] = [z[0], z[1] + LIFT]; });
  function plaque(g, r, face, dark) { // a round of paper in a ring of ink, on a little red stand at (0,0)
    const k = r / 38, y = -46;
    const pic = dark ? `<text x="0" y="${y + 14}" text-anchor="middle" font-family="Verdana, sans-serif" font-size="38" font-weight="700" fill="#5d6468" opacity=".6">?</text>`
      : face === 'goose' ? at(-29, y - 30, .58, A.goose(g).replace(/<ellipse[^>]*\/>/, ''))
        : `<text x="0" y="${y + 16.5}" text-anchor="middle" direction="ltr" font-family="'Apple Color Emoji', 'Segoe UI Emoji', 'Noto Color Emoji', sans-serif" font-size="46">${face}</text>`;
    return at(0, 0, Math.round(k * 1000) / 1000, `<circle cx="0" cy="${y}" r="35" fill="${dark ? '#c9c9c5' : '#faf7f0'}"/><path d="M-23 -15Q0 -4 23 -15L27 -4Q27 0 21 0H-21Q-27 0 -27 -4Z" fill="${dark ? '#8d9394' : '#a63c2e'}" stroke="#23292c" stroke-width="1.6"/>` + pic
      + `<path d="M12 ${y - 34}A36 36 0 1 0 31 ${y - 18}" fill="none" stroke="#23292c" stroke-width="5" stroke-linecap="round" opacity=".88"/><path d="M20 ${y - 33}A39 39 0 1 0 35 ${y - 12}" fill="none" stroke="#23292c" stroke-width="1.4" stroke-linecap="round" opacity=".5"/>`);
  }
  const drawFind = (g, id, m, dark) => {
    const f = finds[id], p = PACK[f.n], s = p[1].map(q => at(q[0], q[1], 1, plaque(g, p[0], FACE[id.slice(2)] || 'goose', dark))).join('');
    return m === 'in' ? at(0, -LIFT, 1, s) : s;
  };
  function find(id, opts) {
    if (!finds[id]) return '';
    const g = Pen(), dark = !!(opts && opts.dark), z = SIZE[id], k = Math.min(112 / z[0], 98 / z[1]);
    return svg(120, 106, g, at(60, 102, r1(k * 100) / 100, g.shadow(0, -1, z[0] * .46, 5, .4) + drawFind(g, id, '', dark)), dark ? '' : finds[id].word);
  }

  // ---------- furniture ----------
  const WOOD = '#b9743c';
  const R = {};
  const wood = (c, d) => [lt(c || WOOD, .18), dk(c || WOOD, d === undefined ? .3 : d)];
  R.bed = (g, o) => {
    const { x0, x1, b, head, d0, d1 } = o, top = b - 140, w = x1 - x0, hx = head === 'L' ? x0 : x1 - 30, fx = head === 'L' ? x1 - 22 : x0;
    let s = g.shadow((x0 + x1) / 2, b - 6, w / 2 + 12, 20, .5);
    if (!g.bw) s += `<rect x="${x0 + 14}" y="${b - 92}" width="${w - 28}" height="82" fill="#03121a" opacity=".5"/>`;
    s += g.r(x0 + 34, b - 90, 10, 70, 2, dk(WOOD, .6), { w: 1.2 }) + g.r(x1 - 44, b - 90, 10, 70, 2, dk(WOOD, .6), { w: 1.2 });
    // the board along the far side, then the mattress, seen a little from above
    s += g.r(x0 + 16, top - 27, w - 32, 22, 3, wood(dk(WOOD, .2)));
    s += g.p(`M${x0 + 24} ${top + 16}L${x0 + 34} ${top - 14}H${x1 - 30}L${x1 - 18} ${top + 16}Z`, ['#fff4dc', '#e6d3ae'], { s: '#6d5530' });
    s += g.r(x0 + 16, top + 14, w - 30, 30, 8, ['#f6e7c8', '#c3a678'], { s: '#6d5530' });
    s += g.r(x0 + 12, b - 102, w - 24, 16, 3, wood());
    // blanket: over the top, and hanging to the floor on one side
    // it covers the whole mattress: a pale strip at the head end would read as a second pillow
    const q0 = head === 'L' ? x0 + 34 : x0 + 20, q1 = head === 'L' ? x1 - 20 : x1 - 34, c = o.c || '#c8433f';
    s += g.p(`M${q0} ${top + 14}L${q0 + 8} ${top - 15}H${q1 - 6}L${q1} ${top + 14}V${top + 38}Q${(q0 + q1) / 2} ${top + 46} ${q0} ${top + 38}Z`, [lt(c, .22), dk(c, .25)]);
    s += g.l(`M${q0 + 1} ${top + 13}H${q1}`, lt(c, .45), 2, .6) + g.l(`M${q0 + 3} ${top + 27}Q${(q0 + q1) / 2} ${top + 34} ${q1 - 2} ${top + 27}`, '#ffd98a', 4);
    s += g.p(`M${d0} ${top + 13}H${d1}L${d1 + 3} ${b - 8}Q${(d0 * .3 + d1 * .7)} ${b - 1} ${(d0 + d1) / 2} ${b - 7}Q${(d0 * .7 + d1 * .3)} ${b - 13} ${d0 - 1} ${b - 6}Z`, [lt(c, .15), dk(c, .38)]);
    s += g.l(`M${d0 + 1} ${top + 13}H${d1 - 1}`, lt(c, .45), 2.5, .7) + g.l(`M${d0} ${b - 24}Q${(d0 + d1) / 2} ${b - 18} ${d1 + 1} ${b - 24}M${d0} ${b - 36}Q${(d0 + d1) / 2} ${b - 30} ${d1 + 1} ${b - 36}`, '#ffd98a', 4);
    s += g.l([.28, .55, .8].map(t => `M${r1(d0 + (d1 - d0) * t)} ${top + 24}Q${r1(d0 + (d1 - d0) * t - 4)} ${b - 70} ${r1(d0 + (d1 - d0) * t + 1)} ${b - 44}`).join(''), dk(c, .5), 2, .6);
    // footboard, headboard
    s += g.p(`M${fx} ${b}V${top - 18}Q${fx + 11} ${top - 32} ${fx + 22} ${top - 18}V${b}Z`, [lt(WOOD, .3), dk(WOOD, .3)]);
    s += g.p(`M${hx} ${b}V${top - 62}Q${hx} ${top - 80} ${hx + 15} ${top - 80}Q${hx + 30} ${top - 80} ${hx + 30} ${top - 62}V${b}Z`, [lt(WOOD, .35), dk(WOOD, .3)]);
    s += g.l(`M${hx + 9} ${top - 58}V${b - 12}M${hx + 21} ${top - 58}V${b - 12}`, dk(WOOD, .45), 1.6, .7) + g.c(hx + 15, top - 82, 9, ['#ffe08a', '#b8791e', 'r']) + g.c(fx + 11, top - 27, 7, ['#ffe08a', '#b8791e', 'r']);
    return s;
  };
  R.table = (g, o) => {
    const { x0, x1, b } = o, t = b - (o.h || 150), w = x1 - x0;
    let s = g.shadow((x0 + x1) / 2, b - 6, w / 2, 16, .42);
    s += g.r(x0 + 34, t + 26, 11, b - t - 46, 2, dk(WOOD, .6), { w: 1.2 }) + g.r(x1 - 45, t + 26, 11, b - t - 46, 2, dk(WOOD, .6), { w: 1.2 });
    s += g.p(`M${x0} ${t + 12}L${x0 + 20} ${t - 14}H${x1 - 20}L${x1} ${t + 12}Z`, [lt(WOOD, .5), lt(WOOD, .12)]) + g.l(`M${x0 + 26} ${t - 3}H${x1 - 40}M${x0 + 60} ${t + 5}H${x1 - 22}`, dk(WOOD, .25), 1.4, .5);
    s += g.r(x0 + 14, t + 26, w - 28, 16, 2, wood(dk(WOOD, .22)));
    for (const lx of [x0 + 12, x1 - 28]) s += g.p(`M${lx} ${t + 26}H${lx + 16}L${lx + 14} ${b - 8}Q${lx + 16} ${b} ${lx + 8} ${b}Q${lx} ${b} ${lx + 2} ${b - 8}Z`, [lt(WOOD, .25), dk(WOOD, .3), 'h']) + g.l(`M${lx + 1} ${t + 58}H${lx + 15}M${lx + 1} ${t + 64}H${lx + 15}`, dk(WOOD, .5), 1.6);
    s += g.r(x0 - 2, t + 11, w + 4, 16, 4, wood());
    return s;
  };
  R.chair = (g, o) => {
    const { x0, x1, b } = o, w = x1 - x0, cx = (x0 + x1) / 2, c = '#c98a45';
    let s = g.shadow(cx, b - 6, w / 2 + 4, 13, .42);
    s += g.r(x0 + 20, b - 66, 8, 48, 2, dk(c, .6), { w: 1.2 }) + g.r(x1 - 28, b - 66, 8, 48, 2, dk(c, .6), { w: 1.2 });
    s += g.p(`M${x0 + 6} ${b - 96}V${b - 214}Q${x0 + 6} ${b - 228} ${x0 + 20} ${b - 228}Q${cx} ${b - 240} ${x1 - 20} ${b - 228}Q${x1 - 6} ${b - 228} ${x1 - 6} ${b - 214}V${b - 96}Z`, wood(c));
    s += g.r(x0 + 20, b - 216, w - 40, 100, 12, ['#3f9aa8', '#1d5a6b']) + g.l(`M${cx - 14} ${b - 178}L${cx} ${b - 166}L${cx + 14} ${b - 178}M${cx - 14} ${b - 152}L${cx} ${b - 140}L${cx + 14} ${b - 152}`, '#7fd0d6', 2, .5);
    s += g.p(`M${x0 - 1} ${b - 84}L${x0 + 10} ${b - 106}H${x1 - 10}L${x1 + 1} ${b - 84}Z`, [lt(c, .4), c]);
    s += g.r(x0 - 3, b - 85, w + 6, 20, 5, wood(c)) + g.p(`M${x0 + 8} ${b - 87}L${x0 + 17} ${b - 103}H${x1 - 17}L${x1 - 8} ${b - 87}Q${cx} ${b - 82} ${x0 + 8} ${b - 87}Z`, ['#58b4bf', '#2b7686'], { w: 1.4 });
    for (const lx of [x0, x1 - 13]) s += g.p(`M${lx} ${b - 66}H${lx + 13}L${lx + 11} ${b}H${lx + 2}Z`, [lt(c, .2), dk(c, .3), 'h']);
    return s;
  };
  R.boxBack = (g, o) => {
    const { x0, x1, b } = o, c = '#d19a56', y = b - 95;
    return g.shadow((x0 + x1) / 2, b - 4, (x1 - x0) / 2 + 12, 13, .45)
      + g.p(`M${x0} ${y}L${x0 + 18} ${y - 30}H${x1 - 18}L${x1} ${y}V${y + 26}H${x0}Z`, ['#5d3a1c', '#2c1a0d'], { s: '#23140a' })
      + g.p(`M${x0 + 18} ${y - 30}H${x1 - 18}V${y - 22}H${x0 + 18}Z`, lt(c, .3), { w: 1.4, s: '#4a2d12' });
  };
  R.boxFront = (g, o) => {
    const { x0, x1, b } = o, c = '#d19a56', y = b - 95, w = x1 - x0, cx = (x0 + x1) / 2;
    return g.p(`M${x0} ${y}L${x0 + 18} ${y - 30}L${x0 + 25} ${y - 28}L${x0 + 9} ${y + 3}Z`, [lt(c, .4), c], { s: '#4a2d12', w: 1.4 }) + g.p(`M${x1} ${y}L${x1 - 18} ${y - 30}L${x1 - 25} ${y - 28}L${x1 - 9} ${y + 3}Z`, [lt(c, .25), dk(c, .15)], { s: '#4a2d12', w: 1.4 })
      + [0, 1, 2].map(i => g.r(x0, y + i * 32, w, 31, 3, [lt(c, .25 - i * .1), dk(c, .16 + i * .07)], { s: '#4a2d12' })).join('')
      + g.l(`M${x0 + 26} ${y + 13}Q${cx - 20} ${y + 8} ${x1 - 40} ${y + 14}M${x0 + 34} ${y + 47}Q${cx} ${y + 52} ${x1 - 24} ${y + 46}M${x0 + 24} ${y + 80}Q${cx} ${y + 75} ${x1 - 36} ${y + 81}`, dk(c, .35), 1.5, .6)
      + g.r(x0 + 3, y - 1, 15, 97, 2, [lt(c, .32), dk(c, .2)], { s: '#4a2d12' }) + g.r(x1 - 18, y - 1, 15, 97, 2, [lt(c, .2), dk(c, .28)], { s: '#4a2d12' })
      + [y + 14, y + 47, y + 80].map(v => g.c(x0 + 10.5, v, 2.4, '#4a2d12', { dark: 1 }) + g.c(x1 - 10.5, v, 2.4, '#4a2d12', { dark: 1 })).join('')
      + g.l(`M${x0 + 2} ${y + 1}H${x1 - 2}`, '#ffe2ab', 2.5, .8);
  };
  R.shelf = (g, o) => {
    const { x0, x1, y } = o;
    return (g.bw ? '' : `<path d="M${x0 + 10} ${y + 16}H${x1 - 6}L${x1 - 26} ${y + 46}H${x0 + 34}Z" fill="#010d14" opacity=".35"/>`)
      + [x0 + 34, x1 - 46].map(x => g.p(`M${x} ${y + 14}H${x + 12}V${y + 52}Q${x + 6} ${y + 58} ${x} ${y + 52}Z`, wood(dk(WOOD, .15))) + g.l(`M${x + 6} ${y + 20}V${y + 46}`, lt(WOOD, .3), 1.6, .6)).join('')
      + g.p(`M${x0} ${y + 4}L${x0 + 12} ${y - 9}H${x1 - 12}L${x1} ${y + 4}Z`, [lt(WOOD, .5), lt(WOOD, .2)]) + g.r(x0 - 2, y + 3, x1 - x0 + 4, 15, 3, wood());
  };
  R.mat = (g, o) => {
    const { cx, y, w } = o, h = 24, a = cx - w / 2, z = cx + w / 2, fr = [];
    for (let i = 0; i <= 8; i++) { const t = i / 8, yy = y - h + t * 2 * h, l = a + 18 - 18 * t, r = z - 18 + 18 * t; fr.push(`M${r1(l)} ${r1(yy)}h-9M${r1(r)} ${r1(yy)}h9`); }
    const band = (u, v, c) => { const X = (t, s) => r1(cx + (w * t) * (s < 0 ? (w - 36) / w : 1)); return g.p(`M${X(u, -1)} ${y - h}H${X(v, -1)}L${X(v, 1)} ${y + h}H${X(u, 1)}Z`, c, { w: 0 }); };
    return g.shadow(cx, y + h, w / 2 + 6, 7, .35) + g.l(fr.join(''), '#ffe2ab', 2.4)
      + g.p(`M${a + 18} ${y - h}H${z - 18}L${z} ${y + h}H${a}Z`, ['#5f4bb0', '#7d63d0'], { s: '#1f1547' })
      + band(-.42, -.35, '#ffc94f') + band(-.31, -.27, '#f3e6cf') + band(.27, .31, '#f3e6cf') + band(.35, .42, '#ffc94f')
      + g.p(`M${cx} ${y - 17}L${cx + 34} ${y}L${cx} ${y + 18}L${cx - 34} ${y}Z`, '#ff8f6b', { w: 1.4 }) + g.p(`M${cx} ${y - 9}L${cx + 18} ${y}L${cx} ${y + 10}L${cx - 18} ${y}Z`, '#ffe2ab', { w: 1.2 });
  };

  // ---------- the wall, the floor and the window: a house by the water ----------
  const LOOK = { cabin: { moon: [215, 150, 58], lamp: [545, 92] }, galley: { moon: [880, 128, 54], lamp: [440, 92] }, hold: { moon: [210, 150, 54], lamp: [560, 92] } };
  // the wash on the wall. The first one is the room as it is. bed: the colour of the cover that goes with it
  const TINT = { plum: { wall: ['#cdbfd2', '#e6dde6'], bed: '#d19a2e' }, coral: { wall: ['#dcbab3', '#efdfd9'], bed: '#2f8f9a' }, kelp: { wall: ['#bfcbb4', '#e2e7d8'], bed: '#8a4fa0' } };
  const tints = [{ id: 'sea', he: 'נייר' }, { id: 'plum', he: 'שזיף' }, { id: 'coral', he: 'פריחה' }, { id: 'kelp', he: 'במבוק' }];
  // a round window: the sun over the hills, and a branch
  const moon = (g, x, y, r) => {
    g.def(`<clipPath id="${g.id}mn"><circle cx="${x}" cy="${y}" r="${r}"/></clipPath>`);
    return `<circle cx="${x}" cy="${y}" r="${r}" fill="#efeee9"/><g clip-path="url(#${g.id}mn)"><circle cx="${x + r * .3}" cy="${y - r * .2}" r="${r * .32}" fill="#b8402f" opacity=".75"/><path d="M${x - r} ${y + r * .5}Q${x - r * .5} ${y} ${x - r * .1} ${y + r * .4}Q${x + r * .4} ${y + r * .05} ${x + r} ${y + r * .5}V${y + r}H${x - r}Z" fill="#6f777a" opacity=".6"/>`
      + `<path d="M${x - r} ${y - r * .5}Q${x - r * .4} ${y - r * .55} ${x - r * .05} ${y - r * .2}" fill="none" stroke="#23292c" stroke-width="3.5"/>${[[-.6, -.6, 8], [-.35, -.42, 9], [-.12, -.3, 7], [-.45, -.7, 6], [-.02, -.12, 5]].map(q => `<circle cx="${r1(x + r * q[0])}" cy="${r1(y + r * q[1])}" r="${q[2]}" fill="#cf9aa3" opacity=".85"/>`).join('')}</g>`
      + `<circle cx="${x}" cy="${y}" r="${r + 5}" fill="none" stroke="#2b3235" stroke-width="10"/><circle cx="${x}" cy="${y}" r="${r + 5}" fill="none" stroke="#7b8285" stroke-width="2" opacity=".6"/>`;
  };
  const lantern = (x, y) => `<path d="M${x} 0V${y - 38}" stroke="#2b3235" stroke-width="3"/><path d="M${x - 14} ${y - 36}H${x + 14}Q${x + 32} ${y - 6} ${x + 14} ${y + 26}H${x - 14}Q${x - 32} ${y - 6} ${x - 14} ${y - 36}Z" fill="#c8604f" stroke="#2b3235" stroke-width="2"/><path d="M${x - 21} ${y - 22}H${x + 21}M${x - 23} ${y - 6}H${x + 23}M${x - 21} ${y + 11}H${x + 21}" stroke="#2b3235" stroke-width="1.3" opacity=".6"/><path d="M${x - 13} ${y - 38}H${x + 13}M${x - 13} ${y + 28}H${x + 13}" stroke="#2b3235" stroke-width="6" stroke-linecap="round"/><path d="M${x} ${y + 30}V${y + 48}" stroke="#a63c2e" stroke-width="3"/>`;
  function backdrop(g, id, tint) {
    if (g.bw) return `<rect width="1000" height="620" fill="#fff"/><path d="M0 ${FLOOR}H1000" stroke="#777" stroke-width="2"/>`;
    const L = LOOK[id], wall = tint ? tint.wall : ['#cfcfcb', '#e9e7e1'], u = g.id;
    g.def(`<linearGradient id="${u}wl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${wall[0]}"/><stop offset="1" stop-color="${wall[1]}"/></linearGradient><linearGradient id="${u}fl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#aaa79d"/><stop offset="1" stop-color="#d9d5ca"/></linearGradient>`);
    const l = (d, w, op) => `<path d="${d}" fill="none" stroke="#2b3235" stroke-width="${w}" opacity="${op}" stroke-linecap="round"/>`;
    let s = `<rect width="1000" height="${FLOOR}" fill="url(#${u}wl)"/>`, d = '';
    s += `<path d="M0 60Q240 20 480 74T1000 50V150Q700 190 460 130T0 170Z" fill="#fff" opacity=".22"/>`;
    if (id === 'cabin') { for (let x = 125; x < 1000; x += 125) d += `M${x} 0V${FLOOR - 16}`; s += l(d, 2, .2) + l(`M0 250H1000`, 2, .2); }
    if (id === 'galley') { for (let x = 50; x < 1000; x += 50) d += `M${x} 254V${FLOOR - 16}`; s += `<rect y="246" width="1000" height="140" fill="#8b9190" opacity=".22"/>` + l(d, 1.8, .28) + l('M0 246H1000', 7, .5); }
    if (id === 'hold') s += [90, 330, 690, 940].map(x => `<rect x="${x - 13}" width="26" height="${FLOOR}" fill="#7e8485" opacity=".5"/>` + l(`M${x - 13} 0V${FLOOR}M${x + 13} 0V${FLOOR}`, 2, .5)).join('') + l('M0 26H1000', 9, .35);
    s += `<rect y="${FLOOR}" width="1000" height="${620 - FLOOR}" fill="url(#${u}fl)"/>`; d = '';
    for (let x = -900; x <= 1900; x += 280) d += `M${500 + (x - 500) * .55} ${FLOOR}L${x} 620`;
    s += l(d, 2.5, .22) + l('M0 500H1000', 2, .12) + l(`M0 ${FLOOR - 7}H1000`, 13, .62);
    return s + moon(g, ...L.moon) + lantern(...L.lamp);
  }

  // ---------- rooms ----------
  const GEO = {
    cabin: { bed: { x0: 70, x1: 440, b: BASE, head: 'L', d0: 100, d1: 306 }, shelf: { x0: 640, x1: 925, y: 215 }, box: { x0: 640, x1: 785, b: BASE }, mat: { cx: 385, y: 582, w: 190 } },
    galley: { table: { x0: 308, x1: 592, b: BASE, h: 130 }, chair: { x0: 735, x1: 845, b: BASE }, box: { x0: 112, x1: 242, b: BASE }, shelf: { x0: 80, x1: 330, y: 212 } },
    hold: { bed: { x0: 632, x1: 984, b: BASE, head: 'R', d0: 750, d1: 954, c: '#3f8f5f' }, table: { x0: 106, x1: 312, b: BASE }, box: { x0: 444, x1: 569, b: BASE }, mat: { cx: 208, y: 582, w: 190 } }
  };
  const BOXES = { bed: o => [o.x0, o.b - 225, o.x1, o.b], table: o => [o.x0, o.b - (o.h || 150) - 16, o.x1, o.b], chair: o => [o.x0, o.b - 234, o.x1, o.b], box: o => [o.x0, o.b - 95, o.x1, o.b], shelf: o => [o.x0, o.y - 10, o.x1, o.y + 55], mat: o => [o.cx - o.w / 2 - 8, o.y - 24, o.cx + o.w / 2 + 8, o.y + 24] };

  const ALL = Object.keys(things), but = (...no) => ALL.filter(t => !no.includes(t));
  const F = {
    up: ALL, floor: but('clock'), slim: but('clock', 'toys'), small: but('clock', 'toys', 'balls', 'socks'),
    in: ['ball', 'balls', 'book', 'books', 'sock', 'socks', 'toy', 'toys', 'bag', 'clock'],
    behind: ['ball', 'book', 'toy', 'bag'], front: ['ball', 'balls', 'book', 'toy', 'toys', 'bag'], tall: ['book', 'toy', 'bag']
  };
  const S = (id, prep, ref, x, y, s, fits, also) => ({ id, prep, ref, x, y, s, fits: fits.slice(), also: (also || []).map(a => ({ prep: a[0], ref: a[1] })) });
  const N = r => ['near', r];
  const ON_BED = BASE - 138, ON_TABLE = BASE - 148, IN = BASE - 66, BEHIND = BASE - 44, FRONT = BASE + 36; // nothing goes behind the bed: at this size it reads as 'on'
  const rooms = {
    cabin: { id: 'cabin', he: 'התא', refs: ['bed', 'shelf', 'box', 'mat', 'wall'], slots: [
      S('on-bed', 'on', 'bed', 340, ON_BED, 1.05, F.up),
      S('under-bed', 'under', 'bed', 362, BASE - 14, .92, F.slim, [N('bed')]),
      S('front-bed', 'in front of', 'bed', 245, FRONT, 1.25, F.front.filter(t => t !== 'toys'), [N('bed')]),
      S('between-bed-box', 'between', ['bed', 'box'], 540, BASE, .98, F.floor, [N('bed'), N('box')]),
      S('in-box', 'in', 'box', 712, IN, 1, F.in, [['under', 'shelf']]),
      S('behind-box', 'behind', 'box', 786, BEHIND, 1.15, F.behind, [N('box'), ['under', 'shelf']]),
      S('front-box', 'in front of', 'box', 712, FRONT, 1.25, F.front, [N('box')]),
      S('near-box', 'near', 'box', 910, BASE, .98, F.floor, [['under', 'shelf']]),
      S('on-shelf-a', 'on', 'shelf', 708, 213, .98, F.up),
      S('on-shelf-b', 'on', 'shelf', 854, 213, .98, F.up),
      S('on-mat', 'on', 'mat', 385, 588, .98, F.up, [['in front of', 'bed'], N('bed')]),
      S('near-mat', 'near', 'mat', 566, 596, .92, F.floor, [N('box')]),
      S('on-wall', 'on', 'wall', 405, 215, 1.15, ['clock'])
    ] },
    galley: { id: 'galley', he: 'המטבח', refs: ['table', 'chair', 'box', 'shelf', 'wall'], slots: [
      S('near-box', 'near', 'box', 46, BASE, .82, F.slim),
      S('in-box', 'in', 'box', 177, IN, .92, F.in, [['under', 'shelf']]),
      S('behind-box', 'behind', 'box', 243, BEHIND, 1.15, F.behind, [N('box'), N('table'), ['under', 'shelf']]),
      S('front-box', 'in front of', 'box', 177, FRONT, 1.25, F.front, [N('box')]),
      S('on-table', 'on', 'table', 450, BASE - 128, 1.05, F.up),
      S('under-table', 'under', 'table', 450, BASE - 8, .9, F.floor, [N('table')]),
      S('front-table', 'in front of', 'table', 450, FRONT, 1.75, F.tall, [N('table')]),
      S('between-table-chair', 'between', ['table', 'chair'], 663, BASE, .84, F.slim, [N('table'), N('chair')]),
      S('on-chair', 'on', 'chair', 790, BASE - 90, 1, but('toys')),
      S('under-chair', 'under', 'chair', 790, BASE - 2, .7, F.small.filter(t => t !== 'toy' && t !== 'bag'), [N('chair')]),
      S('behind-chair', 'behind', 'chair', 844, BEHIND, 1.15, F.behind, [N('chair')]),
      S('near-chair', 'near', 'chair', 946, BASE, .9, F.slim),
      S('on-shelf-a', 'on', 'shelf', 140, 210, .98, F.up),
      S('on-shelf-b', 'on', 'shelf', 268, 210, .98, F.up),
      S('on-wall', 'on', 'wall', 640, 215, 1.15, ['clock'])
    ] },
    hold: { id: 'hold', he: 'המחסן', refs: ['bed', 'table', 'box', 'mat', 'wall'], slots: [
      S('near-table', 'near', 'table', 44, BASE, .78, F.slim),
      S('on-table', 'on', 'table', 209, ON_TABLE, 1.05, F.up),
      S('under-table', 'under', 'table', 209, BASE - 8, 1, F.floor, [N('table')]),
      S('between-table-box', 'between', ['table', 'box'], 378, BASE, .84, F.slim, [N('table'), N('box')]),
      S('in-box', 'in', 'box', 506, IN, .9, F.in),
      S('behind-box', 'behind', 'box', 570, BEHIND, 1.12, F.behind, [N('box'), N('bed')]),
      S('front-box', 'in front of', 'box', 506, FRONT, 1.25, F.front, [N('box')]),
      S('on-bed', 'on', 'bed', 722, ON_BED, 1.05, F.up),
      S('under-bed', 'under', 'bed', 700, BASE - 14, .88, F.slim, [N('bed')]),
      S('front-bed', 'in front of', 'bed', 810, FRONT, 1.25, F.front.filter(t => t !== 'toys'), [N('bed')]),
      S('on-mat', 'on', 'mat', 208, 588, .98, F.up, [['in front of', 'table'], N('table')]),
      S('near-mat', 'near', 'mat', 384, 596, .92, F.floor),
      S('on-wall', 'on', 'wall', 440, 215, 1.15, ['clock'])
    ] }
  };

  // What is true of the furniture itself, for questions like "The mat is ___ the bed". Same rule as the slots: one best, the rest in `also`.
  const Fx = (word, prep, ref, also) => ({ word, prep, ref, also: (also || []).map(a => ({ prep: a[0], ref: a[1] })) });
  rooms.cabin.fixed = [Fx('mat', 'in front of', 'bed', [N('bed')]), Fx('box', 'under', 'shelf', [N('shelf')])];
  rooms.galley.fixed = [Fx('box', 'under', 'shelf', [N('shelf')]), Fx('box', 'near', 'table'), Fx('table', 'between', ['box', 'chair'], [N('box'), N('chair')])];
  rooms.hold.fixed = [Fx('mat', 'in front of', 'table', [N('table')]), Fx('box', 'between', ['table', 'bed'], [N('table'), N('bed')]), Fx('box', 'near', 'bed')];
  // Three loose things in a row, for "The ball is ___ the book and the car". Kept apart from the slots, so nothing is hidden or dragged there.
  const row = (ref, y, s, xs) => ({ ref, slots: xs.map((x, i) => S('row-' + i, 'on', ref, x, y, s, ['clock', 'ball', 'book', 'sock', 'toy'])) });
  rooms.cabin.row = row('shelf', 213, .9, [684, 782, 880]);
  rooms.galley.row = row('table', BASE - 128, .95, [355, 450, 545]);

  // The two places in the middle of the galley table share that middle; when both are taken they step apart.
  const APART = { 'galley/under-table': ['front-table', -70], 'galley/front-table': ['under-table', 58] };
  const modeOf = sl => sl.prep === 'in' ? 'in' : sl.ref === 'wall' ? 'wall' : '';
  const sizeOf = (t, sl) => (modeOf(sl) === 'in' && SIZE_IN[t]) || SIZE[t];
  const thingBox = (t, sl) => { const z = sizeOf(t, sl); return [sl.x - z[0] / 2 * sl.s, sl.y - z[1] * sl.s, sl.x + z[0] / 2 * sl.s, sl.y]; };

  // Behind something, a find leans out a little more, so that its face shows.
  const stand = (t, sl) => finds[t] && sl.prep === 'behind' ? Object.assign({}, sl, { x: sl.x + 14, y: sl.y - 14 }) : sl;

  function drawThing(g, t, sl) {
    const z = sizeOf(t, sl), m = modeOf(sl), pad = 14;
    const sh = m ? '' : g.shadow(0, -1, z[0] * .47, 6.5, sl.prep === 'on' && sl.ref !== 'mat' ? .28 : .5);
    const hit = `<rect x="${-z[0] / 2 - pad}" y="${-z[1] - pad}" width="${z[0] + pad * 2}" height="${z[1] + pad * 1.6}" fill="#fff" fill-opacity="0" pointer-events="all"/>`;
    return `<g data-thing="${t}" data-slot="${sl.id}"><g transform="translate(${sl.x} ${sl.y}) scale(${sl.s})">${sh}${finds[t] ? drawFind(g, t, m) : A[t](g, m)}${hit}</g></g>`;
  }

  // ---------- names on the picture ----------
  function tags(g, geo, room, placed) {
    const out = [], H = 27, W = t => t.length * 11.4 + 20;
    const boxes = placed.map(p => thingBox(p.thing, p.sl)), solid = room.refs.filter(r => r !== 'wall').map(r => BOXES[r](geo[r]));
    const done = [], hitA = (a, b) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
    const put = (word, cands, own, isRef) => {
      let best = null, w = W(word);
      cands.forEach((c, i) => {
        const x = Math.max(4, Math.min(996 - w, c[0] - w / 2)), y = Math.max(4, Math.min(616 - H, c[1])), b = [x, y, x + w, y + H];
        let cost = i * 60 + Math.hypot(x + w / 2 - c[0], y - c[1]) * 8;
        done.forEach(d => { cost += hitA([b[0] - 5, b[1] - 4, b[2] + 5, b[3] + 4], d) * 60; });
        boxes.forEach((d, j) => { cost += hitA(b, d) * (j === own ? 1.2 : 5); });
        if (!isRef) solid.forEach(d => { cost += hitA(b, d) * .02; });
        if (!best || cost < best.cost) best = { cost, b };
      });
      done.push(best.b);
      const [x, y] = best.b;
      out.push(`<g pointer-events="none"><rect x="${r1(x)}" y="${r1(y)}" width="${r1(w)}" height="${H}" rx="6" fill="${g.bw ? '#fff' : isRef ? '#f6f3ec' : '#a63c2e'}" stroke="${g.bw ? '#222' : isRef ? '#23292c' : '#5e1d14'}" stroke-width="1.8"/><text x="${r1(x + w / 2)}" y="${r1(y + 19.5)}" text-anchor="middle" direction="ltr" font-family="Verdana, 'Trebuchet MS', sans-serif" font-size="18" font-weight="700" fill="${g.bw ? '#111' : isRef ? '#23292c' : '#fffaf2'}">${word}</text></g>`);
    };
    for (const r of room.refs) {
      if (r === 'wall') { put('wall', [[960, 30], [500, 250], [40, 30], [600, 300]], -1, true); continue; }
      const o = geo[r], b = BOXES[r](o), cx = (b[0] + b[2]) / 2;
      const c = {
        bed: () => [o.head === 'L' ? [380, o.b - 122] : [740, o.b - 122], [cx, o.b - 122], [(o.d0 + o.d1) / 2, o.b - 100]],
        table: () => [[o.x0 + 50, o.b - (o.h || 150) + 12], [cx, o.b - (o.h || 150) + 12], [o.x1 - 45, o.b - (o.h || 150) + 12]],
        chair: () => [[cx, o.b - 262], [cx, o.b - 88]], box: () => [[cx, o.b - 90], [o.x0 + 30, o.b - 92], [o.x1 - 30, o.b - 92], [cx, o.b - 40], [cx, o.b + 6], [cx - 40, o.b + 6]],
        shelf: () => [[cx, o.y + 24]], mat: () => [[cx - 66, o.y - 3], [cx + 66, o.y - 3], [cx, o.y + 9]]
      }[r]();
      put(r, c, -1, true);
    }
    placed.forEach((p, i) => {
      const b = boxes[i], cx = (b[0] + b[2]) / 2, my = (b[1] + b[3]) / 2 - H / 2, w = W(look(p.thing).word) / 2 + 5, pr = p.sl.prep;
      const rb = pr === 'behind' ? BOXES[p.sl.ref](geo[p.sl.ref]) : [0, 0, 0, 0], out1 = cx > (rb[0] + rb[2]) / 2 ? 1 : -1;
      const top = [cx, b[1] - H - 3], bot = [cx, b[3] + 4], L = [b[0] - w, my], Rr = [b[2] + w, my], low = [cx, b[3] - H * .6];
      put(look(p.thing).word, pr === 'under' ? [bot, low, L, Rr, top] : pr === 'behind' ? [[cx + out1 * 34, b[1] - H - 3], [cx + out1 * 50, b[1] - H - 3], out1 > 0 ? Rr : L, bot] : pr === 'in' || pr === 'on' ? [top, Rr, L, low] : [bot, top, low, Rr, L], i, false);
    });
    return out.join('');
  }

  function render(roomId, placement, opts) {
    opts = opts || {};
    const room = rooms[roomId], geo = GEO[roomId], g = Pen(opts.bw), tint = TINT[opts.tint];
    const placed = (placement || []).map(p => ({ thing: p.thing, sl: room.slots.concat(room.row ? room.row.slots : []).find(s => s.id === p.slot) })).filter(p => p.sl && look(p.thing)).map(p => ({ thing: p.thing, sl: stand(p.thing, p.sl) })).map(p => {
      const a = APART[roomId + '/' + p.sl.id];
      return a && placement.some(q => q.slot === a[0]) ? { thing: p.thing, sl: Object.assign({}, p.sl, { x: p.sl.x + a[1] }) } : p;
    });
    const pick = f => placed.filter(p => f(p.sl)).sort((a, b) => a.sl.y - b.sl.y).map(p => drawThing(g, p.thing, p.sl)).join('');
    const hit = (b, m) => `<rect x="${b[0] - m}" y="${b[1] - m}" width="${b[2] - b[0] + m * 2}" height="${b[3] - b[1] + m * 2}" fill="#fff" fill-opacity="0" pointer-events="all"/>`;
    const ref = (r, body, m) => `<g data-ref="${r}">${hit(BOXES[r](geo[r]), m === undefined ? 6 : m)}${body}</g>`;
    const wash = f => { g.wash = true; const x = f(); g.wash = false; return x; };
    let s = `<g data-ref="wall">${backdrop(g, roomId, tint)}</g>`;
    if (geo.shelf) s += ref('shelf', wash(() => R.shelf(g, geo.shelf)), 10);
    s += pick(q => q.ref === 'shelf' || q.ref === 'wall') + pick(q => q.prep === 'behind');
    for (const r of ['bed', 'table', 'chair']) if (geo[r]) s += ref(r, wash(() => R[r](g, tint && r === 'bed' ? Object.assign({}, geo.bed, { c: tint.bed }) : geo[r])));
    s += `<g pointer-events="none">${wash(() => R.boxBack(g, geo.box))}</g>` + pick(q => q.prep === 'in') + ref('box', wash(() => R.boxFront(g, geo.box)), 3);
    if (geo.mat) s += ref('mat', wash(() => R.mat(g, geo.mat)));
    s += pick(q => q.ref !== 'shelf' && q.ref !== 'wall' && q.prep !== 'behind' && q.prep !== 'in');
    if (opts.labels) s += tags(g, geo, room, placed);
    return framed(1000, 620, g, s);
  }

  // Does a find look right in this place? Nothing hangs on the wall; where the place hides half of it, or shows it very big or very small, only a single one.
  function fitsFind(roomId, slotId, id) {
    const s = rooms[roomId] && rooms[roomId].slots.find(x => x.id === slotId), f = finds[id];
    if (!s || !f || s.ref === 'wall') return false;
    return f.n === 1 || !(s.prep === 'behind' || s.s > 1.5 || s.s < .75 || (s.id === 'front-box' && f.n > 2)); // three or four would cover the box
  }

  // ---------- small pictures of one preposition ----------
  const PREPS = ['in', 'on', 'under', 'near', 'behind', 'in front of', 'between'];
  R.cup = (g, o, part) => { // a big mug, open at the top
    const { x0, x1, b } = o, y = b - 95, c = '#58b4bf', cx = (x0 + x1) / 2, rx = (x1 - x0) / 2;
    if (part === 'back') return g.shadow(cx, b - 3, rx + 6, 11, .45) + g.tube(`M${x1 - 4} ${y + 24}Q${x1 + 34} ${y + 22} ${x1 + 30} ${y + 46}Q${x1 + 24} ${y + 68} ${x1 - 8} ${y + 66}`, c, 11) + g.e(cx, y, rx, 15, ['#0d3a48', '#17586a']);
    return g.p(`M${x0} ${y}Q${x0} ${y + 15} ${cx} ${y + 15}Q${x1} ${y + 15} ${x1} ${y}L${x1 - 7} ${b - 12}Q${x1 - 9} ${b} ${x1 - 24} ${b}H${x0 + 24}Q${x0 + 9} ${b} ${x0 + 7} ${b - 12}Z`, [lt(c, .3), dk(c, .35)])
      + g.l(`M${x0 + 3} ${y + 32}Q${cx} ${y + 50} ${x1 - 3} ${y + 32}M${x0 + 5} ${y + 64}Q${cx} ${y + 82} ${x1 - 5} ${y + 64}`, '#fff0c4', 5, .85) + g.sh(`M${x0 + 10} ${y + 18}L${x0 + 15} ${b - 16}H${x0 + 25}L${x0 + 21} ${y + 20}Z`, '#fff', .3);
  };
  function mini(prep, k, opts) {
    const g = Pen(opts && opts.bw), b = 215, ti = PREPS.indexOf(prep);
    if (ti < 0) return '';
    k = ((k || 0) % 3 + 3) % 3;
    const thing = ['ball', 'car', 'mouse'][k], TS = [.95, .92, .92][k];
    const kind = k === 0 ? 'box' : k === 1 ? (prep === 'in' ? 'box' : ['on', 'under', 'near'].includes(prep) ? 'table' : 'bag') : (['in', 'behind', 'in front of'].includes(prep) ? 'cup' : 'chair');
    const w = { box: k ? 150 : 128, table: 190, chair: 112, cup: 116, bag: 100 }[kind];
    const sc = prep === 'between' ? .5 : .58, VW = 220 / sc, mid = VW / 2;
    const wash = f => { g.wash = true; const x = f(); g.wash = false; return x; };
    const back = x => wash(() => back0(x)), front = x => wash(() => front0(x));
    const back0 = x => kind === 'box' ? R.boxBack(g, { x0: x - w / 2, x1: x + w / 2, b }) : kind === 'cup' ? R.cup(g, { x0: x - w / 2, x1: x + w / 2, b }, 'back') : '';
    const front0 = x => { const o = { x0: x - w / 2, x1: x + w / 2, b }; return kind === 'box' ? R.boxFront(g, o) : kind === 'cup' ? R.cup(g, o, 'front') : kind === 'bag' ? g.shadow(x, b - 1, 52, 8) + at(x, b, 1.4, A.bag(g)) : R[kind](g, o); };
    const th = (x, y, s, sh) => at(x, y, s || TS, (sh === false ? '' : g.shadow(0, -1, SIZE[thing][0] * .46, 6)) + A[thing](g, ''));
    const all = x => back(x) + front(x);
    let s;
    if (prep === 'in') s = back(mid) + th(mid, k === 0 ? b - 64 : k === 1 ? b - 78 : b - 58, k === 0 ? 1.05 : 1.1, false) + front(mid);
    else if (prep === 'on') s = kind === 'box' ? wash(() => closedBox(g, mid - w / 2, mid + w / 2, b)) + th(mid, b - 97) : all(mid) + th(mid, kind === 'table' ? b - 148 : b - 90);
    else if (prep === 'under') s = k === 0 ? wash(() => R.table(g, { x0: mid - 72, x1: mid + 72, b, h: 118 })) + th(mid, b - 6, .88) : all(mid) + th(mid, b - 3, kind === 'chair' ? .7 : 1);
    else if (prep === 'near') { const gap = kind === 'table' ? 30 : 48, tw = SIZE[thing][0] * TS, tot = w + gap + tw, l = mid - tot / 2; s = all(l + w / 2) + th(l + w + gap + tw / 2, b); }
    else if (prep === 'behind') { const x = mid - 24; s = th(x + w / 2 + (k === 0 ? 2 : k === 1 ? 6 : 4), b - 40, k === 0 ? 1.15 : 1.15) + all(x); if (kind === 'cup') s = th(mid + 62 - 124, b - 40, 1.15) .replace('scale(1.15)', 'scale(-1.15 1.15)') + all(mid + 14); }
    else if (prep === 'in front of') s = all(mid) + th(mid + (k === 0 ? 0 : 4), b + 36, k === 0 ? 1.1 : 1.15);
    else { const tw = SIZE[thing][0] * TS, h = tw / 2 + 34 + w / 2; s = all(mid - h) + all(mid + h) + th(mid, b); }
    const f = g.bw ? `<path d="M8 ${r1((b - 60) * sc)}H212" stroke="#bbb" stroke-width="1.5"/>` : `<ellipse cx="110" cy="${r1((b + 2) * sc)}" rx="106" ry="${prep === 'between' ? 28 : 30}" fill="#8b9190" opacity=".3"/><ellipse cx="110" cy="${r1(b * sc)}" rx="74" ry="24" fill="#5d6468" opacity=".14"/>`;
    const dy = prep === 'between' ? 24 : ['in front of'].includes(prep) ? 4 : prep === 'on' ? 22 : 12;
    return svg(220, 170, g, `<g transform="translate(0 ${dy})">${f}<g transform="scale(${sc})">${s}</g></g>`);
  }
  // the same box, shut, so that a ball can rest on it
  function closedBox(g, x0, x1, b) {
    const y = b - 95;
    return R.boxBack(g, { x0, x1, b }) + R.boxFront(g, { x0, x1, b }) + g.p(`M${x0 - 4} ${y + 2}L${x0 + 16} ${y - 30}H${x1 - 16}L${x1 + 4} ${y + 2}Z`, ['#f3cd92', '#d8a561'], { s: '#4a2d12' }) + g.r(x0 - 5, y, x1 - x0 + 10, 9, 2, ['#edc184', '#b07a3a'], { s: '#4a2d12' });
  }

  // ---------- icons ----------
  function icon(word) {
    const g = Pen(); let s = '';
    if (word === 'shelf') s = at(0, 0, 1, `<g transform="translate(-6 28) scale(.56)">${R.shelf(g, { x0: 14, x1: 186, y: 66 })}${at(60, 62, .95, A.books(g, 'in'))}${at(140, 62, .9, A.ball(g))}</g>`);
    else if (word === 'table') s = `<g transform="translate(3 -4) scale(.47)">${R.table(g, { x0: 8, x1: 192, b: 200 })}</g>`;
    else if (word === 'goose') s = A.goose(g);
    else if (word === 'dish') s = g.shadow(50, 80, 38, 5, .35) + g.p('M6 46Q50 30 94 46Q86 78 62 80H38Q14 78 6 46Z', ['#fffaf0', '#b9c9d0'], { s: '#28506a' }) + g.e(50, 46, 44, 14, ['#ffffff', '#d5e4ea'], { s: '#28506a' }) + g.e(50, 47, 31, 8.5, ['#c4dbe4', '#eaf5f8'], { s: '#5b8ba4', w: 1.4 })
      + g.l('M15 60Q50 80 85 60', '#3f8fd6', 4) + g.l('M12 46Q50 32 88 46', '#3f8fd6', 1.6, .6) + g.se(27, 60, 7, 3, '#fff', .7, 28);
    else return '';
    return svg(100, 100, g, s, word);
  }
  A.goose = g => g.shadow(48, 93, 28, 4, .35) + g.tube('M42 78V90M54 78V90', '#f08a2c', 3) + g.p('M36 93L42 87L49 93ZM48 93L54 87L62 93Z', '#f08a2c', { w: 1.3 })
    + g.p('M8 56Q4 48 12 50Q26 58 44 50Q58 46 58 34Q56 30 56 22Q57 8 69 8Q82 9 81 21Q80 28 74 32Q72 40 74 52Q76 82 46 83Q16 82 8 56Z', ['#ffffff', '#c3cdd8'], { s: '#3b4a5c' })
    + g.p('M22 60Q38 52 56 58Q58 72 42 74Q28 72 22 60Z', ['#f2f5f8', '#b3c0cd'], { s: '#3b4a5c', w: 1.6 }) + g.l('M30 65Q40 68 50 65', '#7d8c9c', 1.6)
    + g.p('M80 15Q94 17 96 21Q92 26 80 25Q77 20 80 15Z', ['#ffb055', '#ea7a1e'], { w: 1.5 }) + g.l('M82 20.500H93', '#8a430c', 1.3) + g.eye(72, 17, 3);

  const X = { things, finds, refs, rooms, tints, render, find, fitsFind, mini, icon, thingBox: (t, sl) => thingBox(t, stand(t, sl)), kit: { Pen, at, A, R, BASE, SIZE, dk, lt } };
  if (typeof module !== 'undefined') module.exports = X; else root.ROOMS = X;
})(typeof window !== 'undefined' ? window : globalThis);
