// Two fixed rooms for the printed papers, in black line and light grey, drawn with the pieces of rooms.js.
// facts: where each thing is. prep/ref is the one best answer; `also` is whatever else is true.
(function (root) {
  'use strict';
  const node = typeof module !== 'undefined';
  const kit = () => (node ? require('../rooms.js') : root.ROOMS).kit;
  const B = 440, FLOOR = 350; // the front feet of the furniture; where the wall meets the floor

  const cat = g => g.tube('M24 -10Q46 -8 44 -28Q42 -40 34 -38', '#9a9a9a', 8)
    + g.p('M-24 0Q-32 -34 -14 -50H14Q32 -34 24 0Z', '#9a9a9a', { w: 2 }) + g.e(0, -14, 11, 15, '#ffffff', { w: 0 })
    + g.e(-10, -3, 9, 6, '#ffffff', { w: 1.6 }) + g.e(10, -3, 9, 6, '#ffffff', { w: 1.6 })
    + g.p('M-25 -60L-25 -92L-8 -80Q0 -82 8 -80L25 -92L25 -60Q24 -40 0 -40Q-24 -40 -25 -60Z', '#9a9a9a', { w: 2 }) + g.p('M-20 -72V-82L-13 -77ZM20 -72V-82L13 -77Z', '#ffffff', { w: 1.2 })
    + g.eye(-10, -63, 4) + g.eye(10, -63, 4) + g.p('M-4 -56H4L0 -51Z', '#222222', { dark: 1 }) + g.l('M0 -51Q-4 -45 -9 -48M0 -51Q4 -45 9 -48M-14 -54L-34 -58M-14 -50L-34 -49M14 -54L34 -58M14 -50L34 -49M-5 -78V-71M0 -79V-71M5 -78V-71', '#444', 1.6);
  const lamp = g => g.e(0, -5, 24, 7, '#8a8a8a', { w: 2 }) + g.r(-4, -56, 8, 50, 2, '#b0b0b0', { w: 2 }) + g.e(0, -30, 10, 13, '#8a8a8a', { w: 2 })
    + g.p('M-20 -108H20L38 -54Q0 -44 -38 -54Z', '#ffffff', { w: 2.2 }) + g.l('M-10 -106L-19 -52M10 -106L19 -52M0 -106V-50', '#444', 1.4);
  const windowPane = (g, x, y, w, h) => g.r(x, y, w, h, 3, '#ffffff', { w: 3 }) + g.r(x + 10, y + 10, w - 20, h - 20, 1, '#8a8a8a', { w: 1.8 })
    + g.l(`M${x + 22} ${y + 48}L${x + 48} ${y + 22}M${x + w / 2 + 14} ${y + h - 26}L${x + w / 2 + 44} ${y + h - 56}M${x + w / 2 + 28} ${y + h - 24}L${x + w / 2 + 48} ${y + h - 44}`, '#444', 1.4) + g.r(x + w / 2 - 4, y + 10, 8, h - 20, 0, '#ffffff', { w: 1.8 }) + g.r(x + 10, y + h / 2 - 4, w - 20, 8, 0, '#ffffff', { w: 1.8 })
    + g.r(x - 12, y + h, w + 24, 10, 2, '#ffffff', { w: 2 });
  const curtains = (g, x, y, w, h) => [[x - 20, 1], [x + w + 20, -1]].map(q => g.p(`M${q[0]} ${y - 12}H${q[0] + q[1] * 46}Q${q[0] + q[1] * 40} ${y + h * .6} ${q[0] + q[1] * 12} ${y + h + 22}H${q[0]}Z`, '#c8c8c8', { w: 2 }) + g.l(`M${q[0] + q[1] * 16} ${y - 8}Q${q[0] + q[1] * 15} ${y + h * .5} ${q[0] + q[1] * 5} ${y + h + 16}M${q[0] + q[1] * 31} ${y - 8}Q${q[0] + q[1] * 28} ${y + h * .5} ${q[0] + q[1] * 9} ${y + h + 10}`, '#444', 1.4)).join('') + g.r(x - 32, y - 20, w + 64, 9, 4, '#ffffff', { w: 2 });
  const door = (g, x, w) => g.r(x - 9, 96, w + 18, FLOOR - 96, 2, '#ffffff', { w: 2 }) + g.r(x, 105, w, FLOOR - 105, 1, '#b8b8b8', { w: 2.2 }) + g.r(x + 14, 120, w - 28, 86, 2, '#e8e8e8', { w: 1.8 }) + g.r(x + 14, 222, w - 28, 108, 2, '#e8e8e8', { w: 1.8 }) + g.c(x + 13, 232, 6, '#ffffff', { w: 2 });

  function page(draw) {
    const K = kit(), g = K.Pen(true), pic = { cat, lamp };
    const t = (name, x, y, s, mode) => `<g data-thing="${name}">${K.at(x, y, s, (mode ? '' : g.shadow(0, -1, name === 'lamp' ? 26 : K.SIZE[name] ? K.SIZE[name][0] * .46 : 34, 6)) + (pic[name] || K.A[name])(g, mode || ''))}</g>`;
    const r = (name, o) => `<g data-ref="${name}">${K.R[name](g, Object.assign({ b: B }, o))}</g>`;
    const body = draw(g, K, t, r);
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 560" role="img">${g.defs()}<rect width="1000" height="560" fill="#fff"/>${body}<rect x="1.500" y="1.500" width="997" height="557" fill="none" stroke="#222" stroke-width="3"/></svg>`;
  }
  const walls = (g, lines) => `<g data-ref="wall"><path d="${lines}" fill="none" stroke="#ddd" stroke-width="1.4"/>${g.r(-5, FLOOR - 13, 1010, 14, 0, '#ffffff', { w: 1.8 })}</g>`;

  // a bedroom
  const p1 = () => page((g, K, t, r) => {
    const box = { b: B, x0: 372, x1: 512 };
    return walls(g, [40, 120, 200, 280, 360, 440, 520, 600, 680, 760, 840, 920].map(x => `M${x} 0V${FLOOR - 14}M${x + 7} 0V${FLOOR - 14}`).join(''))
      + windowPane(g, 660, 62, 150, 140) + curtains(g, 660, 62, 150, 140)
      + t('clock', 140, 142, 1.1, 'wall') + r('shelf', { x0: 325, x1: 565, y: 170 }) + t('books', 445, 168, 1.1)
      + t('toy', 514, B - 44, 1.2)
      + r('table', { x0: 36, x1: 246 }) + t('cat', 141, B - 6, 1.02) + t('lamp', 141, B - 148, 1.02)
      + `<g data-ref="box">${K.R.boxBack(g, box)}${t('balls', 442, B - 66, 1, 'in')}${K.R.boxFront(g, box)}</g>`
      + r('bed', { x0: 604, x1: 962, head: 'R', d0: 730, d1: 932 }) + t('pillow', 868, B - 137, 1.05) + t('socks', 677, B - 4, 1.05)
      + t('car', 309, B, .98) + r('mat', { cx: 150, y: 506, w: 200 }) + t('book', 150, 523, .82) + t('ball', 312, 528, .95) + t('bag', 790, B + 42, 1.3);
  });
  // a living room
  const p2 = () => page((g, K, t, r) => {
    const box = { b: B, x0: 738, x1: 878 };
    let boards = ''; for (let x = -700; x <= 1700; x += 160) { const a = 500 + (x - 500) * .55; if (x >= 0 && x <= 1000) boards += `M${a} ${FLOOR}L${x} 560`; else { const e = x < 0 ? 0 : 1000, k = (e - a) / (x - a); if (k > 0) boards += `M${a} ${FLOOR}L${e} ${Math.round(FLOOR + 210 * k)}`; } }
    return walls(g, boards)
      + windowPane(g, 500, 70, 170, 140) + door(g, 884, 92)
      + t('clock', 790, 178, 1.15, 'wall') + r('shelf', { x0: 40, x1: 300, y: 158 }) + t('toys', 170, 156, 1.1)
      + t('bag', 212, B - 44, 1.2) + r('chair', { x0: 96, x1: 212 }) + t('cat', 154, B - 90, 1.02)
      + r('table', { x0: 340, x1: 596 }) + t('balls', 468, B - 8, 1) + t('lamp', 420, B - 148, 1.05)
      + t('ball', 667, B, .95)
      + `<g data-ref="box">${K.R.boxBack(g, box)}${t('socks', 808, B - 78, 1.15, 'in')}${K.R.boxFront(g, box)}</g>`
      + t('book', 940, B, 1) + r('mat', { cx: 330, y: 506, w: 210 }) + t('car', 330, 516, 1.05) + t('toy', 808, B + 40, 1.2);
  });

  const PLURAL = ['balls', 'books', 'socks', 'toys'];
  const F = (thing, prep, ref, ...also) => ({ thing, plural: PLURAL.includes(thing), prep, ref, also: also.map(a => ({ prep: a[0], ref: a[1] })) });
  const X = {
    p1: { svg: p1, facts: [
      F('clock', 'on', 'wall'),
      F('books', 'on', 'shelf'),
      F('lamp', 'on', 'table'),
      F('cat', 'under', 'table', ['near', 'table']),
      F('car', 'between', ['table', 'box'], ['near', 'table'], ['near', 'box']),
      F('balls', 'in', 'box', ['under', 'shelf']),
      F('toy', 'behind', 'box', ['near', 'box'], ['near', 'bed'], ['between', ['box', 'bed']], ['under', 'shelf']),
      F('pillow', 'on', 'bed'),
      F('socks', 'under', 'bed', ['near', 'bed']),
      F('bag', 'in front of', 'bed', ['near', 'bed']),
      F('book', 'on', 'mat', ['in front of', 'table'], ['near', 'table']),
      F('ball', 'near', 'mat', ['near', 'car'], ['in front of', 'car'])
    ] },
    p2: { svg: p2, facts: [
      F('clock', 'on', 'wall', ['near', 'door']),
      F('toys', 'on', 'shelf'),
      F('cat', 'on', 'chair', ['under', 'shelf']),
      F('bag', 'behind', 'chair', ['near', 'chair'], ['under', 'shelf']),
      F('lamp', 'on', 'table', ['near', 'window']),
      F('balls', 'under', 'table', ['near', 'table']),
      F('ball', 'between', ['table', 'box'], ['near', 'table'], ['near', 'box']),
      F('socks', 'in', 'box'),
      F('toy', 'in front of', 'box', ['near', 'box']),
      F('book', 'near', 'box', ['near', 'door'], ['in front of', 'door']),
      F('car', 'on', 'mat', ['in front of', 'table'], ['near', 'table'])
    ] }
  };
  if (node) module.exports = X; else root.ROOMS_PRINT = X;
})(typeof window !== 'undefined' ? window : globalThis);
