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
5. `shell.css` still contains the 50dvh question-pane geometry.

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
prints a JSON verdict — expect `ratio: 0.5`, `pageScrollbar: false`,
`hOverflow: false`, `progress: "1 / 9"`, empty `errs`/`consoleErrors`. Repeat
at 360/768/1920 widths. Chrome and Edge are the reference browsers (both
Chromium/CDP); Firefox headless is optional — MSIX builds can hang the
stdout pipe, so the manual pass below is the fallback there.

Verified 2026-12-08 on Chrome 158 and Edge 158 at 360/768/1920: `ratio: 0.5`,
no page scrollbar, no horizontal overflow, no console errors (sample deck and
the table+image stress deck); `file://` deck drop, theme toggle and
localStorage persistence re-checked in Chrome.

## Manual browser pass

Serve the folder (fetch is blocked on `file://`, so bundled-deck buttons need
http; drop-zone and file-picker work everywhere):

```sh
python -m http.server 8123
# open http://127.0.0.1:8123/index.html
```

Run through this script in **Chrome and Edge** at **360px, 768px and
1920px** widths (device toolbar or window resize):

| # | Step | Expected |
|---|------|----------|
| 1 | Open the page | Deck list shows both bundled decks; no console errors |
| 2 | Click "MedPrep Clinical Sample Deck" | Quiz panel appears; toolbar shows deck title and `1 / 9` |
| 3 | Pick an option, press **Check answer** | Option marks correct/wrong; feedback line; answer pane shows the callout (letter + answer + status badge) and the rationale card with source |
| 4 | Press **R** on an unanswered question | "Revealed" state; callout in warning colours |
| 5 | Navigate with `←`/`→`, jump list, topic filter | All stay in sync; counter updates; answered state persists per question |
| 6 | Answer all 9 questions, reach the score panel | Score summary correct; "Restart deck" resets |
| 7 | Toggle dark mode, reload | Dark persists (`localStorage['qanda-theme']`); icons/aria-pressed flip |
| 8 | Reload mid-deck | Deck + per-question progress resume from `localStorage` |
| 9 | Load "Broken deck" | Error panel lists the schema problems; deck picker stays visible |
| 10 | Open `index.html` directly from the filesystem (`file://`) | Bundled-deck rows show the "serve over http" hint (disabled); drag-and-drop and file-picker still load decks; dark mode still persists |
| 11 | Drag `data/sample-questions.json` onto the page | Drop overlay appears; deck loads |

### Geometry invariants (check at every width)

- `#question-pane` is exactly 50% of the viewport height (50dvh).
- The page itself never scrolls — only the two panes scroll internally.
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