# January test game: project notes for Claude

A game for one child (Gilad) to prepare for an English test in early January 2027: plurals,
There is / There are, prepositions of place, and sentences about a picture. Static app: vanilla
JS, no build step, no backend. State is in `localStorage`. The UI copy is Hebrew.

`prd.md` is the source of truth. **The game is a fresh start:** no reference to any earlier game, hero or save.
**Mastering the seven prepositions comes first.**

## Rules that matter
- **Kid-facing copy never mentions his level or any weakness.** That covers app strings and
  scripts a parent reads aloud. Nothing about getting stuck, being slow, improving, or "soon
  you'll be able to". The words are the ones to conquer. Humour targets the words and the octopus, never him.
- **Nothing rewards speed.** No timers. Never say anything to him about pace.
- **The world is the sunken ship and the octopus who tidied it** (`prd.md` §3): dark water, lamp light. No cream cards
  and pill buttons.
- **The print copies are not part of the game.** They live in `print/`, for the parent. The game never mentions them,
  loads nothing from there, and never asks for a pen.
- **Progress comes only from recall after a gap.** Free practice never moves a card.
- **No publisher or teacher material in the repo** beyond single vocabulary words. Never quote
  the sentences of the teacher's example; describe the shape. No photos of it.
- **Deployment is manual and is the owner's.** Work on branches. Do not merge or publish on your
  own.

## Running and testing
- `python3 -m http.server 8765 --bind 127.0.0.1`, then `http://localhost:8765/`; sample saves at `/test.html`.
- `node --test tests/*.test.js` runs the rules, the stock and the rooms.
- After an edit, bump every `?v=` in `index.html`, or the iPad keeps the old file.
- `window.__game`: `S` (save), `ses` (screen now), `ACT`, `press(letter)`, `startCard(cid, mode)`, `startTeach(cid)`,
  `day()`, `nextDay()` (moves the save one day back). Card ids: `mean|gap|type:<prep>`, `noun|word:<word>`,
  `shape|there:<pattern>`, `art:<a|an|some|mass>`.
- `logic.js` has no screen code and `rooms.js` builds strings only; keep it so, the tests load them in Node.
- `R.finds` are rewards. They never go into `R.things` or a slot's `fits`, or they would turn up in the card questions.
- A miss makes no sound and takes nothing from the net.
- In `rooms.js` a slot's `prep` is the one best answer; `also` lists what else is true there. A true sentence missing
  from `also` could be marked wrong: be generous. The same goes for `fixed`, the facts about the furniture. `row` holds
  three loose things side by side, for questions only.

## Before design or study-plan work
The frameworks are `actionable-gamification-reference.md` (Octalysis) and
`leitner-system-reference.md` (Leitner). Read them; do not re-derive them.
