const test = require('node:test'), A = require('node:assert');
const L = require('../logic.js');
const sit = (S, n) => Object.assign(L.freshDay(), { sitting: n });
// plays sittings with a chance of a right answer; sec per card is a guess
function play(sittings, known, p, seed = 1, slow = 1, short = 0) {      // short: how many of the first sittings had the old limit of 10.5 minutes
  let r = seed; const rnd = () => (r = (r * 48271) % 2147483647) / 2147483647;
  const S = L.fresh(), log = [];
  const SEC = { mean: 8, gap: 10, type: 13, noun: 6, word: 15, shape: 15, there: 11, art: 9 };
  for (let d = 1; d <= sittings; d++) {
    const D = sit(S, d), date = 'd' + d; let guard = 0; if (d <= short) { D.half = true; D.sec = L.CARDS_SEC - 630; }
    for (;;) {
      A.ok(++guard < 400, 'a sitting must end');
      const x = L.next(S, D);
      if (x.kind === 'done') break;
      if (x.kind === 'choose') { D.chosen = 'shoal'; continue; }
      if (x.kind === 'break') { D.half = true; continue; }
      if (x.kind === 'teach') { D.pending = null; D.sec += 25 * slow; continue; }
      if (x.kind === 'log') { D.log = { res: [1, 1] }; D.sec += 180; continue; }
      D.sec += SEC[L.kindOf(x.cid)] * slow;
      if (x.mode === 'first') L.firstLook(S, D, x.cid, rnd() < known, date);
      else if (x.mode === 'retry') D.retried.push(x.cid);
      else L.settle(S, D, x.cid, rnd() < p[S.cards[x.cid].box], date);
    }
    log.push(D);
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
test('from sitting 3, four plurals and a / an / some go ahead of all else still waiting, but not of place words', () => {
  const S = L.fresh(); A.ok(!L.newCards(S, sit(S, 2)).some(c => L.SOON.includes(c)));
  const D = sit(S, 3); A.deepEqual(L.newCards(S, D).slice(0, 8), L.SOON); A.equal(L.stackOf(L.next(S, D).cid), 'cabin');
  A.deepEqual(L.newCards(S, D).filter(c => L.stackOf(c) === 'shoal').slice(0, 4), L.SOON.slice(0, 4));
  L.SOON.forEach(c => { S.cards[c] = { box: 1, last: 2, up: 'a', miss: 0 }; }); A.ok(!L.newCards(S, D).some(c => L.SOON.includes(c)));
});
test('all seven prepositions are met by sitting 2', () => {
  const met = [...L.PLAN[1], ...L.PLAN[2]]; L.PREPS.forEach(p => { A.ok(met.includes('mean:' + p)); A.ok(met.includes('gap:' + p)); });
});
test('boxes: up once a day, down one, never below 1 or above 4', () => {
  const S = L.fresh(), D = sit(S, 1), c = 'word:bag';
  L.firstLook(S, D, c, true, 'a'); A.equal(S.cards[c].box, 2);
  L.settle(S, D, c, true, 'a'); A.equal(S.cards[c].box, 2, 'not twice in a day');
  L.settle(S, sit(S, 2), c, true, 'b'); A.equal(S.cards[c].box, 3);
  A.equal(L.isDue(S.cards[c], 3), false); A.equal(L.isDue(S.cards[c], 4), true);
  L.settle(S, sit(S, 4), c, true, 'c'); L.settle(S, sit(S, 7), c, true, 'd'); A.equal(S.cards[c].box, 4);
  const D9 = sit(S, 9); for (let i = 0; i < 6; i++) L.settle(S, D9, c, false, 'e');
  A.equal(S.cards[c].box, 1); A.deepEqual(D9.misses, [c]); A.deepEqual(L.leeches(S), [c]);
});
test('a first look that is not right is taught next, in Box 1', () => {
  const S = L.fresh(), D = sit(S, 1), x = L.next(S, D);
  A.equal(x.mode, 'first'); L.firstLook(S, D, x.cid, false, 'a');
  A.equal(S.cards[x.cid].box, 1); A.deepEqual(L.next(S, D), { kind: 'teach', cid: x.cid });
});
test('no card starts after the stop, and what is left opens the next sitting', () => {
  const S = L.fresh(), D = sit(S, 1); D.sec = L.CARDS_SEC; A.equal(L.next(S, D).kind, 'log');
  const x = L.next(S, sit(S, 2)); A.equal(x.cid, L.PLAN[1][0]);
});
test('nine sittings end, and most cards are ready', () => {
  let all = 0, prep = 0, worst = 0; const N = 300;
  for (let i = 1; i <= N; i++) { const { S, log } = play(9, .3, P, i * 7919); const r = L.ready(S); all += r.length / 75; prep += r.filter(L.isPrep).length / 21; worst = Math.max(worst, ...log.map(d => d.sec)); }
  console.log('nine sittings: all', (all / N).toFixed(2), 'prepositions', (prep / N).toFixed(2), 'longest', (worst / 60).toFixed(1));
  A.ok(all / N > .82); A.ok(prep / N > .9); A.ok(worst <= 40 * 60);
});
test('at half the pace it still works, place words first', () => {
  for (const slow of [1.5, 2]) {
    let prep = 0, rest = 0, seen = 0; const N = 200;
    for (let i = 1; i <= N; i++) { const { S } = play(9, .3, P, i * 7919, slow), r = L.ready(S); prep += r.filter(L.isPrep).length / 21; rest += r.filter(c => !L.isPrep(c)).length / 54; seen += Object.keys(S.cards).length / 75; }
    console.log('pace x' + slow, 'prepositions', (prep / N).toFixed(2), 'rest', (rest / N).toFixed(2), 'met', (seen / N).toFixed(2));
  }
});
test('his own case: three short sittings, then five long ones. Place words hold at any pace, and a sitting fits', () => {
  for (const slow of [1, 1.5, 2]) {
    let prep = 0, all = 0, worst = 0; const N = 60;
    for (let i = 1; i <= N; i++) { const { S, log } = play(8, .3, P, i * 7919, slow, 3), q = L.ready(S); prep += q.filter(L.isPrep).length / 21; all += q.length / 75; worst = Math.max(worst, ...log.slice(3).map(D => D.sec)); }
    console.log('three short, five long, pace x' + slow, 'prepositions', (prep / N).toFixed(2), 'all', (all / N).toFixed(2), 'longest', (worst / 60).toFixed(1));
    A.ok(prep / N >= .88); A.ok(worst <= 43 * 60);
  }
});
test('one rest halfway, only while cards wait', () => {
  const S = L.fresh(), D = sit(S, 1); D.sec = L.HALF_SEC; A.equal(L.next(S, D).kind, 'break'); D.half = true; A.equal(L.next(S, D).kind, 'card');
  D.half = false; D.sec = L.CARDS_SEC; A.equal(L.next(S, D).kind, 'log');
  D.sec = L.CARDS_SEC - 5; A.equal(L.next(S, D).kind, 'card', 'no rest just before the end');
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
test('once the log is open no card comes back, even in a sitting begun under the old limit', () => {
  const S = L.fresh(), D = sit(S, 3); D.sec = 646; D.log = { res: [1, 1] }; A.equal(L.next(S, D).kind, 'done');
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
test('a miss leaves the net alone', () => {
  const S = L.fresh(); L.light(S, ['a'], () => 0); L.firstLook(S, sit(S, 1), 'gap:in', false, 'a'); L.settle(S, sit(S, 2), 'gap:in', false, 'b'); A.equal(S.net, 1);
});
test('his cabin: a word from the octopus first, the visit and the sentences last, and never past 40 minutes', () => {
  const S = L.fresh(), D = sit(S, 4), end = { log: { res: [1, 1] }, sec: L.CARDS_SEC, half: true }; S.finds = ['a']; S.cabin = { room: 'cabin', at: { cabin: [] }, since: 3 };
  A.equal(L.next(S, D).kind, 'card', 'an empty cabin has nothing to move');
  S.cabin.at.cabin.push({ thing: 'a', slot: 's' }); A.equal(L.next(S, D).kind, 'moved');
  D.moved = { done: false }; A.equal(L.next(S, D).kind, 'moved'); D.moved.done = true; A.equal(L.next(S, D).kind, 'card');
  Object.assign(D, end); A.equal(L.next(S, D).kind, 'cabin'); D.visit = true; A.equal(L.next(S, D).kind, 'mine');
  D.mine = { hid: ['a', 'b', 'c'], res: [1, 0] }; A.equal(L.next(S, D).kind, 'mine');
  D.sec = L.LAST_SEC; A.equal(L.next(S, D).kind, 'done'); D.sec = 0; D.sec = L.CARDS_SEC; D.mine.over = true; A.equal(L.next(S, D).kind, 'done');
  A.equal(L.next(Object.assign(S, { cabin: { room: 'cabin', at: { cabin: [1] }, since: 4 } }), sit(S, 4)).kind, 'card', 'not on the day he moved in');
});
test('a save from before the net carries on', () => {
  const { S } = play(3, .3, P, 5); ['mute', 'net', 'finds', 'nextFind', 'show'].forEach(k => delete S[k]); Object.values(S.cards).forEach(c => { c.last = 3; });
  const T = Object.assign(L.fresh(), JSON.parse(JSON.stringify(S))), D = sit(T, 4); delete D.half;
  A.deepEqual(T.cards, S.cards); A.equal(L.light(T, ['a'], () => 0), null); A.equal(T.net, 1); A.ok(['card', 'choose'].includes(L.next(T, D).kind));
});
test('a due place word that is missed is taught at once', () => {
  const S = L.fresh(); L.firstLook(S, sit(S, 1), 'gap:in', true, 'a'); const D = sit(S, 3); L.settle(S, D, 'gap:in', false, 'b');
  A.deepEqual(L.next(S, D), { kind: 'teach', cid: 'gap:in' });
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
