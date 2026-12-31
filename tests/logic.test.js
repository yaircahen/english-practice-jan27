const test = require('node:test'), A = require('node:assert');
const L = require('../logic.js');
const sit = (S, n) => Object.assign(L.freshDay(), { sitting: n });
const SEALED = ['place', 'plural', 'irregular', 'there', 'art', 'write'];
// plays sittings with a chance of a right answer; sec per card is a guess
function play(sittings, known, p, seed = 1, slow = 1, short = 0, order = () => SEALED) {      // short: how many of the first sittings had the old limit of 10.5 minutes
  let r = seed; const rnd = () => (r = (r * 48271) % 2147483647) / 2147483647;
  const S = L.fresh(), log = [];
  const SEC = { mean: 8, gap: 10, type: 13, noun: 6, word: 15, shape: 15, there: 11, art: 9 };
  for (let d = 1; d <= sittings; d++) {
    const D = sit(S, d), date = 'd' + d; let guard = 0;
    for (const t of order(d)) for (D.at = t; ;) {
      A.ok(++guard < 500, 'a sitting must end');
      const x = L.next(S, D, t);
      if (x.kind === 'done' || (d <= short && t !== 'write' && x.kind === 'card' && D.sec > 630 && (D.n[t] || 0) >= L.ROUND)) { L.finish(D, t); break; }
      const spend = n => { D.sec += n; };
      if (x.kind === 'teach') { D.pending = null; spend(25 * slow); continue; }
      if (x.kind === 'log') { D.log = { res: [1, 1] }; D.sec += 180; continue; }
      spend(SEC[L.kindOf(x.cid)] * slow);
      if (x.mode === 'first') L.firstLook(S, D, x.cid, rnd() < known, date);
      else if (x.mode === 'free') L.count(D, x.cid);
      else if (x.mode === 'retry') { D.retried.push(x.cid); L.count(D, x.cid); }
      else L.settle(S, D, x.cid, rnd() < p[S.cards[x.cid].box], date);
    }
    A.ok(D.done, 'all six close every day'); log.push(D);
  }
  return { S, log };
}
module.exports = { play };
const P = { 1: .7, 2: .8, 3: .88, 4: .92 };

test('the deck: 75 cards, each once', () => { A.equal(L.ALL.length, 75); A.equal(new Set(L.ALL).size, 75); });
test('is and are stay balanced after every sitting', () => {
  const is = ['a', 'an', 'one', 'same1']; let n = 0;
  Object.values(L.PLAN).forEach(ids => { ids.filter(c => L.kindOf(c) === 'there').forEach(c => { n += is.includes(L.nameOf(c)) ? 1 : -1; }); A.equal(n, 0); });
});
test('from sitting 3, four plurals go ahead of all else still waiting, but not of place words', () => {
  const S = L.fresh(); A.ok(!L.newCards(S, sit(S, 2)).some(c => L.SOON.includes(c)));
  const D = sit(S, 3); A.deepEqual(L.newCards(S, D).slice(0, 4), L.SOON); A.equal(L.topicOf(L.next(S, D, 'place').cid), 'place');
  A.deepEqual(L.newCards(S, D).filter(c => L.stackOf(c) === 'shoal').slice(0, 4), L.SOON.slice(0, 4));
  L.SOON.forEach(c => { S.cards[c] = { box: 1, last: 2, up: 'a', miss: 0 }; }); A.ok(!L.newCards(S, D).some(c => L.SOON.includes(c)));
});
test('all seven prepositions are met by sitting 2', () => {
  const met = [...L.PLAN[1], ...L.PLAN[2]]; L.PREPS.forEach(p => { A.ok(met.includes('mean:' + p)); A.ok(met.includes('gap:' + p)); });
});
test('boxes: up once a day, down one, never below 1 or above 4', () => {
  const S = L.fresh(), D = sit(S, 1), c = 'word:bag';
  L.firstLook(S, D, c, true, 'a'); A.equal(S.cards[c].box, 2);
  L.settle(S, D, c, true, 'a'); A.equal(S.cards[c].box, 2, 'not twice in a round');
  L.settle(S, sit(S, 2), c, true, 'b'); A.equal(S.cards[c].box, 3);
  A.equal(L.isDue(S.cards[c], 3), false); A.equal(L.isDue(S.cards[c], 4), true);
  L.settle(S, sit(S, 4), c, true, 'c'); L.settle(S, sit(S, 7), c, true, 'd'); A.equal(S.cards[c].box, 4);
  const D9 = sit(S, 9); for (let i = 0; i < 6; i++) L.settle(S, D9, c, false, 'e');
  A.equal(S.cards[c].box, 1); A.deepEqual(D9.misses, [c]); A.deepEqual(L.leeches(S), [c]);
});
test('a first look that is not right is taught next, in Box 1', () => {
  const S = L.fresh(), D = sit(S, 1), x = L.next(S, D, 'place');
  A.equal(x.mode, 'first'); L.firstLook(S, D, x.cid, false, 'a');
  A.equal(S.cards[x.cid].box, 1); ['place', 'write', 'plural'].forEach(t => A.deepEqual(L.next(S, D, t), { kind: 'teach', cid: x.cid }));
});
test('no clock: however long the day has been, a topic asks everything that is new or due', () => {
  const S = L.fresh(), D = sit(S, 1); D.sec = 5 * 3600; let n = 0;
  for (let x; (x = L.next(S, D, 'place')).kind === 'card'; n++) L.firstLook(S, D, x.cid, true, 'a');
  A.equal(n, L.PLAN[1].filter(c => L.topicOf(c) === 'place').length); A.equal(L.next(S, D, 'place').kind, 'done');
  const E = sit(S, 2); E.sec = 5 * 3600; const seen = new Set(); for (let x; (x = L.next(S, E, 'place')).kind === 'card'; ) { seen.add(x.cid); if (x.mode === 'first') L.firstLook(S, E, x.cid, true, 'b'); else L.settle(S, E, x.cid, true, 'b'); }
  A.equal(seen.size, [...L.PLAN[1], ...L.PLAN[2]].filter(c => L.topicOf(c) === 'place').length);
});
test('nine sittings end, and most cards are ready', () => {
  let all = 0, prep = 0, worst = 0; const N = 300;
  for (let i = 1; i <= N; i++) { const { S, log } = play(9, .3, P, i * 7919); const r = L.ready(S); all += r.length / 75; prep += r.filter(L.isPrep).length / 21; worst = Math.max(worst, ...log.map(d => d.sec)); }
  console.log('nine sittings: all', (all / N).toFixed(2), 'prepositions', (prep / N).toFixed(2), 'longest', (worst / 60).toFixed(1));
  A.ok(all / N > .82); A.ok(prep / N > .9);
});
test('at half the pace it still works, place words first', () => {
  for (const slow of [1.5, 2]) {
    let prep = 0, rest = 0, seen = 0; const N = 200;
    for (let i = 1; i <= N; i++) { const { S } = play(9, .3, P, i * 7919, slow), r = L.ready(S); prep += r.filter(L.isPrep).length / 21; rest += r.filter(c => !L.isPrep(c)).length / 54; seen += Object.keys(S.cards).length / 75; }
    console.log('pace x' + slow, 'prepositions', (prep / N).toFixed(2), 'rest', (rest / N).toFixed(2), 'met', (seen / N).toFixed(2));
  }
});
test('his own case: three short sittings, then five long ones. Place words hold at any pace', () => {
  for (const slow of [1, 1.5, 2]) {
    let prep = 0, all = 0, worst = 0; const N = 60;
    for (let i = 1; i <= N; i++) { const { S, log } = play(8, .3, P, i * 7919, slow, 3), q = L.ready(S); prep += q.filter(L.isPrep).length / 21; all += q.length / 75; worst = Math.max(worst, ...log.slice(3).map(D => D.sec)); }
    console.log('three short, five long, pace x' + slow, 'prepositions', (prep / N).toFixed(2), 'all', (all / N).toFixed(2), 'longest', (worst / 60).toFixed(1));
    A.ok(prep / N >= .88);
  }
});
test('the six topics hold all 75 cards, each once', () => {
  const by = Object.fromEntries(L.TOPICS.map(t => [t, L.cardsOf(t).length])); A.deepEqual(by, { plural: 20, write: 0, irregular: 10, there: 8, place: 33, art: 4 });
  const K = require('../stock.js'); L.ALL.filter(c => L.kindOf(c) === 'word').forEach(c => A.equal(L.topicOf(c) === 'irregular', ['own', 'same'].includes(K.words[L.nameOf(c)].shape), c));
});
test('whatever order he chooses, every topic closes, and most cards get ready', () => {
  const orders = { 'place last': () => SEALED.slice().reverse(), 'his order': () => L.TOPICS, turning: d => SEALED.map((_, i) => SEALED[(i + d) % SEALED.length]) };
  Object.entries(orders).forEach(([name, order]) => [1, 1.5, 2].forEach(slow => {
    let prep = 0, all = 0, worst = 0; const N = 40;
    for (let i = 1; i <= N; i++) { const { S, log } = play(8, .3, P, i * 7919, slow, 3, order), q = L.ready(S); prep += q.filter(L.isPrep).length / 21; all += q.length / 75; worst = Math.max(worst, ...log.map(D => D.sec)); }
    console.log(name, 'pace x' + slow, 'prepositions', (prep / N).toFixed(2), 'all', (all / N).toFixed(2), 'longest', (worst / 60).toFixed(1));
    A.ok(prep / N > .8); A.ok(all / N > .7);
  }));
});
test('a topic with nothing waiting is filled up with practice, which moves nothing', () => {
  const S = L.fresh(); L.ALL.forEach(c => { S.cards[c] = { box: 3, last: 5, up: 'a', miss: 0 }; }); const D = sit(S, 5), before = JSON.stringify(S.cards), seen = [];
  for (let x; (x = L.next(S, D, 'there')).kind === 'card';) { A.equal(x.mode, 'free'); seen.push(x.cid); L.count(D, x.cid); }
  A.equal(new Set(seen).size, L.ROUND); A.equal(JSON.stringify(S.cards), before);
  A.equal(L.topicOf(L.next(L.fresh(), sit(S, 1), 'irregular').cid), 'irregular', 'opened early, it still has something');
});
test('a topic opened early asks different words, not one of them over and over', () => {
  const round = (S, n) => { const D = sit(S, n), seen = []; for (let x; (x = L.next(S, D, 'irregular')).kind === 'card';) { seen.push(x.cid); if (x.mode === 'first') L.firstLook(S, D, x.cid, true, 'a'); else if (x.mode === 'due') L.settle(S, D, x.cid, true, 'a'); else L.count(D, x.cid); } return seen; };
  const S = L.fresh(); for (let n = 1; n <= 6; n++) { const seen = round(S, n); A.ok(seen.length >= L.ROUND); A.equal(new Set(seen).size, seen.length, `round ${n}: ${seen}`); }
  const M = L.fresh(); M.cards['word:mouse'] = { box: 2, last: 1, up: 'a', miss: 0 };          // a save from before, with mouse alone in it
  const seen = round(M, 2); A.equal(seen.length, L.ROUND); A.equal(new Set(seen).size, L.ROUND);
});
test('plurals: irregular ones he has met come among the regular ones, never two in a row, and each counts once', () => {
  const run = (S, D, t, ok = () => true) => { const seen = []; D.at = t; for (let x; (x = L.next(S, D, t)).kind === 'card';) { A.ok(seen.length < 60); seen.push(x); A.deepEqual(L.next(JSON.parse(JSON.stringify(S)), JSON.parse(JSON.stringify(D)), t), x, 'the same after a reload');
    if (x.mode === 'first') L.firstLook(S, D, x.cid, true, 'a'); else if (x.mode === 'due') L.settle(S, D, x.cid, ok(x), 'a'); else { if (x.mode === 'retry') D.retried.push(x.cid); L.count(D, x.cid); } } L.finish(D, t); return seen; };
  const odd = x => L.topicOf(x.cid) === 'irregular', shapes = new Set();
  const F = L.fresh(); A.ok(!run(F, sit(F, 1), 'plural').some(odd), 'none before he has met one');
  for (const order of [['plural', 'irregular'], ['irregular', 'plural']]) {
    const S = L.fresh(); run(S, sit(S, 1), 'irregular');
    for (let n = 2; n <= 12; n++) {
      const D = sit(S, n), by = {}; order.forEach(t => { by[t] = run(S, D, t); }); const o = by.plural.map(odd), k = o.filter(Boolean).length, own = by.plural.length - k;
      A.ok(own >= L.ROUND, 'its own questions stay'); A.ok(k >= 2 && k <= L.AMONG, String(k)); A.ok(!o[0] && !o.some((v, i) => v && o[i + 1]), o.join()); shapes.add(o.map(Number).join(''));
      A.equal(new Set(by.plural.filter(odd).map(x => x.cid)).size, k); A.ok(by.irregular.length >= 3 && by.irregular.every(odd)); A.equal(new Set(by.irregular.map(x => x.cid)).size, by.irregular.length, 'none twice in its own topic');
      const due = [...by.plural, ...by.irregular].filter(x => x.mode === 'due').map(x => x.cid); A.equal(new Set(due).size, due.length, 'one turn a round');
      A.equal(L.IRREGULAR.filter(c => S.cards[c] && L.isDue(S.cards[c], n + .5, 'a') && S.cards[c].last !== n).length, 0, 'none that was due is left out');
    }
  }
  A.ok(shapes.size > 2, 'not in one fixed order');
  const M = L.fresh(); run(M, sit(M, 1), 'irregular'); const D = sit(M, 2), first = run(M, D, 'plural', x => !odd(x)), bad = first.filter(x => odd(x) && x.mode === 'due').map(x => x.cid);
  A.ok(bad.length); bad.forEach(c => A.equal(first.filter(x => x.cid === c && x.mode === 'retry').length, 1, 'missed here, it comes round here')); A.ok(!D.misses.some(c => !D.retried.includes(c)));
});
test('plurals: never two irregular ones in a row, whatever he misses and however he moves between the topics, and those due come here', () => {
  let due = 0, free = 0;
  for (let s = 1; s <= 60; s++) {
    let r = s * 7919; const rnd = () => (r = (r * 48271) % 2147483647) / 2147483647, S = L.fresh();
    for (let n = 1; n <= 9; n++) {
      const D = sit(S, n); let last = false, asked = 0; D.at = 'plural';
      while (!(L.finished(D, 'plural') && L.finished(D, 'irregular'))) {
        A.ok(++asked < 200, 'it ends'); if (s % 2 && rnd() < .15) D.at = D.at === 'plural' ? 'irregular' : 'plural';
        if (L.finished(D, D.at)) D.at = D.at === 'plural' ? 'irregular' : 'plural';
        const x = L.next(S, D, D.at); if (x.kind === 'done') { L.finish(D, D.at); continue; }
        const ok = rnd() < .5; if (D.at === 'plural') { const odd = L.topicOf(x.cid) === 'irregular'; A.ok(!(odd && last), `${s} ${n} ${x.cid}`); last = odd; if (odd && s % 2 === 0) { if (x.mode === 'due') due++; else if (x.mode === 'free') free++; } }
        if (x.mode === 'first') { L.firstLook(S, D, x.cid, ok, 'a'); D.pending = null; } else if (x.mode === 'due') L.settle(S, D, x.cid, ok, 'a'); else { if (x.mode === 'retry') D.retried.push(x.cid); L.count(D, x.cid); }
      }
      A.ok(!D.misses.some(c => !D.retried.includes(c)), 'every miss came round');
    }
  }
  A.ok(due > free * 4, `${due} ${free}`);
});
test('plurals played again for fun are mixed too, and move nothing', () => {
  const S = L.fresh(); S.sittings = 3; ['word:bag', 'word:box', 'word:mouse', 'word:child'].forEach(c => { S.cards[c] = { box: 2, last: 1, up: 'a', miss: 0 }; }); const b = JSON.stringify(S);
  const t = [0, 1, 2, 3, 4].map(i => L.topicOf(L.replay(S, 'plural', i))); A.deepEqual(t, ['plural', 'irregular', 'plural', 'plural', 'irregular']); A.equal(JSON.stringify(S), b);
  const N = L.fresh(); N.cards['word:bag'] = { box: 2, last: 1, up: 'a', miss: 0 }; A.equal(L.replay(N, 'plural', 1), 'word:bag');
});
test('a / an / some: a topic of its own from the first round, eight questions, every answer in it, and not in one fixed order', () => {
  const S = L.fresh(), D = sit(S, 1), seen = []; S.sittings = 1;
  for (let x; (x = L.next(S, D, 'art')).kind === 'card';) { seen.push(x.cid); if (x.mode === 'first') L.firstLook(S, D, x.cid, true, 'a'); else { A.equal(x.mode, 'free'); L.count(D, x.cid); } }
  A.equal(seen.length, 8); A.deepEqual([...new Set(seen)].sort(), L.cardsOf('art').sort()); L.cardsOf('art').forEach(c => A.equal(seen.filter(x => x === c).length, 2));
  const orders = new Set(); for (let r = 1; r <= 8; r++) { S.sittings = r; orders.add([0, 1, 2, 3].map(i => L.practice(S, 'art', i)).join()); } A.ok(orders.size >= 4, String(orders.size));
  A.equal(L.PER, 5, 'a painting keeps its five parts');
});
test('topics: each is done once a round, and all six close it', () => {
  const D = sit(L.fresh(), 1); A.equal(L.suggest(D), 'place'); L.finish(D, 'place'); L.finish(D, 'place'); A.deepEqual(D.fin, ['place']); A.equal(L.suggest(D), 'plural'); A.ok(!D.done);
  SEALED.slice(1).forEach(t => L.finish(D, t)); A.ok(D.done); A.equal(L.suggest(D), null);
});
test('paintings: spread over the whole way, whatever was uncovered before, and the last part comes with the last step', () => {
  const all = S => { let n = 0, x; while ((x = L.uncover(S, 18))) { A.ok(x <= L.PER); n += x; } return n; };
  [[0, 0], [7, 30], [12, 60]].forEach(([parts, had]) => {
    const S = L.fresh(); S.parts = parts; L.ALL.slice(0, had).forEach(c => { S.cards[c] = { box: 2, last: 1, up: 'a', miss: 0 }; }); L.setOut(S, 18);
    A.equal(all(S), 0, 'nothing for free'); let before = S.parts;
    L.ALL.forEach((c, i) => { S.cards[c] = { box: 3, last: 1, up: 'a', miss: 0 }; all(S); A.ok(S.parts >= before); before = S.parts; if (i === 60) A.ok(S.parts > parts + 5 && S.parts < 85); });
    A.ok(S.parts < 90); S.rung = 4; all(S); A.equal(S.parts, 90);
    Object.values(S.cards).forEach(c => { c.best = 3; c.box = 1; }); A.equal(all(S), 0); A.equal(S.parts, 90, 'a miss covers nothing');
  });
  const T = L.fresh(); T.parts = 5; T.rung = 4; L.ALL.forEach(c => { T.cards[c] = { box: 3, last: 1, up: 'a', miss: 0 }; }); L.setOut(T, 18); A.equal(all(T), 0); T.cards['gap:in'].box = 4; A.equal(T.goal.cap, L.TOP);
  L.ALL.forEach(c => { T.cards[c].box = 4; }); all(T); A.equal(T.parts, 90, 'with almost nothing left, on to the top box');
});
test('more paintings than when he set out: what is out stays out, nothing comes in a burst, and all together is shown again', () => {
  const card = box => ({ box, last: 1, up: 'a', miss: 0 }), all = S => { let n = 0, x; while ((x = L.uncover(S, 18))) n += x; return n; };
  const S = L.fresh(); S.parts = 20; S.goal = { parts: 0, cap: L.READY, way: 0 }; L.ALL.slice(0, 40).forEach(c => { S.cards[c] = card(3); });
  L.setOut(S, 18); A.equal(S.parts, 20); A.equal(S.goal.of, 18); A.equal(all(S), 0, 'nothing at once'); const g = S.goal; L.setOut(S, 18); A.equal(S.goal, g, 'once');
  L.ALL.forEach(c => { S.cards[c] = card(3); }); S.rung = 4; all(S); A.equal(S.parts, 90);
  const F = L.fresh(); F.parts = 40; F.finale = true; F.rung = 4; F.goal = { parts: 0, cap: L.READY, way: 0 }; L.ALL.forEach(c => { F.cards[c] = card(3); });
  L.setOut(F, 18); A.ok(!F.finale); A.equal(F.goal.cap, L.TOP); A.equal(all(F), 0); L.ALL.forEach(c => { F.cards[c] = card(4); }); all(F); A.equal(F.parts, 90);
});
test('rounds on one day: a card goes up once in each, and one that got ready within a day is asked once after a night', () => {
  const S = L.fresh(), c = 'word:bag', at = (n, date) => Object.assign(sit(S, n), { date });
  L.firstLook(S, at(1, '2026-12-30'), c, true, '2026-12-30'); L.settle(S, at(2, '2026-12-30'), c, true, '2026-12-30'); A.equal(S.cards[c].box, 3);
  A.ok(!L.dueCards(S, at(3, '2026-12-30')).includes(c)); A.ok(L.dueCards(S, at(3, '2026-12-31')).includes(c), 'the next day, whatever the box says');
  const D = at(3, '2026-12-31'); L.settle(S, D, c, true, '2026-12-31'); A.ok(!S.cards[c].check); A.ok(!L.dueCards(S, at(4, '2027-01-01')).includes(c), 'only once');
  const M = L.fresh(); L.firstLook(M, at(1, 'a'), c, true, 'a'); L.settle(M, at(2, 'a'), c, true, 'a'); L.settle(M, at(3, 'b'), c, false, 'b'); A.equal(M.cards[c].box, 2); A.ok(!M.cards[c].check); A.equal(M.cards[c].best, 3);
  const N = L.fresh(); L.firstLook(N, at(1, 'a'), c, true, 'a'); L.settle(N, at(2, 'b'), c, true, 'b'); A.ok(!N.cards[c].check, 'a night lay between: no check');
});
test('the first topic ever closed brings one part, and it is borrowed: the rest come no sooner', () => {
  const S = L.fresh(); S.parts = 0; L.setOut(S, 18); A.equal(L.uncover(S, 18), 0); A.equal(L.uncover(S, 18, true), 1); A.equal(L.uncover(S, 18, true), 0, 'once');
  const F = L.fresh(); F.parts = 0; L.setOut(F, 18); L.ALL.forEach(c => { [S, F].forEach(x => { x.cards[c] = { box: 3, last: 1, up: 'a', miss: 0 }; while (L.uncover(x, 18, x === S)); }); A.equal(S.parts, Math.max(1, F.parts)); });
  const P = L.fresh(); P.parts = 3; L.setOut(P, 18); A.equal(L.uncover(P, 18, true), 0, 'a save with parts gets nothing extra');
});
test('the check after a night: right leaves the card in its box, and a slip mended on the same day is checked too', () => {
  const c = 'word:bag', go = (S, n, ok, date) => L.settle(S, sit(S, n), c, ok, date), due = (S, n, date) => L.dueCards(S, Object.assign(sit(S, n), { date })).includes(c);
  const quick = n => { const S = L.fresh(); L.firstLook(S, sit(S, 1), c, true, 'a'); go(S, 2, true, 'a'); if (n === 4) go(S, 4, true, 'a'); A.equal(S.cards[c].box, n); A.equal(S.cards[c].check, 'a'); return S; };
  [3, 4].forEach(n => { const S = quick(n); go(S, 5, true, 'b'); A.equal(S.cards[c].box, n, 'right: it stays'); A.ok(!S.cards[c].check); });
  const U = quick(3); go(U, 5, true, 'b'); go(U, 7, true, 'b'); A.equal(U.cards[c].box, 4, 'after the check it goes up as before'); A.ok(!U.cards[c].check);
  const W = quick(4); go(W, 5, false, 'b'); A.equal(W.cards[c].box, 3); A.ok(!W.cards[c].check, 'missed: down one');
  [3, 4].forEach(box => {
    const S = L.fresh(); S.cards[c] = { box, last: 5, up: 'a', miss: 0 }; go(S, 8, false, 'c'); A.equal(S.cards[c].box, box - 1);
    go(S, 10, true, 'c'); A.equal(S.cards[c].box, box); A.ok(!due(S, 11, 'c')); A.ok(due(S, 11, 'd'), 'mended on the day it slipped');
    const N = L.fresh(); N.cards[c] = { box, last: 5, up: 'a', miss: 0 }; go(N, 8, false, 'c'); go(N, 10, true, 'd'); A.ok(!N.cards[c].check, 'a night lay between');
  });
});
test('the whole game in one day: every card gets ready and every painting comes out', () => {
  for (let k = 1; k <= 20; k++) {
    let r = k * 7919, n = 0; const rnd = () => (r = (r * 48271) % 2147483647) / 2147483647, S = L.fresh(); S.parts = 0; L.setOut(S, 18);
    while (S.parts < 90) {
      A.ok(++n < 40, 'it must end'); const D = Object.assign(sit(S, n), { date: 'a' });
      SEALED.forEach(t => { D.at = t; for (let x; (x = L.next(S, D, t)).kind !== 'done';) {
        if (x.kind === 'teach') D.pending = null; else if (x.kind === 'log') { D.log = { res: [1, 1], rung: S.rung }; S.rung = Math.max(S.rung, L.rungEarned(D)); }
        else { const ok = rnd() < (x.mode === 'first' ? .3 : P[S.cards[x.cid] ? S.cards[x.cid].box : 1]); if (x.mode === 'first') L.firstLook(S, D, x.cid, ok, 'a'); else if (x.mode === 'due') L.settle(S, D, x.cid, ok, 'a'); else { if (x.mode === 'retry') D.retried.push(x.cid); L.count(D, x.cid); } }
      } L.finish(D, t); while (L.uncover(S, 18)); }); A.ok(D.done);
    }
    L.ALL.forEach(c => A.ok(S.cards[c].best >= L.READY, c));
  }
});
test('scores: from 0 to 100, up with a box, down with a miss, and writing by its rung', () => {
  const S = L.fresh(); A.deepEqual(L.scores(S), [0, 0, 0, 0, 0, 0]); A.equal(L.mean([10, 20, undefined]), 15, 'a day from before a topic existed');
  L.cardsOf('there').forEach(c => { S.cards[c] = { box: 3, last: 1, up: 'a', miss: 0 }; }); A.equal(L.score(S, 'there'), 100);
  L.settle(S, sit(S, 3), 'there:a', false, 'b'); A.ok(L.score(S, 'there') < 100); A.equal(L.score(S, 'art'), 0); A.equal(L.score(S, 'place'), 0);
  S.journal = Array(4).fill({ v: 'right', rung: 1 }); A.equal(L.score(S, 'write'), 25); S.rung = 2; A.equal(L.score(S, 'write'), 25);
  S.rung = 4; A.equal(L.score(S, 'write'), 75); S.journal.push(...Array(4).fill({ v: 'right', rung: 4 }), { v: 'unsure', rung: 4 }); A.equal(L.score(S, 'write'), 100);
  L.record(S, '2026-12-30'); A.equal(S.hist['2026-12-30'].length, 6);
});
test('the net: twelve right answers bring up a find, none twice, and the next one is kept in the save', () => {
  let S = L.fresh(); const ids = ['a', 'b', 'c'], got = [];
  for (let i = 1; i <= 40; i++) { const x = L.light(S, ids, () => .5); if (x) got.push([i, x]); const n = S.nextFind; S = JSON.parse(JSON.stringify(S)); A.equal(L.nextFind(S, ids, () => .9), n); }
  A.deepEqual(got.map(x => x[0]), [12, 24, 36]); A.deepEqual(got.map(x => x[1]).sort(), ids); A.deepEqual(S.show, S.finds); A.equal(S.net, 0);
});
test('a find that spells the answer of a waiting card lets the others go first', () => {
  const S = L.fresh(), hides = id => L.waiting(S, 3, 'word:' + id);
  A.ok(hides('goose')); S.cards['word:goose'] = { box: 1, last: 3 }; A.ok(!hides('goose')); S.cards['word:goose'].last = 2; A.ok(hides('goose')); A.ok(!hides('witch'));
  for (let i = 0; i < 20; i++) { S.nextFind = 'goose'; A.equal(L.nextFind(S, ['goose', 'witch'], Math.random, hides), 'witch'); }
  S.finds = ['witch']; A.equal(L.nextFind(S, ['goose', 'witch'], Math.random, hides), 'goose');
});
test('his cabin: a plural made the plain way comes back right, and is never a mystery', () => {
  const own = [{ word: 'geese', noun: 'goose', plural: true }, { word: 'babies', noun: 'baby', plural: true }, { word: 'children', noun: 'child', plural: true }, { word: 'tomatoes', noun: 'tomato', plural: true }, { word: 'sheep', noun: 'sheep', plural: true }];
  const c = { own, refs: ['bed'], words: ['bed', ...own.flatMap(f => [f.word, f.noun])], facts: own.map(f => ({ word: f.word, noun: f.noun, plural: true, n: 2, prep: 'on', refs: ['bed'], best: true })) };
  [['gooses', 'geese'], ['goose', 'geese'], ['babys', 'babies'], ['childs', 'children'], ['tomatos', 'tomatoes'], ['sheeps', 'sheep']].forEach(([a, b]) => { const r = L.check(`The ${a} are on the bed.`, c); A.equal(r.v, 'wrong', a); A.equal(r.fix, `The ${b} are on the bed.`); });
  A.equal(L.check('The goose is on the bed.', c).why, 'number'); A.equal(L.check('The gooses are on the bed.', c).why, 'spell'); A.equal(L.check('The goose are on teh bed.', c).why, 'spell');
  A.equal(L.check('There are many geese on the bed.', c).v, 'right', 'many, for two as well'); A.equal(L.check('There is many geese on the bed.', c).fix, 'There are many geese on the bed.');
  own.forEach(f => A.equal(L.check(`There are two ${f.word} on the bed.`, c).v, 'right', f.word));
});
test('a rung: both of the log, or four right with his cabin, and one step a day at most', () => {
  const D = (log, mine, rung = 1) => ({ log: log && { res: log, rung }, mine: mine && { res: mine } });
  A.equal(L.rungEarned(D(null)), 0);
  A.equal(L.rungEarned(D([1, 1])), 2);
  A.equal(L.rungEarned(D([1])), 0);
  A.equal(L.rungEarned(D([1, 0], [1, 1])), 0, 'three is not enough');
  A.equal(L.rungEarned(D([1, 0], [1, 1, 1])), 2);
  A.equal(L.rungEarned(D([0, 2], [1, 1, 1, 1, 1, 1])), 2, 'one step, however many are right');
  A.equal(L.rungEarned(D([1, 1], [1, 1], 4)), 4);
});
test('right answers in a row: the fifth and the tenth, then again, and a miss starts over', () => {
  const D = sit(L.fresh(), 1), go = s => [...s].map(c => L.inRow(D, c === '+'));
  A.deepEqual(go('++++++++++'), [0, 0, 0, 0, 5, 0, 0, 0, 0, 10]); A.deepEqual(go('+++++'), [0, 0, 0, 0, 5]);
  A.deepEqual(go('-++++'), [0, 0, 0, 0, 0]); A.deepEqual(go('+'), [5]); delete D.row; A.equal(L.inRow(D, true), 0, 'a day saved before this');
});
test('a miss leaves the net alone', () => {
  const S = L.fresh(); L.light(S, ['a'], () => 0); L.firstLook(S, sit(S, 1), 'gap:in', false, 'a'); L.settle(S, sit(S, 2), 'gap:in', false, 'b'); A.equal(S.net, 1);
});
test('his room: what the wind moved comes first in its topic, the visit and the sentences after the log, however late it is', () => {
  const S = L.fresh(), D = sit(S, 4), place = () => L.next(S, D, 'place').kind, write = () => L.next(S, D, 'write').kind; S.finds = ['a']; S.cabin = { room: 'cabin', at: { cabin: [] }, since: 3 };
  A.equal(place(), 'card', 'an empty room has nothing to move');
  S.cabin.at.cabin.push({ thing: 'a', slot: 's' }); A.equal(place(), 'moved'); A.equal(write(), 'log');
  D.moved = { done: false }; A.equal(place(), 'moved'); D.moved.done = true; A.equal(place(), 'card');
  D.log = { res: [1, 1] }; A.equal(write(), 'cabin'); D.visit = true; A.equal(write(), 'mine');
  D.mine = { hid: ['a', 'b', 'c'], res: [1, 0] }; A.equal(write(), 'mine');
  D.sec = 5 * 3600; A.equal(write(), 'mine'); D.mine.over = true; A.equal(write(), 'done');
  A.equal(L.next(Object.assign(S, { cabin: { room: 'cabin', at: { cabin: [1] }, since: 4 } }), sit(S, 4), 'place').kind, 'card', 'not on the day he moved in');
});
test('a save from before the net carries on', () => {
  const { S } = play(3, .3, P, 5); ['mute', 'net', 'finds', 'nextFind', 'show'].forEach(k => delete S[k]); Object.values(S.cards).forEach(c => { c.last = 3; });
  const T = Object.assign(L.fresh(), JSON.parse(JSON.stringify(S))), D = sit(T, 4); ['n', 'fin'].forEach(k => delete D[k]);
  A.deepEqual(T.cards, S.cards); A.equal(L.light(T, ['a'], () => 0), null); A.equal(T.net, 1); L.TOPICS.forEach(t => A.ok(['card', 'log'].includes(L.next(T, D, t).kind))); L.finish(D, 'write'); A.deepEqual(D.fin, ['write']);
});
test('a due place word that is missed is taught at once', () => {
  const S = L.fresh(); L.firstLook(S, sit(S, 1), 'gap:in', true, 'a'); const D = sit(S, 3); L.settle(S, D, 'gap:in', false, 'b');
  A.deepEqual(L.next(S, D, 'place'), { kind: 'teach', cid: 'gap:in' });
});
test('nothing starves in a weak stretch, and on an ordinary one misses come round again', () => {
  let late = 0, lost = 0, miss = 0;
  for (let i = 1; i <= 100; i++) play(9, .3, P, i * 7919).log.forEach(D => { miss += D.misses.length; lost += D.misses.length - D.retried.length; });
  for (let i = 1; i <= 100; i++) {
    const { S } = play(10, .1, { 1: .5, 2: .6, 3: .7, 4: .8 }, i * 104729);
    Object.values(S.cards).forEach(c => { late = Math.max(late, 10 - c.last - L.GAPS[c.box]); });
  }
  console.log('weak: longest wait past due', late, 'ordinary: misses without a second go', (lost / miss).toFixed(2));
  A.ok(late <= 3); A.ok(lost / miss < .25);
});
test('marking a word', () => {
  A.ok(L.same(' Boxes', 'boxes')); A.ok(!L.same('boxs', 'boxes')); A.ok(!L.same('there is', 'There is', true)); A.ok(L.same('There  is', 'There is', true));
  A.deepEqual(L.litMask('boxs', 'boxes'), [true, true, true, false, true]);
  const lit = (a, b) => [...b].filter((_, i) => L.changed(a, b)[i]).join('');
  A.equal(lit('box', 'boxes'), 'es'); A.equal(lit('baby', 'babies'), 'ies'); A.equal(lit('foot', 'feet'), 'ee'); A.equal(lit('shelf', 'shelves'), 'ves'); A.equal(lit('sheep', 'sheep'), ''); A.equal(lit('dress', 'dresses'), 'es');
});
const facts = [
  { word: 'ball', plural: false, n: 1, prep: 'under', refs: ['bed'], best: true }, { word: 'ball', plural: false, n: 1, prep: 'near', refs: ['mat'], best: false },
  { word: 'socks', plural: true, n: 2, prep: 'in', refs: ['box'], best: true },
  { word: 'car', plural: false, n: 1, prep: 'between', refs: ['bed', 'shelf'], best: true },
  { word: 'toys', plural: true, n: 3, prep: 'in front of', refs: ['shelf'], best: true },
];
const ctx = { facts, refs: ['bed', 'box', 'shelf', 'mat', 'wall'], words: ['ball', 'balls', 'sock', 'socks', 'car', 'toy', 'toys', 'bed', 'box', 'shelf', 'mat', 'wall', 'book', 'books', 'clock', 'pillow'] };
const v = t => L.check(t, ctx);
test('the checker: true sentences', () => {
  ['The ball is under the bed.', 'There is a ball under the bed.', 'There is one ball under the bed.', 'The ball is near the mat.', 'The socks are in the box.', 'There are socks in the box.', 'There are two socks in the box.', 'There are some socks in the box.',
    'The car is between the shelf and the bed.', 'The toys are in front of the shelf.', ' The  ball is under the bed .'].forEach(t => A.equal(v(t).v, 'right', t));
});
test('the checker: slips, each with the right sentence back', () => {
  [['the ball is under the bed.', 'cap'], ['The ball is under the bed', 'stop'], ['The ball are under the bed.', 'be'], ['There is socks in the box.', 'be'], ['The ball is on the bed.', 'place'], ['The bal is under the bed.', 'spell'],
    ['There is ball under the bed.', 'art'], ['The toys are infront of the shelf.', 'spell'], ['There are three socks in the box.', 'number'], ['Ball is under the bed.', 'art'], ['There is a ball undr the bed.', 'spell'], ['There are a socks in the box.', 'art'],
    ['The ball under the bed.', 'nobe'], ['There a ball under the bed.', 'nobe'], ['Is a ball under the bed.', 'nobe'], ['The socks in the box.', 'nobe'], ['There some socks in the box.', 'nobe'], ['The ball on the bed.', 'nobe']]
    .forEach(([t, why]) => { const r = v(t); A.equal(r.v, 'wrong', t); A.equal(r.why, why, t); A.equal(v(r.fix).v, 'right', r.fix); });
});
test('the checker: what it cannot judge is never a miss', () => {
  ['The shelf is near the bed.', 'The ball is near the car.', 'I see a ball.', 'The ball is red.', 'The ball is near the shelf.', 'The octopus is funny.', '', 'The sock is in the box.', 'The ball is under the bed and near the mat.', 'The ball is on the floor.', 'The ball is in front of the wall.', 'The ball is on the mat.', 'The car is between the bed and the bed.', 'The cap is under the bed.'].forEach(t => A.equal(v(t).v, 'unsure', t));
});
