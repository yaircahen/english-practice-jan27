// The rules of the game, with nothing about the screen: the boxes, what comes next, marking, and the sentence checker.
// Works in the browser (window.LOGIC) and in Node (tests/, model.js).
(function (root) {
  'use strict';
  const PREPS = ['in', 'on', 'under', 'near', 'behind', 'in front of', 'between'];
  const GAPS = { 1: 1, 2: 1, 3: 2, 4: 3 };   // sittings until a card is due again, by box
  const TOP = 4, READY = 3, LEECH = 4;
  const ROUND = 5;                           // the least a topic asks in a day: when fewer cards wait, practice fills it up, and it moves nothing
  const LEAST = { art: 8 };                  // a / an / some has only four cards, so each comes at least twice, with another noun
  const leastOf = t => LEAST[t] || ROUND;
  const NET = 12;                            // right answers until a find surfaces
  const CLIMB = 4;                           // right sentences in one day, both logs together, that move the writing up a rung

  // ---------- the deck and the plan: what is new at each sitting ----------
  const both = ps => [...ps.map(p => `mean:${p}`), ...ps.map(p => `gap:${p}`)];
  const ids = (k, a) => a.map(x => `${k}:${x}`);
  const PLAN = {
    1: [...ids('noun', ['bed', 'box', 'shelf', 'ball', 'pillow', 'clock']), ...both(['in', 'on']), ...both(['under', 'near']),
      ...ids('word', ['bag', 'dress', 'table', 'box', 'home', 'dish', 'month']), ...ids('shape', ['s', 'es']), ...ids('there', ['a', 'some', 'an', 'manyS']), ...ids('art', ['a', 'an', 'some', 'mass'])],
    2: [...both(['behind', 'in front of']), ...both(['between']), ...ids('noun', ['wall', 'mat', 'book', 'sock', 'car', 'toy']),
      ...ids('word', ['story', 'monkey', 'baby', 'potato', 'tomato']), ...ids('shape', ['ies', 'ys', 'oes']), ...ids('there', ['one', 'noS'])],
    3: [...ids('type', ['in', 'on', 'under', 'near']), ...ids('word', ['wife', 'shelf']), 'shape:ves', ...ids('word', ['mouse', 'child', 'sheep', 'deer', 'foot'])],
    4: [...ids('type', ['behind', 'in front of', 'between']), ...ids('word', ['man', 'woman', 'tooth', 'goose']), ...ids('there', ['same1', 'sameMany'])],
    5: ids('word', ['fish']),
  };
  // from sitting 3 these go ahead of any plural still waiting from before: four with no rule to lean on
  const SOON = ids('word', ['mouse', 'child', 'sheep', 'deer']);
  const ALL = Object.values(PLAN).flat();
  const kindOf = cid => cid.slice(0, cid.indexOf(':'));
  const nameOf = cid => cid.slice(cid.indexOf(':') + 1);
  const STACK = { mean: 'cabin', gap: 'cabin', type: 'cabin', noun: 'cabin', word: 'shoal', shape: 'shoal', there: 'sonar', art: 'sonar' };
  const stackOf = cid => STACK[kindOf(cid)];
  // the six topics of the home page, in his order. S.hist keeps the scores by this order, so a new topic goes at the end
  const TOPICS = ['plural', 'write', 'irregular', 'there', 'place', 'art'];
  const SEAL = ['place', 'plural', 'irregular', 'there', 'art', 'write'];      // the order in which "next round" opens a topic: place words first, and plurals ahead of the irregular ones, so those that are due turn up among the regular. The home page marks none
  const IRREGULAR = ids('word', ['foot', 'mouse', 'woman', 'child', 'goose', 'man', 'tooth', 'sheep', 'deer', 'fish']);
  const topicOf = cid => (IRREGULAR.includes(cid) ? 'irregular' : kindOf(cid) === 'art' ? 'art' : { cabin: 'place', shoal: 'plural', sonar: 'there' }[stackOf(cid)]);
  const cardsOf = t => ALL.filter(cid => topicOf(cid) === t);
  const isPrep = cid => ['mean', 'gap', 'type'].includes(kindOf(cid));

  // ---------- the save ----------
  const fresh = () => ({ version: 1, started: false, sittings: 0, cards: {}, taught: {}, first: {}, rung: 1, journal: [], look: [], days: {}, mute: false, net: 0, finds: [], nextFind: null, show: [], cabin: null, parts: null, goal: null, hist: {} });
  // One round: the six topics, once each. A day can hold any number of them; S.days keeps the one he is in, and what the earlier ones of that day
  // add up to (round: its number in the day, before: the seconds of those behind it). sitting: the number of the round since the beginning.
  const freshDay = () => ({ sitting: null, sec: 0, done: false, pending: null, n: {}, fin: [], moved: null, visit: false, mine: null, mix: {}, misses: [], retried: [], log: null });

  // ---------- the boxes ----------
  // date: a card that got ready within one day is due again on the next one, whatever its box says
  const isDue = (c, sitting, date) => sitting - c.last >= GAPS[c.box] || !!(c.check && date && c.check < date && sitting > c.last);
  const rose = c => { c.best = Math.max(c.best || 0, c.box); };      // the highest box a card has reached. The paintings go by it
  // the topic a card is asked in. The test does not say which plurals follow a rule, so Plurals asks irregular ones too (among: which, in this round)
  const askedIn = (D, cid) => (D.at === 'plural' && topicOf(cid) === 'irregular' ? 'plural' : topicOf(cid));
  const count = (D, cid) => { const t = askedIn(D, cid); D.n = D.n || {}; D.n[t] = (D.n[t] || 0) + 1; if (t === 'plural') D.odd = t !== topicOf(cid); if (t !== topicOf(cid)) (D.among = D.among || []).push(cid); };   // questions of a topic today
  function firstLook(S, D, cid, ok, date) {
    S.first[cid] = ok; count(D, cid);
    S.cards[cid] = { box: ok ? 2 : 1, last: D.sitting, up: date, miss: 0, seen: (S.cards[cid] || {}).seen || [] };
    rose(S.cards[cid]);
    D.pending = ok ? null : cid;                     // a first look that was not right is taught straight away
  }
  function settle(S, D, cid, ok, date) {
    const c = S.cards[cid], from = c.box; rose(c);
    const checked = !!c.check && c.check !== date; if (checked) c.check = null;             // it was asked after a night: checked, whichever way it went
    if (ok) {
      if (c.last !== D.sitting && !(checked && from >= READY)) {       // up once a round. A check that went right leaves a ready card where it is
        c.box = Math.min(TOP, c.box + 1);
        if (c.box >= READY && ((from < READY && c.up === date) || c.slip === date)) c.check = date;       // ready within a day, or again on the day it slipped: asked after a night
        c.up = date; rose(c);
      }
    } else { c.box = Math.max(1, c.box - 1); c.miss++; c.slip = date; if (!D.misses.includes(cid)) D.misses.push(cid); if (isPrep(cid)) D.pending = cid; }   // a place word that slipped is taught again at once
    c.last = D.sitting; count(D, cid);
    return { from, to: c.box };
  }
  const ready = S => ALL.filter(cid => S.cards[cid] && S.cards[cid].box >= READY);
  const leeches = S => ALL.filter(cid => S.cards[cid] && S.cards[cid].miss >= LEECH);

  // ---------- the rungs of the log ----------
  // The rung a day has earned: both of the ship's log right, or CLIMB right with his cabin's counted in. 0: none.
  // Counted from the rung the day began on, so a day is worth one step at most, however often this is asked.
  function rungEarned(D) {
    if (!D.log) return 0;
    const log = D.log.res, right = log.concat(D.mine ? D.mine.res : []).filter(x => x === 1).length;
    return (log.length === 2 && log.every(x => x === 1)) || right >= CLIMB ? Math.min(4, D.log.rung + 1) : 0;
  }

  // ---------- the net: a right answer lights one lamp, twelve bring up a find. A miss takes nothing away ----------
  // ids: every find there is; rnd is passed in so the tests can fix it. The next find is chosen ahead and kept in the save.
  // hides(id): the find spells the answer of a card still waiting. Such a find lets another go first, as long as there is one
  function nextFind(S, ids, rnd, hides) {
    const all = ids.filter(x => !S.finds.includes(x)), ok = hides ? all.filter(x => !hides(x)) : all, left = ok.length ? ok : all;
    if (!left.includes(S.nextFind)) S.nextFind = left.length ? left[Math.floor(rnd() * left.length)] : null;
    return S.nextFind;
  }
  const waiting = (S, sitting, cid, date) => ALL.includes(cid) && (!S.cards[cid] || (sitting != null && isDue(S.cards[cid], sitting, date)));
  function light(S, ids, rnd, hides) {
    if (!nextFind(S, ids, rnd, hides)) return null;         // all of them are aboard
    if (++S.net < NET) return null;
    const got = S.nextFind; S.net = 0; S.finds.push(got); S.show.push(got); nextFind(S, ids, rnd, hides);
    return got;
  }

  // right answers in a row: the fifth and the tenth stir the wind, then it starts over. -> 5, 10 or 0
  // Nothing on the screen counts them, and a run that ends says nothing.
  function inRow(D, ok) {
    if (!ok) { D.row = 0; return 0; }
    D.row = (D.row || 0) + 1; const n = D.row; if (n >= 10) D.row = 0;
    return n === 5 || n === 10 ? n : 0;
  }

  // ---------- the six scores, 0 to 100. A card counts in full from Box 3, where it is ready ----------
  function score(S, t) {
    if (t === 'write') {                             // three rungs passed are 75; the last four sentences at the rung he is on fill the next quarter
      const last = S.journal.filter(x => x.rung === S.rung && x.v !== 'unsure').slice(-CLIMB);
      return Math.round((S.rung - 1) * 25 + last.filter(x => x.v === 'right').length / CLIMB * 25);
    }
    const a = cardsOf(t); return Math.round(a.reduce((n, c) => n + (S.cards[c] ? Math.min(READY, S.cards[c].box) / READY : 0), 0) / a.length * 100);
  }
  const scores = S => TOPICS.map(t => score(S, t));
  const mean = a => { const b = a.filter(v => v != null); return Math.round(b.reduce((x, y) => x + y, 0) / b.length); };      // a day from before a topic existed has no score for it
  const record = (S, date) => { S.hist[date] = scores(S); };

  // ---------- the paintings: spread over the whole game. Nothing covers them again ----------
  const PER = 5;                             // parts in a painting
  const finished = (D, t) => (D.fin || []).includes(t);
  function finish(D, t) { if (finished(D, t)) return; D.fin = (D.fin || []).concat(t); if (D.fin.length === TOPICS.length) D.done = true; }
  // The way: every card ready, and the writing on its last rung. The parts still covered are spread over what was left of the way when he set out
  // (S.goal), so the last part comes out with the last step. The first steps are the quick ones, so they weigh a little less (PACE). Only the highest box a card has reached counts, so a miss takes no step back.
  // Whoever sets out with almost nothing left goes on to the top box instead.
  const RUNG_STEPS = 9, SHORT_WAY = 60, PACE = 1.5;
  const wayTo = cap => ALL.length * cap + 3 * RUNG_STEPS;
  const way = (S, cap) => ALL.reduce((n, c) => n + (S.cards[c] ? Math.min(cap, Math.max(S.cards[c].box, S.cards[c].best || 0)) : 0), 0) + (S.rung - 1) * RUNG_STEPS;
  // More paintings than when he set out (a save without `of` had eight): the way starts again from here, so the new parts do not all come out at once.
  const setOut = (S, paintings) => { if (S.goal && (S.goal.of || 8) === paintings) return; if (S.parts < paintings * PER) S.finale = false; const cap = wayTo(READY) - way(S, READY) < SHORT_WAY ? TOP : READY; S.goal = { parts: S.parts, cap, way: way(S, cap), of: paintings }; };
  // -> how many parts come out now: up to the end of the painting he is on, so each painting has its own moment. Ask again for the next one
  // closed: a topic has just been done. The first one ever brings the first part, ahead of its time, so he sees that something is under the ink
  function uncover(S, paintings, closed) {
    const all = paintings * PER, g = S.goal, left = wayTo(g.cap) - g.way, due = left > 0 ? g.parts + Math.floor((all - g.parts) * Math.pow((way(S, g.cap) - g.way) / left, PACE) + 1e-9) : all;
    const n = Math.max(0, Math.min((closed ? Math.max(due, 1) : due) - S.parts, PER - S.parts % PER, all - S.parts)); S.parts += n; return n;
  }
  const suggest = D => SEAL.find(t => !finished(D, t)) || null;

  // ---------- what comes next ----------
  function newCards(S, D) {
    const a = Object.keys(PLAN).filter(n => n <= D.sitting).flatMap(n => PLAN[n]).filter(cid => !S.cards[cid]);
    return [...a.filter(c => SOON.includes(c)), ...a.filter(c => !SOON.includes(c))];
  }
  function dueCards(S, D) {
    const order = cid => ALL.indexOf(cid) * 7919 % ALL.length + D.sitting * 13 % ALL.length;   // mixed, and the same after a reload
    const prepFirst = cid => (isPrep(cid) ? 0 : 1);
    return Object.keys(S.cards).filter(cid => isDue(S.cards[cid], D.sitting, D.date))
      .sort((a, b) => prepFirst(a) - prepFirst(b) || S.cards[b].box - S.cards[a].box || order(a) % ALL.length - order(b) % ALL.length);
  }
  // practice: the lowest boxes first, a different one each time. sitting: the cards already asked in this round go last,
  // after those asked in another topic (mixed)
  function practice(S, t, i, sitting, mixed = []) {
    if (t === 'art') {                               // a / an / some: all of them in turn, in another order each time, so the order never gives the answer
      const b = cardsOf(t).filter(c => S.cards[c]), k = S.sittings + Math.floor(i / b.length), mix = c => { const n = ALL.indexOf(c); return (n * 31 + k * 17) * (k * 7 + n * 13 + 5) % 101; };
      return b.length ? b.sort((x, y) => mix(x) - mix(y))[i % b.length] : null;
    }
    const had = c => (mixed.includes(c) ? 1 : S.cards[c].last === sitting ? 2 : 0), all = cardsOf(t).filter(c => S.cards[c]), k = all.filter(c => had(c) === 2).length; if (i >= k) i -= k;     // i counts them too, unless the count was lost
    const a = all.sort((x, y) => had(x) - had(y) || S.cards[x].box - S.cards[y].box || isPrep(y) - isPrep(x) || ALL.indexOf(x) - ALL.indexOf(y));
    return a.length ? a[i % a.length] : null;
  }
  // the irregular plural whose turn it is among the regular ones, or null. regs: how many regular ones were asked before it.
  // After one or two regular ones the first, then about every third question, so nothing tells them apart. Only those he has already met: those that are
  // due first, and that is their turn; the others are practice. Mixed, and the same after a reload
  const AMONG = 4;
  function among(S, D, regs) {
    const had = [...new Set(D.among || [])], k = had.length, dice = n => (n * 7919 + D.sitting * 104729) % 1009;
    if (D.odd || k >= AMONG || regs < 1 + 2 * k + dice(k + 1) % 2) return null;
    const c = IRREGULAR.filter(x => S.cards[x] && !had.includes(x)), due = x => isDue(S.cards[x], D.sitting, D.date), now = x => S.cards[x].last === D.sitting;
    const x = c.sort((a, b) => due(b) - due(a) || now(a) - now(b) || S.cards[a].box - S.cards[b].box || dice(ALL.indexOf(a)) - dice(ALL.indexOf(b)))[0];
    return x ? { kind: 'card', cid: x, mode: due(x) ? 'due' : 'free' } : null;
  }
  // a topic already done, played again for fun: the same mixture. i: the question, from 0
  function replay(S, t, i) {
    const met = t === 'plural' && i % 3 === 1 ? practice(S, 'irregular', S.sittings + Math.floor(i / 3)) : null;
    return met || practice(S, t, i + S.sittings);
  }
  // What comes next in the topic he chose. Worked out from the save each time, so a reload in the middle carries on.
  // -> { kind:'card', cid, mode:'first'|'due'|'retry'|'free' } | { kind:'teach', cid } | { kind:'log' }
  //  | { kind:'moved' } | { kind:'cabin' } | { kind:'mine' } (his own room; none of the three moves a card) | { kind:'done' }
  function next(S, D, t) {
    if (D.pending) return { kind: 'teach', cid: D.pending };
    if (finished(D, t)) return { kind: 'done' };
    if (t === 'write') {
      if (!D.log || D.log.res.length < 2) return { kind: 'log' };
      if (S.finds.length) {
        if (!D.visit) return { kind: 'cabin' };
        if (!D.mine || (!D.mine.over && D.mine.res.length < D.mine.hid.length)) return { kind: 'mine' };
      }
      return { kind: 'done' };
    }
    if (t === 'place' && (D.moved ? !D.moved.done : S.cabin && S.cabin.since < D.sitting && S.cabin.at[S.cabin.room].length)) return { kind: 'moved' };
    // in Plurals the irregular ones come on top of its own questions, and up to two of them come off the irregular topic
    const mix = D.among || [], n = ((D.n || {})[t] || 0) + (t === 'plural' ? -mix.length : t === 'irregular' ? Math.min(2, mix.length) : 0), here = c => topicOf(c) === t;
    if (t === 'plural' && D.at === t) { const x = among(S, D, n); if (x) return x; }
    // no clock: everything new for this sitting and everything due is asked
    let fr = newCards(S, D).filter(here); const due = dueCards(S, D).filter(here);
    // a topic with fewer cards out than a round asks brings its next ones forward, or practice would ask the same one again and again
    if (!fr.length && n < leastOf(t) && cardsOf(t).filter(c => S.cards[c]).length < ROUND) fr = cardsOf(t).filter(c => !S.cards[c]);
    // a card that has waited too long goes first, so nothing starves behind the new ones; among place words the new ones lead
    const late = t === 'place' ? [] : due.map(x => [D.sitting - S.cards[x].last - GAPS[S.cards[x].box], x]).filter(x => x[0] > 0).sort((p, q) => q[0] - p[0]);
    if (late.length) return { kind: 'card', cid: late[0][1], mode: 'due' };
    if (fr.length) return { kind: 'card', cid: fr[0], mode: 'first' };
    if (due.length) return { kind: 'card', cid: due[0], mode: 'due' };
    const again = D.misses.filter(x => (here(x) || (t === 'plural' && mix.includes(x))) && !D.retried.includes(x)), r = again.find(x => here(x) !== !D.odd) || again[0];
    // two irregular plurals never follow each other here, second goes too: a regular one comes between them
    if (r && t === 'plural' && D.odd && !here(r)) { const reg = practice(S, t, n, D.sitting); if (reg) return { kind: 'card', cid: reg, mode: 'free' }; }
    if (r) return { kind: 'card', cid: r, mode: 'retry' };
    if (n < leastOf(t)) return { kind: 'card', cid: practice(S, t, t === 'irregular' ? (D.n || {})[t] || 0 : n, D.sitting, mix), mode: 'free' };
    return { kind: 'done' };
  }

  // ---------- marking one word ----------
  const norm = s => s.replace(/\s+/g, ' ').trim();
  // strict: one wrong letter is a miss. Capitals count only where a sentence opens.
  const same = (his, target, caps) => (caps ? norm(his) === target : norm(his).toLowerCase() === target.toLowerCase());
  // which letters of the target he got: the longest run of letters, in order, that his answer shares with it
  function litMask(typed, target) {
    const n = typed.length, m = target.length, dp = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
    for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) dp[i][j] = typed[i] === target[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    const lit = new Array(m).fill(false); let i = 0, j = 0;
    while (i < n && j < m) { if (typed[i] === target[j]) { lit[j] = true; i++; j++; } else if (dp[i + 1][j] >= dp[i][j + 1]) i++; else j++; }
    return lit;
  }
  // the letters of a plural that are not simply carried over from the singular
  function changed(en, pl) { let k = 0; while (k < en.length && en[k] === pl[k]) k++; let e = 0; while (e < en.length - k && en[en.length - 1 - e] === pl[pl.length - 1 - e]) e++; if (pl.length > en.length && k === en.length) e = 0; return [...pl].map((_, i) => i >= k && i < pl.length - e); }

  // ---------- a room, as facts ----------
  // rooms.js says, for each slot, the one best answer and everything else that is also true there.
  function factsOf(R, roomId, placement) {
    const room = R.rooms[roomId], out = [];
    placement.forEach(({ thing, slot }) => {
      const s = room.slots.find(x => x.id === slot), t = R.things[thing] || R.finds[thing];
      out.push({ word: t.word, noun: t.noun, plural: !!t.plural, n: t.n || 1, prep: s.prep, refs: [].concat(s.ref), best: true });
      (s.also || []).forEach(a => out.push({ word: t.word, noun: t.noun, plural: !!t.plural, n: t.n || 1, prep: a.prep, refs: [].concat(a.ref), best: false }));
    });
    return out;
  }
  const cap1 = s => s[0].toUpperCase() + s.slice(1);
  const refText = refs => refs.map(r => `the ${r}`).join(' and ');
  const art = w => (/^[aeiou]/.test(w) ? 'an' : 'a');
  function sentence(f, frame) {
    const end = `${f.prep} ${refText(f.refs)}.`;
    return frame === 'there' ? `There ${f.plural ? 'are some' : `is ${art(f.word)}`} ${f.word} ${end}` : `The ${f.word} ${f.plural ? 'are' : 'is'} ${end}`;
  }

  // ---------- the sentence checker (rung 4) ----------
  const NUM = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6 };
  const BASE = ['the', 'there', 'is', 'are', 'a', 'an', 'some', 'many', 'and', 'in', 'on', 'under', 'near', 'behind', 'front', 'of', 'between', ...Object.keys(NUM)];
  function dist(a, b) {                        // edit distance, a swap of neighbours counts as one
    const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...new Array(b.length).fill(0)]);
    for (let j = 1; j <= b.length; j++) d[0][j] = j;
    for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
    return d[a.length][b.length];
  }
  const plain = n => [n, n + 's', n + 'es', n.replace(/y$/, 'ies')];
  // -> { v:'right' } | { v:'wrong', why, fix } | { v:'unsure' }. What it cannot judge is never a miss.
  // ctx = { facts, refs:[words of the furniture in the room], words:[every noun the game knows] }
  function check(text, ctx) {
    const raw = norm(text), unsure = { v: 'unsure' };
    if (!raw) return unsure;
    const body = raw.replace(/\s*\.$/, ''), low = body.toLowerCase();
    if (/[^a-z ]/.test(low)) return unsure;
    const lex = [...new Set([...BASE, ...ctx.words])];
    const toks = low.split(' '), fixed = toks.slice(); let bad = false, slips = 0, single = 0;     // single: he wrote one where the picture has more
    for (let i = 0; i < toks.length; i++) {
      const o = (ctx.own || []).find(f => f.plural && toks[i] !== f.word && plain(f.noun).includes(toks[i]));      // childs, gooses, babys: a plural made the plain way
      if (o) { fixed[i] = o.word; bad = true; if (toks[i] === o.noun) single++; else slips++; continue; }
      if (lex.includes(toks[i])) continue;
      if (toks[i] === 'infront') { fixed[i] = 'in front'; bad = true; slips++; continue; }
      // a slip of the pen on a word we know; short words get less room
      const near = lex.map(w => [dist(toks[i], w), w]).filter(([d, w]) => d <= (w.length >= 6 ? 2 : 1) && w.length >= 3).sort((x, y) => x[0] - y[0]);
      if (!near.length || (near[1] && near[1][0] === near[0][0])) return unsure;
      fixed[i] = near[0][1]; bad = true; slips++;
    }
    const P = '(in front of|in|on|under|near|behind|between)', line = fixed.join(' ');
    const REF = '(?:(the|a|an) )?([a-z]+)(?: and (?:(the|a|an) )?([a-z]+))?';
    let m, q = null, word, be, prep, r1, r2, there = false, okArt = true;
    if ((m = new RegExp(`^(?:(the) )?([a-z]+) (is|are) ${P} ${REF}$`).exec(line)) && m[2] !== 'there') { [, q, word, be, prep, , r1, , r2] = m; okArt = !!q && m[5] === 'the' && (!m[7] || m[7] === 'the'); }
    else if ((m = new RegExp(`^there (is|are) (?:(the|a|an|some|many|one|two|three|four|five|six) )?([a-z]+) ${P} ${REF}$`).exec(line))) { [, be, q, word, prep, , r1, , r2] = m; there = true; okArt = m[5] === 'the' && (!m[7] || m[7] === 'the'); }
    else {
      // no is/are at all: put the right one in, and judge the sentence that comes out
      const n = new RegExp(`^(there |is )?(?:(the|a|an|some|many|one|two|three|four|five|six) )?([a-z]+) (${P}.*)$`).exec(line), f = n && ctx.facts.find(x => x.word === n[3]);
      if (!f) return unsure;
      const v = f.plural ? 'are' : 'is', q0 = n[2] ? n[2] + ' ' : '', th = n[1] || (n[2] && n[2] !== 'the');
      const whole = cap1(th ? `there ${v} ${q0}${n[3]} ${n[4]}.` : `the ${n[3]} ${v} ${n[4]}.`), r = check(whole, ctx);
      return r.v === 'unsure' ? unsure : { v: 'wrong', why: 'nobe', fix: r.fix || whole };
    }
    const mine = ctx.facts.filter(f => f.word === word);
    if (!mine.length) return unsure;                                   // furniture, or a thing that is not here
    const f0 = mine[0], refs = [r1, r2].filter(Boolean);
    if (refs.some(r => !ctx.refs.includes(r))) return unsure;          // two loose things: only the parent can judge
    if ((prep === 'between') !== (refs.length === 2) || (r1 === r2 && refs.length === 2)) return unsure;
    const at = f => f.prep === prep && f.refs.length === refs.length && refs.every(r => f.refs.includes(r));
    const hit = mine.find(at);
    if (!hit) {                                                        // "wrong place" only when the picture plainly says so
      const own = mine.some(f => f.best && refs.length === 1 && f.refs.includes(r1));
      const plain = own || ['in', 'on', 'under'].includes(prep);
      if (bad || prep === 'near' || !plain || r1 === 'mat' || (r1 === 'wall' && prep !== 'on')) return unsure;
      if (ctx.facts.some(f => f.noun && f.noun === f0.noun && f.word !== word && at(f))) return unsure;   // the sock, or the socks?
    }
    const f = hit ? Object.assign({}, hit, { refs }) : mine.find(x => x.best);
    let fix = sentence(f, there ? 'there' : 'the');
    if (there && f0.plural && q && NUM[q] === f0.n) fix = fix.replace('some', q);
    if (there && f0.plural && q === 'many') fix = fix.replace('some', 'many');
    if (there && !f0.plural && q === 'one') fix = fix.replace(/is an? /, 'is one ');
    if (there && f0.plural && !q) fix = fix.replace('some ', '');
    const wrong = why => ({ v: 'wrong', why, fix });
    if (!hit) return wrong('place');
    if (bad) return wrong(single && !slips ? 'number' : 'spell');
    if (be !== (f0.plural ? 'are' : 'is')) return wrong('be');
    if (there) {
      if (q === 'the') return unsure;
      if (f0.plural ? ['a', 'an', 'one'].includes(q) || (q in NUM && NUM[q] !== f0.n) : !['one', art(word)].includes(q)) return wrong(f0.plural && q in NUM ? 'number' : 'art');
    }
    if (!okArt) return wrong('art');
    if (!/^[A-Z]/.test(raw)) return wrong('cap');
    if (!/\.$/.test(raw)) return wrong('stop');
    if (/[A-Z]/.test(raw.slice(1))) return wrong('cap');
    return { v: 'right' };
  }

  const X = { PREPS, GAPS, TOP, READY, LEECH, ROUND, leastOf, TOPICS, PER, topicOf, cardsOf, count, score, scores, mean, record, finished, finish, wayTo, way, setOut, uncover, suggest, practice, replay, askedIn, AMONG, IRREGULAR, NET, CLIMB, PLAN, SOON, ALL, kindOf, nameOf, stackOf, isPrep, fresh, freshDay, isDue, firstLook, settle, rungEarned, light, inRow, nextFind, waiting, ready, leeches, newCards, dueCards, next, norm, same, litMask, changed, factsOf, refText, art, sentence, check, dist };
  if (typeof module !== 'undefined') module.exports = X; else root.LOGIC = X;
})(typeof window !== 'undefined' ? window : globalThis);
