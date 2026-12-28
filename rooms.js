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

  function Pen(bw) {
    const id = 'rm' + (++uidN) + '_', defs = [], seen = {};
    const g = { bw: !!bw, id };
    g.def = s => { defs.push(s); };
    g.defs = () => '<defs>' + defs.join('') + '</defs>';
    const grey = c => hex(Array(3).fill(212 + 43 * lum(c)));
    // fill: '#hex' | [from, to] top to bottom | [from, to, 'r'] a lit ball | [from, to, 'h'] left to right
    g.f = fill => {
      if (fill === 'none') return 'none';
      const a = Array.isArray(fill);
      if (bw) return grey(a ? fill[0] : fill);
      if (!a) return fill;
      const k = fill.join();
      if (!seen[k]) {
        seen[k] = id + 'g' + defs.length;
        const st = `<stop offset="0" stop-color="${fill[0]}"/><stop offset="1" stop-color="${fill[1]}"/>`;
        defs.push(fill[2] === 'r'
          ? `<radialGradient id="${seen[k]}" cx=".36" cy=".28" r=".8">${st}</radialGradient>`
          : `<linearGradient id="${seen[k]}" x1="0" y1="0" x2="${fill[2] === 'h' ? 1 : fill[2] === 'd' ? .6 : 0}" y2="${fill[2] === 'h' ? 0 : 1}">${st}</linearGradient>`);
      }
      return `url(#${seen[k]})`;
    };
    const paint = (fill, o) => {
      o = o || {};
      if (o.dark) return ` fill="${bw ? '#222' : fill}"`;
      const c = Array.isArray(fill) ? fill[1] : fill;
      const w = o.w === undefined ? 1.8 : o.w;
      const st = w ? ` stroke="${bw ? '#222' : (o.s || dk(c, .55))}" stroke-width="${bw ? Math.max(1.6, w) : w}" stroke-linejoin="round"` : '';
      return ` fill="${g.f(fill)}"${st}`;
    };
    g.p = (d, fill, o) => `<path d="${d}"${paint(fill, o)}/>`;
    g.c = (x, y, r, fill, o) => `<circle cx="${r1(x)}" cy="${r1(y)}" r="${r1(r)}"${paint(fill, o)}/>`;
    g.e = (x, y, rx, ry, fill, o) => `<ellipse cx="${r1(x)}" cy="${r1(y)}" rx="${r1(rx)}" ry="${r1(ry)}"${paint(fill, o)}${o && o.rot ? ` transform="rotate(${o.rot} ${r1(x)} ${r1(y)})"` : ''}/>`;
    g.r = (x, y, w, h, rx, fill, o) => `<rect x="${r1(x)}" y="${r1(y)}" width="${r1(w)}" height="${r1(h)}" rx="${rx}"${paint(fill, o)}/>`;
    // light and shade: colour only
    g.sh = (d, c, op) => bw ? '' : `<path d="${d}" fill="${c}" opacity="${op}"/>`;
    g.se = (x, y, rx, ry, c, op, rot) => bw ? '' : `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${c}" opacity="${op}"${rot ? ` transform="rotate(${rot} ${x} ${y})"` : ''}/>`;
    g.l = (d, c, w, op) => `<path d="${d}" fill="none" stroke="${bw ? '#444' : c}" stroke-width="${bw ? Math.min(w, 1.8) : w}" stroke-linecap="round" stroke-linejoin="round"${op ? ` opacity="${op}"` : ''}/>`;
    g.tube = (d, c, w) => `<path d="${d}" fill="none" stroke="${bw ? '#222' : dk(c, .55)}" stroke-width="${w + 3}" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${g.f(c)}" stroke-width="${w}" stroke-linecap="round"/>`;
    g.shadow = (x, y, rx, ry, op) => bw ? `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#ddd"/>` : `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#010a10" opacity="${op || .45}"/>`;
    g.eye = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${bw ? '#111' : '#1c1420'}"/><circle cx="${x - r * .3}" cy="${y - r * .35}" r="${r1(r * .35)}" fill="#fff"/>`;
    g.glow = (x, y, r, c, op) => {
      if (bw) return '';
      const k = id + 'w' + defs.length;
      defs.push(`<radialGradient id="${k}"><stop offset="0" stop-color="${c}" stop-opacity="${op}"/><stop offset=".45" stop-color="${c}" stop-opacity="${r1(op * 40) / 100}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`);
      return `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#${k})" pointer-events="none"/>`;
    };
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
  // by how many: the radius of a helmet, and where each one stands, the ones at the back first
  const PACK = { 1: [38, [[0, 0]]], 2: [27, [[-27.5, 0], [27.5, 0]]], 3: [26, [[0, -40], [-26.5, 0], [26.5, 0]]], 4: [24.5, [[-25, -43], [25, -43], [-25, 0], [25, 0]]] };
  const PACK_SIZE = { 1: [78, 84], 2: [110, 62], 3: [106, 98], 4: [100, 98] }, LIFT = 26;
  Object.values(finds).forEach(f => { const z = PACK_SIZE[f.n]; SIZE[f.id] = z; SIZE_IN[f.id] = [z[0], z[1] + LIFT]; });
  function helmet(g, r, face, dark) { // stands on (0,0)
    const k = r / 38, y = -46, brass = dark ? ['#3d4a4e', '#17242b'] : ['#ffd884', '#9a5c18'], edge = { s: dark ? '#0a151c' : '#4a2b0a', w: 2 };
    const pic = dark ? `<text x="0" y="${y + 14}" text-anchor="middle" font-family="Verdana, sans-serif" font-size="38" font-weight="700" fill="#8fb4bd" opacity=".55">?</text>`
      : face === 'goose' ? at(-29, y - 30, .58, A.goose(g).replace(/<ellipse[^>]*\/>/, ''))
        : `<text x="0" y="${y + 16.5}" text-anchor="middle" direction="ltr" font-family="'Apple Color Emoji', 'Segoe UI Emoji', 'Noto Color Emoji', sans-serif" font-size="46">${face}</text>`;
    return at(0, 0, Math.round(k * 1000) / 1000, g.c(0, y, 38, brass, edge) + g.c(0, y, 32, dark ? ['#1d3a46', '#0a1c27', 'r'] : ['#5cc0cc', '#0d4a5e', 'r'], { s: edge.s, w: 1.6 }) + pic
      + g.p(`M-23 -17Q0 -7 23 -17L28 -5Q28 0 22 0H-22Q-28 0 -28 -5Z`, brass, edge) + (dark ? '' : [-17, 0, 17].map(x => g.c(x, x ? -7.5 : -5.5, 2.2, '#fff0bd', { w: .8, s: '#6b3d08' })).join(''))
      + g.l(`M-27 ${y - 6}Q-24 ${y - 22} -9 ${y - 27}`, '#ffffff', 4.5, dark ? .12 : .7) + (dark ? '' : g.l(`M27 ${y + 8}Q24 ${y + 18} 17 ${y + 23}`, '#d8fbff', 2.6, .5)));
  }
  const drawFind = (g, id, m, dark) => {
    const f = finds[id], p = PACK[f.n], s = p[1].map(q => at(q[0], q[1], 1, helmet(g, p[0], FACE[id.slice(2)] || 'goose', dark))).join('');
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

  // ---------- the wall and what the sea has done to it ----------
  const porthole = (g, x, y, r, fish) => g.c(x, y, r + 13, ['#f0bf62', '#7a4a18'], { s: '#3a2208' })
    + g.c(x, y, r, ['#2f9fb4', '#0a3b55'], { s: '#3a2208', w: 2.5 })
    + (g.bw ? '' : `<path d="M${x - r * .5} ${y - r * .85}L${x - r * .1} ${y - r * .98}L${x + r * .5} ${y + r * .8}L${x - r * .1} ${y + r * .95}Z" fill="#c8fbff" opacity=".14"/>`)
    + (fish ? at(x + 4, y + 6, r / 60, g.p('M-26 0Q-8 -20 16 -2L30 -14V14L16 2Q-8 20 -26 0Z', ['#ffb35c', '#e0683a'], { w: 1.4 }) + g.eye(-14, -3, 2.6) + g.l('M-4 -9Q0 0 -4 9', '#8a3514', 1.6)) + g.l(`M${x - r * .6} ${y - r * .1}a3 3 0 1 0 .1 0M${x - r * .5} ${y - r * .45}a4 4 0 1 0 .1 0`, '#d8fbff', 1.4, .8)
      : g.l(`M${x - r * .5} ${y + r * .8}Q${x - r * .8} ${y + r * .3} ${x - r * .4} ${y}Q${x - r * .2} ${y - r * .2} ${x - r * .4} ${y - r * .45}M${x + r * .3} ${y + r * .9}Q${x + r * .6} ${y + r * .4} ${x + r * .3} ${y + r * .1}`, '#3fae7a', 5, .85))
    + g.l(`M${x - r * .72} ${y - r * .3}Q${x - r * .55} ${y - r * .7} ${x - r * .2} ${y - r * .78}`, '#eaffff', 4, .55)
    + [0, 1, 2, 3, 4, 5].map(i => g.c(x + (r + 6.5) * Math.cos(i * Math.PI / 3 + .5), y + (r + 6.5) * Math.sin(i * Math.PI / 3 + .5), 3, '#ffe7a8', { w: 1 })).join('');
  const lamp = (g, x, y) => g.l(`M${x} 0V${y - 34}`, '#2a1a0c', 4)
    + g.glow(x, y, 330, '#ffb648', .5)
    + g.p(`M${x - 9} ${y - 34}H${x + 9}L${x + 13} ${y - 22}H${x - 13}Z`, ['#f0bf62', '#8a5a1e']) + g.e(x, y + 2, 21, 25, ['#fffbe0', '#ffb73d', 'r'], { s: '#8a5a1e' })
    + g.l(`M${x - 9} ${y - 21}Q${x - 16} ${y + 2} ${x - 9} ${y + 24}M${x + 9} ${y - 21}Q${x + 16} ${y + 2} ${x + 9} ${y + 24}`, '#8a5a1e', 2.4) + g.r(x - 15, y + 24, 30, 8, 3, ['#f0bf62', '#8a5a1e']);
  const LOOK = {
    cabin: { wall: ['#1f6474', '#0b3044'], line: '#07222f', floor: ['#4d4238', '#231f22'], lamp: [545, 92], glowFloor: 470 },
    galley: { wall: ['#2a6a5e', '#0d3640'], line: '#082a2e', floor: ['#454a48', '#1c2528'], lamp: [440, 92], glowFloor: 440 },
    hold: { wall: ['#34516b', '#101f3a'], line: '#0a1730', floor: ['#4b3f41', '#1e1a26'], lamp: [560, 92], glowFloor: 520 }
  };
  // Other colours for the same rooms. The first one is the room as it is.
  const TINT = {
    plum: { wall: ['#6b4586', '#24143f'], line: '#180b2c', floor: ['#493a52', '#1f1828'], bed: '#d19a2e' },
    coral: { wall: ['#96503f', '#381a24'], line: '#260f17', floor: ['#54403a', '#261a1e'], bed: '#2f8f9a' },
    kelp: { wall: ['#6d7a34', '#1f2f1a'], line: '#152010', floor: ['#4a4634', '#20221a'], bed: '#8a4fa0' }
  };
  const tints = [{ id: 'sea', he: 'צבע הים' }, { id: 'plum', he: 'סגול עמוק' }, { id: 'coral', he: 'אלמוגים' }, { id: 'kelp', he: 'אצות' }];
  function backdrop(g, id, tint) {
    const L = tint ? Object.assign({}, LOOK[id], tint) : LOOK[id]; let s = g.r(0, 0, 1000, FLOOR, 0, L.wall, { w: 0 });
    if (g.bw) s = `<rect width="1000" height="620" fill="#fff"/>`;
    const wl = (d, w, op) => g.bw ? `<path d="${d}" fill="none" stroke="#ccc" stroke-width="1.2"/>` : g.l(d, L.line, w || 3, op || .7);
    if (id === 'cabin') { let d = ''; for (let y = 56; y < FLOOR - 30; y += 56) d += `M0 ${y}H1000`; for (let i = 0; i < 12; i++) { const y = (i % 7) * 56; d += `M${(i * 263 + 90) % 1000} ${y}v${Math.min(56, FLOOR - y)}`; } s += wl(d); }
    if (id === 'galley') { let d = ''; for (let x = 50; x < 1000; x += 50) d += `M${x} 250V${FLOOR - 16}`; d += `M0 283H1000M0 321H1000M0 359H1000`; s += (g.bw ? '' : `<rect y="245" width="1000" height="150" fill="#d8f2dd" opacity=".09"/>`) + wl(d, 2, .55) + g.r(-5, 238, 1010, 12, 0, wood(dk(WOOD, .3))) + wl('M0 60H1000M0 120H1000M0 180H1000', 2.5, .5); }
    if (id === 'hold') { let d = ''; for (let y = 40; y < FLOOR - 20; y += 44) d += `M0 ${y + 18}Q500 ${y - 14} 1000 ${y + 18}`; s += wl(d); if (!g.bw) for (const x of [90, 330, 690, 940]) s += `<path d="M${x - 14} 0H${x + 14}L${x + 14} ${FLOOR}H${x - 14}Z" fill="${dk(WOOD, .62)}" stroke="#0a1420" stroke-width="2"/><path d="M${x - 9} 0V${FLOOR}" stroke="${lt(WOOD, .1)}" stroke-width="2" opacity=".35"/>`; }
    // floor
    s += g.bw ? `<path d="M0 ${FLOOR}H1000" stroke="#777" stroke-width="2"/>` : g.r(0, FLOOR, 1000, 620 - FLOOR, 0, L.floor, { w: 0 });
    if (!g.bw) { let d = ''; for (let x = -900; x <= 1900; x += 140) d += `M${500 + (x - 500) * .55} ${FLOOR}L${x} 620`; s += g.l(d, '#0c0d12', 2, .55); s += `<g transform="translate(${L.glowFloor} 515) scale(1 .24)">${g.glow(0, 0, 560, '#ffb648', .42)}</g>`; }
    s += g.r(-5, FLOOR - 16, 1010, 17, 0, g.bw ? '#ffffff' : wood(dk(WOOD, .42)), { w: g.bw ? 1.2 : 1.8 });
    if (id === 'cabin') s += porthole(g, 215, 150, 52, true);
    if (id === 'galley') s += porthole(g, 880, 128, 50, false);
    if (id === 'hold') s += porthole(g, 210, 150, 46, false) + porthole(g, 815, 135, 46, true);
    s += lamp(g, L.lamp[0], L.lamp[1]);
    if (!g.bw) { // bubbles, and weed in the far corners
      const B = { cabin: [[330, 60, 5], [342, 90, 3], [960, 120, 6], [950, 90, 3.5], [972, 70, 4]], galley: [[720, 70, 5], [732, 105, 3], [745, 50, 4], [40, 90, 5], [50, 60, 3]], hold: [[500, 210, 4], [660, 60, 5], [652, 95, 3], [40, 110, 5], [52, 75, 3.5]] }[id];
      s += B.map(b => `<circle cx="${b[0]}" cy="${b[1]}" r="${b[2]}" fill="#bdf3ff" fill-opacity=".12" stroke="#d8fbff" stroke-opacity=".5" stroke-width="1.3"/>`).join('');
    }
    return s;
  }
  const vignette = g => {
    if (g.bw) return '';
    g.def(`<radialGradient id="${g.id}vg" cx=".5" cy=".5" r=".75"><stop offset=".55" stop-color="#02101a" stop-opacity="0"/><stop offset="1" stop-color="#02101a" stop-opacity=".6"/></radialGradient>`);
    return `<rect width="1000" height="620" fill="url(#${g.id}vg)" pointer-events="none"/>`;
  };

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
      out.push(`<g pointer-events="none"><rect x="${r1(x)}" y="${r1(y)}" width="${r1(w)}" height="${H}" rx="6" fill="${g.bw ? '#fff' : isRef ? '#0c2a38' : '#ffcf6b'}" stroke="${g.bw ? '#222' : isRef ? '#ffcf6b' : '#5b3606'}" stroke-width="1.8"/><text x="${r1(x + w / 2)}" y="${r1(y + 19.5)}" text-anchor="middle" direction="ltr" font-family="Verdana, 'Trebuchet MS', sans-serif" font-size="18" font-weight="700" fill="${g.bw ? '#111' : isRef ? '#ffdf9a' : '#2b1802'}">${word}</text></g>`);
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
    let s = `<g data-ref="wall">${backdrop(g, roomId, tint)}${vignette(g)}</g>`;
    if (geo.shelf) s += ref('shelf', R.shelf(g, geo.shelf), 10);
    s += pick(q => q.ref === 'shelf' || q.ref === 'wall') + pick(q => q.prep === 'behind');
    for (const r of ['bed', 'table', 'chair']) if (geo[r]) s += ref(r, R[r](g, tint && r === 'bed' ? Object.assign({}, geo.bed, { c: tint.bed }) : geo[r]));
    s += `<g pointer-events="none">${R.boxBack(g, geo.box)}</g>` + pick(q => q.prep === 'in') + ref('box', R.boxFront(g, geo.box), 3);
    if (geo.mat) s += ref('mat', R.mat(g, geo.mat));
    s += pick(q => q.ref !== 'shelf' && q.ref !== 'wall' && q.prep !== 'behind' && q.prep !== 'in');
    if (opts.labels) s += tags(g, geo, room, placed);
    return framed(1000, 620, g, s);
  }

  // Does a find look right in this place? Nothing hangs on the wall; where the place hides half of it, or shows it very big or very small, only one helmet.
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
    const back = x => kind === 'box' ? R.boxBack(g, { x0: x - w / 2, x1: x + w / 2, b }) : kind === 'cup' ? R.cup(g, { x0: x - w / 2, x1: x + w / 2, b }, 'back') : '';
    const front = x => { const o = { x0: x - w / 2, x1: x + w / 2, b }; return kind === 'box' ? R.boxFront(g, o) : kind === 'cup' ? R.cup(g, o, 'front') : kind === 'bag' ? g.shadow(x, b - 1, 52, 8) + at(x, b, 1.4, A.bag(g)) : R[kind](g, o); };
    const th = (x, y, s, sh) => at(x, y, s || TS, (sh === false ? '' : g.shadow(0, -1, SIZE[thing][0] * .46, 6)) + A[thing](g, ''));
    const all = x => back(x) + front(x);
    let s;
    if (prep === 'in') s = back(mid) + th(mid, k === 0 ? b - 64 : k === 1 ? b - 78 : b - 58, k === 0 ? 1.05 : 1.1, false) + front(mid);
    else if (prep === 'on') s = kind === 'box' ? closedBox(g, mid - w / 2, mid + w / 2, b) + th(mid, b - 97) : all(mid) + th(mid, kind === 'table' ? b - 148 : b - 90);
    else if (prep === 'under') s = k === 0 ? R.table(g, { x0: mid - 72, x1: mid + 72, b, h: 118 }) + th(mid, b - 6, .88) : all(mid) + th(mid, b - 3, kind === 'chair' ? .7 : 1);
    else if (prep === 'near') { const gap = kind === 'table' ? 30 : 48, tw = SIZE[thing][0] * TS, tot = w + gap + tw, l = mid - tot / 2; s = all(l + w / 2) + th(l + w + gap + tw / 2, b); }
    else if (prep === 'behind') { const x = mid - 24; s = th(x + w / 2 + (k === 0 ? 2 : k === 1 ? 6 : 4), b - 40, k === 0 ? 1.15 : 1.15) + all(x); if (kind === 'cup') s = th(mid + 62 - 124, b - 40, 1.15) .replace('scale(1.15)', 'scale(-1.15 1.15)') + all(mid + 14); }
    else if (prep === 'in front of') s = all(mid) + th(mid + (k === 0 ? 0 : 4), b + 36, k === 0 ? 1.1 : 1.15);
    else { const tw = SIZE[thing][0] * TS, h = tw / 2 + 34 + w / 2; s = all(mid - h) + all(mid + h) + th(mid, b); }
    const f = g.bw ? `<path d="M8 ${r1((b - 60) * sc)}H212" stroke="#bbb" stroke-width="1.5"/>` : `<ellipse cx="110" cy="${r1((b + 2) * sc)}" rx="106" ry="${prep === 'between' ? 28 : 30}" fill="#2a4a56" opacity=".75"/><ellipse cx="110" cy="${r1(b * sc)}" rx="74" ry="24" fill="#ffb648" opacity=".16"/>`;
    const dy = prep === 'between' ? 24 : ['in front of'].includes(prep) ? 4 : prep === 'on' ? 22 : 12;
    return svg(220, 170, g, `<g transform="translate(0 ${dy})">${f}<g transform="scale(${sc})">${s}</g></g>`);
  }
  // the same box, shut, so that a ball can rest on it
  function closedBox(g, x0, x1, b) {
    const y = b - 95;
    return R.boxBack(g, { x0, x1, b }) + R.boxFront(g, { x0, x1, b }) + g.p(`M${x0 - 4} ${y + 2}L${x0 + 16} ${y - 30}H${x1 - 16}L${x1 + 4} ${y + 2}Z`, ['#f3cd92', '#d8a561'], { s: '#4a2d12' }) + g.r(x0 - 5, y, x1 - x0 + 10, 9, 2, ['#edc184', '#b07a3a'], { s: '#4a2d12' });
  }

  // ---------- the octopus ----------
  function limb(g, pts, w0, w1, c, suck) { // a tapering arm along a smooth line
    const P = [], n = 26, q = pts;
    const cr = (a, b, c2, d, t) => .5 * (2 * b + (c2 - a) * t + (2 * a - 5 * b + 4 * c2 - d) * t * t + (3 * b - a - 3 * c2 + d) * t * t * t);
    for (let i = 0; i <= n; i++) { const u = i / n * (q.length - 1), k = Math.min(q.length - 2, Math.floor(u)), t = u - k, a = q[Math.max(0, k - 1)], b = q[k], c2 = q[k + 1], d = q[Math.min(q.length - 1, k + 2)]; P.push([cr(a[0], b[0], c2[0], d[0], t), cr(a[1], b[1], c2[1], d[1], t)]); }
    const L = [], M = [], dots = [];
    P.forEach((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(n, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l, w = (w0 + (w1 - w0) * i / n) / 2; L.push([p[0] + nx * w, p[1] + ny * w]); M.unshift([p[0] - nx * w, p[1] - ny * w]); if (suck && i > 5 && i % 3 === 0 && i < n) dots.push(g.c(p[0] + nx * w * .45 * suck, p[1] + ny * w * .45 * suck, Math.max(1.1, w * .34), '#ffd3c4', { w: 0 })); });
    const j = a => a.map(p => r1(p[0]) + ' ' + r1(p[1])).join('L');
    const e = P[n];
    return g.p(`M${j(L)}A${r1(w1 / 2)} ${r1(w1 / 2)} 0 0 0 ${r1(M[0][0])} ${r1(M[0][1])}L${j(M.slice(1))}A${r1(w0 / 2)} ${r1(w0 / 2)} 0 0 0 ${r1(L[0][0])} ${r1(L[0][1])}Z`, c, { s: '#4d1838', w: 2 }) + dots.join('');
  }
  function octoBody(g, mood) {
    const C = { proud: '#e2587a', surprised: '#f07f7a', sulky: '#a85a96', sneaky: '#c24f8a' }[mood] || '#e2587a';
    const back = [lt(dk(C, .22), .05), dk(C, .4)], fr = [lt(C, .12), dk(C, .22)];
    // eight arms: four behind the head, four in front
    const ARMS = {
      proud: [[[[88, 150], [52, 158], [30, 132], [44, 108], [60, 118]], 22, 6, back, 1], [[[150, 150], [188, 160], [212, 138], [204, 104], [190, 92], [181, 104]], 22, 6, back, -1], [[[84, 164], [46, 184], [18, 176], [14, 194], [30, 200]], 22, 6, back, 1], [[[156, 164], [194, 184], [222, 176], [226, 194], [210, 200]], 22, 6, back, -1],
        [[[96, 172], [74, 200], [46, 206], [44, 192]], 24, 7, fr, 1], [[[144, 172], [166, 200], [194, 206], [196, 192]], 24, 7, fr, -1], [[[112, 176], [104, 202], [84, 211], [74, 202]], 23, 7, fr, 1], [[[128, 176], [136, 202], [156, 211], [166, 202]], 23, 7, fr, -1]],
      surprised: [[[[86, 148], [46, 140], [24, 104], [30, 66], [18, 52]], 22, 6, back, 1], [[[154, 148], [194, 140], [216, 104], [210, 66], [222, 52]], 22, 6, back, -1], [[[84, 160], [40, 166], [14, 144], [6, 118]], 22, 6, back, 1], [[[156, 160], [200, 166], [226, 144], [234, 118]], 22, 6, back, -1],
        [[[94, 172], [62, 192], [30, 190], [16, 204]], 24, 7, fr, 1], [[[146, 172], [178, 192], [210, 190], [224, 204]], 24, 7, fr, -1], [[[110, 176], [100, 200], [76, 206], [66, 214]], 23, 7, fr, 1], [[[130, 176], [140, 200], [164, 206], [174, 214]], 23, 7, fr, -1]],
      sulky: [[[[88, 158], [58, 172], [30, 180], [14, 200]], 22, 7, back, 1], [[[152, 158], [182, 172], [210, 180], [226, 200]], 22, 7, back, -1], [[[90, 168], [66, 190], [44, 200], [28, 211]], 22, 7, back, 1], [[[150, 168], [174, 190], [196, 200], [212, 211]], 22, 7, back, -1],
        [[[110, 180], [100, 202], [80, 210], [62, 208]], 22, 7, fr, 1], [[[130, 180], [140, 202], [160, 210], [178, 208]], 22, 7, fr, -1], [[[76, 166], [92, 186], [122, 189], [160, 176]], 21, 10, fr, 0], [[[164, 166], [148, 184], [118, 184], [82, 184]], 21, 10, fr, 0]],
      sneaky: [[[[88, 152], [50, 160], [34, 134], [52, 116], [66, 126]], 22, 6, back, 1], [[[154, 154], [190, 164], [220, 152], [228, 128]], 22, 6, back, -1], [[[86, 166], [48, 186], [20, 180], [12, 196]], 22, 6, back, 1], [[[156, 166], [192, 188], [218, 186], [226, 202]], 22, 6, back, -1],
        [[[106, 178], [96, 202], [72, 210], [56, 202]], 23, 7, fr, 1], [[[136, 178], [146, 202], [170, 211], [186, 203]], 23, 7, fr, -1], [[[76, 164], [84, 184], [106, 188], [128, 170]], 19, 9, fr, 0], [[[164, 164], [156, 186], [134, 190], [112, 174]], 19, 9, fr, 0]]
    }[mood];
    const arm = a => limb(g, a[0], a[1], a[2], a[3], a[4]);
    const drop = mood === 'sulky' ? 10 : mood === 'surprised' ? 6 : 0;
    let head = g.p('M120 28Q180 28 182 86Q182 112 170 132Q162 150 166 168Q144 188 120 188Q96 188 74 168Q78 150 70 132Q58 112 58 86Q60 28 120 28Z', [lt(C, .3), dk(C, .25), 'r'], { s: '#4d1838', w: 2.4 })
      + g.sh('M158 42Q182 56 182 86Q182 112 170 132Q162 150 166 168Q150 182 132 187Q160 150 160 110Q168 80 158 42Z', '#3a0f33', .22)
      + [[74, 78, 5], [82, 64, 3.5], [70, 94, 3], [166, 74, 4.5], [160, 60, 3]].map(q => g.c(q[0], q[1], q[2], dk(C, .28), { w: 0 })).join('');
    // eyes: whites, pupils by mood, lids
    const E = { proud: [0, 1, 11], surprised: [0, 0, 8], sulky: [-6, 5, 10], sneaky: [9, 2, 10] }[mood], ry = mood === 'surprised' ? 23 : 18, ey = 104;
    const eye = (x, side) => {
      let s = g.e(x, ey, mood === 'surprised' ? 20 : 18, ry, ['#fffdf2', '#e9d9c8', 'r'], { s: '#4d1838', w: 2 });
      s += g.e(x + E[0], ey + E[1], E[2] * .95, E[2], ['#f6b23a', '#a85c12', 'r'], { s: '#4d1838', w: 1.4 }) + g.r(x + E[0] - E[2] * .68, ey + E[1] - 2.8, E[2] * 1.36, 5.6, 2.8, '#1c1020', { dark: 1 }) + `<circle cx="${x + E[0] - 3}" cy="${ey + E[1] - 5}" r="2.6" fill="#fff"/>`;
      const lid = (cut, tilt) => g.p(`M${x - 20} ${ey + cut - side * tilt}Q${x} ${ey + cut + 5} ${x + 20} ${ey + cut + side * tilt}Q${x + 20} ${ey - 21} ${x} ${ey - 21}Q${x - 20} ${ey - 21} ${x - 20} ${ey + cut - side * tilt}Z`, [lt(C, .12), dk(C, .08)], { s: '#4d1838', w: 2 });
      if (mood === 'proud') s += lid(-6, -2);
      if (mood === 'sulky') s += lid(-2, 5);
      if (mood === 'sneaky') s += lid(side < 0 ? -1 : -6, -4) + g.p(`M${x - 19} ${ey + 10}Q${x} ${ey + 4} ${x + 19} ${ey + 10}Q${x + 14} ${ey + 20} ${x} ${ey + 20}Q${x - 14} ${ey + 20} ${x - 19} ${ey + 10}Z`, [C, dk(C, .12)], { s: '#4d1838', w: 2 });
      return s;
    };
    head += eye(97, -1) + eye(143, 1);
    head += g.se(80, 128, 9, 5, '#ff9d9d', .55) + g.se(160, 128, 9, 5, '#ff9d9d', .55);
    head += {
      proud: g.l('M101 139Q119 153 141 136', '#4d1838', 3.4) + g.l('M139 131Q145 135 143 141', '#4d1838', 2.6) + g.l('M84 78Q95 69 109 76M131 74Q146 66 157 76', '#4d1838', 4),
      surprised: g.e(120, 141, 8, 10, '#4d1838', { dark: 1 }) + g.se(120, 146, 5, 4, '#ff8f8f', .9) + g.l('M82 70Q94 60 108 68M132 68Q146 60 158 70', '#4d1838', 4),
      sulky: g.l('M104 146Q120 133 136 146', '#4d1838', 3.4) + g.l('M107 153Q120 148 133 153', '#4d1838', 2, .6) + g.l('M80 82L108 91M160 82L132 91', '#4d1838', 4.5),
      sneaky: g.l('M98 140Q124 153 148 132', '#4d1838', 3.4) + g.p('M126 144L133 142L131 150Z', '#fffdf2', { s: '#4d1838', w: 1.4 }) + g.l('M80 88Q94 84 108 91M132 84Q146 72 160 78', '#4d1838', 4)
    }[mood];
    const hatY = { proud: 0, surprised: -5, sulky: 9, sneaky: 5 }[mood], hatR = { proud: -7, surprised: 9, sulky: 3, sneaky: 13 }[mood];
    const hat = `<g transform="translate(120 ${46 + hatY}) rotate(${hatR})">`
      + g.p('M-40 -8Q-58 -28 -40 -36Q0 -52 40 -36Q58 -28 40 -8Z', ['#fffaf0', '#cfc4b4'], { s: '#2a2138', w: 2.2 }) + g.sh('M12 -44Q58 -38 50 -20Q46 -12 40 -8H18Q30 -24 12 -44Z', '#2a2138', .14)
      + g.p('M-41 -9Q0 -22 41 -9V6Q0 -8 -41 6Z', ['#24406e', '#142546'], { s: '#0d1730', w: 2 }) + g.l('M-40 -4Q0 -17 40 -4', '#ffc94f', 3)
      + g.p('M-39 5Q0 -9 39 5Q32 17 0 15Q-32 17 -39 5Z', ['#33353f', '#0d0f16'], { s: '#05060a', w: 2 }) + g.l('M-26 6Q0 -1 22 5', '#aab4c8', 2, .7)
      + g.c(0, -25, 10.5, ['#ffe08a', '#c4811c', 'r'], { w: 1.6 }) + g.c(0, -31, 1.8, 'none', { s: '#6b3d08', w: 1.5 }) + g.l('M0 -29V-18M-4 -26.500H4M-6 -23Q-5 -17.500 0 -17.500Q5 -17.500 6 -23', '#6b3d08', 1.8) + '</g>';
    // the arms grow out of the head: a patch of skin over the seam
    const split = mood === 'sulky' || mood === 'sneaky', jc = mix(C, '#04121c', .14), jid = g.id + 'jn';
    g.def(`<radialGradient id="${jid}"><stop offset=".55" stop-color="${jc}"/><stop offset="1" stop-color="${jc}" stop-opacity="0"/></radialGradient>`);
    const join = `<ellipse cx="120" cy="${split ? 175 : mood === 'surprised' ? 173 : 168}" rx="${split ? 38 : 47}" ry="${split ? 19 : 17}" fill="url(#${jid})"/>`;
    let extra = '';
    if (mood === 'surprised') extra = g.l('M58 26L48 12M42 40L28 34M186 28L196 14M200 42L212 38', '#ffd98a', 4);
    if (mood === 'proud') extra = at(190, 92, 1, g.c(-4, 4, 9, 'none', { s: '#ffc94f', w: 3 }));
    if (mood === 'sulky') extra = g.l('M196 74q8 -8 14 0t14 0M204 58q6 -6 11 0', '#9fc3d4', 3, .7);
    const pre = drop ? `<g transform="translate(0 ${drop})">` : '<g>';
    return g.shadow(120, 209, 98, 9, .4) + ARMS.slice(0, 4).map(arm).join('') + pre + head + '</g>' + ARMS.slice(4, 6).map(arm).join('') + (split ? join : '') + ARMS.slice(6).map(arm).join('') + (split ? '' : join) + pre + hat + '</g>' + (mood === 'proud' ? '' : extra);
  }
  function octopus(mood) {
    if (!['proud', 'surprised', 'sulky', 'sneaky'].includes(mood)) mood = 'proud';
    const g = Pen(); return svg(240, 220, g, octoBody(g, mood));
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

  // ---------- crates ----------
  const cargo = [
    g => [[-40, -26, '#ee5a48', '#ffe2ab'], [-8, 6, '#22a6b8', '#ffc94f'], [28, -8, '#8f6ad0', '#8fe0c4'], [56, 22, '#8fce5a', '#ee5a48']].map((q, i) => at(100 + q[0], 92 + (i % 2 ? -6 : 4), .86, A.sock1(g, q[2], q[3]), ` rotate(${q[1]})`)).join(''),
    g => at(0, -9, 1, g.tube('M142 104Q160 66 152 32Q150 19 140 21', '#ff8436', 8) + g.r(147, 36, 11, 16, 3, '#ffd257') // teapot with a snorkel
      + g.tube('M66 62Q38 56 42 80Q46 98 70 92', '#4aa7e8', 8) + g.p('M126 74Q144 72 148 52L160 54Q156 92 126 94Z', ['#8fd0ff', '#2f7fc0'])
      + g.e(98, 78, 38, 32, ['#a6dcff', '#2f7fc0', 'r']) + g.e(98, 48, 21, 6, ['#a6dcff', '#4aa7e8']) + g.c(98, 40, 5.5, '#ffd257') + g.r(68, 60, 60, 24, 12, ['#2b3340', '#11151c']) + g.r(73, 64, 22, 16, 8, ['#e6fbff', '#8ac7d8'], { w: 1.4 }) + g.r(101, 64, 22, 16, 8, ['#e6fbff', '#8ac7d8'], { w: 1.4 }) + g.eye(86, 72, 4) + g.eye(110, 72, 4) + g.l('M90 91Q98 97 106 91', '#143a5c', 2.4)),
    g => [60, 140].map(x => at(x, 78, 1, // two sheep, the same sheep
      [[-24, -18, 13], [-16, -32, 13], [0, -38, 14], [16, -32, 13], [24, -18, 13], [22, 0, 14], [-22, 0, 14], [0, 4, 20]].map(q => g.c(q[0], q[1], q[2], ['#fffaf0', '#d2cabd', 'r'], { s: '#5d564c' })).join('') + g.c(0, -16, 23, '#f4ecdf', { w: 0 })
      + g.e(-20, -14, 9, 5, '#4a4550', { rot: 20 }) + g.e(20, -14, 9, 5, '#4a4550', { rot: -20 }) + g.e(0, -10, 14, 18, ['#66606e', '#3a3542']) + [-6, 6].map(e => g.c(e, -15, 4.6, '#fff', { w: 1 }) + g.eye(e, -14, 2.4)).join('') + g.l('M-4 -1Q0 2 4 -1', '#e9d9c8', 1.8) + [-8, 0, 8].map(q => g.c(q, -30, 7, '#fffaf0', { s: '#5d564c', w: 1.2 })).join(''))).join(''),
    g => g.tube('M76 66Q56 66 57 44', '#4cae6a', 13) + g.tube('M124 58Q146 58 144 34', '#4cae6a', 13) + g.r(76, 14, 48, 96, 24, ['#7fd68a', '#2f8a55', 'h']) // a cactus in a scarf of bubble wrap: goggles on
      + g.l('M88 22V100M100 16V100M112 22V100', '#1f6a40', 1.8, .7) + g.l('M80 60l-6 -3M80 78l-6 2M120 76l6 3M54 52l-6 -1M148 42l6 -2M92 16l-3 -6M108 16l3 -6', '#fff0c4', 2) + g.p('M92 14Q88 2 98 6Q102 -4 106 6Q116 4 110 14Z', '#ff7db0')
      + g.r(74, 34, 52, 8, 3, '#2b3340') + g.c(88, 40, 12, ['#ffd257', '#c4811c']) + g.c(112, 40, 12, ['#ffd257', '#c4811c']) + g.c(88, 40, 8, '#dff8ff', { w: 1.2 }) + g.c(112, 40, 8, '#dff8ff', { w: 1.2 }) + g.eye(90, 41, 3.4) + g.eye(110, 41, 3.4) + g.l('M94 62Q100 58 106 62', '#143a24', 2.6),
    g => at(46, 16, 1.02, A.goose(g).replace(/<ellipse[^>]*\/>/, '')) + `<g transform="translate(117 27) rotate(8)">${g.p('M-13 0L-16 -17L-7 -9L0 -20L7 -9L16 -17L13 0Z', ['#ffe08a', '#d38e1e'])}${g.c(0, -6, 2.6, '#e4452f', { w: 1 })}</g>`,
    g => [[-52, '#ee5a48'], [-34, '#ffc94f'], [-16, '#8fce5a'], [2, '#22a6b8'], [20, '#4aa7e8'], [38, '#8f6ad0'], [54, '#f27ba4'], [70, '#ff8436']].map((q, i) => at(92 + q[0], 84 - 18 * Math.sin((i + .6) / 8 * Math.PI) - (i % 2 ? 10 : 0), .92, // eight gloves for one owner
      g.p('M-14 24V-8Q-14 -30 0 -30Q14 -30 14 -8V24Z', [lt(q[1], .25), dk(q[1], .2)]) + g.p('M12 6Q26 4 25 -8Q22 -16 15 -10L12 -4Z', [q[1], dk(q[1], .2)]) + g.r(-16, 20, 32, 12, 4, '#fff6e0'), ` rotate(${(i - 3.5) * 7})`)).join(''),
    g => g.p('M44 92Q34 104 40 84Q46 74 36 66Q100 54 164 66Q154 74 160 84Q166 104 154 94Q100 104 44 92Z', ['#c8433f', '#7a1e2c']) + g.c(38, 66, 5, '#ffc94f') + g.c(162, 66, 5, '#ffc94f') // a potato, decorated
      + g.p('M62 54Q58 24 92 20Q138 14 142 46Q144 72 104 74Q66 76 62 54Z', ['#e2b273', '#a06a30', 'r']) + [[78, 34], [128, 58], [122, 28], [74, 58]].map(q => g.e(q[0], q[1], 3.4, 2, '#7a4a1c', { w: 0 })).join('') + g.eye(92, 42, 4) + g.eye(112, 42, 4) + g.l('M94 54Q102 60 112 53', '#4a2a0c', 2.6) + g.l('M85 32Q91 28 97 32M107 32Q113 28 119 32', '#4a2a0c', 3)
      + g.p('M122 60L118 74L125 71L130 76L132 62Z', '#3f8fd6', { w: 1.4 }) + g.c(127, 58, 8, ['#ffe08a', '#c4811c', 'r']) + g.p('M84 22Q82 6 100 4Q118 4 118 18Q100 12 84 22Z', '#24406e') ,
    g => g.tube('M100 110V40', '#8a5a2c', 6) + g.p('M100 6Q34 8 24 62Q36 52 50 62Q62 50 76 62Q88 50 100 62Q112 50 124 62Q138 50 150 62Q164 52 176 62Q166 8 100 6Z', ['#ffd257', '#e0683a']) // an umbrella, under water, with a fish beneath it
      + g.l('M50 62Q58 20 100 8Q142 20 150 62M100 62V8', '#a8431c', 2) + g.p('M58 86Q74 70 92 82L104 72V98L92 90Q74 102 58 86Z', ['#8fe0c4', '#2d9a84']) + g.eye(70, 84, 3.2) + g.l('M62 91Q66 92 68 90', '#174c42', 1.8) + g.c(100, 5, 4, '#a8431c'),
    g => at(40, 3, .5, octoBody(g, 'proud')) // a smaller octopus with a smaller hat
  ];
  function crate(k, open) {
    k = ((k || 0) % 9 + 9) % 9;
    const g = Pen(), c = ['#c98f4e', '#b98050', '#c49a5c', '#a98a58', '#c08548', '#b5824a', '#c7955a', '#ad7c4c', '#cf9a4a'][k], strap = ['#3f9aa8', '#c8433f', '#7d63d0', '#3f8f5f', '#d79a2a', '#2f6fae', '#a02a5c', '#ff8436', '#ffd257'][k], E = { s: '#3c230d' };
    const y = 92, plank = (yy, h, i) => g.r(22, yy, 156, h, 3, [lt(c, .22 - i * .08), dk(c, .16 + i * .08)], E) + g.l(`M50 ${yy + 9}Q90 ${yy + 5} 128 ${yy + 10}M74 ${yy + 17}Q110 ${yy + 20} 152 ${yy + 16}`, dk(c, .35), 1.4, .55);
    const lidTop = g.p('M18 92L38 60H162L182 92Z', [lt(c, .45), c], E) + g.l('M33 68H167M27 79H173', dk(c, .35), 1.6, .7) + g.r(15, 90, 170, 11, 3, [lt(c, .3), dk(c, .2)], E);
    const front = plank(y, 26, 0) + plank(y + 26, 26, 1) + plank(y + 52, 26, 2) + g.r(22, y, 18, 78, 2, [lt(c, .3), dk(c, .22)], E) + g.r(160, y, 18, 78, 2, [lt(c, .15), dk(c, .32)], E)
      + g.p(`M40 ${y + 76}L148 ${y}H160V${y + 4}L52 ${y + 78}H40Z`, [lt(c, .28), dk(c, .22)], E) + [y + 10, y + 39, y + 68].map(v => g.c(31, v, 2.6, '#3c230d', { dark: 1 }) + g.c(169, v, 2.6, '#3c230d', { dark: 1 })).join('')
      + g.tube(`M78 ${y + 34}Q100 ${y + 60} 122 ${y + 34}`, '#e6cf9c', 5) + g.c(78, y + 34, 4, '#3c230d', { dark: 1 }) + g.c(122, y + 34, 4, '#3c230d', { dark: 1 })
      + (k % 3 === 0 ? g.p(`M150 ${y + 48}l4 9l10 1l-7 7l2 10l-9 -5l-9 5l2 -10l-7 -7l10 -1Z`, ['#ff9a6b', '#d9543a']) : k % 3 === 1 ? [[52, 58, 7], [62, 64, 5], [51, 67, 4]].map(q => g.c(q[0], y + q[1], q[2], ['#f3ead8', '#a99f90']) + g.c(q[0], y + q[1], q[2] * .4, '#3b3a44', { w: 0 })).join('') : g.l(`M46 ${y + 78}Q38 ${y + 56} 50 ${y + 44}Q58 ${y + 34} 50 ${y + 22}`, '#3fae7a', 5));
    let s = g.shadow(100, 170, 88, 8, .45);
    if (open) {
      s += g.glow(100, 88, 96, '#ffc45a', .9) + g.p('M22 92L40 66H160L178 92V118H22Z', ['#4a2d15', '#2a180b'], E);
      s += `<g>${cargo[k](g)}</g>` + front + g.l('M24 93H176', '#ffe2ab', 2.6, .85);
    } else s += front + lidTop + g.p('M88 60H112L115 101H85Z', [lt(strap, .2), dk(strap, .2)], { w: 1.6 }) + g.r(84, 88, 32, 22, 4, ['#ffe08a', '#a8701c']) + g.c(100, 97, 3.6, '#3c230d', { dark: 1 }) + g.r(98.500, 97, 3, 8, 1, '#3c230d', { dark: 1 });
    return svg(200, 180, g, s);
  }

  // ---------- the wreck ----------
  function wreck() {
    const g = Pen(); let s = g.r(0, 0, 800, 420, 0, ['#0e4a63', '#04131f'], { w: 0 });
    s += [[120, 60, 200], [330, 40, 170], [560, 50, 240]].map(q => `<path d="M${q[0]} 0H${q[0] + q[1]}L${q[0] + q[1] - q[2]} 420H${q[0] - q[2] - 60}Z" fill="#9fe9ff" opacity=".045"/>`).join('');
    s += g.sh('M0 330Q90 270 190 300Q300 250 420 296Q540 250 650 288Q740 262 800 300V420H0Z', '#0a2b3d', .9);
    const hull = 'M118 262L176 330Q240 366 420 360Q560 356 622 318L690 196Q600 238 480 240Q300 246 118 262Z';
    // masts and rigging
    s += `<g transform="rotate(-6 400 300)">`
      + g.l('M300 58L196 246M300 58L392 240M494 28L392 230M494 28L604 220', '#2a4350', 2.2) + g.l('M260 130L336 124M236 172L356 166M452 100L540 94M424 160L568 152', '#2a4350', 1.6)
      + g.r(293, 50, 13, 200, 3, ['#6b4a34', '#2c2024', 'h'], { s: '#0b141b' }) + g.r(487, 22, 14, 222, 3, ['#6b4a34', '#2c2024', 'h'], { s: '#0b141b' })
      + g.p('M240 92L362 84L363 92L241 100Z', '#4c3529', { s: '#0b141b' }) + g.p('M430 66L560 58L561 67L431 75Z', '#4c3529', { s: '#0b141b' })
      + g.p('M438 74L552 67Q540 104 556 140Q536 128 520 146Q506 126 488 150Q470 128 446 142Q454 106 438 74Z', ['#5f8089', '#26414e'], { s: '#0b1c26' }) + g.l('M470 76Q476 108 470 136M514 72Q520 104 512 138', '#1d3642', 2, .7)
      + g.p('M501 24Q526 16 540 26Q554 34 566 24L562 44Q548 52 534 42Q520 34 501 42Z', ['#c8433f', '#6d2430'])
      + '</g>';
    // stern cabin with the lit window
    s += g.p('M520 236L528 150L684 122L706 200L690 224Q610 240 520 236Z', ['#5b4238', '#2b2026'], { s: '#0b141b', w: 2.4 }) + g.p('M514 152L690 116L696 128L520 166Z', ['#8a6546', '#4a3329'], { s: '#0b141b', w: 2 });
    s += g.l('M526 184L696 154M524 210L702 182', '#1a1318', 2, .8) + [0, 1, 2, 3, 4, 5].map(i => g.l(`M${534 + i * 28} ${149 - i * 6}V${128 - i * 6}`, '#6b4a34', 4)).join('') + g.l('M530 130L680 97', '#8a6546', 6);
    s += g.p(hull, ['#6a4632', '#1f191f'], { s: '#0b141b', w: 3 });
    s += g.l('M140 284Q330 268 480 264Q600 260 676 222M160 308Q330 294 480 288Q590 284 660 250M184 334Q330 320 470 314Q570 312 640 284', '#170f14', 2.4, .85) + g.l('M118 262Q300 246 480 240Q600 238 690 196', '#a5774e', 7) + g.l('M118 258Q300 242 480 236', '#d9a56b', 1.8, .5);
    s += g.tube('M128 258L62 214', '#6b4a34', 9) + g.p('M214 296Q232 280 252 292L262 304L280 298Q290 316 274 330L252 326L238 338Q214 330 208 316L220 308Z', ['#050c12', '#0a1a24'], { s: '#8a6546', w: 2.2 }) + g.l('M226 292L232 332M262 304L258 326', '#4c3529', 4);
    s += [[340, 296], [396, 292], [452, 288]].map(q => g.c(q[0], q[1], 12, ['#8a6b3c', '#4a351c']) + g.c(q[0], q[1], 7.5, ['#0c3344', '#051a26'], { w: 1 })).join('');
    // the window, its light in the water, and who is at home
    g.def(`<linearGradient id="${g.id}beam" x1="0" x2="1" y1="0" y2=".5"><stop offset="0" stop-color="#ffcf6b" stop-opacity=".5"/><stop offset="1" stop-color="#ffcf6b" stop-opacity="0"/></linearGradient>`);
    s += g.glow(612, 184, 190, '#ffb648', .8);
    s += `<path d="M632 164L800 170V330L632 206Z" fill="url(#${g.id}beam)"/>`;
    s += g.c(612, 184, 33, ['#f0bf62', '#7a4a18']) + g.c(612, 184, 25, ['#fff6c8', '#ffb02e', 'r'], { s: '#5b3606' });
    s += `<g opacity=".92"><path d="M594 201Q594 180 612 180Q630 180 630 201Q622 209 612 209Q602 209 594 201Z" fill="#7a3050"/><path d="M599 181Q595 172 601 170Q612 165 623 170Q629 172 625 181Q612 177 599 181Z" fill="#fff6e0" stroke="#3a1c30" stroke-width="1.2"/><path d="M598 181Q612 175 626 181V184Q612 180 598 184Z" fill="#24406e"/><circle cx="606" cy="192" r="3.6" fill="#fff"/><circle cx="618" cy="192" r="3.6" fill="#fff"/><circle cx="607" cy="192.500" r="1.7" fill="#1c1020"/><circle cx="619" cy="192.500" r="1.7" fill="#1c1020"/></g>` + g.l('M612 160V208M588 184H636', '#8a5a1e', 2.6, .55);
    // seabed
    s += g.p('M0 362Q110 330 214 346Q330 372 470 352Q600 330 690 346Q760 336 800 350V420H0Z', ['#33525a', '#0c1f2a'], { w: 0 }) + g.sh('M0 362Q110 330 214 346Q330 372 470 352Q600 330 690 346Q760 336 800 350V358Q750 346 690 356Q600 342 470 364Q330 384 214 358Q110 344 0 374Z', '#8fc0b8', .22);
    s += `<g transform="translate(690 374) scale(1 .2)">${g.glow(0, 0, 170, '#ffb648', .55)}</g>`;
    const weed = (x, y, h, c) => g.l(`M${x} ${y}Q${x - 14} ${y - h * .3} ${x} ${y - h * .55}T${x - 2} ${y - h}`, c, 7) + g.l(`M${x + 13} ${y}Q${x + 26} ${y - h * .25} ${x + 13} ${y - h * .42}T${x + 16} ${y - h * .75}`, c, 6);
    s += weed(40, 392, 120, '#1c6a5a') + weed(82, 398, 74, '#227a5e') + weed(744, 396, 92, '#1c6a5a') + weed(320, 402, 50, '#1a5f55');
    s += g.p('M108 398Q104 372 126 370Q146 360 162 378Q182 380 180 400Z', ['#456470', '#1c313c'], { s: '#0b1c26' }) + g.p('M560 404Q560 386 578 386Q596 376 608 392Q622 394 620 406Z', ['#5a6a6c', '#24343c'], { s: '#0b1c26' });
    s += `<g transform="translate(436 402) rotate(-9) scale(.34)">${R.boxBack(g, { x0: -70, x1: 70, b: 0 })}${at(-18, -62, .95, A.sock1(g, '#22a6b8', '#ffc94f'), ' rotate(-10)')}${R.boxFront(g, { x0: -70, x1: 70, b: 0 })}</g>` + `<g transform="translate(520 396) scale(.3)">${A.ball(g)}</g>` + `<g transform="translate(368 404) rotate(80) scale(.28)">${A.book(g)}</g>`;
    s += [[250, 220, 5], [262, 190, 3.5], [246, 166, 6], [650, 140, 4], [658, 112, 6], [648, 84, 3.5], [664, 60, 5], [80, 180, 4], [90, 150, 6]].map(b => `<circle cx="${b[0]}" cy="${b[1]}" r="${b[2]}" fill="#bdf3ff" fill-opacity=".1" stroke="#d8fbff" stroke-opacity=".5" stroke-width="1.2"/>`).join('');
    const fish = (x, y, k, c) => `<g transform="translate(${x} ${y}) scale(${k})">${g.p('M-26 0Q-8 -18 16 -2L28 -12V12L16 2Q-8 18 -26 0Z', [lt(c, .2), dk(c, .3)], { w: 1.4 })}${g.eye(-14, -3, 2.6)}</g>`;
    s += fish(748, 214, .8, '#ffb35c') + fish(772, 240, .55, '#ffb35c') + fish(120, 110, .55, '#5fa8b8') + fish(156, 128, .45, '#5fa8b8') + fish(104, 138, .4, '#5fa8b8');
    return framed(800, 420, g, s);
  }

  const X = { things, finds, refs, rooms, tints, render, find, fitsFind, mini, octopus, icon, wreck, crate, thingBox: (t, sl) => thingBox(t, stand(t, sl)), kit: { Pen, at, A, R, BASE, SIZE, dk, lt } };
  if (typeof module !== 'undefined') module.exports = X; else root.ROOMS = X;
})(typeof window !== 'undefined' ? window : globalThis);
