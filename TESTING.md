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
script). The probe runs in **two stages**: it measures the unanswered
question in single-column layout (grid tracks, `#answer-pane` visibility,
fit-to-page scale), then answers Q1 and measures the two-column answered
layout. It records: track count, answer-pane visibility, pane ratio,
`fitQ`/`fitA` (content fits the pane), page-level scrollbar, horizontal
overflow, and console errors — into a `#probe-result` div.

```sh
node tests/make_probe.mjs
python -m http.server 8123
# Chrome / Edge (headless, via CDP):
node tests/cdp_probe.mjs 9222 "http://127.0.0.1:8123/__probe.html?deck=data/sample-questions.json" 1920 1080
```

Launch the browser first with `--remote-debugging-port=9222` (Chrome or Edge;
Edge needs the versioned binary under `Application/<version>/`). Each run
prints a JSON verdict:

- **All widths:** `soloTracks: 1`, `soloApHidden: true` (unanswered = single
  column, answer pane `display: none`).
- **≥1024px:** `splitTracks: 2`, `sideBySide: true`, `ratio: 1`,
  `pageScrollbar: false`, `hOverflow: false`, `fitQ`/`fitA: true` — answered
  state is two columns, fit to the page, no scrolling.
- **<1024px:** stacked — `sideBySide: false`, `pageScrollbar: true`; content
  still fits (`fitQ`/`fitA: true`).

Repeat at 360/768/1024/1920 widths. Chrome and Edge are the reference browsers
(both Chromium/CDP); Firefox headless is optional — MSIX builds can hang the
stdout pipe, so the manual pass below is the fallback there.

Verified 2026-12-08 (simplification pass) on headless Chrome at 1920/768/360:
1920×1080 → `soloTracks: 1`, `soloApHidden: true`, `splitTracks: 2`,
`sideBySide: true`, `ratio: 1`, `pageScrollbar: false`, `hOverflow: false`,
`fitQ`/`fitA: true`, no errors. 768×900 and 360×740 → `soloTracks: 1`,
`soloApHidden: true`, stacked (`sideBySide: false`), `pageScrollbar: true`,
fits, no errors. Visual pass at 1600×900: deck picker single column with
styled reset checkbox; answered state = clean two columns (callout + rationale
+ distractor cards + next card), no stem echo, no page scroll, content
auto-scaled (zoom 0.915).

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
| 2 | Click "MedPrep Clinical Sample Deck" | Single-column study surface opens; ONE centred capsule at the **bottom** of the page shows topic + `Q 01 / 09`; no header or toolbar |
| 3 | Pick an option, press **Check answer** (or **Enter**) | Option marks correct/wrong; feedback line; the callout (letter + answer + status badge) with rationale and source appears **directly below the question** in the left pane; distractor cards with per-option notes fill the right pane. No next-question card — `→`/Enter navigate. Pressing **Enter** again moves to the next question (not the same keypress) |
| 4 | Click **Reveal answer** on an unanswered question, then press **R** | "Revealed" state with warning-colour callout; **R** then resets the question to unanswered (record cleared, single column) |
| 5 | Navigate with `←`/`→` | Counter updates; answered state persists per question |
| 6 | Answer all 9 questions, reach the score panel | Score summary correct; "Restart deck" resets |
| 7 | Press <kbd>T</kbd> to toggle dark mode, reload | Dark persists (`localStorage['qanda-theme']`); theme applies before first paint |
| 8 | Reload mid-deck | Deck + per-question progress resume from `localStorage` |
| 9 | Load "Broken deck" | Error panel lists the schema problems; deck picker stays visible |
| 10 | Open `index.html` directly from the filesystem (`file://`), ideally with the network off | Bundled decks load from the embedded snapshot; fonts/icons/Tailwind all render offline; drag-and-drop and file-picker still load decks; `T` dark mode still persists |
| 11 | Drag `data/sample-questions.json` onto the page | Drop overlay appears; deck loads |
| 12 | Open the "Slides demo" deck | Text slides render single column; the picture slide splits two columns (content left, picture right) once the card is wide enough; the capsule shows `Slide n / N`; Enter/`→` advances slides; the mixed-in question page still checks/reveals as usual |

Also spot-check: <kbd>`</kbd> (backtick) returns to the deck picker from
anywhere; the *Reset saved answers* checkbox on the deck picker controls
whether reload opens fresh (checked, default) or resumes progress (unchecked).

### Geometry invariants (check at every width)

- **Single column until answered**: an unanswered question shows one column
  (`#answer-pane` hidden); answering reveals the two-column layout. Navigating
  to an unanswered question collapses it back.
- ≥1024px answered: `#question-pane` and `#answer-pane` sit side by side at
  ~equal width; the page never scrolls — each pane's content is dynamically
  scaled to fit (floor 0.6; below that a pane scrolls internally at ~70ch
  measure).
- **The 70–90% rule** (≥1024px): the primary box (question card / slide)
  measures **exactly ≥70% of the pane** and is **vertically centred** (equal
  top/bottom gaps); content is **top-aligned inside** the box. Text scales
  up (target ~80% fill; cap 1.8× — text grows but the box stays <= the
  pane, so no pane scrollbar at any window height) or down (floor 0.6×).
  Answered groups keep natural heights and centre as a group. Below 1024px: no inline box
  heights, page stacks and scrolls.
- **Adaptive options**: short options (≤48 chars, stem ≥2× longer) stack
  below the prompt in a two-column grid (`.opts-stacked` on the card);
  longer options stay side-by-side.
- <1024px: the columns stack and the page scrolls normally.
- No horizontal overflow at 360px.
- **One capsule per page**: exactly one visible metadata capsule, centred at
  the **bottom** of the page, in every state (question / answered / slide /
  deck-complete).
- **Slides**: text-only slides are single column; picture slides split
  two-column (content | picture) at ≥640px card width; `Slide n / N` in the
  capsule; Enter/`→` navigate; `R` is a no-op on slides.

### Accessibility spot-checks

- Tab through: focus-visible rings on every control (panes, options, capsules).
- Keyboard-only: complete a question with `A`–`D`/`1`–`9`, `Enter`, `←`/`→`; `R` resets it.
- Screen reader: `#sr-live` (role=status, aria-live=polite) announces question
  changes and check/reveal results; panes have labelled headings.
- Contrast: success/warning/error callout colours come from the token palette
  (`on-success-container` etc.) and pass AA in both themes.
**Verified 2026-12-08 (1.8x cap pass):** stress Q2 caps at zoom 1.8 — heading
39px (was 54px under the 3x cap) — and no pane/card/page scrollbar at
1600x900, 1280x720 and 1366x650 windows; slide-001 and Q1 fit too; card
stays 70% and centred. Visual pass: text comfortable, not comically
oversized, no scrollbar. Smoke green; probe green at 1920/768/360.

**Verified 2026-12-08 (70–90% rule pass):** slide-001/002 and unanswered Q1
measure exactly **70% box height, vertically centred** (141px top = 141px
bottom at 1600×900), content top-aligned inside, no pane scroll; answered Q1
centres as a group (22px = 22px gaps), answer pane 70% fill at zoom 1.35;
CDP probe green at 1920/768/360, no console errors.

**Verified 2026-12-08 (scale-up + stacked-options pass):** neuro Q5 (short
options) stacks into a 2×2 grid below the prompt with zoom 1.35; endocrine
Q2 (50-char options) stays side-by-side; answered state: question pane 94%
fill at zoom 1, answer pane 70% fill at zoom 1.35 (the floor), distractor
cards natural height (163px), no page scroll; CDP probe green at 1920/768/360,
no console errors.

**Verified 2026-12-08 (capsule + slides pass):** single centred capsule in
every state (checked at 1600×900 — exactly one visible); Slides demo deck —
text slide single column, picture slide two columns (content | picture) at
wide panes, `Slide n / N` capsule, Enter/`→` navigation; smoke green over 4
decks incl. slides-demo.
