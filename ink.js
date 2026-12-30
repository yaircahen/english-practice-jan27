// The ink around the game: the landscape, the score ring, the lines of the chart and the paintings under their ink.
// Strings only, no DOM access, so the tests load it in Node.
(function (root) {
  'use strict';
  const INK = '#23292c', RED = '#b23a2b', r1 = n => Math.round(n * 10) / 10;
  const dice = seed => () => (seed = (seed * 48271) % 2147483647) / 2147483647;      // the same picture every time

  // ---------- the landscape behind everything ----------
  function landscape() {
    const rnd = dice(77), B = [];
    const ridge = (y, h, n, c, op, seed) => { const q = dice(seed); let d = `M-20 900L-20 ${y}`; for (let i = 0; i <= n; i++) d += `Q${r1((i + .5) * 1240 / n - 20)} ${r1(y - h * q())} ${r1((i + 1) * 1240 / n - 20)} ${r1(y - h * .35 * q())}`; return `<path d="${d}V900Z" fill="${c}" opacity="${op}" filter="url(#inkEdge)"/>`; };
    // a cloud of blossom along the branch
    const bloom = (x, y, w, n) => { for (let i = 0; i < n; i++) { const a = rnd() * 6.28, k = Math.sqrt(rnd()) * w; B.push(`<circle cx="${r1(x + Math.cos(a) * k * 1.5)}" cy="${r1(y + Math.sin(a) * k * .72)}" r="${r1(4 + rnd() * 11)}" fill="${['#d9a9ae', '#c98f99', '#e6c2c2', '#b57c8b', '#dfb3b4'][Math.floor(rnd() * 5)]}" opacity="${r1(.35 + rnd() * .45)}"/>`); } };
    [[40, 110, 70, 90], [150, 70, 74, 110], [270, 96, 66, 90], [370, 60, 52, 60], [452, 104, 38, 36], [80, 214, 50, 44], [196, 190, 44, 40]].forEach(q => bloom(...q));
    const bird = (x, y, k) => `<path d="M${x - 15 * k} ${y - 5 * k}Q${x - 6 * k} ${y - 7 * k} ${x} ${y}Q${x + 7 * k} ${y - 9 * k} ${x + 17 * k} ${y - 8 * k}Q${x + 7 * k} ${y - 4 * k} ${x} ${y + 3 * k}Q${x - 6 * k} ${y - 3 * k} ${x - 15 * k} ${y - 5 * k}Z" fill="${INK}" opacity=".62"/>`;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 840" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs>
      <filter id="inkEdge" x="-5%" y="-10%" width="110%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".018 .05" numOctaves="3" seed="4"/><feDisplacementMap in="SourceGraphic" scale="26"/><feGaussianBlur stdDeviation="1.1"/></filter>
      <filter id="inkLeaf" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".09" numOctaves="2" seed="9"/><feDisplacementMap in="SourceGraphic" scale="13"/></filter>
      <linearGradient id="inkSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c9c9c7"/><stop offset=".5" stop-color="#e2e1dd"/><stop offset="1" stop-color="#efede7"/></linearGradient>
      <linearGradient id="inkSun" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b8402f"/><stop offset="1" stop-color="#d8a99c" stop-opacity=".25"/></linearGradient>
      <linearGradient id="inkMist" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#efede7" stop-opacity="0"/><stop offset="1" stop-color="#efede7"/></linearGradient></defs>
      <rect width="1200" height="840" fill="url(#inkSky)"/>
      <circle cx="985" cy="196" r="98" fill="url(#inkSun)" opacity=".82"/>
      ${bird(1010, 236, 1)}${bird(1060, 214, .8)}${bird(1092, 250, 1.15)}${bird(964, 262, .75)}${bird(1040, 276, .7)}
      ${ridge(650, 190, 7, '#a9adad', .5, 31)}${ridge(716, 150, 6, '#7f8688', .5, 58)}<rect y="560" width="1200" height="280" fill="url(#inkMist)"/>
      <path d="M-20 806Q180 730 330 770Q430 792 520 806Q330 818 -20 812Z" fill="#3b4346" opacity=".6" filter="url(#inkEdge)"/><path d="M700 806Q900 786 1220 792V804Q900 810 700 806Z" fill="#3b4346" opacity=".45" filter="url(#inkEdge)"/><path d="M40 824H330M120 833H420M820 820H1100" stroke="#3b4346" stroke-width="1.6" opacity=".25"/>
      <path d="M-10 296Q18 236 60 206Q120 158 210 132Q300 104 430 106Q340 113 262 136Q180 164 130 200Q64 242 22 312Z" fill="${INK}" opacity=".82"/><path d="M96 190Q130 206 214 196M170 146Q190 110 232 84M300 112Q340 80 396 66" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round" opacity=".75"/><g filter="url(#inkLeaf)">${B.join('')}</g></svg>`;
  }

  // ---------- a score, as a ring of one brush stroke ----------
  function ring(n) {
    const R = 40, C = 2 * Math.PI * R, on = C * Math.max(0, Math.min(100, n)) / 100;
    const arc = (r, w, op, c) => `<circle cx="50" cy="50" r="${r}" fill="none" stroke="${c || INK}" stroke-width="${w}" opacity="${op}" pathLength="${r1(C)}" stroke-dasharray="${r1(on)} ${r1(C)}" stroke-linecap="round" transform="rotate(-90 50 50)"/>`;
    return `<svg class="ring" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="${R}" fill="none" stroke="${INK}" stroke-width="7" opacity=".12"/>${n > 0 ? arc(R, 7, .92) + arc(R + 3.4, 1.6, .5) + arc(R - 4, 1.2, .4) : ''}<text x="50" y="61" text-anchor="middle" direction="ltr">${n}</text></svg>`;
  }

  // ---------- the lines ----------
  // pts: [{ x: day number, v: 0-100, gap: the days before it were not written down }]
  function line(pts, X, Y) {
    let solid = '', dots = '';
    pts.forEach((p, i) => { const q = `${r1(X(p.x))} ${r1(Y(p.v))}`; if (!i) { solid += 'M' + q; return; } if (p.gap) { dots += `M${r1(X(pts[i - 1].x))} ${r1(Y(pts[i - 1].v))}L${q}`; solid += 'M' + q; } else solid += 'L' + q; });
    return { solid, dots };
  }
  function spark(pts) {
    if (!pts.length) return '';
    const a = pts[0].x, b = Math.max(a + 1, pts[pts.length - 1].x), X = x => 5 + (x - a) / (b - a) * 110, Y = v => 35 - v * .3, l = line(pts, X, Y), e = pts[pts.length - 1];
    return `<svg class="spark" viewBox="0 0 120 40" aria-hidden="true"><path d="M5 35H115" stroke="${INK}" opacity=".18"/><path d="${l.dots}" fill="none" stroke="${INK}" stroke-width="2" stroke-dasharray="1 5" stroke-linecap="round" opacity=".55"/><path d="${l.solid}" fill="none" stroke="${INK}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><circle cx="${r1(X(e.x))}" cy="${r1(Y(e.v))}" r="4" fill="${RED}"/></svg>`;
  }
  // days: the label under each point. Time runs from left to right, as the numbers on a ruler do
  function chart(pts, label) {
    const W = 460, H = 210, L = 38, a = pts[0].x, b = Math.max(a + 6, pts[pts.length - 1].x), X = x => L + 8 + (x - a) / (b - a) * (W - L - 40), Y = v => 172 - v * 1.5, l = line(pts, X, Y), e = pts[pts.length - 1];
    const grid = [0, 50, 100].map(v => `<path d="M${L} ${Y(v)}H${W - 12}" stroke="${INK}" stroke-width="1" opacity="${v ? .13 : .4}"/><text class="ax" x="${L - 7}" y="${Y(v) + 5}" text-anchor="end">${v}</text>`).join('');
    const wide = (b - a) > 9 ? 2 : 1, days = pts.filter((p, i) => p.label && (i === pts.length - 1 || (pts.length - 1 - i) % wide === 0)).map(p => `<text class="ax" x="${r1(X(p.x))}" y="195" text-anchor="middle">${p.label}</text>`).join('');
    return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${label}" direction="ltr">${grid}${days}<path d="${l.dots}" fill="none" stroke="${INK}" stroke-width="3" stroke-dasharray="1 8" stroke-linecap="round" opacity=".5"/><path d="${l.solid}" fill="none" stroke="${INK}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>${pts.slice(0, -1).filter(p => p.label).map(p => `<circle cx="${r1(X(p.x))}" cy="${r1(Y(p.v))}" r="4" fill="${INK}"/>`).join('')}<circle cx="${r1(X(e.x))}" cy="${r1(Y(e.v))}" r="7" fill="${RED}"/><text class="now" x="${r1(X(e.x))}" y="${r1(Y(e.v) - 14)}" text-anchor="middle">${e.v}</text></svg>`;
  }

  // ---------- the paintings, all in the public domain. Their sources are in art/SOURCES.md ----------
  const ART = [
    { id: 'wave', w: 1100, h: 739, en: 'The Great Wave off Kanagawa', by: 'Katsushika Hokusai', he: 'הגל הגדול של קנגאווה', year: '1831' },
    { id: 'starry', w: 1100, h: 871, en: 'The Starry Night', by: 'Vincent van Gogh', he: 'ליל כוכבים', year: '1889' },
    { id: 'pearl', w: 844, h: 1000, en: 'Girl with a Pearl Earring', by: 'Johannes Vermeer', he: 'נערה עם עגיל פנינה', year: '1665' },
    { id: 'scream', w: 745, h: 1000, en: 'The Scream', by: 'Edvard Munch', he: 'הצעקה', year: '1893' },
    { id: 'lilies', w: 1041, h: 1000, en: 'Water Lilies', by: 'Claude Monet', he: 'חבצלות מים', year: '1906' },
    { id: 'adam', w: 1100, h: 634, en: 'The Creation of Adam', by: 'Michelangelo', he: 'בריאת אדם', year: '1512' },
  ];
  // shown: how many of its five parts are uncovered. fresh: the last of them lifts off now
  function painting(k, shown, fresh) {
    const a = ART[k], n = 5, w = a.w / n, edge = i => { const q = dice(900 + i * 37); return Array.from({ length: 9 }, (_, j) => [i === 0 ? -6 : i === n ? a.w + 6 : r1(i * w + (q() - .5) * w * .3), r1(j * a.h / 8)]); };
    const strip = i => { const l = edge(i), r = edge(i + 1).reverse(), q = dice(50 + i), hair = Array.from({ length: 9 }, () => { const x = r1((i + .08 + q() * .84) * w); return `M${x} ${r1(q() * a.h * .4)}Q${r1(x + (q() - .5) * 30)} ${r1(a.h * .5)} ${x} ${r1(a.h * (.6 + q() * .4))}`; }).join('');
      return `<g class="${fresh && i === shown - 1 ? 'lift' : ''}"><path d="M${l.map(p => p.join(' ')).join('L')}L${r.map(p => p.join(' ')).join('L')}Z" fill="${i % 2 ? '#343c40' : '#2b3235'}" stroke="${i % 2 ? '#343c40' : '#2b3235'}" stroke-width="3"/><path d="${hair}" fill="none" stroke="#8b9294" stroke-width="${r1(a.w / 220)}" opacity=".28"/></g>`; };
    const from = fresh ? shown - 1 : shown;
    // a closed painting does not load its picture, so nothing gives it away
    return `<svg class="painting" viewBox="0 0 ${a.w} ${a.h}" role="img" aria-label="${shown >= n ? a.en : ''}">${shown ? `<image href="art/${a.id}.jpg" width="${a.w}" height="${a.h}"/>` : ''}${Array.from({ length: n }, (_, i) => (i >= from ? strip(i) : '')).join('')}</svg>`;
  }
  const X = { landscape, ring, spark, chart, painting, ART };
  if (typeof module !== 'undefined') module.exports = X; else root.INK = X;
})(typeof window !== 'undefined' ? window : globalThis);
