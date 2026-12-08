# Testing QandA

Two layers: an automated smoke test (no dependencies, runs anywhere Node runs)
and a manual browser pass for everything the smoke test can't see.

## Automated smoke test

```sh
node tests/smoke.mjs
```

Checks, without a browser:

1. `index.html` wires up `app.js`, `shell.css`, `style.css`, the theme bootstrap
   and the token config — and contains no leftover placeholder content.
2. Every element id `app.js` looks up (`$("…")` / `getElementById`) exists in
   `index.html` — catches DOM renames during integration.
3. `data/sample-questions.json` parses and satisfies the data contract in
   `assets/schema.md` (ids, prompts, options/labels, answers, difficulty).
4. `data/broken-deck.json` actually produces validation errors (the error-panel
   path is exercised, not just shipped).
5. `shell.css` still contains the two-column geometry (side-by-side grid at ≥1024px).
6. Offline assets exist (`assets/vendor/tailwind.js`, `assets/fonts/fonts.css`)
   and `assets/js/bundled-decks.js` has not drifted from `data/*.json`
   (`node tests/make_bundled.mjs` regenerates it).

Exit code 0 = pass.

## Automated cross-browser probe

`tests/make_probe.mjs` regenerates `__probe.html` (index.html + a measurement
script). It records, after the deck renders: the question-pane/viewport ratio,
page-level scrollbar, horizontal overflow, and console errors — into a
`#probe-result` div.

```sh
node tests/make_probe.mjs
python -m http.server 8123
# Chrome / Edge (headless, via CDP):
node tests/cdp_probe.mjs 9222 "http://127.0.0.1:8123/__probe.html?deck=data/sample-questions.json" 360 740
```

Launch the browser first with `--remote-debugging-port=9222` (Chrome or Edge;
Edge needs the versioned binary under `Application/<version>/`). Each run
prints a JSON verdict — expect `ratio: 1`, `sideBySide: true`,
`pageScrollbar: false`, `hOverflow: false`, `progress: "Q 01 / 09"`, empty
`errs`/`consoleErrors` at desktop widths; `sideBySide: false` and
`pageScrollbar: true` below 1024px (stacked design). Repeat
at 360/768/1920 widths. Chrome and Edge are the reference browsers (both
Chromium/CDP); Firefox headless is optional — MSIX builds can hang the
stdout pipe, so the manual pass below is the fallback there.

Verified 2026-12-08 (two-column port) on headless Chrome 158 at 1920/768/360:
1920 → `sideBySide: true`, `ratio: 1`, `pageScrollbar: false`, `hOverflow:
false`, `progress: "Q 01 / 09"`, no console errors; 768 and 360 → `sideBySide:
false` (stacked), `pageScrollbar: true`, no errors. Visual check of the
answered state in Chrome: callout, 3 distractor cards with notes, "Your pick"
flag, next-question card all render.

## Manual browser pass

Serve the folder for the manual pass. (On `file://` the bundled decks load
from the embedded `assets/js/bundled-decks.js` snapshot instead — regenerate
it with `node tests/make_bundled.mjs` after editing `data/*.json`; the
drop-zone and file-picker work in both modes.)

```sh
python -m http.server 8123
# open http://127.0.0.1:8123/index.html
```

Run through this script in **Chrome and Edge** at **360px, 768px and
1920px** widths (device toolbar or window resize):

| # | Step | Expected |
|---|------|----------|
| 1 | Open the page | Deck list shows both bundled decks; no console errors |
| 2 | Click "MedPrep Clinical Sample Deck" | Quiz panel appears; toolbar shows deck title; capsules show topic + `Q 01 / 09` |
| 3 | Pick an option, press **Check answer** | Option marks correct/wrong; feedback line; answer pane shows the callout (letter + answer + status badge), rationale with source, distractor cards with per-option notes, and the next-question card |
| 4 | Press **R** on an unanswered question | "Revealed" state; callout in warning colours |
| 5 | Navigate with `←`/`→`, jump list, topic filter | All stay in sync; counter updates; answered state persists per question |
| 6 | Answer all 9 questions, reach the score panel | Score summary correct; "Restart deck" resets |
| 7 | Toggle dark mode, reload | Dark persists (`localStorage['qanda-theme']`); icons/aria-pressed flip |
| 8 | Reload mid-deck | Deck + per-question progress resume from `localStorage` |
| 9 | Load "Broken deck" | Error panel lists the schema problems; deck picker stays visible |
| 10 | Open `index.html` directly from the filesystem (`file://`), ideally with the network off | Bundled decks load from the embedded snapshot; fonts/icons/Tailwind all render offline; drag-and-drop and file-picker still load decks; dark mode still persists |
| 11 | Drag `data/sample-questions.json` onto the page | Drop overlay appears; deck loads |

### Geometry invariants (check at every width)

- ≥1024px: `#question-pane` and `#answer-pane` sit side by side at ~equal
  width; the page never scrolls — only the two panes scroll internally.
- <1024px: the columns stack and the page scrolls normally.
- No horizontal overflow at 360px; toolbar wraps instead of clipping.
- Very long rationales (Q4 pharmacology) scroll inside the answer pane at a
  ~70ch measure; short questions don't collapse the card (it keeps `min-height`).

### Accessibility spot-checks

- Tab through: focus-visible rings on every control (panes, options, toolbar).
- Keyboard-only: complete a question with `A`–`D`/`1`–`9`, `Enter`, `R`, `←`/`→`.
- Screen reader: `#sr-live` (role=status, aria-live=polite) announces question
  changes and check/reveal results; panes have labelled headings.
- Contrast: success/warning/error callout colours come from the token palette
  (`on-success-container` etc.) and pass AA in both themes.