const test = require('node:test'), A = require('node:assert');
const L = require('../logic.js'), K = require('../stock.js'), R = require('../rooms.js');
const F = Object.values(R.finds), rooms = Object.values(R.rooms), RT = Object.assign({}, R, { things: Object.assign({}, R.things, R.finds) });
const stock = Object.entries(K.words).map(([en, w]) => ({ en, pl: w.pl, e: w.e })).concat(Object.values(K.shapes).flat());
const ok = r => r.slots.flatMap(s => F.filter(f => R.fitsFind(r.id, s.id, f.id)).map(f => ({ s, f })));

test('finds: 24 of them, half plural, every word from the stock with its own plural', () => {
  A.equal(F.length, 24); A.equal(F.filter(f => f.plural).length, 12); A.equal(new Set(F.map(f => f.word)).size, 24);
  Object.entries(R.finds).forEach(([id, f]) => {
    A.match(id, /^f-[a-z]+$/); A.equal(f.id, id); A.deepEqual(Object.keys(f).sort(), ['he', 'id', 'n', 'noun', 'plural', 'word']); A.match(f.he, /^[א-ת ]+$/);
    A.equal(f.plural, f.n > 1); A.ok(f.n >= 1 && f.n <= 4); const w = stock.find(x => x.en === f.noun); A.ok(w, f.noun); A.equal(f.word, f.plural ? w.pl : w.en);
    A.ok(w.e, f.noun); if (w.e !== 'goose') A.equal(R.find(id).split(w.e).length - 1, f.n, id);
  });
});
test('finds: apart from the print words, the things, the furniture and the test cards', () => {
  const print = Object.values(K.printOnly).flat().flatMap(w => [w.en, w.pl]), taken = [...Object.values(R.things).flatMap(t => [t.word, t.noun]), ...Object.values(R.refs).map(r => r.word)];
  F.forEach(f => [f.word, f.noun].forEach(w => { A.ok(!print.includes(w), w); A.ok(!taken.includes(w), w); }));
  F.forEach(f => { A.ok(!R.things[f.id]); rooms.forEach(r => [...r.slots, ...(r.row ? r.row.slots : [])].forEach(s => A.ok(!s.fits.includes(f.id)))); });
});
test('finds: no written word is one letter away from another thing in the room', () => {
  const all = [...F.map(f => f.word), ...Object.values(R.things).map(t => t.word), ...Object.values(R.refs).map(r => r.word)];
  F.forEach(f => all.forEach(w => { if (w !== f.word) A.ok(L.dist(f.word, w) > 1, `${f.word} ${w}`); }));
});
test('finds: the dark picture gives nothing away', () => {
  const nz = s => s.replace(/rm\d+_/g, '');
  F.forEach(f => { const s = nz(R.find(f.id, { dark: true })); A.match(s, /^<svg/); A.ok(!/NaN|undefined|aria-label|<title|data-|\p{Extended_Pictographic}/u.test(s), f.id); A.ok(!s.includes(f.word) && !s.includes(f.noun), f.id); });
  F.forEach(f => F.forEach(q => { if (f.n === q.n) A.equal(nz(R.find(f.id, { dark: true })), nz(R.find(q.id, { dark: true }))); }));
  A.equal(R.find('nobody'), '');
});
test('finds: room for each one in every room, and something for every place', () => {
  rooms.forEach(r => {
    const P = ok(r);
    F.forEach(f => { const s = P.filter(p => p.f === f).map(p => p.s); A.ok(s.length >= 5, `${r.id} ${f.id}`); A.ok(new Set(s.map(x => x.prep)).size >= 4, `${r.id} ${f.id}`); });
    r.slots.forEach(s => { const n = P.filter(p => p.s === s).length; if (s.ref === 'wall') A.equal(n, 0); else A.ok(n >= 6, `${r.id} ${s.id}`); });
  });
  A.equal(R.fitsFind('cabin', 'nowhere', 'f-crab'), false); A.equal(R.fitsFind('cabin', 'on-bed', 'ball'), false); A.equal(R.fitsFind('attic', 'on-bed', 'f-crab'), false);
});
test('finds: they draw in every place, and the best sentence is judged right in both frames', () => {
  const words = [...Object.values(R.things), ...F].flatMap(x => [x.word, x.noun]).concat(Object.values(R.refs).map(x => x.word));
  rooms.forEach(r => ok(r).forEach(({ s, f }) => {
    const pl = [{ thing: f.id, slot: s.id }], svg = R.render(r.id, pl, { labels: true });
    A.ok(svg.includes(`data-thing="${f.id}" data-slot="${s.id}"`)); A.ok(svg.includes(`>${f.word}</text>`)); A.ok(!/NaN|undefined/.test(svg), `${r.id} ${s.id} ${f.id}`);
    const facts = L.factsOf(RT, r.id, pl), ctx = { facts, refs: r.refs.map(x => R.refs[x].word), words };
    facts.forEach(q => ['the', 'there'].forEach(fr => A.equal(L.check(L.sentence(q, fr), ctx).v, 'right', L.sentence(q, fr))));
  }));
});
test('finds: neighbours never hide each other, and all of them stay inside the picture', () => {
  const same = (a, b) => ['in', 'behind', 'in front of', 'on', 'under'].includes(a.prep) && a.prep !== b.prep && a.ref === b.ref; // one piece of furniture, two depths: that is the point
  rooms.forEach(r => {
    const B = []; ok(r).forEach(({ s, f }) => { const b = R.thingBox(f.id, s); A.ok(b[0] >= 0 && b[1] >= 0 && b[2] <= 1000 && b[3] <= 620, `${r.id} ${s.id} ${f.id}`); if (!B.some(x => x.s === s && x.f.n === f.n)) B.push({ s, f, b }); });
    B.forEach(p => B.forEach(q => {
      if (p.s === q.s || same(p.s, q.s)) return;
      const w = Math.min(p.b[2], q.b[2]) - Math.max(p.b[0], q.b[0]), h = Math.min(p.b[3], q.b[3]) - Math.max(p.b[1], q.b[1]), area = (p.b[2] - p.b[0]) * (p.b[3] - p.b[1]);
      if (w > 0 && h > 0) A.ok(w * h / area < .12, `${r.id} ${p.s.id} ${p.f.id} / ${q.s.id} ${q.f.id} ${(w * h / area).toFixed(2)}`);
    }));
  });
});
test('tints: four, the first is the room as it is, the others differ', () => {
  A.equal(R.tints.length, 4); const nz = s => s.replace(/rm\d+_/g, '');
  rooms.forEach(r => {
    const pl = [{ thing: 'f-sheep', slot: 'in-box' }], out = R.tints.map(t => { A.ok(t.id && t.he); return nz(R.render(r.id, pl, { tint: t.id })); });
    A.equal(out[0], nz(R.render(r.id, pl))); A.equal(new Set(out).size, 4); out.forEach(s => A.ok(!/NaN|undefined/.test(s))); A.equal(nz(R.render(r.id, pl, { tint: 'none' })), out[0]);
  });
});
