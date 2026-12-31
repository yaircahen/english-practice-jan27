// The ink around the game: the landscape, the score ring, the lines of the chart and the paintings under their ink.
// Strings only, no DOM access, so the tests load it in Node.
(function (root) {
  'use strict';
  const INK = '#23292c', RED = '#b23a2b', r1 = n => Math.round(n * 10) / 10;
  const dice = seed => () => (seed = (seed * 48271) % 2147483647) / 2147483647;      // the same picture every time

  // ---------- the landscape behind everything ----------
  // the house by the water: two dark roofs over a red one, on a rock, with its posts standing in the water
  function house() {
    const DARK = '#1d2326', ROOF = '#8f3038', b = (d, w, c, op) => `<path d="${d}" fill="none" stroke="${c || DARK}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" opacity="${op || 1}"/>`;
    return `<g class="house"><path d="M-20 720Q20 738 60 762Q150 756 220 776Q290 788 350 804Q160 816 -20 812Z" fill="#3b4346" opacity=".85" filter="url(#inkEdge)"/>
      <rect x="66" y="726" width="136" height="42" fill="#e2e1dd" opacity=".75"/>
      ${b('M62 728V770M96 728V772M170 728V774M206 728V778', 5, ROOF)}${b('M120 730V772M146 730V773', 3)}${b('M98 756H168M172 760H206M98 764H168M108 756V771M134 756V771M158 756V771', 2)}
      <path d="M84 696Q66 720 28 716Q60 734 134 734Q212 734 246 712Q206 720 186 696Z" fill="${ROOF}"/>${b('M70 722L88 702M100 726L110 702M134 728V702M168 726L160 702M198 722L182 702', 1.4, DARK, .45)}
      ${b('M26 713Q58 734 134 734Q214 734 248 708', 4.5)}
      <rect x="88" y="674" width="94" height="16" fill="#e9e7e1"/>${b('M94 676V690M104 676V690M114 676V690M124 676V690M134 676V690M144 676V690M154 676V690M164 676V690M174 676V690', 2)}${b('M88 674H182', 3, ROOF)}
      ${b('M62 684Q84 698 134 697Q188 698 208 680', 5)}
      <path d="M132 638Q112 662 56 660Q84 674 134 674Q186 674 212 656Q158 662 136 638Z" fill="#8d9394"/>${b('M54 657Q84 674 134 674Q188 674 214 652', 4.5)}${b('M132 640Q116 658 90 662M136 640Q152 658 178 660', 2.5)}
      ${b('M112 645Q134 650 156 645', 4)}${b('M134 645V626', 4)}<circle cx="134" cy="632" r="4.5" fill="${DARK}"/>
      ${b('M62 812V832M96 814V838M134 814V830M170 814V836M206 814V828M40 818H250M70 826H300', 2, '#3b4346', .4)}</g>`;
  }
  function landscape() {
    const rnd = dice(77), B = [];
    const ridge = (y, h, n, c, op, seed) => { const q = dice(seed); let d = `M-20 900L-20 ${y}`; for (let i = 0; i <= n; i++) d += `Q${r1((i + .5) * 1240 / n - 20)} ${r1(y - h * q())} ${r1((i + 1) * 1240 / n - 20)} ${r1(y - h * .35 * q())}`; return `<path d="${d}V900Z" fill="${c}" opacity="${op}" filter="url(#inkEdge)"/>`; };
    // a cloud of blossom along the branch
    const bloom = (x, y, w, n) => { for (let i = 0; i < n; i++) { const a = rnd() * 6.28, k = Math.sqrt(rnd()) * w; B.push(`<circle cx="${r1(x + Math.cos(a) * k * 1.5)}" cy="${r1(y + Math.sin(a) * k * .72)}" r="${r1(4 + rnd() * 11)}" fill="${['#d3969f', '#bf7c8a', '#e2b4b7', '#a4667a', '#d8a3a8'][Math.floor(rnd() * 5)]}" opacity="${r1(.45 + rnd() * .45)}"/>`); } };
    [[40, 110, 70, 90], [150, 70, 74, 110], [270, 96, 66, 90], [370, 60, 52, 60], [452, 104, 38, 36], [80, 214, 60, 70], [196, 190, 50, 60]].forEach(q => bloom(...q));
    const bird = (x, y, k) => `<path d="M${x - 15 * k} ${y - 5 * k}Q${x - 6 * k} ${y - 7 * k} ${x} ${y}Q${x + 7 * k} ${y - 9 * k} ${x + 17 * k} ${y - 8 * k}Q${x + 7 * k} ${y - 4 * k} ${x} ${y + 3 * k}Q${x - 6 * k} ${y - 3 * k} ${x - 15 * k} ${y - 5 * k}Z" fill="${INK}" opacity=".62"/>`;
    // each part keeps to its own side, so an iPad held upright loses neither the sun nor the house
    const side = (at, s) => `<svg viewBox="0 0 1200 840" preserveAspectRatio="${at}YMid slice" width="100%" height="100%">${s}</svg>`;
    return `<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%" aria-hidden="true"><defs>
      <filter id="inkEdge" x="-5%" y="-10%" width="110%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".018 .05" numOctaves="3" seed="4"/><feDisplacementMap in="SourceGraphic" scale="26"/><feGaussianBlur stdDeviation="1.1"/></filter>
      <filter id="inkLeaf" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".09" numOctaves="2" seed="9"/><feDisplacementMap in="SourceGraphic" scale="13"/></filter>
      <linearGradient id="inkSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c9c9c7"/><stop offset=".5" stop-color="#e2e1dd"/><stop offset="1" stop-color="#efede7"/></linearGradient>
      <linearGradient id="inkSun" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b8402f"/><stop offset="1" stop-color="#d8a99c" stop-opacity=".25"/></linearGradient>
      <linearGradient id="inkMist" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#efede7" stop-opacity="0"/><stop offset="1" stop-color="#efede7"/></linearGradient></defs>
      <rect width="100%" height="100%" fill="url(#inkSky)"/>
      ${side('xMax', `<circle cx="985" cy="196" r="98" fill="url(#inkSun)"/>
      ${bird(1010, 236, 1)}${bird(1060, 214, .8)}${bird(1092, 250, 1.15)}${bird(964, 262, .75)}${bird(1040, 276, .7)}`)}
      ${side('xMid', `${ridge(650, 190, 7, '#9da2a3', .6, 31)}${ridge(716, 150, 6, '#737b7e', .6, 58)}<rect y="560" width="1200" height="280" fill="url(#inkMist)"/>
      <path d="M700 806Q900 786 1220 792V804Q900 810 700 806Z" fill="#3b4346" opacity=".7" filter="url(#inkEdge)"/><path d="M820 820H1100" stroke="#3b4346" stroke-width="1.6" opacity=".25"/>`)}
      ${side('xMin', `${house()}
      <path d="M-10 296Q18 236 60 206Q120 158 210 132Q300 104 430 106Q340 113 262 136Q180 164 130 200Q64 242 22 312Z" fill="${INK}" opacity=".82"/><path d="M96 190Q130 206 214 196M170 146Q190 110 232 84M300 112Q340 80 396 66" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round" opacity=".75"/><g filter="url(#inkLeaf)">${B.join('')}</g>`)}</svg>`;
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

  // ---------- the paintings. Their sources are in art/SOURCES.md ----------
  // the order is the order they come out in, and a save counts parts by it: a new painting goes at the end
  const ART = [
    { id: 'wave', w: 1100, h: 739, en: 'The Great Wave off Kanagawa', by: 'Katsushika Hokusai', he: 'הגל הגדול של קנגאווה', year: '1831' },
    { id: 'starry', w: 1100, h: 871, en: 'The Starry Night', by: 'Vincent van Gogh', he: 'ליל כוכבים', year: '1889' },
    { id: 'pearl', w: 844, h: 1000, en: 'Girl with a Pearl Earring', by: 'Johannes Vermeer', he: 'נערה עם עגיל פנינה', year: '1665' },
    { id: 'scream', w: 745, h: 1000, en: 'The Scream', by: 'Edvard Munch', he: 'הצעקה', year: '1893' },
    { id: 'lilies', w: 1041, h: 1000, en: 'Water Lilies', by: 'Claude Monet', he: 'חבצלות מים', year: '1906' },
    { id: 'adam', w: 1100, h: 634, en: 'The Creation of Adam', by: 'Michelangelo', he: 'בריאת אדם', year: '1512' },
    { id: 'mona', w: 671, h: 1000, en: 'Mona Lisa', by: 'Leonardo da Vinci', he: 'מונה ליזה', year: '1503' },
    { id: 'sunflowers', w: 793, h: 1000, en: 'Sunflowers', by: 'Vincent van Gogh', he: 'חמניות', year: '1888' },
    { id: 'nighthawks', w: 1100, h: 600, en: 'Nighthawks', by: 'Edward Hopper', he: 'ציפורי לילה', year: '1942' },
    { id: 'judgment', w: 908, h: 1000, en: 'The Last Judgment', by: 'Michelangelo', he: 'יום הדין האחרון', year: '1541' },
    { id: 'babel', w: 1100, h: 805, en: 'The Tower of Babel', by: 'Pieter Bruegel', he: 'מגדל בבל', year: '1563' },
    { id: 'garden', w: 1100, h: 626, en: 'The Garden of Earthly Delights', by: 'Hieronymus Bosch', he: 'גן התענוגות הארציים', year: '1500' },
    { id: 'arnolfini', w: 731, h: 1000, en: 'The Arnolfini Portrait', by: 'Jan van Eyck', he: 'דיוקן ארנולפיני', year: '1434' },
    { id: 'gothic', w: 828, h: 1000, en: 'American Gothic', by: 'Grant Wood', he: 'גותיקה אמריקאית', year: '1930' },
    { id: 'sunrise', w: 1100, h: 853, en: 'Impression, Sunrise', by: 'Claude Monet', he: 'רושם, זריחה', year: '1872' },
    { id: 'blind', w: 1100, h: 624, en: 'The Parable of the Blind', by: 'Pieter Bruegel', he: 'משל העיוורים', year: '1568' },
    { id: 'march', w: 619, h: 1000, en: 'March, Très Riches Heures', by: 'Limbourg brothers', he: 'מרץ, מתוך ״השעות העשירות מאוד״', year: '1416' },
    { id: 'april', w: 625, h: 1000, en: 'April, Très Riches Heures', by: 'Limbourg brothers', he: 'אפריל, מתוך ״השעות העשירות מאוד״', year: '1416' },
  ];
  // shown: how many of its five parts are uncovered. fresh: how many of them lift off now
  function painting(k, shown, fresh) {
    const a = ART[k], n = 5, w = a.w / n, edge = i => { const q = dice(900 + i * 37); return Array.from({ length: 9 }, (_, j) => [i === 0 ? -6 : i === n ? a.w + 6 : r1(i * w + (q() - .5) * w * .3), r1(j * a.h / 8)]); };
    const strip = i => { const l = edge(i), r = edge(i + 1).reverse(), q = dice(50 + i), hair = Array.from({ length: 9 }, () => { const x = r1((i + .08 + q() * .84) * w); return `M${x} ${r1(q() * a.h * .4)}Q${r1(x + (q() - .5) * 30)} ${r1(a.h * .5)} ${x} ${r1(a.h * (.6 + q() * .4))}`; }).join('');
      return `<g class="${fresh && i >= shown - fresh && i < shown ? 'lift' : ''}"><path d="M${l.map(p => p.join(' ')).join('L')}L${r.map(p => p.join(' ')).join('L')}Z" fill="${i % 2 ? '#343c40' : '#2b3235'}" stroke="${i % 2 ? '#343c40' : '#2b3235'}" stroke-width="3"/><path d="${hair}" fill="none" stroke="#8b9294" stroke-width="${r1(a.w / 220)}" opacity=".28"/></g>`; };
    const from = shown - (fresh || 0);
    // a closed painting does not load its picture, so nothing gives it away
    return `<svg class="painting" viewBox="0 0 ${a.w} ${a.h}" role="img" aria-label="${shown >= n ? a.en : ''}">${shown ? `<image href="art/${a.id}.jpg" width="${a.w}" height="${a.h}"/>` : ''}${Array.from({ length: n }, (_, i) => (i >= from ? strip(i) : '')).join('')}</svg>`;
  }

  // ---------- the branch at the end of a topic: every word he got right there opens on it as a blossom ----------
  // words: up to WORDS of them; | parts a long one into lines. A place with no word draws nothing, so nothing on the branch looks missing
  const SPOTS = [[330, 196, 1], [640, 382, 0], [790, 190, 1], [190, 392, 0], [560, 96, 1], [410, 474, 0], [900, 372, 0], [778, 504, 0], [965, 92, 1], [130, 178, 1], [250, 84, 1], [62, 492, 0]];
  const WORDS = SPOTS.length;
  function branch(words) {
    const Y = x => 306 - x * .05 + Math.sin(x / 150) * 13, q = dice(412), esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
    const flower = (r, turn) => `${[0, 72, 144, 216, 288].map((a, i) => `<ellipse cx="0" cy="${r1(-r * .62)}" rx="${r1(r * .46)}" ry="${r1(r * .6)}" fill="${['#d3969f', '#e2b4b7', '#d8a3a8'][i % 3]}" transform="rotate(${a + turn})"/>`).join('')}<circle r="${r1(r * .2)}" fill="#a4667a"/>`;
    const buds = Array.from({ length: 15 }, (_, i) => { const x = 60 + i * 63 + q() * 24; return `<g transform="translate(${r1(x)} ${r1(Y(x) + (i % 2 ? 11 : -11))}) scale(${r1(.8 + q() * .5)})" opacity=".85">${flower(11, Math.floor(q() * 72))}</g>`; }).join('');
    const own = words.slice(0, WORDS).map((w, i) => {
      const [x, y, up] = SPOTS[i], from = x - 70, a = w.split('|'), size = Math.max(...a.map(s => s.length)) > 13 ? 25 : 31, wait = `style="animation-delay:${r1(.3 + i * .28)}s"`;
      const at = j => (up ? y - 34 - (a.length - 1 - j) * size * 1.1 : y + 34 + size * .75 + j * size * 1.1);
      return `<path class="twig" d="M${from} ${r1(Y(from))}Q${from + 18} ${r1((Y(from) + y) / 2)} ${x} ${y}" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round" opacity=".7"/><g transform="translate(${x} ${y})"><g class="opens" ${wait}>${flower(28, i * 31 % 72)}</g></g><text class="named" ${wait} x="${x}" text-anchor="middle" direction="ltr" font-size="${size}" fill="${INK}">${a.map((s, j) => `<tspan x="${x}" y="${r1(at(j))}">${esc(s)}</tspan>`).join('')}</text>`;
    }).join('');
    const xs = Array.from({ length: 17 }, (_, i) => i * 92 - 480)       /* from beyond the edge of the screen */, top = xs.map(x => `${x} ${r1(Y(x) - 9 + x * .006)}`), low = xs.slice().reverse().map(x => `${x} ${r1(Y(x) + 9 - x * .006)}`);
    return `<svg class="branch" viewBox="0 0 1040 570" aria-hidden="true"><g class="sway"><path d="M${top.join('L')}L${low.join('L')}Z" fill="${INK}" opacity=".85" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>${buds}${own}</g></svg>`;
  }
  const X = { landscape, ring, spark, chart, painting, branch, WORDS, ART };
  if (typeof module !== 'undefined') module.exports = X; else root.INK = X;
})(typeof window !== 'undefined' ? window : globalThis);
