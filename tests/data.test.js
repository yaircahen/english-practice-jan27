const test = require('node:test'), A = require('node:assert'), fs = require('node:fs'), path = require('node:path');
const L = require('../logic.js'), K = require('../stock.js'), R = require('../rooms.js');
const slots = Object.values(R.rooms).flatMap(r => r.slots.map(s => ({ r, s })));

test('stock: every card has its words, and is/are fit the pattern', () => {
  L.ALL.forEach(c => { const n = L.nameOf(c), k = L.kindOf(c); if (k === 'word') A.ok(K.words[n], n); if (k === 'shape') A.ok(K.shapes[n].length >= 3, n); if (k === 'there') A.ok(K.there[n].length >= 14, n); });
  Object.entries(K.there).forEach(([g, a]) => a.forEach(x => { A.equal(x.be, ['a', 'an', 'one', 'same1'].includes(g) ? 'is' : 'are', x.t); A.match(x.t, /^___ .*\.$/); }));
});
test('stock: print-only words never appear in the game', () => {
  const game = JSON.stringify([K.words, K.shapes, K.there]).toLowerCase();
  Object.values(K.printOnly).flat().forEach(w => [w.en, w.pl].forEach(x => A.ok(!new RegExp(`\\b${x}\\b`).test(game), x)));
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
test('minis, moods, crates and icons draw', () => {
  L.PREPS.forEach(p => [0, 1, 2].forEach(k => A.match(R.mini(p, k), /^<svg/)));
  ['proud', 'surprised', 'sulky', 'sneaky'].forEach(m => A.match(R.octopus(m), /^<svg/)); ['shelf', 'table', 'goose', 'dish'].forEach(w => A.match(R.icon(w), /^<svg/));
  for (let k = 0; k < 9; k++) [true, false].forEach(o => A.match(R.crate(k, o), /^<svg/));
});
test('the game loads nothing from print/ and nothing from the network', () => {
  ['index.html', 'app.js', 'content.js', 'logic.js', 'stock.js', 'rooms.js', 'styles.css', 'manifest.webmanifest'].forEach(f => { const s = fs.readFileSync(path.join(__dirname, '..', f), 'utf8').replace(/http:\/\/www\.w3\.org\S*/g, ''); A.ok(!/print\/|https?:\/\//.test(s), f); });
});
