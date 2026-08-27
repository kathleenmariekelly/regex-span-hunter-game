# Design Memo — Regex Span Hunter

A short educational game that teaches how regular expressions actually match
against a string, built with Phaser 3.

## 1. Intake (who / what / why)

- **Concept:** Regular expressions — specifically, how a regex matches against
  a string.
- **Intended player:** An undergraduate CS major learning regex.
- **Motivating problem:** Regex is confusing to novices, and a lot of that
  confusion comes from a wrong mental model of *what a match even is*.

## 2. Learning Design

- **Capability-level objective:** After playing, the player can predict
  **whether, and where, a regex matches inside a string** — before running it.
  (This is a reading/tracing skill, not a writing skill; see "Scope decision"
  below.)
- **Targeted misconception:** *"A regex matches the whole string."* In reality
  a match is a **span** — a start and end position that is very often a
  *substring*, not the entire input.
- **What the player can do afterward that they couldn't before:** Correctly
  locate the matched span, and reason about how anchors (`^`, `$`) change
  whether and where a pattern matches.

### Scope decision (objective vs. outcome)

An early tension: the stated hope was "create regexes faster" (a *production*
skill), but the objective chosen was *prediction* (a *reading* skill). These
need different mechanics. We deliberately committed to **prediction-first**,
because that is where the whole-string misconception lives most vividly.
Faster authoring is treated as an *indirect* downstream benefit and a possible
v2, not a goal of this prototype.

## 3. Mechanic Design

- **Core mechanic:** The player is shown a regex and a string rendered as
  clickable character tiles. They click the **first** character of the match,
  then the **last** character, to select the span they believe matches — or
  they click **"No match."**
- **Why this is intrinsic (not decorative):** The player's action *is* the
  concept. A regex match is literally a span (start index, end index) inside
  the string; the player physically locates that span. Strip the regex theme
  away and the mechanic — "find the boundaries of a substring" — still teaches
  the underlying idea. This passes the mechanic–concept test for intrinsic
  integration and avoids the "trivia quiz with a skin" (extrinsic) trap.
- **No timer, by design:** Prediction/tracing is a reflection task. A countdown
  would punish exactly the careful reasoning we want to build, so there is no
  time pressure (avoids the speed-vs-reflection anti-pattern).

### The pedagogical payload lives in the puzzle set

The specific regex/string pairs do the teaching. They are hand-picked so that
matches are frequently **substrings buried inside longer words**, which is
where the whole-string misconception bites. The sharpest example is a
back-to-back pair on the *same string*:

- `/cat/` on `concatenate` → matches the `cat` in con**cat**enate (a substring)
- `/^cat$/` on `concatenate` → **no match** (anchors require the whole string)

Same input, opposite answer — the misconception gets confronted directly.

## 4. Prototype Scope

One scene, one mechanic. No title menu, no score, no art, no sound. The
prototype exists to answer a single question: *does highlighting the span
actually surface the whole-string misconception?* Based on playtesting, yes.

## 5. Self-Check

**Does the mechanic enact the concept, or is it decorative?**
It enacts it. Concrete example: clicking char 4 then char 6 on `concatenate`
*is* the act of identifying a match span (a start index and an end index)
inside the string — not answering a question about matching, but performing
the location of the match itself. Intrinsic integration.

**What misconception does it address, and how would you know if a player still
held it?**
Targets "regex matches the whole string." A player who still held it would,
on `/cat/` over `concatenate`, try to select the *entire word* instead of the
middle three characters; and on `/^cat$/` they'd expect a match rather than
correctly choosing "No match." Repeated whole-word selections are an
observable signal that the misconception persists.

**What's still missing / unresolved?**
Two gaps were identified at this step and then built (see Design Decisions).
The remaining open item is that the game trains *prediction*, not *authoring* —
closing the loop to "write your own regex" is future work.

## 6. Design Decisions Made During Iteration

Two improvements surfaced during the self-check (i.e., from articulating the
design, not from coding) and were then implemented:

- **A. Review before commit.** Originally the second click auto-graded the
  answer, which subtly rewarded impulsivity — at odds with the reflection-first
  design. Now two clicks *propose* a span (highlighted blue); a separate
  **Submit** button commits it, and **Clear** or clicking again lets the player
  reconsider first.
- **B. Adaptive reinforcement.** Each puzzle is tagged by concept
  (`substring`, `full-anchor`, `start-anchor`, `end-anchor`). When the player
  answers incorrectly, the next puzzle is another one with the *same tag*, to
  reinforce the specific idea they missed. Every tag has at least two puzzles
  so reinforcement always has a fresh example.

Also added: a per-puzzle **"Why:" explanation** shown after *every* answer
(right or wrong) — this catches the "correct but guessed" case, where a lucky
guess would otherwise leave the wrong mental model intact.

## 7. Next Steps (v2 ideas)

- **Authoring mode:** let the player *write* a regex to match a target set and
  reject distractors — closing the gap between prediction and production.
- **More concepts:** quantifier greediness (`.*` vs `.*?`), character classes
  vs. groups (`[abc]` vs `(abc)`), alternation.
- **Progress/mastery tracking:** surface per-concept accuracy so a learner can
  see which idea is still shaky.
- **Difficulty ramp:** order or gate puzzles by concept difficulty.

## 8. How to Run

Local (development):
```bash
cd regex-span-hunter && npx serve .
```

Packaged build (self-contained, offline-capable):
```bash
cd regex-span-hunter/dist/regex-span-hunter && npx serve .
```
