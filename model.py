"""Schedule model for the January test (prd.md section 5). Run: python3 model.py

It plays the screen sittings many times with the rules of prd.md section 4.
The accuracy and the seconds per card are guesses until he has played.
"""
import random

RUNS = 3000
GAP = {1: 1, 2: 1, 3: 2, 4: 3}               # sittings until a card is due again
P = {1: .70, 2: .80, 3: .88, 4: .92}         # chance of a right answer, by box
SEC = {"plural": 15, "there": 11, "prep": 8, "noun": 6}   # one review
TEACH = {"shape": 60, "odd": 20, "there": 30, "prep": 20, "noun": 8}
RETRY, WRITING, CAP = 12, 180, 14 * 60

# What is new at each sitting (section 4.6): (stack, cards, teaching seconds).
PLAN = {
    1: [("plural", 9, 2 * TEACH["shape"]), ("there", 4, 4 * TEACH["there"]),
        ("prep", 6, 3 * TEACH["prep"]), ("noun", 4, 4 * TEACH["noun"])],
    2: [("plural", 8, 3 * TEACH["shape"]), ("there", 2, 2 * TEACH["there"]),
        ("prep", 4, 2 * TEACH["prep"]), ("noun", 4, 4 * TEACH["noun"])],
    3: [("plural", 6, TEACH["shape"] + 3 * TEACH["odd"]),
        ("prep", 4, 2 * TEACH["prep"]), ("noun", 4, 4 * TEACH["noun"])],
    4: [("plural", 4, 4 * TEACH["odd"]), ("there", 2, 2 * TEACH["there"])],
    5: [("plural", 3, 3 * TEACH["odd"])],
}
TOTAL = {}
for items in PLAN.values():
    for stack, n, _ in items:
        TOTAL[stack] = TOTAL.get(stack, 0) + n


def play(sittings, shift):
    cards, minutes = [], []
    for day in range(1, sittings + 1):
        used = WRITING
        due = [c for c in cards if c["due"] <= day]
        random.shuffle(due)
        due.sort(key=lambda c: -c["box"])
        for stack, n, teach in PLAN.get(day, []):
            used += teach
            for _ in range(n):               # met once after teaching; moves no box
                cards.append(dict(stack=stack, box=1, due=day + 1))
                used += SEC[stack]
        for c in due:
            if used >= CAP:
                break
            used += SEC[c["stack"]]
            if random.random() < max(.05, min(.99, P[c["box"]] + shift)):
                c["box"] = min(4, c["box"] + 1)
            else:
                c["box"] = max(1, c["box"] - 1)
                used += RETRY
            c["due"] = day + GAP[c["box"]]
        minutes.append(used / 60)
    ready = {s: sum(c["stack"] == s and c["box"] >= 3 for c in cards) / TOTAL[s] for s in TOTAL}
    return ready, minutes


def report(sittings, shift=0.0):
    out = [play(sittings, shift) for _ in range(RUNS)]
    ready = {s: sum(o[0][s] for o in out) / RUNS for s in TOTAL}
    first = sum(o[1][0] for o in out) / RUNS
    rest = [m for o in out for m in o[1][1:]]
    print(f"{sittings} sittings, accuracy {shift:+.0%}: "
          + ", ".join(f"{s} {v:.0%}" for s, v in ready.items())
          + f" ready; first sitting {first:.1f} min, later {sum(rest)/len(rest):.1f}, longest {max(rest):.1f}")


random.seed(1)
print("cards:", TOTAL, "=", sum(TOTAL.values()))
for n in (6, 7, 8, 9, 11, 12):
    report(n)
for shift in (-.10, .10):
    report(8, shift)
