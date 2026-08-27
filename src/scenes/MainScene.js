// MainScene.js
//
// Regex Span Hunter — prototype
//
// Learning objective (capability-level): the player can predict whether,
// and WHERE, a regex matches inside a string.
//
// Misconception targeted: "a regex matches the whole string." In reality a
// match is a SPAN — a start/end position that is often a substring. The
// player's core action is to locate that span, so the mechanic structurally
// IS the concept (intrinsic integration), not a quiz about it.
//
// Mechanic: player sees a regex + a string of clickable characters. They
// click the FIRST character of the match, then the LAST character, to
// select the span they think matches. Or they click "No match." Feedback
// reveals the true span so the misconception is corrected in the moment.
//
// Scope: ONE scene, one mechanic, a small hand-picked puzzle set. No menu,
// no score, no timer (this is a reflection task), no art.

// Puzzles are the pedagogical payload. Several answers are SUBSTRINGS inside
// longer words, which is exactly where the whole-string misconception bites.
// Each puzzle carries a `tag` naming the concept it exercises. On a wrong
// answer, the game serves another puzzle with the SAME tag to reinforce
// that specific idea (see nextPuzzle). Every tag has at least two puzzles.
const PUZZLES = [
  // --- substring: an unanchored match lands inside a longer string ---
  {
    tag: "substring",
    pattern: "cat",
    flags: "",
    string: "concatenate",
    explain:
      "With no anchors, the regex scans left-to-right and matches the FIRST place 'cat' appears \u2014 buried inside conCATenate. It never needs to match the whole word.",
  },
  {
    tag: "substring",
    pattern: "\\d+",
    flags: "",
    string: "abc123xyz",
    explain:
      "\\d+ means 'one or more digits'. The surrounding letters are skipped; the match is only the digit run '123'.",
  },
  {
    tag: "substring",
    pattern: "colou?r",
    flags: "",
    string: "the color red",
    explain:
      "u? makes the 'u' optional, so this matches 'color' or 'colour'. Here it finds 'color' as a substring \u2014 the words around it are ignored.",
  },

  // --- full-anchor: ^...$ demands the WHOLE string; both are no-matches ---
  {
    tag: "full-anchor",
    pattern: "^cat$",
    flags: "",
    string: "concatenate",
    explain:
      "^ anchors to the start and $ to the end, so the ENTIRE string must be exactly 'cat'. 'concatenate' isn't, so there is no match at all.",
  },
  {
    tag: "full-anchor",
    pattern: "^dog$",
    flags: "",
    string: "dogs",
    explain:
      "^dog$ requires the whole string to be exactly 'dog'. 'dogs' has an extra 's', so $ can't line up \u2014 no match.",
  },

  // --- start-anchor: ^ pins the match to the beginning ---
  {
    tag: "start-anchor",
    pattern: "^cat",
    flags: "",
    string: "category",
    explain:
      "^ anchors to the start, so 'cat' must appear at the beginning. 'category' starts with 'cat', so those first three characters match.",
  },
  {
    tag: "start-anchor",
    pattern: "^http",
    flags: "",
    string: "https://x.com",
    explain:
      "^ pins the match to the start. 'https' begins with 'http', so the first four characters match \u2014 not the whole URL.",
  },

  // --- end-anchor: $ pins the match to the end ---
  {
    tag: "end-anchor",
    pattern: "dog$",
    flags: "",
    string: "hotdog",
    explain:
      "$ anchors to the end, so 'dog' must sit at the very end of the string. It does \u2014 the tail of hotDOG.",
  },
  {
    tag: "end-anchor",
    pattern: "ing$",
    flags: "",
    string: "coding",
    explain:
      "$ anchors to the end, so 'ing' must be the final characters. 'coding' ends in 'ing', so the last three characters match.",
  },
];

export default class MainScene extends Phaser.Scene {
  constructor() {
    super("MainScene");
  }

  create() {
    this.puzzleIndex = 0;
    this.charObjects = []; // { bg, txt, index }
    this.firstPick = null; // index of first clicked char, or null

    // Static header.
    this.add
      .text(400, 40, "Regex Span Hunter", {
        fontFamily: "system-ui, sans-serif",
        fontSize: "28px",
        color: "#ffffff",
      })
      .setOrigin(0.5);

    this.add
      .text(
        400,
        72,
        "Click the FIRST char of the match, then the LAST. Or click \"No match\".",
        {
          fontFamily: "system-ui, sans-serif",
          fontSize: "14px",
          color: "#9aa0a8",
        }
      )
      .setOrigin(0.5);

    // The regex being tested.
    this.regexText = this.add
      .text(400, 150, "", {
        fontFamily: "ui-monospace, Menlo, monospace",
        fontSize: "26px",
        color: "#7fd1ff",
        backgroundColor: "#12161c",
        padding: { x: 12, y: 6 },
      })
      .setOrigin(0.5);

    // Action buttons sit in a single row, safely inside the canvas.
    // "No match" button (center).
    this.noMatchBtn = this.add
      .text(400, 400, "No match", {
        fontFamily: "system-ui, sans-serif",
        fontSize: "18px",
        color: "#ffffff",
        backgroundColor: "#3a2b3a",
        padding: { x: 16, y: 8 },
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true })
      .on("pointerdown", () => this.submitNoMatch());

    // Submit button (right) — commits the proposed span. Hidden until the
    // player has proposed a two-click span (Idea A: review before commit).
    this.submitBtn = this.add
      .text(580, 400, "Submit", {
        fontFamily: "system-ui, sans-serif",
        fontSize: "18px",
        color: "#ffffff",
        backgroundColor: "#2b3a4a",
        padding: { x: 16, y: 8 },
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true })
      .on("pointerdown", () => this.commitProposal())
      .setVisible(false);

    // Reset selection button (left).
    this.resetBtn = this.add
      .text(220, 400, "Clear", {
        fontFamily: "system-ui, sans-serif",
        fontSize: "14px",
        color: "#9aa0a8",
        backgroundColor: "#20242b",
        padding: { x: 10, y: 6 },
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true })
      .on("pointerdown", () => this.clearSelection());

    // Feedback line (short verdict).
    this.feedbackText = this.add
      .text(400, 455, "", {
        fontFamily: "system-ui, sans-serif",
        fontSize: "18px",
        color: "#ffffff",
        align: "center",
        wordWrap: { width: 720 },
      })
      .setOrigin(0.5);

    // Explanation (the WHY, shown on incorrect answers).
    this.explainText = this.add
      .text(400, 505, "", {
        fontFamily: "system-ui, sans-serif",
        fontSize: "15px",
        color: "#d7c98c",
        align: "center",
        lineSpacing: 4,
        wordWrap: { width: 720 },
      })
      .setOrigin(0.5);

    // Next button (hidden until an answer is submitted).
    this.nextBtn = this.add
      .text(400, 570, "Next \u2192  (or press Space)", {
        fontFamily: "system-ui, sans-serif",
        fontSize: "18px",
        color: "#ffffff",
        backgroundColor: "#2b3a2b",
        padding: { x: 16, y: 8 },
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true })
      .on("pointerdown", () => this.nextPuzzle())
      .setVisible(false);

    // Keyboard fallback: advance with Space/Enter once answered.
    this.input.keyboard.on("keydown-SPACE", () => {
      if (this.answered) this.nextPuzzle();
    });
    this.input.keyboard.on("keydown-ENTER", () => {
      if (this.answered) this.nextPuzzle();
    });

    this.progressText = this.add
      .text(400, 110, "", {
        fontFamily: "system-ui, sans-serif",
        fontSize: "13px",
        color: "#6b7280",
      })
      .setOrigin(0.5);

    this.loadPuzzle();
  }

  // Build (or rebuild) the visual state for the current puzzle.
  loadPuzzle() {
    const puzzle = PUZZLES[this.puzzleIndex];

    this.regexText.setText("/" + puzzle.pattern + "/" + puzzle.flags);
    this.progressText.setText(
      "Puzzle " + (this.puzzleIndex + 1) + " of " + PUZZLES.length
    );
    this.feedbackText.setColor("#ffffff");
    this.feedbackText.setText(
      this.reinforcing ? "Let's try another one like the one you missed." : ""
    );
    this.explainText.setText("");
    this.nextBtn.setVisible(false);
    this.submitBtn.setVisible(false);
    this.answered = false;
    this.firstPick = null;
    this.proposal = null;

    // Clear any previous character tiles.
    this.charObjects.forEach((c) => {
      c.bg.destroy();
      c.txt.destroy();
    });
    this.charObjects = [];

    // Lay out the string as clickable character tiles, centered.
    const str = puzzle.string;
    const tileW = 34;
    const tileH = 46;
    const gap = 4;
    const totalW = str.length * tileW + (str.length - 1) * gap;
    const startX = 400 - totalW / 2 + tileW / 2;
    const y = 280;

    for (let i = 0; i < str.length; i++) {
      const x = startX + i * (tileW + gap);

      const bg = this.add
        .rectangle(x, y, tileW, tileH, 0x20242b)
        .setStrokeStyle(1, 0x3a3f47)
        .setInteractive({ useHandCursor: true });

      const txt = this.add
        .text(x, y, str[i], {
          fontFamily: "ui-monospace, Menlo, monospace",
          fontSize: "22px",
          color: "#e6e6e6",
        })
        .setOrigin(0.5);

      const index = i;
      bg.on("pointerdown", () => this.pickChar(index));

      this.charObjects.push({ bg, txt, index });
    }
  }

  // Compute the true match span for the current puzzle using JS RegExp.
  // Returns { start, end } (inclusive) or null for no match.
  trueMatch() {
    const puzzle = PUZZLES[this.puzzleIndex];
    const re = new RegExp(puzzle.pattern, puzzle.flags);
    const m = re.exec(puzzle.string);
    if (!m || m[0].length === 0) return null;
    return { start: m.index, end: m.index + m[0].length - 1 };
  }

  pickChar(index) {
    if (this.answered) return;

    // Idea A: clicks PROPOSE a span; nothing commits until Submit is pressed,
    // so the player can click around and reconsider first.
    if (this.proposal) {
      // A span is already proposed — start a fresh selection from this click.
      this.repaintTiles();
      this.proposal = null;
      this.submitBtn.setVisible(false);
      this.firstPick = index;
      this.paintTile(index, 0x3a4a6a);
      this.feedbackText.setColor("#ffffff");
      this.feedbackText.setText("Now click the LAST character of the match.");
      return;
    }

    if (this.firstPick === null) {
      // First click: mark the start.
      this.firstPick = index;
      this.paintTile(index, 0x3a4a6a); // "selecting" blue
      this.feedbackText.setColor("#ffffff");
      this.feedbackText.setText("Now click the LAST character of the match.");
    } else {
      // Second click: PROPOSE the span (do not commit yet).
      const start = Math.min(this.firstPick, index);
      const end = Math.max(this.firstPick, index);
      this.proposal = { start, end };
      this.firstPick = null;
      this.paintProposal();
      this.submitBtn.setVisible(true);
      this.feedbackText.setColor("#9aa0a8");
      this.feedbackText.setText(
        "Span selected. Press Submit to lock it in, or click again / Clear to redo."
      );
    }
  }

  // Commit the currently proposed span (called by the Submit button).
  commitProposal() {
    if (this.answered || !this.proposal) return;
    const { start, end } = this.proposal;
    this.submitBtn.setVisible(false);
    this.submitSpan(start, end);
  }

  // Paint the proposed span blue, everything else neutral.
  paintProposal() {
    this.repaintTiles();
    if (!this.proposal) return;
    for (let i = this.proposal.start; i <= this.proposal.end; i++) {
      this.paintTile(i, 0x3a4a6a);
    }
  }

  // Reset all tiles to the neutral color.
  repaintTiles() {
    this.charObjects.forEach((c) => c.bg.setFillStyle(0x20242b));
  }

  submitSpan(start, end) {
    if (this.answered) return;
    this.answered = true;

    const truth = this.trueMatch();
    const correct =
      truth !== null && truth.start === start && truth.end === end;

    // Paint the player's selection.
    for (let i = start; i <= end; i++) {
      this.paintTile(i, correct ? 0x2f7d32 : 0x7d2f2f);
    }

    this.lastWrongTag = correct ? null : PUZZLES[this.puzzleIndex].tag;

    if (correct) {
      this.feedbackText.setColor("#8ce39a");
      this.feedbackText.setText("Correct! That span is the match.");
    } else {
      this.feedbackText.setColor("#ffb3b3");
      if (truth === null) {
        this.feedbackText.setText(
          "Not quite — this regex does NOT match anywhere in the string."
        );
      } else {
        // Reveal the true span so the misconception is corrected in-place.
        this.revealTruth(truth);
        this.feedbackText.setText(
          "Not quite. The real match is the green span — often a substring, not the whole string."
        );
      }
    }

    // Always explain the WHY — catches correct-but-guessed answers too.
    this.showExplanation();
    this.nextBtn.setVisible(true);
  }

  // Show the per-puzzle explanation of WHY the match is where it is.
  showExplanation() {
    const puzzle = PUZZLES[this.puzzleIndex];
    if (puzzle.explain) {
      this.explainText.setText("Why: " + puzzle.explain);
    }
  }

  submitNoMatch() {
    if (this.answered) return;
    this.answered = true;

    const truth = this.trueMatch();
    this.lastWrongTag = truth === null ? null : PUZZLES[this.puzzleIndex].tag;
    if (truth === null) {
      this.feedbackText.setColor("#8ce39a");
      this.feedbackText.setText("Correct! There is no match anywhere.");
    } else {
      this.feedbackText.setColor("#ffb3b3");
      this.revealTruth(truth);
      this.feedbackText.setText(
        "There IS a match — the green span. Remember: a match can be a substring."
      );
    }

    // Always explain the WHY — catches correct-but-guessed answers too.
    this.showExplanation();
    this.nextBtn.setVisible(true);
  }

  // Outline the true span in green (used when the player is wrong).
  revealTruth(truth) {
    for (let i = truth.start; i <= truth.end; i++) {
      this.paintTile(i, 0x2f7d32);
    }
  }

  paintTile(index, color) {
    const c = this.charObjects[index];
    if (c) c.bg.setFillStyle(color);
  }

  clearSelection() {
    if (this.answered) return;
    this.firstPick = null;
    this.proposal = null;
    this.submitBtn.setVisible(false);
    this.repaintTiles();
    this.feedbackText.setColor("#ffffff");
    this.feedbackText.setText("");
  }

  nextPuzzle() {
    // Idea B: if the player just missed a puzzle, reinforce by serving
    // another puzzle with the SAME concept tag before moving on.
    if (this.lastWrongTag) {
      const tag = this.lastWrongTag;
      this.lastWrongTag = null; // only reinforce once per miss
      const candidates = [];
      for (let i = 0; i < PUZZLES.length; i++) {
        if (PUZZLES[i].tag === tag && i !== this.puzzleIndex) candidates.push(i);
      }
      if (candidates.length > 0) {
        this.puzzleIndex =
          candidates[Math.floor(Math.random() * candidates.length)];
        this.reinforcing = true;
        this.loadPuzzle();
        return;
      }
    }

    this.reinforcing = false;
    this.puzzleIndex = (this.puzzleIndex + 1) % PUZZLES.length;
    this.loadPuzzle();
  }
}
