# Handover, 30 Dec 2026

For whoever picks this up next. The design is in `prd.md` and the working rules in `CLAUDE.md`; this file holds only
what those do not. **This repo is public: nothing from the child's results, answers or saves goes in it.**

## Where it stands

- Live at https://yaircahen.github.io/english-practice-jan27/, from `main`, root. **A push to `main` is a release**, so
  it waits for the owner's go-ahead.
- First sitting 25 Dec, print papers 1 and 2 Jan, test 3 Jan.
- Checked on the live site on 24 Dec: every file matches the repo, and one scripted sitting ran without errors.
- Released on 28 Dec, version 1.0.3, after the owner shared the class pages: *mouse, child, sheep, deer* sooner; place
  questions with *There is/are*, about the furniture, and between two loose things; four *a / an / some* cards; the hint
  for *some*; *scarf*. The live files were checked against `main`; the new screens only in a desktop browser.
- Released on 28 Dec, version 1.2.0, at the owner's word: 1.1 (sounds, movement, the net and its finds, a sitting of up to 45 minutes) and 1.2 (his cabin,
  the octopus's night move, up to six more sentences). The guess of 28 minutes of cards is untried on him.
  To go back, revert the release merge on `main`: the older version keeps his cards and ignores the new fields.
- Released on 28 Dec, 1.2.1: *many* is right for two things too, one instead of many is explained as a matter of number, and each lamp has its own note.
- Released on 29 Dec, 1.2.2, at the owner's word: right sentences about his cabin count towards the next rung of the
  log (four right in a day, or both of the log). A day already in the save counts too, from the first open.
- Released on 30 Dec, version 2.0.0, at the owner's word, after his comments: the ink look, five topics, scores and chart, paintings.
  The save key and card ids are the same. On the first open an old save gets `parts` (one for each day closed) and its first chart
  point, and today's topics are open again. To go back, revert the merge: the older version ignores the new fields.
- Released on 30 Dec, version 2.0.1, at the owner's word, after an outside review of 2.0.0: no octopus or ship in the questions, a stronger
  landscape with the house in it, and an owed lesson opens under its own topic's name. Cards, rules and save are untouched. Left for after
  the test: the right answer turns red even when he chose another; some movement stays with "reduce motion" on.
- Released on 30 Dec, version 2.1.0, at the owner's word: no time limit on a sitting. The stop for cards, the
  minutes kept for the place words and the stop for sentences about his room are gone. Five and ten right in a row bring wind and blossom;
  the count is `row` in the day, and older versions ignore it. Rounds instead of days: `S.days[date]` is the round he is in, `round` and `before` say
  what came before it that day. `S.goal` is where the paintings start from, set on the first open. Eight paintings, a summary after each round.
  A round begun before the update ends without its counts, only the scores.
- Released on 30 Dec, version 2.2.0, at the owner's word: *a / an / some* is the sixth topic, eight questions a round, with more nouns. The card ids are the
  same. On the first open the scores of the last day written down are worked out again with six; earlier days keep five (`S.hist` goes by the
  order of `L.TOPICS`, so a new topic is added at the end). Because the four cards left *There is / There are*, that score can move once.
- Released on 30 Dec, version 2.2.1, at the owner's word: no topic on the home page is marked as the one to begin with.
- Released on 30 Dec, version 2.2.2, at the owner's word. *Irregular plurals* opened in the first two rounds asked mouse five times; now a topic with fewer than
  five cards out brings its next ones forward, and practice leaves what was already asked in the round for last. Cards, ids and save are the same.
- Released on 31 Dec, version 2.4.2, at the owner's word: the summary of a round comes back after a reload on the same day, until he taps "next round" or home.
  Nothing new in the save, so to go back, revert to 2.4.1. The live files were checked against `main`.
- Released on 30 Dec, version 2.4.1, at the owner's word, with 2.2.3, 2.3.0 and 2.4.0, which were never live on their own: fixes from an outside review of 2.4.0. "Next round" opens Plurals before the irregular ones; never two irregular in a row
  (`odd` in the day); the summary counts every answer; four lines for the branch; all eight paintings together after the last part (`finale` in the save, shown once);
  *a / an / some* leaves out plurals of words he has not met. Older versions ignore the new fields.
- Version 2.4.0, released with 2.4.1, at the owner's word: *Plurals* mixes in irregular ones he has already met (`among` in the day; older versions ignore it).
  Card ids and scores are the same. It holds 2.3.0 and 2.2.3 too.
- Version 2.3.0, released with 2.4.1, at the owner's word: a topic with no new part to uncover ends with a branch where the words he got right open
  (`won` in the day, which older versions ignore), instead of a painting that did not change. The first topic ever closed brings the first part. It holds 2.2.3 too.
- Version 2.2.3, released with 2.4.1: fixes from an outside review of 2.1.0. A card asked after a night stays in its box when right; a ready card
  that slips and recovers on the same day is asked after a night too (`slip` in the card, which older versions ignore); "next" on a painting that was
  left open past four in the morning goes home, and the parts still due come out with the next topic.
- Released on 31 Dec, version 2.5.0, at the owner's word: ten more paintings, eighteen in all. The live files were checked against `main`. On the first open `S.goal` starts again from the parts he has
  (`of` in it is the number of paintings), so the new parts are spread over the way left, and `finale` can be shown once more. Cards and ids are the same. To go back, revert to 2.4.2:
  it knows eight paintings, so with more than 40 parts out the home page shows a wrong count; the cards are not touched.
- To go back from 2.4.1, or from any version since 2.1.0: go back to 2.2.2, 2.2.1 or 2.2.0. The cards have the same ids and shape in every version (read in the code, not tried), but 2.0.x knows only six paintings and shows a wrong count
  once more than 30 parts are out, and anything before 2.2.0 keeps the chart by five topics.
- Not tested by us: a real iPad (voice, touch, keyboard, the home-screen icon). The owner checks it.

## Changing it while it is in use

- The parent's screen has no link: hold the small 墨 at the bottom of the home screen for two seconds.
- His progress is one `localStorage` save on the iPad's icon, with no reset button. "Copy results"
  on the parent's screen copies the whole save, so it is also the only backup; there is no button to put it back. **Do not change** the
  key `hey1-cargo-v1`, `version: 1`, the card ids, or the site's address: any of them loses it.
- Take a card or a word away only with a plan for saves that already hold it.
- Run the tests, bump every `?v=` in `index.html`, then release between sittings, not during one.
- `test.html` overwrites the save, so it works on local addresses only. Keep that.

## What comes next

1. After about three sittings the owner pastes "copy results" from the parent's screen into the chat.
2. Put the real rates by box into `P` in `tests/logic.test.js`, the first-look rate into the `play` calls, and the
   seconds per card into `SEC`. Keep the real numbers out of commits.
3. Compare with the prediction in `prd.md` §4.5.

Open since 28 Dec:

- Page 6 of the class pages was not seen; it may hold something the game lacks.

## Decided; not worth reopening without new evidence

- The class page asks for eight sentences about a picture. Since 1.2 the log's two and his cabin's six make eight.
- Three taps an answer (choose, commit, go on): the commit protects him from a stray tap.
- "Near" is never a miss where it is true; the closer word is shown beside it.
- *a / an / some* uses no noun that is right with two answers (fish, ice cream, onion); a test guards the known ones.
- Nothing is read as "behind the bed": in the picture it looked like "on".
- `model.py` is gone; the tests simulate with the game's real rules.
