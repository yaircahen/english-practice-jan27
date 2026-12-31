const test = require('node:test'), A = require('node:assert'), fs = require('node:fs'), path = require('node:path');
const L = require('../logic.js'), K = require('../stock.js'), R = require('../rooms.js');
const slots = Object.values(R.rooms).flatMap(r => r.slots.map(s => ({ r, s })));

test('stock: every card has its words, and is/are fit the pattern', () => {
  L.ALL.forEach(c => { const n = L.nameOf(c), k = L.kindOf(c); if (k === 'word') A.ok(K.words[n], n); if (k === 'shape') A.ok(K.shapes[n].length >= 3, n); if (k === 'there') A.ok(K.there[n].length >= 14, n); });
  Object.entries(K.there).forEach(([g, a]) => a.forEach(x => { A.equal(x.be, ['a', 'an', 'one', 'same1'].includes(g) ? 'is' : 'are', x.t); A.match(x.t, /^___ .*\.$/); }));
});
test('stock: a / an / some, each with the one word that fits', () => {
  A.deepEqual(Object.keys(K.art).sort(), L.ALL.filter(c => L.kindOf(c) === 'art').map(L.nameOf).sort());
  Object.entries(K.art).forEach(([g, a]) => { A.ok(a.length >= 14, g); A.equal(new Set(a.map(x => x.t)).size, a.length); a.forEach(x => {
    A.match(x.t, /^___ [a-z ]+$/); A.ok(x.he); A.equal(x.ans, g === 'mass' ? 'some' : g); if (g === 'a' || g === 'an') A.equal(L.art(x.t.slice(4)), g, x.t);
    A.ok(!/\b(fish|sheep|deer|cake|coffee|ice cream|onion|lemon|banana)\b/.test(x.t), x.t); }); });
});
test('stock: print-only words never appear in the game', () => {
  const game = JSON.stringify([K.words, K.shapes, K.there, K.art]).toLowerCase();
  Object.values(K.printOnly).flat().forEach(w => [w.en, w.pl].forEach(x => A.ok(!new RegExp(`\\b${x}\\b`).test(game), x)));
});
test('print: a / an / some has one right answer, and no noun from the game cards', () => {
  const P = require('../print/papers.js'), game = Object.values(K.art).flat().map(x => x.t.slice(4)), all = [1, 2].flatMap(n => P[n].E);
  A.equal(new Set(all.map(x => x[0])).size, 24);
  [1, 2].forEach(n => { A.equal(P[n].E.length, 12); ['a', 'an'].forEach(w => A.equal(P[n].E.filter(x => x[1] === w).length, 3)); });
  all.forEach(([w, a]) => { A.ok(!game.includes(w), w); A.ok(['a', 'an', 'some'].includes(a), w); if (a !== 'some') A.equal(L.art(w), a, w); });
});
test('rooms: all seven prepositions in each room, valid slots, everything draws', () => {
  Object.values(R.rooms).forEach(r => L.PREPS.forEach(p => A.ok(r.slots.some(s => s.prep === p), `${r.id} ${p}`)));
  slots.forEach(({ r, s }) => {
    A.ok(L.PREPS.includes(s.prep)); [].concat(s.ref).forEach(x => A.ok(r.refs.includes(x), `${r.id} ${s.id} ${x}`));
    A.equal([].concat(s.ref).length, s.prep === 'between' ? 2 : 1); A.ok(s.fits.length);
    s.fits.forEach(t => { A.ok(R.things[t], t); const svg = R.render(r.id, [{ thing: t, slot: s.id }]); A.ok(svg.includes(`data-thing="${t}"`)); A.ok(!/NaN|undefined/.test(svg), `${r.id} ${s.id} ${t}`); });
  });
});
test('rooms: the best sentence of every place is judged right, in both frames', () => {
  slots.forEach(({ r, s }) => s.fits.forEach(t => {
    const facts = L.factsOf(R, r.id, [{ thing: t, slot: s.id }]), ctx = { facts, refs: r.refs.map(x => R.refs[x].word), words: [...Object.values(R.things).flatMap(x => [x.word, x.noun]), ...Object.values(R.refs).map(x => x.word)] };
    facts.forEach(f => ['the', 'there'].forEach(fr => A.equal(L.check(L.sentence(f, fr), ctx).v, 'right', L.sentence(f, fr))));
  }));
});
test('rooms: furniture facts and rows are valid, and rows draw without crowding', () => {
  Object.values(R.rooms).forEach(r => {
    r.fixed.forEach(f => { A.ok(r.refs.includes(f.word)); [f, ...f.also].forEach(a => { A.ok(L.PREPS.includes(a.prep)); [].concat(a.ref).forEach(x => A.ok(r.refs.includes(x) && x !== f.word)); A.equal([].concat(a.ref).length, a.prep === 'between' ? 2 : 1); }); });
    if (!r.row) return;
    A.ok(r.refs.includes(r.row.ref)); A.equal(r.row.slots.length, 3);
    const T = r.row.slots[0].fits; T.forEach(a => T.filter(b => b !== a).forEach(b => { for (const i of [0, 1]) A.ok(R.thingBox(a, r.row.slots[i])[2] + 6 < R.thingBox(b, r.row.slots[i + 1])[0], `${r.id} ${a} ${b}`); }));
    const svg = R.render(r.id, T.slice(0, 3).map((t, i) => ({ thing: t, slot: 'row-' + i }))); T.slice(0, 3).forEach(t => A.ok(svg.includes(`data-thing="${t}"`)));
  });
});
test('minis and icons draw', () => {
  L.PREPS.forEach(p => [0, 1, 2].forEach(k => A.match(R.mini(p, k), /^<svg/)));
  ['shelf', 'table', 'goose', 'dish'].forEach(w => A.match(R.icon(w), /^<svg/));
});
test('the game loads nothing from print/ and nothing from the network', () => {
  ['index.html', 'app.js', 'content.js', 'logic.js', 'stock.js', 'rooms.js', 'ink.js', 'styles.css', 'manifest.webmanifest'].forEach(f => { const s = fs.readFileSync(path.join(__dirname, '..', f), 'utf8').replace(/http:\/\/www\.w3\.org\S*/g, ''); A.ok(!/print\/|https?:\/\//.test(s), f); });
});
test('ink: the landscape, the lines and every painting draw, and a closed painting gives nothing away', () => {
  const I = require('../ink.js'), bad = /NaN|undefined/; A.equal(I.ART.length, 18); A.ok(!bad.test(I.landscape()));
  [0, 7, 100].forEach(n => A.ok(!bad.test(I.ring(n))));
  const p = [{ x: 1, v: 0 }, { x: 5, v: 40, gap: true, label: '28.12' }, { x: 6, v: 55, label: '29.12' }]; A.ok(!bad.test(I.spark(p) + I.chart(p, 'x') + I.spark(p.slice(0, 1))));
  I.ART.forEach((a, k) => { A.ok(fs.existsSync(path.join(__dirname, '..', 'art', a.id + '.jpg'))); for (let n = 0; n <= 5; n++) [false, n > 0].forEach(f => A.ok(!bad.test(I.painting(k, n, f)))); const s = I.painting(k, 0); A.ok(!s.includes('.jpg') && !s.includes(a.en)); });
});
test('ink: the branch opens a blossom for each word, and nothing looks missing without them', () => {
  const I = require('../ink.js'), n = s => (s.match(/class="opens"/g) || []).length;
  for (let k = 0; k <= I.WORDS + 3; k++) { const s = I.branch(Array.from({ length: k }, (_, i) => (i % 3 ? 'mice' : 'There are|three sheep'))); A.ok(!/NaN|undefined/.test(s)); A.equal(n(s), Math.min(k, I.WORDS)); A.equal((s.match(/class="twig"/g) || []).length, n(s)); }
  A.ok(I.branch(['a<b']).includes('a&lt;b'));
});
test('nothing he reads mentions the old world', () => {
  const s = JSON.stringify(require('../content.js')); A.ok(!/תמנון|ספינה|ארגז|סונאר|קרקעית|שונית|להקה/.test(s));
  const K2 = JSON.stringify([K.words, K.shapes, K.there, K.art, R.things, R.finds]); A.ok(!/\b(octopus(es)?|ships?)\b|תמנון|ספינה|🐙|🚢/i.test(K2));      // his questions and the things in his rooms too
});
