// The screens. The rules are in logic.js, the pictures in rooms.js, the words in stock.js, the Hebrew in content.js.
// State is in localStorage. What comes next is worked out from the save each time, so a reload carries on.
(function () {
  'use strict';
  const L = window.LOGIC, R = window.ROOMS, K = window.STOCK, C = window.CONTENT, T = C.copy, SOUND = window.SOUND, FX = window.FX, INK = window.INK;
  const KEY = 'hey1-cargo-v1';
  const $app = document.getElementById('app');

  // ---------- helpers ----------
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const en = s => `<span class="en" dir="ltr">${esc(s)}</span>`;
  const fill = (s, o) => s.replace(/\{(\w+)\}/g, (m, k) => (o && k in o ? o[k] : m));
  const pad = n => String(n).padStart(2, '0');
  const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const today = () => iso(new Date(Date.now() - 4 * 3600e3));   // a day ends at four in the morning, so midnight never cuts a sitting
  const addDays = (s, n) => { const [y, m, d] = s.split('-').map(Number); return iso(new Date(y, m - 1, d + n)); };
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const one = a => a[Math.floor(Math.random() * a.length)];
  const cap = s => s[0].toUpperCase() + s.slice(1);

  // ---------- the save ----------
  // a save from before the paintings: each day he closed is a part already uncovered, and the scores of the last day he played open the chart
  function carry(s) { opened(s); sixth(s); L.setOut(s, INK.ART.length); return s; }
  // a save from before a / an / some had a topic of its own. Nothing moved since the last day written down, so its scores can be worked out again;
  // the days before it stay as they were, without the new one
  function sixth(s) {
    const n = L.TOPICS.length, last = Object.keys(s.hist).sort().pop(); if (last && s.hist[last].length < n) L.record(s, last);
    Object.values(s.days).forEach(d => { if (d.tally && d.tally.from.length < n) d.tally.from = d.tally.from.concat(L.scores(s).slice(d.tally.from.length)); });
  }
  function opened(s) {
    if (s.parts != null) return s;
    s.parts = Math.min(L.PER, Object.values(s.days).filter(d => d.done).length);
    const t = s.days[today()], last = Object.keys(s.days).filter(d => s.days[d].sitting != null).sort().pop();
    if (last) L.record(s, last);
    if (t) { t.done = false; t.fin = []; }
    return s;
  }
  function load() {
    try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.version === 1) return carry(Object.assign(L.fresh(), s)); } catch (e) { /* a fresh save */ }
    return carry(L.fresh());
  }
  let S = load();
  Object.values(S.days).forEach(D => { S.rung = Math.max(S.rung, L.rungEarned(D)); });   // a day played before the cabin counted still counts
  const save = () => { if (day().sitting != null) L.record(S, today()); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* keep playing */ } };
  const day = () => (S.days[today()] = S.days[today()] || L.freshDay());
  const played = D => D.sitting != null || D.round > 1;
  // all the topics are done: the next round can begin, the same day or any other
  function roll() {
    const D = day(); if (!D.done) return;
    S.days[today()] = Object.assign(L.freshDay(), { round: (D.round || 1) + 1, before: (D.before || 0) + D.sec, row: D.row || 0 });
  }
  const FINDS = Object.keys(R.finds);
  // a find that spells the plural of a card still waiting today, or never shown yet, would give the answer away
  const hides = id => { const D = S.days[today()] || {}; return L.waiting(S, D.done ? null : D.sitting, 'word:' + R.finds[id].noun, D.date); };
  // the first screen. A round that ended today and was not left yet opens on its numbers: the iPad drops a page in the background. Leaving them (home, again) rolls
  function opening() { const D = day(); if (D.done && D.tally) return { view: 'round' }; roll(); return { view: S.started ? 'home' : 'story' }; }
  let ses = opening();
  SOUND.mute = S.mute; L.nextFind(S, FINDS, Math.random, hides);
  let extra = null;                              // { t, i }: a topic already done in this round, played again for fun. It moves nothing
  let lastTick = Date.now();
  const PLAY = ['card', 'teach', 'hide', 'log', 'moved', 'found'];
  function tick() {
    const now = Date.now(), D = day(), n = Math.min(45, (now - lastTick) / 1000); lastTick = now;
    if (D.sitting == null || D.done || extra || !(PLAY.includes(ses.view) || ses.go)) return;
    D.sec += n;      // for the parent's screen only: no rule looks at it
  }

  // ---------- the voice ----------
  const Audio = {
    voice: null, timer: 0,
    pick() {
      if (!('speechSynthesis' in window)) return;
      const vs = speechSynthesis.getVoices(); if (!vs.length) return;
      const pref = ['Samantha', 'Google US English', 'Alex', 'Ava', 'Allison'];
      this.voice = vs.find(v => pref.includes(v.name) && v.lang.startsWith('en')) || vs.find(v => v.lang === 'en-US') || vs.find(v => v.lang.startsWith('en')) || null;
    },
    speak(text, wait = 0, rate = 0.85) {          // wait: the sound of a right answer ends first
      clearTimeout(this.timer); if (wait) { this.timer = setTimeout(() => this.speak(text, 0, rate), wait); return; }
      if (!('speechSynthesis' in window) || !text) return;
      try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.lang = 'en-US'; u.rate = rate; if (!this.voice) this.pick(); if (this.voice) u.voice = this.voice; speechSynthesis.speak(u); } catch (e) { /* silent */ }
    },
  };
  if ('speechSynthesis' in window) speechSynthesis.onvoiceschanged = () => Audio.pick();

  // ---------- rooms ----------
  const NOUNS = L.ALL.filter(c => L.kindOf(c) === 'noun').map(L.nameOf);
  const slotOf = (roomId, id) => R.rooms[roomId].slots.find(s => s.id === id);
  const nounOf = t => R.things[t].noun;
  // fills a room: the wanted piece first, then others, never two of the same noun
  // avoid: a piece of furniture kept clear, so nothing else there competes with the one he is asked about
  function furnish(roomId, first, n, avoid) {
    const placement = first ? [first] : [], nouns = new Set(first ? [nounOf(first.thing)] : []);
    for (const s of shuffle(R.rooms[roomId].slots)) {
      if (placement.length >= n) break;
      if (placement.some(p => p.slot === s.id) || (avoid && [].concat(s.ref).some(r => avoid.includes(r)))) continue;
      const t = shuffle(s.fits).find(x => !(avoid && first && first.thing.startsWith('toy') && /^(ball|car)/.test(x)) && !nouns.has(nounOf(x)) && !R.rooms[roomId].refs.includes(nounOf(x)));
      if (t) { placement.push({ thing: t, slot: s.id }); nouns.add(nounOf(t)); }
    }
    return placement;
  }
  const ctxOf = (room, placement, mine) => ({ own: mine ? placement.map(p => R.finds[p.thing]) : [], facts: L.factsOf(R, room, placement), refs: R.rooms[room].refs.map(r => R.refs[r].word), words: [...new Set([...Object.values(R.things), ...(mine ? Object.values(R.finds) : [])].flatMap(t => [t.word, t.noun]).concat(Object.values(R.refs).map(r => r.word)))] });
  const factOf = (room, p) => L.factsOf(R, room, [p])[0];
  // the other two shapes of a place question: where a piece of furniture is, and one loose thing between two others
  const otherPlaces = name => Object.values(R.rooms).flatMap(r => [
    ...r.fixed.filter(x => x.prep === name).map(x => ({ room: r.id, fixed: x, key: r.id + '-fixed-' + x.word })),
    ...(name === 'between' && r.row ? r.row.slots[1].fits.map(t => ({ room: r.id, mid: t, key: r.id + '-row-' + t })) : [])]);
  function otherItem(x) {
    if (x.fixed) {
      const refs = [].concat(x.fixed.ref);
      return { f: { word: x.fixed.word, plural: false, prep: x.fixed.prep, refs }, near: x.fixed.also.some(a => a.prep === 'near'), asked: x.fixed.word, placement: furnish(x.room, null, 4, [x.fixed.word, ...refs]) };
    }
    const row = R.rooms[x.room].row, [a, b] = shuffle(row.slots[1].fits.filter(t => t !== x.mid)), three = [a, x.mid, b];
    return { f: { word: x.mid, plural: false, prep: 'between', refs: [a, b] }, near: true, asked: x.mid,
      placement: [...three.map((thing, i) => ({ thing, slot: 'row-' + i })), ...furnish(x.room, null, 3, [row.ref]).filter(p => !three.includes(nounOf(p.thing)))] };
  }

  // ---------- one question for a card ----------
  const SHAPE_OF = cid => (L.kindOf(cid) === 'word' ? K.words[L.nameOf(cid)].shape : L.nameOf(cid));
  // a / an / some never prints the plural of a word he has not met yet: it would give the answer away
  const artOf = name => K.art[name].filter(x => !Object.keys(K.words).some(w => !S.cards['word:' + w] && L.ALL.includes('word:' + w) && x.t === '___ ' + K.words[w].pl));
  function freshest(cid, list, key) {           // something this card has not shown lately
    const seen = (S.cards[cid] || {}).seen || [], keep = Math.max(1, Math.min(8, Math.floor(list.length * .7)));
    const last = seen.slice(-keep), pool = list.filter(x => !last.includes(key(x)));
    return one(pool.length ? pool : list.filter(x => key(x) !== seen[seen.length - 1]).concat(list.length === 1 ? list : []));
  }
  function makeItem(cid, mode) {
    const kind = L.kindOf(cid), name = L.nameOf(cid), box = (S.cards[cid] || {}).box || 0, help = mode === 'retry';
    if (kind === 'mean') {
      const k = freshest(cid, [0, 1, 2], x => 'k' + x), others = shuffle(L.PREPS.filter(p => p !== name && p !== C.pairs[name]));
      const opts = shuffle([name, C.pairs[name], ...others.slice(0, help ? 0 : 2)]);
      return { kind, ans: name, opts, k, key: 'k' + k, say: name, tapSay: true };
    }
    if (kind === 'gap' || kind === 'type') {
      const took = (day().mix || {})[cid], pick = kind === 'gap' || (help && took !== 'spell'), foe = L.PREPS.includes(took) && took !== name ? took : C.pairs[name];
      const seenYou = ((S.cards[cid] || {}).seen || []).some(x => x.startsWith('you'));
      if (name === 'in front of' && kind === 'gap' && box >= 2 && !seenYou) { const y = one(C.you); return { kind, you: true, ans: name, t: y.t, key: 'you', opts: L.PREPS.filter(p => p !== 'near'), say: y.t.replace('___', name) }; }
      const frame = box > 0 && !help && Math.random() < .5 ? 'there' : 'the', optsOf = () => (help ? L.PREPS.filter(p => p === name || p === foe) : L.PREPS);
      const more = box > 0 && !help && Math.random() < .4 ? otherPlaces(name) : [];
      if (more.length) {
        const x = freshest(cid, more, o => o.key), o = otherItem(x), full = L.sentence(o.f, x.fixed ? 'the' : frame);
        return { kind: pick ? 'gap' : 'type', room: x.room, placement: o.placement, asked: o.asked, slotNear: o.near, ans: name, t: full.replace(` ${name} `, ' ___ '), key: x.key, say: full, opts: optsOf() };
      }
      const all = [];
      Object.keys(R.rooms).forEach(r => R.rooms[r].slots.filter(s => s.prep === name).forEach(s => s.fits.filter(t => NOUNS.includes(nounOf(t)) && !R.rooms[r].refs.includes(nounOf(t))).forEach(t => all.push({ room: r, slot: s.id, thing: t }))));
      const early = all.filter(x => x.room === 'cabin'), x = freshest(cid, box === 0 && early.length ? early : all, o => o.room + o.slot + o.thing);
      const f = factOf(x.room, x), placement = furnish(x.room, { thing: x.thing, slot: x.slot }, 5, [].concat(slotOf(x.room, x.slot).ref)), full = L.sentence(f, frame);
      return { kind: pick ? 'gap' : 'type', room: x.room, placement, asked: x.thing, slotNear: L.factsOf(R, x.room, [x]).some(q => !q.best && q.prep === 'near' && q.refs.length === 1 && f.refs.includes(q.refs[0])), ans: name, t: full.replace(` ${name} `, ' ___ '), key: x.room + x.slot + x.thing, say: full, opts: optsOf() };
    }
    if (kind === 'noun') {
      if (R.refs[name]) { const r = freshest(cid, Object.keys(R.rooms).filter(q => R.rooms[q].refs.includes(name)), q => q); return { kind, room: r, placement: furnish(r, null, 5, [name]), ans: name, key: r, say: name, tapSay: true }; }
      const all = []; Object.keys(R.rooms).forEach(r => R.rooms[r].slots.forEach(s => { if (s.fits.includes(name) && s.prep !== 'behind') all.push({ room: r, slot: s.id }); }));
      const x = freshest(cid, all, o => o.room + o.slot); return { kind, room: x.room, placement: furnish(x.room, { thing: name, slot: x.slot }, 5, [].concat(slotOf(x.room, x.slot).ref)), ans: name, key: x.room + x.slot, say: name, tapSay: true };
    }
    if (kind === 'word') { const w = K.words[name]; return { kind, en: name, ans: w.pl, he: w.he, e: w.e, key: name, say: w.pl, blanks: help }; }
    if (kind === 'shape') { const w = freshest(cid, K.shapes[name].filter(o => !S.finds.some(id => R.finds[id].word === o.pl)), o => o.en); return { kind, en: w.en, ans: w.pl, he: w.he, e: w.e, key: w.en, say: w.pl, blanks: help }; }
    if (kind === 'art') { const x = freshest(cid, artOf(name), o => o.t); return { kind, t: x.t, he: x.he, e: x.e, ans: x.ans, key: x.t, say: x.t.replace('___', x.ans), opts: ['a', 'an', 'some'].filter(o => !help || o === x.ans || o === C.artFoe[name]) }; }
    const x = freshest(cid, K.there[name], o => o.t), ans = x.be === 'is' ? 'There is' : 'There are';
    return { kind, t: x.t, he: x.he, e: x.e, n: x.n, ans, key: x.t, say: x.t.replace('___', ans), typed: box >= 2 && !help, sonarFirst: box === 1 || help, opts: ['There is', 'There are'] };
  }
  const isTyped = I => I.kind === 'type' || I.kind === 'word' || I.kind === 'shape' || (I.kind === 'there' && I.typed);
  function startCard(cid, mode) {
    const I = makeItem(cid, mode);
    ses = { view: 'card', cid, mode, I, sel: null, input: null };
    if (isTyped(I)) ses.input = mode === 'retry' ? helpInput(I) : { target: I.ans, blanks: null, typed: '' };
    render(); if (I.tapSay) Audio.speak(I.say);
  }
  // the help on the way out: only the part that hides is left to write
  function helpInput(I) {
    let b;
    if (I.kind === 'type') b = [...I.ans].map((ch, i) => (i > 0 && ch !== ' ' && I.ans[i - 1] !== ' ' ? i : -1));
    else { const c = L.changed(I.en, I.ans); b = c.map((x, i) => (x ? i : -1)); }
    b = b.filter(i => i >= 0);
    return { target: I.ans, blanks: b.length ? b : null, typed: '' };
  }
  // he may also write the whole word: more letters than gaps are read as that
  const whole = N => N.blanks && N.typed.length > N.blanks.length;
  const hisOf = N => (whole(N) ? (N.typed.toLowerCase() === N.target.replace(/ /g, '').toLowerCase() ? N.target : N.typed) : N.blanks ? [...N.target].map((ch, i) => { const j = N.blanks.indexOf(i); return j < 0 ? ch : (N.typed[j] || '_'); }).join('') : L.norm(N.typed));

  // the iPad was left open and a new day began: back to the ship, everything saved so far stays
  function stale() { if (day().sitting != null || !(['card', 'teach', 'hide', 'log', 'moved'].includes(ses.view) || ses.go)) return false; ses = { view: 'home' }; render(); return true; }
  function commitCard() {
    const I = ses.I, N = ses.input; if (ses.done || stale()) return;
    let ok, his;
    if (N) { if (!N.typed.trim()) return; his = hisOf(N); ok = L.same(his, I.ans, I.kind === 'there'); N.done = true; const low = s => (I.kind === 'there' ? s : s.toLowerCase()); N.lit = ok ? [...I.ans].map(() => true) : L.litMask(low(his), low(I.ans)); N.his = his; }
    else { if (ses.sel == null) return; ok = ses.sel === I.ans; }
    if (!ok && N && I.kind === 'there' && L.same(his, I.ans)) { ses.say = T.capital; N.done = false; return render(); }
    if (!ok && I.slotNear && (N ? his.toLowerCase() : ses.sel) === 'near') { ses.say = enIn(T.nearToo); if (N) { N.done = false; N.typed = ''; } else ses.sel = null; Audio.speak('near'); return render(); }
    ses.done = true; ses.ok = ok; let up = 0;
    if (!ok && L.isPrep(ses.cid)) { const h = N ? his.toLowerCase() : ses.sel; ses.mix = L.PREPS.includes(h) ? h : N && N.lit.filter(x => x).length >= N.lit.length / 2 ? 'spell' : null; (day().mix = day().mix || {})[ses.cid] = ses.mix; }
    const D = day(), stack = L.stackOf(ses.cid), label = labelOf(ses.cid, I);
    if (ses.mode === 'first') L.firstLook(S, D, ses.cid, ok, today());
    else if (ses.mode === 'due') { const m = L.settle(S, D, ses.cid, ok, today()); if (!ok && ses.mix === 'spell') D.pending = null; if (ok && m.to > m.from) up = m.to; if (up) ses.sub = fill(m.to === L.READY ? T.ready : m.to === L.TOP ? T.top : T.up, { word: I.kind === 'there' ? fill(T.opening, { word: en(label) }) : en(label), to: C.boxNames[m.to - 1] }); }
    else if (ses.mode === 'retry') { D.retried.push(ses.cid); L.count(D, ses.cid); }
    else if (ses.mode === 'free') { if (!extra) L.count(D, ses.cid); }
    else { D.pending = null; if (!ok && !D.misses.includes(ses.cid)) D.misses.push(ses.cid); }   // the "do" that ends a lesson moves nothing; missed, it comes round once more
    if (ok && ses.mode !== 'do' && !extra) won(L.askedIn(D, ses.cid), wonOf(I));
    tally(ok, ses.mode === 'first', up === L.READY);
    const c = S.cards[ses.cid]; if (c) c.seen = (c.seen || []).concat(I.key).slice(-12);
    if (ok) ses.say = one(T.right[stack]);
    else if (N && his.replace(/ /g, '').toLowerCase() === I.ans.replace(/ /g, '').toLowerCase()) ses.say = T.missSpace;
    else if (N && !(I.kind === 'type' && L.PREPS.includes(his.toLowerCase())) && !(I.kind === 'there' && /^there (is|are)$/i.test(his))) { const k = N.lit.filter(x => !x).length; ses.say = k === N.lit.length ? T.missPick : k === 0 ? T.missExtra : k === 1 ? T.miss1 : T.missN; N.extra = k === 0; }
    else ses.say = I.kind === 'noun' ? T.missNoun : T.missPick;
    if (!ok) ses.sub = tipOf(ses.cid);       // and why
    const lit = ok && !['do', 'free'].includes(ses.mode);
    if (lit) L.light(S, FINDS, Math.random, hides);
    // the end of a lesson is not a part of the row, and a word he has never met does not end one
    const row = ses.mode === 'do' || (ses.mode === 'first' && !ok) ? 0 : L.inRow(D, ok);
    tick(); save(); render();
    Audio.speak(I.say, ok ? cheer(I, stack, up, lit, row) : 0);
  }
  // what the end of a round shows: every question he answered, practice too. A round begun before this was counted has no tally
  function tally(ok, isNew, bloomed) { const D = day(); if (!D.tally) return; D.tally.n++; if (ok) D.tally.ok++; if (isNew) D.tally.fresh++; if (bloomed) D.tally.bloom++; }
  // the words he got right in each topic of this round, for the branch at its end
  function won(t, w) { const D = day(), a = (D.won = D.won || {})[t] = D.won[t] || []; if (!a.includes(w)) a.push(w); }
  const PLACE = new RegExp(` (?=(${L.PREPS.slice().sort((a, b) => b.length - a.length).join('|')}) )`);
  const lines = s => s.replace(/[.!?]$/, '').replace(PLACE, '|').replace(' and ', '|and ');
  const wonOf = I => (I.kind === 'there' ? lines(I.say).split('|')[0].replace(/^(There (is|are)) /, '$1|') : I.kind === 'art' ? I.say : I.ans);
  // a right answer is seen and heard: the thing asked about moves, a lamp in the net lights, a card that floated up shows it.
  // Nothing here is waited for: the next tap always works. Returns how long the voice holds back.
  function cheer(I, stack, up, lit, row) {
    const mine = ses, q = s => $app.querySelector(s);
    const swim = (I.kind === 'word' || I.kind === 'shape') && ses.mode !== 'retry';
    const el = I.room ? find(I.asked || ses.selId || I.ans) : q('.mini.yes, .sonar, .pic, .line') || q('.scene');
    // one sound, not two: a card that floats up has its own. The voice comes soon after, whatever happened
    const len = SOUND.play(up ? (up === L.TOP ? 'surface' : up === L.READY ? 'reef' : 'rise') : stack === 'shoal' ? 'shoal' : stack === 'sonar' ? 'ping' : 'place');
    if (stack === 'sonar') FX.ring(el); else if (!swim) { if (I.ans !== 'wall') FX.hop(el); FX.bubbles(el); }
    const after = () => { if (up) FX.rise(q('.float'), up >= L.READY); if (lit) netLight(el); gust(row); };
    if (swim) shoal(I, () => { if (ses === mine) after(); }); else after();
    return Math.min(len, 700);
  }
  const gust = row => { if (row) { FX.gust(row === 10); SOUND.play(row === 10 ? 'wind' : 'breeze'); } };      // five or ten in a row: the wind brings blossom
  function netLight(from) {                       // the lamp lights when the spark gets there
    const on = $app.querySelectorAll('.net .on'), to = on[on.length - 1], mine = ses; if (!to) return;
    to.classList.remove('on'); FX.light(from, to);
    setTimeout(() => { to.classList.add('on'); if (ses === mine) SOUND.play('light', { n: on.length }); }, 520);
  }
  function tipOf(cid) {
    const k = L.kindOf(cid), n = L.nameOf(cid);
    return k === 'noun' ? '' : L.isPrep(cid) ? `${en(n)} · ${esc(C.prepHe[n])}. ${enIn(C.prepTip[n])}` : enIn(k === 'there' ? C.thereTip[n] : k === 'art' ? C.artTip[n] : C.shapeTip[SHAPE_OF(cid)]);
  }
  const labelOf = (cid, I) => (L.kindOf(cid) === 'there' ? I.ans : ['word', 'shape', 'art'].includes(L.kindOf(cid)) ? I.ans : L.nameOf(cid));

  // the shoal: the whole lot of them swims through
  function shoal(I, then) {
    const d = document.createElement('div'); d.className = 'shoal';
    const pic = picOf(I.e, I.en), h = innerHeight; let s = '';
    for (let i = 0; i < 16; i++) { const z = .6 + Math.random() * .9; s += `<div class="f" style="top:${Math.round(Math.random() * (h - 100))}px;scale:${z.toFixed(2)};animation-duration:${(1.5 + Math.random() * .9).toFixed(2)}s;animation-delay:${(Math.random() * .6).toFixed(2)}s"><div class="round">${pic}</div></div>`; }
    d.innerHTML = s + `<div class="w">${esc(I.ans)}</div>`;
    let over = false; const end = () => { if (over) return; over = true; d.remove(); then(); }; d.addEventListener('click', end); setTimeout(end, 2300); document.body.appendChild(d);
  }
  const picOf = (e, word) => { if (!e) return `<span class="en" style="font-size:17px">${esc(word || '')}</span>`; return /^[a-z]+$/.test(e) ? R.icon(e) : esc(e); };

  // ---------- teaching: see, spot, do ----------
  function startTeach(cid) {
    const mix = (day().mix || {})[cid] || null;            // what he took it for: another place, or only a slip of a letter
    const kind = L.kindOf(cid), name = L.nameOf(cid), other = mix && mix !== 'spell' && mix !== name ? mix : C.pairs[name], key = L.isPrep(cid) ? 'pair:' + [name, other].sort().join('/') : kind === 'there' || kind === 'art' ? cid : kind === 'noun' ? null : 'shape:' + SHAPE_OF(cid);
    const known = key && S.taught[key] === day().sitting;      // taught a moment ago: only a short look
    ses = { view: 'teach', cid, kind, name, stage: 'see', other, short: !key || mix === 'spell' || known || ['own', 'same'].includes(name) || (kind === 'word' && ['own', 'same'].includes(K.words[name].shape)), key };
    if (kind === 'noun') ses.I = makeItem(cid, 'first');
    else if (L.isPrep(cid)) { ses.k = 0; ses.spot = { ans: name, k: 1 + Math.floor(Math.random() * 2), opts: shuffle([name, other]) }; }
    else if (kind === 'there') { const p = shuffle(K.there[name]); ses.three = p.slice(0, 3); ses.spot = { x: p[3], ans: p[3].be, opts: ['is', 'are'] }; }
    else if (kind === 'art') { const p = shuffle(artOf(name)); ses.three = p.slice(0, 3); ses.spot = { x: p[3], ans: p[3].ans, opts: ['a', 'an', 'some'].filter(o => o === p[3].ans || o === C.artFoe[name]) }; }
    else {
      const sh = SHAPE_OF(cid); ses.shape = sh;
      if (!ses.short) {
        const p = shuffle(K.shapes[sh]).concat(Object.keys(K.words).filter(w => K.words[w].shape === sh && 'word:' + w !== cid).map(w => Object.assign({ en: w }, K.words[w])));
        const q = p.slice(3).find(w => sh !== 's' || !/(e|hat|star)$/.test(w.en)) || p[p.length - 1]; ses.three = p.filter(w => w !== q).slice(0, 3); ses.spot = { x: q, ans: q.pl, opts: shuffle([q.pl, C.shapeWrong[sh](q.en)]) };
      } else if (kind === 'word') ses.three = [Object.assign({ en: name }, K.words[name])];
      else ses.three = shuffle(K.shapes[sh]).slice(0, 2);
    }
    render(); if (kind === 'noun') Audio.speak(name); else if (L.isPrep(cid)) Audio.speak(name);
  }
  function teachNext() {
    if (ses.stage === 'see' && !ses.short) { ses.stage = 'spot'; ses.sel = null; ses.done = false; return render(); }
    if (ses.key) S.taught[ses.key] = day().sitting; tick(); save();
    startCard(ses.cid, 'do');
  }
  const litPl = w => { const c = L.changed(w.en, w.pl); return [...w.pl].map((ch, i) => (c[i] ? `<mark>${ch}</mark>` : ch)).join(''); };
  function clue(x) {                              // the words that say one or many, lit
    const body = x.t.replace(/^___ /, ''), w = body.split(' '), g = ses.name;
    const n = ['a', 'an', 'one'].includes(g) ? 1 : /^(a|an|one|two|three|four|five|six|seven|eight|many|some)$/.test(w[0]) ? 2 : 1;
    return `There ${x.be} <mark>${esc(w.slice(0, n).join(' '))}</mark> ${esc(w.slice(n).join(' '))}`;
  }

  // ---------- the sitting ----------
  function start(t) {
    const D = day(); extra = null;
    if (D.sitting == null) {
      S.sittings++; D.sitting = S.sittings; D.date = today(); D.tally = { n: 0, ok: 0, fresh: 0, bloom: 0, parts: 0, from: L.scores(S) };
      const owed = Object.values(S.days).find(d => d !== D && d.pending);       // a lesson left open when the day turned
      const left = Object.values(S.days).find(d => d !== D && d.moved && !d.moved.done);       // never answered: the thing goes home
      if (left) { left.moved.done = true; const at = S.cabin.at[S.cabin.room], p = at.find(x => x.thing === left.moved.thing); if (p && !at.some(x => x.slot === left.moved.from)) p.slot = left.moved.from; }
      if (!S.cabin || !mine().placement.length) D.moved = { done: true };       // nothing there when the round began, so nothing was moved
      if (owed) { D.pending = owed.pending; owed.pending = null; S.cards[D.pending].last = D.sitting; }
    }
    D.at = t; lastTick = Date.now(); Audio.pick();
    if (L.finished(D, t)) { if (t === 'write') return ACT.free(); extra = { t, i: 0 }; }
    save(); step();
  }
  function step() {
    const D = day(); tick(); save();
    if (D.sitting == null) { ses = { view: 'home' }; return render(); }        // midnight passed
    if (S.show.length) { ses = { view: 'found', id: S.show[0] }; render(); const w = SOUND.play('find'); return Audio.speak(R.finds[ses.id].word, w || 500); }
    if (extra) { const c = extra.i < L.leastOf(extra.t) && L.replay(S, extra.t, extra.i++); if (c) return startCard(c, 'free'); return ACT.home(); }
    const x = L.next(S, D, D.at);
    if (x.kind === 'cabin') return openCabin('visit');
    if (x.kind === 'moved') return startMoved();
    if (x.kind === 'mine') return startMine();
    if (x.kind === 'card') return startCard(x.cid, x.mode);
    if (x.kind === 'teach') return startTeach(x.cid);
    if (x.kind === 'log') return startLog();
    // the topic is done, and what he has conquered on the way comes out from under the ink: a painting at a time
    L.finish(D, D.at); piece();
  }
  function piece() {
    const D = day(); if (D.sitting == null) return ACT.home();        // the day turned while a painting was on the screen: the parts still due wait for the next topic
    const got = L.uncover(S, INK.ART.length, true); if (D.tally) D.tally.parts += got;
    // the last part of the last painting: all of them together, once
    if (!got && !S.finale && S.parts >= INK.ART.length * L.PER) { S.finale = true; save(); ses = { view: 'finale' }; render(); FX.gust(true); return SOUND.play('wind'); }
    if (!got && ['piece', 'branch', 'finale'].includes(ses.view)) return D.done ? endRound() : ACT.home();
    // the painting shows only when a part of it comes out. Any other time, the words he got right open on a branch
    save(); ses = got ? { view: 'piece', t: D.at, got } : { view: 'branch', t: D.at, words: ((D.won || {})[D.at] || []).slice(-INK.WORDS), line: (S.sittings + D.fin.length) % T.branch.length }; render(); SOUND.play(got ? 'crate' : 'breeze');
  }
  function endRound() { save(); ses = { view: 'round' }; render(); }

  // ---------- the log: he hides two things, then writes where they are ----------
  function startLog() {
    const D = day();
    if (!D.log) {
      const room = Object.keys(R.rooms)[(D.sitting - 1) % 3]; let p = null, best = -1;
      for (let i = 0; i < 40; i++) {               // the room that offers the most places behind, in front of and between
        const q = furnish(room, null, 5), taken = q.map(x => x.slot); if (!(q.some(x => R.things[x.thing].plural) && q.some(x => !R.things[x.thing].plural))) continue;
        const v = R.rooms[room].slots.filter(s => ['behind', 'in front of', 'between'].includes(s.prep) && !taken.includes(s.id)).reduce((n, s) => n + q.filter(x => s.fits.includes(x.thing)).length, 0);
        if (v > best) { best = v; p = q; }
      }
      p = p || furnish(room, null, 5);
      D.log = { room, placement: p, hid: [], stage: 'hide', res: [], said: [], rung: S.rung }; save();
    }
    if (D.log.stage === 'hide') { ses = { view: 'hide' }; return render(); }
    startSentence();
  }
  // ---------- his own cabin: what surfaced lives here, and he writes about it ----------
  const CABIN_MAX = 8, MINE_MAX = 6;
  const mine = () => { const c = S.cabin; return { room: c.room, tint: c.tint, placement: c.at[c.room], hid: [] }; };
  const unplaced = () => S.finds.filter(id => !S.show.includes(id) && !mine().placement.some(p => p.thing === id)).reverse();
  function openCabin(go) {
    if (!S.cabin) S.cabin = { room: 'cabin', tint: R.tints[0].id, at: Object.fromEntries(Object.keys(R.rooms).map(k => [k, []])), since: S.sittings };
    if (!go) S.show = [];                          // the day is over: whoever still waited is simply there
    while (S.finds.length < 3) { S.finds.push(S.nextFind); L.nextFind(S, FINDS, Math.random, hides); }      // the first three are already waiting inside
    save(); ses = { view: 'cabin', go, held: null }; render();
  }
  const settled = thing => { const m = day().moved; if (m && m.thing === thing) m.done = true; };      // he moved it himself: nothing left to ask
  function putFind(thing, slotId) {
    const B = mine(), at = B.placement.find(p => p.thing === thing); settled(thing);
    if (!at && B.placement.length >= CABIN_MAX) { ses.held = null; ses.say = T.cabinFull; return render(); }
    if (at) at.slot = slotId; else B.placement.push({ thing, slot: slotId });
    ses.held = null; ses.say = ses.line = null; const quiet = hides(thing); if (!quiet) showPlace(thing, slotId, B.room); save(); render();
    const w = SOUND.play('drop'); FX.bubbles(find(thing), 6); if (!quiet) Audio.speak(ses.line, w);
  }
  const showPlace = (thing, slot, room) => { ses.f = factOf(room, { thing, slot }); ses.line = L.sentence(ses.f, 'the'); };
  // between rounds the wind moved one of his things. He finds the word for where it is; the thing goes back if he wants it back
  function startMoved() {
    const D = day(), B = mine();
    if (!D.moved) {
      for (const p of shuffle(B.placement.filter(x => !hides(x.thing)))) {
        const now = slotOf(B.room, p.slot).prep, to = shuffle(freeSlots(B, p.thing).filter(s => s.prep !== now))[0];
        if (to) { D.moved = { thing: p.thing, from: p.slot, to: to.id, done: false }; p.slot = to.id; break; }
      }
      if (!D.moved) D.moved = { done: true };
      save(); if (D.moved.done) return step();
    }
    const f = factOf(B.room, { thing: D.moved.thing, slot: D.moved.to }), full = L.sentence(f, 'the');
    ses = { view: 'moved', f, ans: f.prep, say: null, sel: null, full, t: full.replace(` ${f.prep} `, ' ___ '), asked: D.moved.thing }; render();
  }
  function commitMoved() {
    const D = day(), B = mine(); if (ses.done || ses.sel == null || stale()) return;
    const ok = ses.sel === ses.ans;
    if (!ok && ses.sel === 'near' && L.factsOf(R, B.room, [{ thing: ses.asked, slot: D.moved.to }]).some(q => q.prep === 'near' && q.refs.every(r => ses.f.refs.includes(r)))) { ses.say = enIn(T.nearToo); ses.sel = null; return render(); }
    ses.done = true; ses.ok = ok; ses.say = ok ? T.movedRight : T.missPick; if (!ok) ses.sub = tipOf('gap:' + ses.ans);
    if (ok && !D.moved.lit) { D.moved.lit = true; L.light(S, FINDS, Math.random, hides); }
    if (ok) won('place', ses.ans); const row = L.inRow(D, ok); tally(ok); tick(); save(); render(); let w = 0; if (ok) { const el = find(ses.asked); w = SOUND.play('place'); FX.hop(el); FX.bubbles(el); netLight(el); gust(row); } Audio.speak(ses.full, w);
  }
  function startMine() {
    const D = day(), B = mine();
    if (!D.mine) { D.mine = { room: B.room, tint: B.tint, placement: B.placement.map(p => Object.assign({}, p)), hid: shuffle(B.placement.map(p => p.thing)).slice(0, MINE_MAX), res: [], said: [], rung: D.log.rung }; save(); }
    return D.mine.hid.length ? startSentence(true) : step();
  }
  const book = () => (ses.mine ? day().mine : day().log);       // the ship's log, or the log of his cabin

  function startSentence(own) {
    const G = own ? day().mine : day().log, i = G.res.length, f = factOf(G.room, G.placement.find(p => p.thing === G.hid[i])), target = L.sentence(f, i % 2 ? 'there' : 'the');
    ses = { view: 'log', mine: !!own, i, rung: G.rung, target, f };
    if (G.rung <= 2) {
      const toks = target.slice(0, -1).replace(` ${f.prep} `, ` ${f.prep.replace(/ /g, '_')} `).split(' ').map(t => t.replace(/_/g, ' ')).concat('.');
      if (G.rung === 2) { toks.push(f.plural ? 'is' : 'are', one(L.PREPS.filter(p => p !== f.prep && p !== 'near' && p !== 'between')), i % 2 ? 'there' : (Math.random() < .5 ? 'There' : 'a')); }
      let t; do t = shuffle(toks.map((x, id) => ({ x, id }))); while (t.every((q, j) => q.id === j));
      ses.tiles = t; ses.placed = [];
    } else if (G.rung === 3) {
      const a = target.indexOf(` ${f.word} `) + 1, b = target.indexOf(` ${f.prep} `, a) + 1;
      const head = target.slice(0, a), mid = target.slice(a + f.word.length, b);
      ses.parts = [head, mid, target.slice(b + f.prep.length)]; ses.holes = ['', '']; ses.at = 0; ses.widths = [f.word.length, f.prep.length];
    } else ses.text = '';
    const w = G.draft; if (w && w.i === i) { if (ses.holes && w.holes) ses.holes = w.holes.slice(); else if (ses.text != null && w.text) ses.text = w.text; }
    render();
  }
  function logText() {
    if (ses.tiles) return ses.placed.map(id => ses.tiles.find(t => t.id === id).x).join(' ').replace(/ \.$/, '.');
    if (ses.holes) return ses.parts[0] + L.norm(ses.holes[0]) + ses.parts[1] + L.norm(ses.holes[1]) + ses.parts[2];
    return L.norm(ses.text);
  }
  const logFull = () => (ses.tiles ? ses.placed.length > 4 : ses.holes ? ses.holes.every(h => h.trim()) : ses.text.trim().length > 5);
  function commitLog() {
    if (ses.done || stale()) return;
    if (ses.holes && !logFull() && ses.holes[ses.at].trim()) { ses.at = 1 - ses.at; return paint(); }   // one gap written: on to the other
    if (!logFull()) return;
    const G = book(), text = logText();
    const f = ses.f, swap = f.prep === 'near' && [`The ${f.refs[0]} is near the ${f.word}.`, `There is a ${f.refs[0]} near the ${f.word}.`].includes(text);
    let r = text === ses.target || swap ? { v: 'right' } : L.check(text, ctxOf(G.room, G.placement, ses.mine));
    const about = t => t.toLowerCase().replace(/^(the|there (is|are)( (a|an|some|many|one|two|three))?) /, '').split(' ')[0];
    if (r.v === 'right' && ses.rung === 4 && G.said.some(t => about(t) === about(text))) { ses.say = T.logSame; return render(); }
    if (r.v === 'unsure' && ses.tiles) r = { v: 'wrong', why: 'order', fix: ses.target };
    // at rung 3 only the noun and the preposition are his, so a word that is neither is a slip, not a mystery
    if (r.v === 'unsure' && ses.holes && (L.norm(ses.holes[0]).toLowerCase() !== ses.f.word || !L.PREPS.includes(L.norm(ses.holes[1]).toLowerCase()))) r = { v: 'wrong', why: 'spell' };
    if (r.v === 'wrong' && ses.rung < 4) r.fix = ses.target;
    ses.done = true; ses.r = r; ses.his = text;
    G.res.push(r.v === 'right' ? 1 : r.v === 'wrong' ? 0 : 2); G.said.push(text.toLowerCase());
    S.journal.push({ d: today(), t: text, v: r.v, why: r.why || '', rung: ses.rung });
    // near is true beside almost anything: it counts, and the closer word is shown too
    if (r.v === 'right' && ses.rung === 4 && / near /.test(text)) { const b = L.factsOf(R, G.room, G.placement).find(x => x.best && x.prep !== 'near' && new RegExp(` ${x.word} (is |are )?near `).test(' ' + text.toLowerCase())); if (b) ses.sub = `${T.closer} ${en(L.sentence(b, 'the'))}`; }
    if (r.v === 'unsure') { S.look.push({ d: today(), t: text }); const F = L.factsOf(R, G.room, G.placement).filter(x => x.best); ses.model = L.sentence(one(F.filter(x => !text.toLowerCase().includes(x.word)).concat(ses.rung < 4 ? [f] : []).slice(ses.rung < 4 ? -1 : 0)) || F[0], 'the'); }
    S.rung = Math.max(S.rung, L.rungEarned(day()));
    ses.say = r.v === 'right' ? one(T.logRight) : r.v === 'unsure' ? T.logUnsure : T.why[r.why];
    if (r.v === 'right') { L.light(S, FINDS, Math.random, hides); won('write', lines(cap(text))); }
    const row = r.v === 'unsure' ? 0 : L.inRow(day(), r.v === 'right'); if (r.v !== 'unsure') tally(r.v === 'right');
    tick(); save(); render();
    let wait = 0;
    if (r.v === 'right') { const el = ses.rung < 4 && find(G.hid[ses.i]) || $app.querySelector('.line'); wait = SOUND.play('place'); FX.hop(el); FX.bubbles(el); netLight(el); gust(row); }
    if (r.v !== 'unsure') Audio.speak(r.fix || text, wait);
  }

  // ---------- dragging ----------
  let drag = null, trayDrag = null;             // trayDrag: something on its way out of his chest
  const point = (svg, e) => { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); };
  function board() { return ses.view === 'hide' ? day().log || null : ses.view === 'free' ? ses.B : ses.view === 'cabin' ? mine() : null; }
  const freeSlots = (B, thing) => R.rooms[B.room].slots.filter(s => (R.finds[thing] ? R.fitsFind(B.room, s.id, thing) : s.fits.includes(thing)) && !B.placement.some(p => p.slot === s.id));
  document.addEventListener('pointerdown', e => {
    const tray = ses.view === 'cabin' && !drag && !trayDrag && e.target.closest('[data-tray]');
    if (tray) { trayDrag = { thing: tray.dataset.tray, id: e.pointerId, x: e.clientX, y: e.clientY, bar: tray.parentElement, left: tray.parentElement.scrollLeft }; return; }
    const B = board(); if (!B || drag || e.target.closest('[data-act="put"]') || !e.target.closest('.room.drag')) return;
    // a thing in the box or behind the bed is partly covered: a touch reaches through to it
    const g = document.elementsFromPoint(e.clientX, e.clientY).map(x => x.closest('.room.drag [data-thing]')).find(Boolean); if (!g) return;
    const thing = g.dataset.thing; if (ses.view === 'hide' && B.hid.length >= 2 && !B.hid.includes(thing)) return;
    const svg = g.ownerSVGElement, p = point(svg, e), here = slotOf(B.room, B.placement.find(x => x.thing === thing).slot);
    drag = { g, svg, thing, p0: p, base: g.getAttribute('transform') || '', here, id: e.pointerId, dx: 0, dy: 0 };
    g.classList.add('lifted'); svg.appendChild(g);
    const dots = freeSlots(B, thing).map(s => `<circle cx="${s.x}" cy="${s.y - 22}" r="15" fill="rgba(178,58,43,.16)" stroke="#b23a2b" stroke-width="3" stroke-dasharray="6 5"/>`).join('');
    svg.querySelectorAll('.rest').forEach(x => x.remove());
    const o = document.createElementNS('http://www.w3.org/2000/svg', 'g'); o.setAttribute('pointer-events', 'none'); o.innerHTML = dots; svg.insertBefore(o, g); drag.o = o;
    e.preventDefault();
  });
  document.addEventListener('pointermove', e => {
    if (trayDrag && e.pointerId === trayDrag.id) {
      const d = trayDrag; if (!d.g) {
        if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < 10) return;
        if (e.clientY > d.bar.getBoundingClientRect().top) { d.slid = true; d.bar.scrollLeft = d.left - (e.clientX - d.x); return; }   // along the tray: it scrolls. Up and out: he carries it
        d.g = document.createElement('div'); d.g.className = 'carry'; d.g.innerHTML = R.find(d.thing); document.body.appendChild(d.g); ses.held = d.thing; holdDots(); }
      d.g.style.transform = `translate(${e.clientX}px, ${e.clientY}px) translate(-50%, -75%)`; return;
    }
    if (!drag || e.pointerId !== drag.id) return;
    const p = point(drag.svg, e); drag.dx = p.x - drag.p0.x; drag.dy = p.y - drag.p0.y;
    drag.g.setAttribute('transform', `translate(${drag.dx} ${drag.dy}) ${drag.base}`);
  });
  function dropTray(e) {
    const d = trayDrag; trayDrag = null; if (d.g) d.g.remove();
    if (ses.view !== 'cabin') return;
    if (e.type === 'pointercancel') { ses.held = d.thing; return render(); }        // the circles stay, a tap finishes it
    if (!d.g && d.slid) return;
    if (!d.g) { ses.held = ses.held === d.thing ? null : d.thing; ses.say = null; return render(); }     // a tap: now he taps a circle
    const svg = $app.querySelector('.room svg');
    if (e.clientY > $app.querySelector('.tray').getBoundingClientRect().top) { ses.held = null; return render(); }     // put back down in the tray
    const p = point(svg, e), s = freeSlots(mine(), d.thing).sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0];
    if (s) putFind(d.thing, s.id); else { ses.held = null; render(); }
  }
  function drop(e) {
    if (trayDrag && e.pointerId === trayDrag.id) return dropTray(e);
    if (!drag || e.pointerId !== drag.id) return;
    const B = board(), d = drag; drag = null; if (!B) return void stale();
    const x = d.here.x + d.dx, y = d.here.y + d.dy, far = s => Math.hypot(s.x - x, s.y - y);
    if (ses.view === 'cabin') {
      if (Math.hypot(d.dx, d.dy) < 12) { ses.held = ses.held === d.thing ? null : d.thing; return render(); }
      const to = e.type === 'pointercancel' ? null : freeSlots(B, d.thing).sort((a, b) => far(a) - far(b))[0];
      if (to && far(to) < Math.min(170, far(d.here))) return putFind(d.thing, to.id);
      return render();
    }
    const best = e.type === 'pointercancel' ? null : freeSlots(B, d.thing).sort((a, b) => far(a) - far(b))[0];
    if (best && far(best) < Math.min(170, far(d.here))) {
      B.placement.find(p => p.thing === d.thing).slot = best.id;
      const f = factOf(B.room, { thing: d.thing, slot: best.id }), s = L.sentence(f, 'the');
      if (ses.view === 'hide') { if (!B.hid.includes(d.thing)) B.hid.push(d.thing); save(); }
      else { ses.f = f; ses.line = s; Audio.speak(s); }
    }
    render(); SOUND.play('drop');
  }
  document.addEventListener('pointerup', drop); document.addEventListener('pointercancel', drop);
  const newBoard = room => ({ room, placement: furnish(room, null, 6) });

  // ---------- typing ----------
  let shift = false;
  function press(k) {
    if (ses.done || (ses.input && ses.input.done)) return;
    if (k === 'shift') { shift = !shift; return paint(); }
    const ch = shift && k.length === 1 ? k.toUpperCase() : k; if (k !== 'del') shift = false;
    const put = (s, max) => (k === 'del' ? s.slice(0, -1) : s.length < max ? s + ch : s);
    if (ses.view === 'card' && ses.input) { const N = ses.input; if (k === '.') return; if (N.blanks && k === ' ') return; N.typed = put(N.typed, N.target.length + 4); }
    else if (ses.view === 'log' && ses.holes) { if (k === '.') return; if (k === ' ' && ses.at === 0) { if (ses.holes[0].trim()) ses.at = 1; return paint(); } if (k === 'del' && ses.at === 1 && !ses.holes[1]) { ses.at = 0; return paint(); } ses.holes[ses.at] = put(ses.holes[ses.at], 16); }
    else if (ses.view === 'log' && ses.text != null) ses.text = put(ses.text, 70);
    else return;
    if (ses.view === 'log' && book()) { book().draft = { i: ses.i, text: ses.text, holes: ses.holes }; save(); }
    paint();
  }
  function paint() {                              // redraws only what typing changes
    const b = document.getElementById('beam'); if (b) b.innerHTML = b.classList.contains('hole') ? inHole() : beam();
    const w = document.getElementById('write'); if (w) w.innerHTML = writeHtml();
    const go = document.querySelector('[data-act="commit"]'); if (go) go.disabled = !canCommit();
    const s = document.querySelector('[data-key="shift"]'); if (s) s.classList.toggle('on', shift);
    document.querySelectorAll('.key.let').forEach(x => { x.textContent = shift ? x.dataset.key.toUpperCase() : x.dataset.key; });
  }
  const canCommit = () => (ses.view === 'log' ? logFull() || !!(ses.holes && ses.holes[ses.at].trim()) : ses.input ? !!ses.input.typed.trim() : ses.sel != null);

  // ---------- pieces ----------
  const btn = (act, label, cls = '', attr = '') => `<button class="btn ${cls}" data-act="${act}" ${attr}>${label}</button>`;
  const slot = (ch, cls = '', style = '') => `<div class="slot ${cls} ${ch === ' ' ? 'gap' : ''}" style="${style}">${ch === ' ' ? '' : esc(ch)}</div>`;
  function beam() {
    const N = ses.input; if (!N) return '';
    if (N.done) return [...N.target].map((ch, i) => slot(ch, N.lit[i] ? 'lit' : 'dark', `animation-delay:${i * 70}ms`)).join('');
    if (!N.blanks || whole(N)) return [...N.typed].map(ch => slot(ch)).join('') + slot('', 'cur');
    let first = true;
    return [...N.target].map((ch, i) => { const j = N.blanks.indexOf(i); if (j < 0) return slot(ch, 'given'); const t = N.typed[j]; if (t === undefined && first) { first = false; return slot('', 'cur'); } return slot(t || ''); }).join('');
  }
  // in a sentence he types straight into the gap; the letters light up below only once he commits
  const inHole = () => (ses.input.blanks && !whole(ses.input) ? [...ses.input.target].map((ch, i) => { const j = ses.input.blanks.indexOf(i); return j < 0 ? ch : (ses.input.typed[j] || '·'); }).join('') : `${esc(ses.input.typed).replace(/ $/, '&nbsp;')}<span class="caret"></span>`);
  const lineType = t => `<div class="line" dir="ltr">${esc(t).replace('___', `<span class="hole" id="beam">${inHole()}</span>`)}</div>`;
  const keyboard = (caps, stop) => `<div class="kb" dir="ltr">${['qwertyuiop', 'asdfghjkl', 'zxcvbnm'].map((row, r) => `<div class="r">${r === 2 && caps ? '<button class="key side" data-key="shift">⇧</button>' : ''}${[...row].map(k => `<button class="key let" data-key="${k}">${k}</button>`).join('')}${r === 2 ? `<button class="key del" data-key="del" aria-label="${T.del}">⌫</button>` : ''}</div>`).join('')}<div class="r"><button class="key wide" data-key=" ">${T.space}</button>${stop ? '<button class="key side" data-key=".">.</button>' : ''}</div></div>`;
  const homeBtn = () => btn('home', `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 11Q8 9 12 3Q16 9 22 11M5 11V20H19V11M10 20V14H14V20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`, 'house', `aria-label="${T.toHome}"`);
  function top() {
    const c = S.cards[ses.cid], box = c ? c.box : 0, t = ses.cid ? (ses.view === 'teach' || ses.mode === 'do' ? L.topicOf(ses.cid) : L.askedIn(day(), ses.cid)) : extra ? extra.t : day().at;      // a lesson still owed opens under its own topic's name. An irregular plural among the regular ones is not given away
    return `<div class="top"><div class="where">${homeBtn()}<b><bdi>${(ses.view === 'cabin' && !ses.go) ? T.cabin : t ? C.topics[t][0] : ''}</bdi></b></div><div class="topside">${ses.cid && ses.mode !== 'first' && ses.view === 'card' ? `<div class="float card" aria-hidden="true">${box ? `<span>${C.boxIcons[box - 1]}</span>` : ''}${[1, 2, 3, 4].map(i => `<i class="${i <= box ? 'on' : ''}"></i>`).join('')}</div>` : ''}${net()}${mute()}</div></div>`;
  }
  // the lamp that completes the net stays lit until its find is shown
  const net = () => { const n = S.show.length ? L.NET : S.net; return S.nextFind || S.show.length ? `<div class="net" aria-hidden="true">${Array.from({ length: L.NET }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</div>` : ''; };
  const mute = () => `<button class="mute" data-act="mute" aria-label="${T.mute}" aria-pressed="${!S.mute}">${S.mute ? '🔇' : '🔔'}</button>`;
  const say = text => `<div class="say">${text}</div>${ses.sub ? `<div class="tip">${ses.sub}</div>` : ''}`;
  const room = (roomId, placement, cls, opts) => `<div class="room ${cls || ''}">${R.render(roomId, placement, opts || {})}</div>`;
  const lineHtml = (t, inside, cls) => `<div class="line" dir="ltr">${esc(t).replace('___', `<span class="hole ${cls || ''}">${inside || '&nbsp;'}</span>`)}</div>`;
  const sonarHtml = (I, show) => `<div class="sonar ${I.n > 4 ? 'many' : ''}">${show ? Array.from({ length: I.n }, () => `<span>${I.e ? picOf(I.e) : '🔸'}</span>`).join('') : '<span class="q">?</span>'}</div>`;
  const picksHtml = (opts, ans) => `<div class="picks">${opts.map(o => `<button class="pick ${ses.done ? (o === ans ? 'yes' : o === ses.sel ? 'no' : '') : o === ses.sel ? 'sel' : ''}" data-act="pick" data-id="${esc(o)}" ${ses.done ? 'disabled' : ''}>${esc(o)}</button>`).join('')}</div>`;
  const minisHtml = (opts, k, ans, cls, caps) => `<div class="minis ${cls || ''}">${opts.map(o => `<button class="mini ${ses.done ? (o === ans ? 'yes' : o === ses.sel ? 'no' : '') : o === ses.sel ? 'sel' : ''}" data-act="${caps ? 'none' : 'pick'}" data-id="${esc(o)}">${R.mini(o, k)}${caps || ses.done ? `<div class="cap">${esc(o)}</div>` : ''}</button>`).join('')}</div>`;
  const foot = listen => `<div class="row">${listen ? btn('listen', '🔊 ' + T.listen, 'ghost') : ''}${ses.done ? btn('next', T.next) : btn('commit', T.commit, '', canCommit() ? '' : 'disabled')}</div>`;
  function writeHtml() {
    if (ses.holes) return `${esc(ses.parts[0])}${hole(0)}${esc(ses.parts[1])}${hole(1)}${esc(ses.parts[2])}`;
    return `${esc(ses.text).replace(/ $/, '&nbsp;')}<span class="caret"></span>`;
  }
  const hole = i => `<span class="hole ${ses.at === i ? 'cur' : 'idle'}" data-act="hole" data-id="${i}">${esc(ses.holes[i]).replace(/ $/, '&nbsp;')}${ses.at === i ? '<span class="caret"></span>' : ses.holes[i] ? '' : '&nbsp;'}</span>`;
  const CARD_SAY = I => (I.you ? T.you : I.kind === 'mean' ? (ses.mode === 'first' ? T.firstMean : T.mean) : I.kind === 'there' ? (I.typed ? T.thereType : T.there) : T[I.kind]);

  const strike = (his, target) => { const l = L.litMask(target.toLowerCase(), his.toLowerCase()); return [...his].map((ch, i) => (l[i] ? esc(ch) : `<s>${esc(ch)}</s>`)).join(''); };
  const beamDiv = () => `<div class="beam" dir="ltr">${beam()}</div>`;

  const artName = a => `<div class="artname"><b class="en" dir="ltr">${esc(a.en)}</b><span>${a.he} · <span class="en" dir="ltr">${esc(a.by)}</span> · ${a.year}</span></div>`;
  // the days of the chart. It opens at 0, before the first day; days nobody wrote down are the dotted part
  function days() {
    const num = d => Math.round(Date.parse(d + 'T00:00:00Z') / 864e5), ds = Object.keys(S.hist).sort(), first = Object.keys(S.days).filter(d => played(S.days[d])).sort()[0];
    if (!ds.length || !first) return [];
    return [{ x: num(first) - 1, all: L.TOPICS.map(() => 0) }, ...ds.map((d, i) => ({ x: num(d), all: S.hist[d], label: `${+d.slice(8)}.${+d.slice(5, 7)}`, gap: !i && d !== first }))];
  }

  // the line of one topic. Days from before it had a score of its own are skipped, and the way over them is dotted
  const lineOf = (p, i) => p.map((x, j) => Object.assign({}, x, { v: x.all[i], gap: x.gap || (j > 0 && p[j - 1].all[i] == null) })).filter(x => x.v != null);

  const works = () => `<div class="gallery">${INK.ART.map((a, k) => { const n = Math.max(0, Math.min(L.PER, S.parts - k * L.PER)); return `<div class="work">${INK.painting(k, n)}${n >= L.PER ? artName(a) : n ? `<div class="gloss">${fill(T.parts, { n })}</div>` : ''}</div>`; }).join('')}</div>`;
  const topicScore = () => `<div class="closed">${INK.ring(L.score(S, ses.t))}<span><bdi>${C.topics[ses.t][0]}</bdi></span></div>`;
  const VIEWS = {
    story: () => `<div class="center"><h1>${C.title}</h1><div class="say big">${T.story}</div>${btn('story', T.storyBtn, 'go')}</div>`,
    home() {
      const D = day(), p = days(), k = Math.min(INK.ART.length - 1, Math.floor(S.parts / L.PER)), n = S.parts - k * L.PER;
      const topics = L.TOPICS.map((t, i) => { const shut = L.finished(D, t); return `<button class="topic ${shut ? 'shut' : ''}" data-act="go" data-id="${t}">${INK.ring(L.score(S, t))}<span class="name"><bdi>${C.topics[t][0]}</bdi><small>${C.topics[t][1]}</small></span>${INK.spark(lineOf(p, i))}<span class="mark">${shut ? `<i class="ok">✓</i>${T.closed}` : ''}</span></button>`; }).join('');
      return `<div class="top"><div class="where"><h1>${C.title}</h1></div><div class="topside">${net()}${mute()}</div></div>
        <div class="home"><div class="topics">${topics}</div>
        <div class="side"><button class="now" data-act="gallery" aria-label="${T.gallery}">${INK.painting(k, n)}<span>${T.under} · ${fill(T.parts, { n })}</span></button>
          ${p.length ? `<button class="days" data-act="chart" aria-label="${T.chart}"><span>${T.total}</span>${INK.chart(p.map(x => Object.assign({ v: L.mean(x.all) }, x)), T.total)}</button>` : ''}</div></div>
        <div class="rest">${T.home[S.sittings % T.home.length]}</div>
        <div class="row">${btn('gallery', T.gallery, 'ghost')}${S.cabin ? btn('cabin', T.cabin, 'ghost') : ''}<span class="secret" aria-hidden="true">墨</span></div>`;
    },
    card() {
      const I = ses.I, D = ses.done;
      const line = say(ses.say || (ses.mode === 'retry' ? `${T.retry} ${ses.input && ses.input.blanks ? T.retryPart + ' ' : ''}${['word', 'shape'].includes(I.kind) ? T.howMany : CARD_SAY(I)}` : CARD_SAY(I)));
      let mid = '';
      if (I.kind === 'mean') mid = `<div class="bigword">${esc(I.ans)}</div>${minisHtml(I.opts, I.k, I.ans, I.opts.length === 2 ? 'two' : '')}`;
      else if (I.kind === 'noun') mid = `<div class="bigword">${esc(I.ans)}</div>${room(I.room, I.placement, D ? 'mid' : 'mid tap')}`;
      else if (I.kind === 'gap') mid = `${I.you ? '<div class="pic big">👀</div>' : room(I.room, I.placement, 'mid')}${lineHtml(I.t, D ? esc(I.ans) : ses.sel ? esc(ses.sel) : '', D ? 'yes' : 'cur')}${picksHtml(I.opts, I.ans)}`;
      else if (I.kind === 'type') mid = `${room(I.room, I.placement, D ? 'mid' : 'small kbd')}${D ? lineHtml(I.t, esc(I.ans), 'yes') + (ses.ok ? '' : beamDiv()) : lineType(I.t)}`;
      else if (I.kind === 'there') mid = `${D || I.sonarFirst ? sonarHtml(I, true) : I.typed ? '' : sonarHtml(I, false)}${I.typed ? (D ? lineHtml(I.t, esc(I.ans), 'yes') + (ses.ok ? '' : beamDiv()) : lineType(I.t)) : lineHtml(I.t, D ? esc(I.ans) : ses.sel ? esc(ses.sel) : '', D ? 'yes' : 'cur') + picksHtml(I.opts, I.ans)}${D ? `<div class="gloss">${esc(I.he)}</div>` : ''}`;
      else if (I.kind === 'art') mid = `${I.e ? `<div class="pic">${picOf(I.e, '')}</div>` : ''}${lineHtml(I.t, D ? esc(I.ans) : ses.sel ? esc(ses.sel) : '', D ? 'yes' : 'cur')}<div class="gloss">${esc(I.he)}</div>${picksHtml(I.opts, I.ans)}`;
      else mid = `<div class="pic">${picOf(I.e, '')}</div><div class="oneword">${esc(I.en)}</div><div class="gloss">${esc(I.he)}</div><div class="beam" id="beam" dir="ltr">${beam()}</div>`;
      const his = ses.input && D && !ses.ok ? `<div class="his" dir="ltr">${ses.input.extra ? strike(ses.input.his, I.ans) : esc(ses.input.his)}</div>` : '';
      return `${top()}<div class="scene">${line}${mid}${his}${foot(I.tapSay || D)}</div>${ses.input && !D ? keyboard(I.kind === 'there') : ''}`;
    },
    teach() {
      let mid = '', head = T.see;
      const p = ses.name;
      if (ses.kind === 'noun') { head = `<span class="bigword">${esc(p)}</span>`; mid = `<div class="tip">${esc((R.refs[p] || R.things[p]).he)}</div>${room(ses.I.room, ses.I.placement, 'mid')}`; }
      else if (L.isPrep(ses.cid)) {
        if (ses.stage === 'see') { head = ses.short ? '' : T.seePair; const two = ses.short ? [p] : [p, ses.other]; mid = `${minisHtml(two, ses.k, null, ses.short ? 'one' : 'two', true)}${two.map(x => `<div class="tip">${en(x)} · ${esc(C.prepHe[x])}. ${esc(C.prepTip[x]).replace(/(on the wall|and)/, m => en(m))}</div>`).join('')}`; }
        else { head = T.spot; mid = `<div class="minis one"><div class="mini">${R.mini(ses.spot.ans, ses.spot.k)}</div></div>${picksHtml(ses.spot.opts, ses.spot.ans)}`; }
      } else if (ses.kind === 'there') {
        if (ses.stage === 'see') mid = `<div class="see">${ses.three.map(x => `<div class="r t"><span class="e">${x.e ? picOf(x.e) : ''}</span><span>${clue(x)}</span></div>`).join('')}</div><div class="tip">${enIn(C.thereTip[p])}</div>`;
        else { head = T.spot; mid = `${lineHtml(ses.spot.x.t.replace('___', 'There ___'), ses.done ? ses.spot.ans : ses.sel || '', ses.done ? 'yes' : 'cur')}${picksHtml(ses.spot.opts, ses.spot.ans)}`; }
      } else if (ses.kind === 'art') {
        if (ses.stage === 'see') mid = `<div class="see">${ses.three.map(x => `<div class="r t"><span class="e">${x.e ? picOf(x.e) : ''}</span><span><mark>${x.ans}</mark> ${esc(x.t.replace('___ ', ''))}</span></div>`).join('')}</div><div class="tip">${enIn(C.artTip[p])}</div>`;
        else { head = T.spot; mid = `${lineHtml(ses.spot.x.t, ses.done ? ses.spot.ans : ses.sel || '', ses.done ? 'yes' : 'cur')}<div class="gloss">${esc(ses.spot.x.he)}</div>${picksHtml(ses.spot.opts, ses.spot.ans)}`; }
      } else if (ses.stage === 'see') { if (ses.three.length === 1) head = ''; mid = `<div class="see">${ses.three.map(w => `<div class="r"><span class="e">${w.e ? picOf(w.e) : ''}</span><span>${esc(w.en)}</span><span class="ar">→</span><span>${litPl(w)}</span></div>`).join('')}</div><div class="tip">${enIn(C.shapeTip[ses.shape])}</div>`; }
      else { head = T.spot; mid = `<div class="pic">${picOf(ses.spot.x.e, '')}</div><div class="oneword">${esc(ses.spot.x.en)}</div>${picksHtml(ses.spot.opts, ses.spot.ans)}`; }
      if (ses.stage === 'spot' && ses.done) head = ses.sel === ses.spot.ans ? T.spotRight : T.missPick;
      const f = ses.stage === 'see' ? `<div class="row">${ses.kind === 'noun' || L.isPrep(ses.cid) ? btn('listen', '🔊 ' + T.listen, 'ghost') : ''}${btn('teach', T.got)}</div>` : ses.done ? `<div class="row">${btn('teach', T.next)}</div>` : foot(false);
      return `${top()}<div class="scene"><div class="say">${head}</div>${mid}${f}</div>`;
    },
    hide() { const G = day().log; return `${top()}<div class="scene">${say(`${T.hideTitle}<br>${T.hideHow}`)}${room(G.room, G.placement, 'big drag')}<div class="row"><div class="float">${[0, 1].map(i => `<i class="${i < G.hid.length ? 'on' : ''}"></i>`).join('')}</div>${btn('hid', T.hideDone, '', G.hid.length < 2 ? 'disabled' : '')}</div></div>`; },
    cabin() {
      const B = mine(), rest = unplaced(), held = ses.held, inRoom = held && B.placement.some(p => p.thing === held);
      return `${top()}<div class="scene cabin"><div class="say">${ses.say || (held ? T.cabinPut : B.placement.length ? T.cabinTitle : T.cabinHow)}</div>${room(B.room, B.placement, 'big drag', { tint: B.tint })}
        ${ses.line ? `<div class="line" dir="ltr">${esc(ses.line).replace(` ${ses.f.prep} `, ` <mark>${ses.f.prep}</mark> `)}</div>` : ''}
        <div class="tray">${rest.map(id => `<div class="t ${id === held ? 'held' : ''}" data-tray="${id}">${R.find(id)}${hides(id) ? '' : `<span class="en" dir="ltr">${esc(R.finds[id].word)}</span>`}</div>`).join('')}${S.nextFind ? `<div class="t dark">${R.find(S.nextFind, { dark: true })}</div>` : ''}</div>
        <div class="row">${R.tints.map(t => `<button class="tint ${t.id === B.tint ? 'on' : ''} ${t.id}" data-act="tint" data-id="${t.id}" aria-label="${T.tint}: ${esc(t.he)}"></button>`).join('')}${btn('chest', T.toChest, 'ghost', inRoom ? '' : 'disabled')}${btn('room', T.freeOther, 'ghost')}${btn('leave', ses.go ? T.cabinDone : T.back)}</div></div>`;
    },
    moved() {
      const B = mine(), D = ses.done;
      return `${top()}<div class="scene">${say(ses.say || T.moved)}${room(B.room, B.placement, 'mid', { tint: B.tint })}${lineHtml(ses.t, D ? esc(ses.ans) : ses.sel ? esc(ses.sel) : '', D ? 'yes' : 'cur')}${picksHtml(L.PREPS, ses.ans)}<div class="row">${D ? btn('putback', T.putBack, 'ghost') + btn('keep', T.keep) : btn('commit', T.commit, '', canCommit() ? '' : 'disabled')}</div></div>`;
    },
    log() {
      const G = book(), D = ses.done, typing = !ses.tiles && !D, r = ses.r;
      const ask = ses.rung === 4 && ses.i ? T.rung4b : T['rung' + ses.rung];
      let mid;
      if (D) mid = r.v === 'wrong' ? `<div class="line his2" dir="ltr">${esc(ses.his)}</div><div class="line" dir="ltr">${diff(ses.his, r.fix)}</div>` : r.v === 'unsure' ? `<div class="line his2" dir="ltr">${esc(ses.his)}</div><div class="line" dir="ltr">${esc(ses.model)}</div>` : `<div class="line" dir="ltr">${esc(ses.his)}</div>`;
      else if (ses.tiles) mid = `<div class="line build" dir="ltr">${ses.placed.map(id => `<button class="tile on" data-act="untile" data-id="${id}">${esc(ses.tiles.find(t => t.id === id).x)}</button>`).join('')}</div><div class="tiles">${ses.tiles.map(t => `<button class="tile" data-act="tile" data-id="${t.id}" ${ses.placed.includes(t.id) ? 'disabled' : ''}>${esc(t.x)}</button>`).join('')}</div>`;
      else mid = `<div class="line ${ses.holes ? '' : 'write'}" id="write" dir="ltr">${writeHtml()}</div>${ses.rung === 4 ? `<div class="gloss">${enIn(T.secondLook)}</div>` : ''}`;
      const html = `${top()}<div class="scene">${say(ses.say || `${ses.mine ? T.mineTitle : T.logTitle} ${ask}`)}${room(G.room, G.placement, typing ? 'small kbd' : 'mid', { labels: ses.rung === 4 || (ses.mine && ses.rung === 3), tint: G.tint })}${mid}<div class="row"><span class="gloss">${fill(T.logOf, { n: ses.i + 1, of: ses.mine ? G.hid.length : 2 })}</span>${ses.mine && (D ? G.res.length >= 2 && G.res.length < G.hid.length : ses.i >= 2) ? btn('stop', T.mineStop, 'ghost') : ''}${D ? btn('next', T.next) : btn('commit', T.commit, '', canCommit() ? '' : 'disabled')}</div></div>${typing ? keyboard(!ses.holes, !ses.holes) : ''}`;
      return html;
    },
    piece() {
      const k = Math.min(INK.ART.length - 1, Math.floor((S.parts - ses.got) / L.PER)), n = S.parts - k * L.PER, a = INK.ART[k], whole = n >= L.PER;
      return `<div class="center piece"><div class="say big">${whole ? T.whole : T.piece[S.parts % T.piece.length]}</div>${INK.painting(k, n, ses.got)}${whole ? artName(a) : ''}${topicScore()}${btn('more', T.next)}</div>`;
    },
    branch: () => `<div class="center piece"><div class="say big">${ses.words.length ? T.branch[ses.line] : ''}</div>${INK.branch(ses.words)}${topicScore()}${btn('more', T.next)}</div>`,
    // the round in numbers, bare: nothing is said about them, up or down
    round() {
      const t = day().tally, now = L.scores(S), box = (n, label) => `<div class="stat"><b dir="ltr">${n}</b><span>${label}</span></div>`;
      return `<div class="center wide round"><h1>${T.roundTitle}</h1>${t ? `<div class="stats">${box(`${t.ok} / ${t.n}`, T.roundRight)}${[[t.fresh, T.roundFresh], [t.bloom, T.roundBloom], [t.parts, T.roundParts]].filter(x => x[0]).map(x => box(...x)).join('')}</div>` : ''}
        <div class="turns">${L.TOPICS.map((k, i) => `<div>${INK.ring(now[i])}<b><bdi>${C.topics[k][0]}</bdi></b>${t ? `<span dir="ltr">${t.from[i]} → ${now[i]}</span>` : ''}</div>`).join('')}</div>
        <div class="row">${btn('again', T.roundNext, 'go')}${btn('home', T.toHome, 'ghost')}</div></div>`;
    },
    gallery: () => `<div class="top"><div class="where">${homeBtn()}<b>${T.gallery}</b></div></div>${works()}`,
    finale: () => `<div class="say big">${T.finale}</div>${works()}<div class="row">${btn('more', T.next)}</div>`,
    chart() {
      const p = days(), rows = p.filter(x => x.label).reverse();
      return `<div class="top"><div class="where">${homeBtn()}<b>${T.chart}</b></div></div><div class="center wide chartpage">${INK.chart(p.map(x => Object.assign({ v: L.mean(x.all) }, x)), T.total)}
        <div class="lines">${L.TOPICS.map((t, i) => `<div><b>${C.topics[t][0]}</b>${INK.spark(lineOf(p, i))}<span class="num">${L.score(S, t)}</span></div>`).join('')}</div>
        <table><tr><th>${T.day}</th>${L.TOPICS.map(t => `<th>${C.topics[t][0]}</th>`).join('')}<th>${T.total}</th></tr>${rows.map(x => `<tr><td>${x.label}</td>${L.TOPICS.map((t, i) => `<td>${x.all[i] == null ? '' : x.all[i]}</td>`).join('')}<td><b>${L.mean(x.all)}</b></td></tr>`).join('')}</table></div>`;
    },
    found: () => { const f = R.finds[ses.id]; return `<div class="center found"><div class="say big">${T.found[FINDS.indexOf(f.id) % T.found.length]}</div><div class="findpic">${R.find(f.id)}</div><div class="bigword">${esc(f.word)}</div><div class="gloss">${esc(f.he)}</div>${btn('stow', T.stow)}</div>`; },
    free: () => `${top()}<div class="scene"><div class="say">${T.freeTitle}</div>${room(ses.B.room, ses.B.placement, 'big drag')}${ses.line ? `<div class="line" dir="ltr">${esc(ses.line).replace(` ${ses.f.prep} `, ` <mark>${ses.f.prep}</mark> `)}</div>` : '<div class="line" dir="ltr" style="visibility:hidden">.</div>'}<div class="row">${btn('other', T.freeOther, 'ghost')}${btn('home', T.back, 'ghost')}</div></div>`,
    parent() {
      const D = day(), have = L.ALL.filter(c => S.cards[c]), lab = c => `${en(L.nameOf(c))} (${{ mean: 'תמונה', gap: 'השלמה', type: 'כתיבה', noun: 'חפץ', word: 'רבים', shape: 'כלל רבים', there: 'There', art: 'a / an / some' }[L.kindOf(c)]})`;
      const rows = [['מילות יחס', L.isPrep], ['חפצי החדר', c => L.kindOf(c) === 'noun'], ['רבים', c => L.stackOf(c) === 'shoal'], ['There is / are', c => L.kindOf(c) === 'there'], ['a / an / some', c => L.kindOf(c) === 'art']].map(([n, f]) => { const a = L.ALL.filter(f), h = a.filter(c => S.cards[c]), k = h.filter(c => S.first[c]).length; return `<tr><td>${n}</td><td>${a.filter(c => S.cards[c] && S.cards[c].box >= L.READY).length} / ${a.length}</td><td>${h.length}</td><td>${k}</td></tr>`; }).join('');
      const slips = have.filter(c => S.cards[c].miss).sort((a, b) => S.cards[b].miss - S.cards[a].miss).slice(0, 12);
      return `<div class="parent"><h2>מצב</h2><p>סיבובים: ${S.sittings}. בסיבוב הבא מגיעים לחזרה: ${have.filter(c => L.isDue(S.cards[c], (D.sitting && !D.done ? D.sitting : S.sittings + 1), today())).length}. דקות בכל יום: ${Object.keys(S.days).filter(d => played(S.days[d])).sort().map(d => (((S.days[d].before || 0) + S.days[d].sec) / 60).toFixed(1)).join(' · ') || '-'}</p>
        <table><tr><th></th><th>מוכנות (פריחה ומעלה)</th><th>נפתחו</th><th>נכונות במבט ראשון</th></tr>${rows}</table>
        <h2>חומקות שוב ושוב</h2><p>${slips.map(c => `${lab(c)} ×${S.cards[c].miss}${S.cards[c].miss >= L.LEECH ? ' ⚑' : ''}`).join(' · ') || 'אין'}</p><p>⚑ = ארבע החטאות או יותר. שווה להמציא לה יחד סימן לזיכרון.</p>
        <h2>משפטים שהמשחק לא יודע לשפוט</h2><p>${S.look.slice(-12).map(x => en(x.t)).join('<br>') || 'אין'}</p>
        <h2>משפטים אחרונים (שלב ${S.rung} מתוך 4)</h2><p>${S.journal.slice(-8).map(x => `${x.v === 'right' ? '✓' : x.v === 'wrong' ? '✗' : '?'} ${en(x.t)}`).join('<br>') || 'אין'}</p>
        <h2>העתקת התוצאות</h2><p>להדביק ל-Claude, כדי להריץ את המודל על המספרים שלו.</p><textarea id="dump" readonly>${esc(JSON.stringify(S))}</textarea><div class="row">${btn('copy', ses.copied ? 'הועתק' : 'העתקה', 'ghost')}${btn('home', T.back)}</div></div>`;
    },
  };
  const enIn = s => esc(s).replace(/[A-Za-z][A-Za-z ,]*[A-Za-z]|\b[A-Za-z]\b/g, m => en(m));
  function diff(his, fix) {                       // the words that changed, lit
    const a = his.split(' '), b = fix.split(' '), dp = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
    for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    let i = 0, j = 0; const out = [];
    while (j < b.length) { if (i < a.length && a[i] === b[j]) { out.push(esc(b[j])); i++; j++; } else if (i < a.length && dp[i + 1][j] >= dp[i][j + 1]) i++; else out.push(`<mark>${esc(b[j++])}</mark>`); }
    return out.join(' ');
  }

  let lastKey = '';
  function render() {
    const k = [ses.view, ses.cid, ses.stage, ses.done, ses.i, ses.n, ses.open].join(); if (k !== lastKey) { lastKey = k; shownAt = Date.now(); clearTimeout(Audio.timer);   // a voice still waiting belongs to the last screen
      document.querySelectorAll('.fx').forEach(x => x.remove()); }   // no effect outlives its screen
    shift = false;
    document.body.dataset.view = ses.view; $app.className = 'app v-' + ses.view; $app.innerHTML = VIEWS[ses.view]();
    if (ses.view === 'card' && ses.I.asked) { const g = find(ses.I.asked); if (g) g.classList.add('asked'); }
    if (ses.view === 'log' && ses.rung < 4) { const g = $app.querySelector(`[data-thing="${book().hid[ses.i]}"]`); if (g) g.classList.add('asked'); }
    if (ses.view === 'card' && ses.I.kind === 'noun') { if (ses.sel && !ses.done) mark(ses.sel); if (ses.done) mark(ses.I.ans); }
    if (ses.view === 'teach' && ses.kind === 'noun') mark(ses.name);
    if (ses.view === 'moved') { const g = find(ses.asked); if (g) g.classList.add('asked'); }
    if (ses.view === 'cabin' && ses.held) { mark(ses.held); holdDots(); }
    { const B = board(), svg = B && ses.view !== 'cabin' && $app.querySelector('.room.drag svg'); if (svg) { const things = B.placement.map(p => p.thing).filter(t => ses.view === 'free' || B.hid.length < 2 || B.hid.includes(t)), spots = new Set(things.flatMap(t => freeSlots(B, t))), o = document.createElementNS('http://www.w3.org/2000/svg', 'g'); o.setAttribute('class', 'rest'); o.setAttribute('pointer-events', 'none'); o.innerHTML = [...spots].map(s => `<circle cx="${s.x}" cy="${s.y - 22}" r="11" fill="rgba(255,217,138,.12)" stroke="#b23a2b" stroke-opacity=".9" stroke-width="2.5" stroke-dasharray="5 5"/>`).join(''); svg.appendChild(o); } }
  }
  function holdDots() {                           // where the thing he holds can go
    const svg = $app.querySelector('.room.drag svg'), o = document.createElementNS('http://www.w3.org/2000/svg', 'g'); svg.querySelectorAll('.rest').forEach(x => x.remove()); o.setAttribute('class', 'rest');
    o.innerHTML = freeSlots(mine(), ses.held).map(s => `<g data-act="put" data-id="${s.id}" style="cursor:pointer"><circle cx="${s.x}" cy="${s.y - 22}" r="36" fill="#fff" fill-opacity="0"/><circle cx="${s.x}" cy="${s.y - 22}" r="17" fill="rgba(255,217,138,.3)" stroke="#b23a2b" stroke-width="3" stroke-dasharray="6 5"/></g>`).join(''); svg.appendChild(o);
  }
  const find = id => $app.querySelector(`.room [data-thing="${id}"], .room [data-ref="${id}"]`);
  function mark(id) { $app.querySelectorAll('.room .picked').forEach(g => g.classList.remove('picked')); const g = find(id); if (g) g.classList.add('picked'); }

  // ---------- actions ----------
  let shownAt = 0;                               // a double tap must not run past the answer that has just appeared
  const tooSoon = act => ['next', 'teach', 'home', 'story', 'hid', 'stow', 'leave', 'keep', 'putback', 'stop', 'more', 'again'].includes(act) && Date.now() - shownAt < 450;
  const ACT = {
    none() {},
    story() { S.started = true; save(); ses = { view: 'home' }; render(); },
    go(t) { if (stale()) return; start(t); }, next: () => step(), teach: teachNext,
    more: () => piece(), again() { roll(); start(L.suggest(day())); },
    home() { tick(); extra = null; save(); roll(); save(); ses = { view: 'home' }; render(); },
    gallery() { ses = { view: 'gallery' }; render(); }, chart() { ses = { view: 'chart' }; render(); },
    pick(id) { if (ses.done) return; ses.sel = id; render(); },
    commit() {
      if (ses.view === 'card') return commitCard();
      if (ses.view === 'log') return commitLog();
      if (ses.view === 'moved') return commitMoved();
      if (ses.view === 'teach' && ses.sel != null) { ses.done = true; render(); }
    },
    listen() { Audio.speak(ses.view === 'teach' ? ses.name : ses.I.say); },
    hid() { if (stale()) return; const G = day().log; if (G.hid.length < 2) return; G.stage = 'write'; save(); startSentence(); },
    tile(id) { ses.placed.push(Number(id)); ses.say = null; render(); }, untile(id) { ses.placed = ses.placed.filter(x => x !== Number(id)); render(); },
    hole(id) { if (ses.done) return; ses.at = Number(id); paint(); },
    stow() { S.show.shift(); save(); step(); },
    cabin() { openCabin(); }, put(id) { putFind(ses.held, id); }, tint(id) { S.cabin.tint = id; save(); render(); },
    room() { const k = Object.keys(R.rooms); S.cabin.room = k[(k.indexOf(S.cabin.room) + 1) % k.length]; ses.held = ses.line = ses.say = null; save(); render(); },
    chest() { const B = mine(); settled(ses.held); B.placement.splice(B.placement.findIndex(p => p.thing === ses.held), 1); ses.held = ses.line = null; save(); render(); },
    leave() { if (!ses.go) return ACT.home(); if (stale()) return; if (ses.go === 'visit') day().visit = true; step(); },
    keep() { if (stale()) return; day().moved.done = true; step(); },
    putback() { if (stale()) return; const m = day().moved, p = mine().placement.find(x => x.thing === m.thing); if (p) p.slot = m.from; m.done = true; step(); },
    stop() { if (stale()) return; day().mine.over = true; step(); },
    mute() { S.mute = SOUND.mute = !S.mute; save(); document.querySelectorAll('.mute').forEach(b => { b.textContent = S.mute ? '🔇' : '🔔'; b.setAttribute('aria-pressed', String(!S.mute)); }); if (!S.mute) SOUND.play('light', { n: 5 }); },
    free() { ses = { view: 'free', B: newBoard('cabin') }; render(); },
    other() { const k = Object.keys(R.rooms); ses = { view: 'free', B: newBoard(k[(k.indexOf(ses.B.room) + 1) % k.length]) }; render(); },
    copy() { const t = document.getElementById('dump'); t.select(); const ok = () => { ses.copied = true; render(); }; if (navigator.clipboard) navigator.clipboard.writeText(t.value).then(ok, () => { document.execCommand('copy'); ok(); }); else { document.execCommand('copy'); ok(); } },
  };
  ['pointerdown', 'touchend', 'click'].forEach(t => document.addEventListener(t, () => SOUND.unlock(), true));   // the iPad allows sound only from a touch
  document.addEventListener('click', e => {
    const k = e.target.closest('[data-key]'); if (k) return press(k.dataset.key);
    if (ses.view === 'card' && ses.I.kind === 'noun' && !ses.done) { const g = e.target.closest('.room.tap [data-thing], .room.tap [data-ref]'); if (g) { ses.sel = g.dataset.thing ? nounOf(g.dataset.thing) : g.dataset.ref; ses.selId = g.dataset.thing || g.dataset.ref; mark(ses.selId); return paint(); } }
    const b = e.target.closest('[data-act]'); if (b && !b.disabled && ACT[b.dataset.act] && !tooSoon(b.dataset.act)) ACT[b.dataset.act](b.dataset.id);
  });
  // the parent's screen: a long hold on the anchor at the foot of the home screen
  let hold = 0;
  const letGo = () => clearTimeout(hold);
  document.addEventListener('pointerdown', e => {
    letGo();
    if (e.target.closest('.secret')) hold = setTimeout(() => { if (ses.view === 'home') { ses = { view: 'parent' }; render(); } }, 2000);
  });
  document.addEventListener('pointerup', letGo); document.addEventListener('pointercancel', letGo);
  document.addEventListener('contextmenu', e => { if (e.target.closest('.secret')) e.preventDefault(); });
  document.addEventListener('keydown', e => {
    if (e.target.tagName === 'TEXTAREA' || e.metaKey || e.ctrlKey || (e.repeat && e.key === 'Enter')) return;
    if (/^[a-zA-Z .]$/.test(e.key)) { shift = /[A-Z]/.test(e.key); press(e.key.toLowerCase()); e.preventDefault(); }
    else if (e.key === 'Backspace') press('del');
    else if (e.key === 'Enter') { const b = document.querySelector('.shoal') || document.querySelector('[data-act="commit"]:not([disabled]), [data-act="next"], [data-act="teach"], [data-act="stow"], [data-act="leave"], [data-act="keep"]'); if (b) b.click(); e.preventDefault(); }
  });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { lastTick = Date.now(); if (!stale() && ses.view === 'home') render(); } else { tick(); save(); } });

  document.getElementById('land').innerHTML = INK.landscape();
  render();
  // for test.html and for checking by hand
  window.__game = { get S() { return S; }, set S(v) { S = v; }, get ses() { return ses; }, L, R, K, C, ACT, SOUND, FX, FINDS, save, render, step, start, day, press, Audio, startCard, startTeach, today, makeItem, ctxOf, KEY,
    reload() { S = load(); SOUND.mute = S.mute; extra = null; ses = opening(); L.nextFind(S, FINDS, Math.random, hides); render(); },
    // the next day: every date in the save moves back
    nextDay(n = 1) { localStorage.setItem(KEY, JSON.stringify(S).replace(/\d{4}-\d{2}-\d{2}/g, d => addDays(d, -n))); this.reload(); } };
})();
