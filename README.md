# Ink: the January test game

A small game for one child, to prepare for an English test on 3 Jan 2027: prepositions of place first, then plurals,
There is / There are, and sentences about a picture. Static, no build step. `prd.md` is the design, `CLAUDE.md` the
rules for working on it.

| File | What |
|---|---|
| `index.html`, `styles.css`, `manifest.webmanifest`, `icons/` | The shell and the look |
| `app.js` | The screens and the save |
| `logic.js` | The rules: boxes, what comes next, marking, the sentence checker |
| `rooms.js` | The pictures: rooms, things, finds |
| `ink.js` | The landscape, the score rings, the chart, the paintings under their ink |
| `art/` | Eight public-domain paintings, with their sources |
| `sound.js`, `fx.js` | The sounds, made in code, and the movement of a right answer |
| `stock.js` | English words and sentences |
| `content.js` | Every Hebrew line |
| `test.html` | Sample saves, for local addresses only |
| `tests/` | `node --test tests/*.test.js` |
| `print/` | Two printable papers for the parent. Not part of the game |
| `HANDOVER.md` | Where things stand, and how to change the game while it is in use |

## Publish (the owner, by hand)

GitHub Pages from `main`, root. On a free account Pages needs a public repo; the game files can also go to a separate
public repo (everything above except `tests/`). On the iPad: open the address in Safari, Share, Add to Home Screen.
Progress lives in that icon only, so always play from it.
