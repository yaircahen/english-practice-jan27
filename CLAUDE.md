# January test game: project notes for Claude

A game for one child (Gilad) to prepare for an English test in early January 2027: plurals,
There is / There are, prepositions of place, and sentences about a picture. Static app: vanilla
JS, no build step, no backend. State is in `localStorage`. The UI copy is Hebrew.

`prd.md` is the source of truth. Its §10 holds the open questions.

## Rules that matter
- **Kid-facing copy never mentions his level or any weakness.** That covers app strings and
  scripts a parent reads aloud. Nothing about getting stuck, being slow, improving, or "soon
  you'll be able to". The words are the ones to conquer. Humour targets the words, never him.
- **Nothing rewards speed.** No timers. Never say anything to him about pace.
- **Visuals come from the domain** (`prd.md` §6): the deep sea of the dictation game in `english-practice-nov26/dictation/`. No cream cards and pill buttons.
- **Paper and the game are separate.** The game is screen only and never asks for a pen.
- **Progress comes only from recall after a gap.** Free practice never moves a card.
- **No publisher or teacher material in the repo** beyond single vocabulary words. Never quote
  the sentences of the teacher's example; describe the shape. No photos of it.
- **Deployment is manual and is the owner's.** Work on branches. Do not merge or publish on your
  own.

## Before design or study-plan work
The frameworks are `actionable-gamification-reference.md` (Octalysis) and
`leitner-system-reference.md` (Leitner). Read them; do not re-derive them.
