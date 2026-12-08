# QandA

A dependency-free, browser-based Q&A tool for clinical question practice
(MedPrep-style vignettes). Load a JSON deck of questions, answer them, and read
the rationale — no build step, no install, no account.

![Deck picker](docs/screenshots/deck-picker.png)

![A question answered: callout with rationale below the question, distractor cards in the right pane](docs/screenshots/quiz-answered.png)

## Layout

The app is a **single-column study surface until you answer** (MedPrep exam
design):

- **Deck picker & open question — one column.** The question takes the full
  width; there is no header, no toolbar, and no second column.
- **Answered → two columns.** The moment a question is checked or revealed,
  the **Answer & Rationale** callout (letter, answer, verdict badge,
  rationale, source) appears **directly below the question** in the left
  pane, and the **distractor cards** (one per incorrect option, each with
  its own explanation) fill the right pane. Free-text answers and unanswered
  questions stay single column.
- **Everything fits on one page — and fills it.** At ≥1024px the shell is
  viewport-locked and the **70–90% rule** applies: the primary box (question
  card or slide) never falls below **70% of the pane** and never exceeds
  **90%**, and is **vertically centred** in the pane (dead space splits
  above and below instead of pooling at the bottom). The text is dynamically
  scaled to fill the box: **up** (to a 3× sanity cap) when content is
  short — the text fills the box instead of sitting small inside it — and
  **down** (floored at 0.6×) when it overflows. Content stays top-aligned
  inside the box. Below 1024px the columns stack and the page scrolls
  normally.
- **Adaptive option layout.** Short one-line options beside a long stem
  would leave the options column mostly empty, so they move **below the
  prompt in a two-column grid** instead; longer options keep the
  side-by-side layout. The choice is automatic (per question).
- **One metadata capsule, centred at the bottom of the page** — a topic
  badge plus the position (`Q n / N`, or `Slide n / N` on slides). A single
  capsule per page in every state; the old per-pane duplicate is gone.
- **Slide pages.** Decks can mix in slides — written-content pages with no
  question. With a picture the slide card splits into two columns (content |
  picture); without one it stays single column. Slides share the same
  navigation, capsule and fit-to-page scaling. See the **Slides demo** deck.
- **Enter checks first, advances second.** Enter on an unanswered question
  reveals the answer and stays put; the next Enter moves on. Navigation is
  the keyboard's job (`←`/`→`) — there is no on-screen Next button.

```
 deck picker / open question            answered (≥1024px)
┌────────────────────────────┐   ┌──────────────┬──────────────────┐
│  ┌──────────────────────┐  │   │ ┌──────────┐ │ ┌──────────────┐ │
│  │ exam card            │  │   │ │exam card │ │ │ B ⊗ embolism │ │
│  │  prompt + options    │  │   │ │(marked)  │ │ │ C ⊗ dissec…  │ │
│  │  [Check answer]      │  │   │ ├──────────┤ │ │ D ⊗ pericard │ │
│  └──────────────────────┘  │   │ │✓ Correct │ │ │ + notes      │ │
│  R resets · ←→ navigate    │   │ │A. Acute… │ │ └──────────────┘ │
│                            │   │ │rationale │ │                   │
│      ONE column            │   │ └──────────┘ │                   │
└────────────────────────────┘   └──────────────┴──────────────────┘
              ┌─────────────────────────────┐
              │   Cardiology · Q 01 / 09    │   ← ONE capsule, at the BOTTOM
              └─────────────────────────────┘
        boxes stretch to fill the screen; content auto-scales if it overflows
```

Keyboard: <code>`</code> returns to the deck picker, <kbd>T</kbd> toggles dark
mode — the full shortcut list is in
[Answering and navigating](#answering-and-navigating).

## Requirements

- **A modern browser** (Chrome, Edge, Firefox, Safari — anything with
  ES2020+, `localStorage`, and CSS `dvh` support). Verified end to end in
  Chrome and Edge; see [TESTING.md](TESTING.md).
- **No internet required.** The Tailwind runtime, Google Fonts (Archivo /
  PT Sans / PT Mono) and Material Symbols icons are vendored under
  `assets/vendor/` and `assets/fonts/`, and the bundled decks are embedded in
  `assets/js/bundled-decks.js` — the app works fully offline, including from
  `file://`.
- **Optional:** any static file server. With `http://` the app fetches
  `data/*.json` directly (so decks you add need no regeneration step); from
  `file://` the bundled decks come from the embedded copy and drag-and-drop /
  the file picker load any other file.

## Installation

No dependencies to install — clone and open:

```sh
git clone https://github.com/kanetreble/QandA.git
cd QandA
```

Then pick one of two run modes:

**Mode 1 — open the file directly**

Open `index.html` in your browser (double-click it, or `File → Open File`).
Everything works — bundled deck list, drag-and-drop, file picker, dark mode,
progress saving — with no network at all. Browsers block `fetch()` of local
files on `file://`, so the bundled decks are served from an embedded
copy (`assets/js/bundled-decks.js`, regenerated by `node tests/make_bundled.mjs`
after editing `data/*.json`); `?deck=` deep links work for those too. A deck
you add yourself still needs **drag-and-drop** (or the file picker) on
`file://`, or a server.

**Mode 2 — serve locally (recommended)**

From the repo folder, run either:

```sh
python -m http.server 8000
#   → open http://127.0.0.1:8000/
```

```sh
npx serve .
#   → prints a URL such as http://localhost:3000 — open it
```

Any static server works (VS Code Live Server, `caddy file-server`, …). With
`http://` the app fetches `data/*.json` live — handy while authoring decks,
since edits show up on reload with no regeneration step.

## Usage

### Loading a deck

Four ways, in order of convenience:

1. **Deck picker** (needs a server) — the landing screen lists every deck
   registered in `DECK_FILES` (see [Authoring a deck](#authoring-a-deck)) with
   its title, question count, and description. Click one to start.
2. **Drag-and-drop** (works everywhere) — drop any `.json` deck file anywhere
   on the page.
3. **File picker** (works everywhere) — on the landing screen, click the
   dropzone or the *load a deck file from disk* control and choose a `.json`.
4. **Deep link** — bookmark or share
   `index.html?deck=data/sample-questions.json`.

Press <kbd>`</kbd> (backtick) at any time to return to the deck picker.

### Answering and navigating

- Click an option (or type a free-text answer), then press **Check answer**.
  The correct option is highlighted green, a wrong pick red, and the verdict
  callout — answer, rationale and source — appears directly below the
  question, with one distractor card per incorrect option beside it.
- Click **Reveal answer** to skip — the answer and rationale show, and the
  question is marked *revealed* (◐) rather than wrong.
- Press <kbd>R</kbd> to **reset the current question** — its record is
  cleared and it returns to the fresh unanswered state, so you can try again.
- **Navigate** with the `←`/`→` arrow keys; each question's answered state
  persists as you move through the deck.
- **Keyboard shortcuts** (the app shows no on-screen hint line — look them up
  here):

  | Key | Action |
  |-----|--------|
  | `←` / `→` | previous / next question |
  | `A`–`Z` | select the option with that label |
  | `1`–`9` | select the 1st–9th option |
  | `Enter` | check/reveal the answer; press again to move to the next question |
  | `R` | reset the current question (clear it and try again) |
  | `` ` `` (backtick) | back to the deck picker |
  | `T` | toggle dark / light mode |

- Finish the deck and a **score panel** appears: how many you answered
  correctly, how many you revealed, and a **Restart deck** button.

### Dark mode and progress persistence

- **Dark mode**: press <kbd>T</kbd> to toggle. The default follows your system
  preference; your choice is saved (`localStorage` key `qanda-theme`) and
  applied before first paint on every later visit.
- **Progress**: per deck, the app saves your position and every
  answer to `localStorage` (key `qanda:v1:<deck>`). Close the tab, come back —
  you resume exactly where you left off. The last-used bundled deck is also
  remembered and auto-opens on load. (Decks loaded by drag-and-drop resume
  when you drop the same file again; progress is per browser, not synced.)
- **Reset saved answers**: the deck picker carries a *Reset saved answers*
  checkbox (**on by default** — a deck loads fresh, ignoring stored progress
  and position). Untick it and decks resume exactly where you left off. Your
  choice persists (`localStorage` key `qanda:v1:reset`).

## Authoring a deck

A deck is a single JSON file. The full data contract lives in
**[assets/schema.md](assets/schema.md)** (machine-readable version:
[assets/question-bank.schema.json](assets/question-bank.schema.json)).
Minimal example:

```json
{
  "deck": {
    "title": "My first deck",
    "description": "Shown in the deck picker.",
    "questions": [
      {
        "id": "cardiology-001",
        "topic": "Cardiology",
        "prompt": "A 62-year-old man with **crushing chest pain** radiating to his arm. Most likely diagnosis?",
        "options": [
          { "label": "A", "text": "Acute anterior STEMI" },
          { "label": "B", "text": "Pulmonary embolism" }
        ],
        "answer": "A",
        "rationale": "Anterior lead changes plus a typical ischaemic pain pattern localise to the LAD territory."
      },
      {
        "id": "pharmacology-002",
        "topic": "Pharmacology",
        "prompt": "First-line drug for overt primary hypothyroidism?",
        "answer": "levothyroxine / L-thyroxine",
        "rationale": "Free-text answers are compared case-insensitively; `/` or `or` lists accepted alternatives."
      }
    ]
  }
}
```

Field meanings:

| Field | Required | Meaning |
|-------|----------|---------|
| `id` | yes | Unique within the deck; lowercase-hyphenated (`cardiology-001`). Used as the key for progress tracking — never reuse one. |
| `topic` | yes | Category shown in the capsule. Keep casing consistent. Optional on slides. |
| `type` | no | `"slide"` — a written-content slide page (see [assets/schema.md](assets/schema.md)). Omit for a question. |
| `title` | no | Slide heading (slides only). |
| `content` | slide | Slide body — rich text, same rules as `prompt`. Required for slides. |
| `image` | no | Slide picture (path or data URI): present → two-column split; absent → single column. |
| `prompt` | yes | The question. Supports mini-markdown (`**bold**`, `*italic*`, `` `code` ``, `- lists`, tables, headings, images) and a few inline HTML tags. |
| `options` | no | `{label, text}` pairs for multiple choice. Omit for free-text questions. Labels ≤ 8 chars, unique. |
| `answer` | yes | For MC: the **`label`** of the correct option (case-sensitive, not the text). For free-text: the expected answer; `/` or `or` separates accepted alternatives. |
| `rationale` | no | Explanation shown in the callout below the question after answering. Same rich-text rules; `\n\n` for new paragraphs. Strongly recommended. |
| `options[].note` | no | Per-option explanation on its distractor card in the right pane — why that option is incorrect or less correct. Same rich-text rules. |
| `difficulty` | no | `"easy"`, `"medium"` or `"hard"` — shown as a badge. |
| `tags` | no | Free-form keywords. |
| `source` | no | Citation shown under the rationale. |

A bare top-level array of questions is also accepted (the filename becomes the
deck title), but the wrapped `{ "deck": … }` shape is preferred.

To ship a deck with the tool, add it to `data/` **and** register it in the
`DECK_FILES` list at the top of `assets/js/app.js`:

```js
const DECK_FILES = [
  { file: "data/sample-questions.json", label: "Sample deck" },
  // add yours here:
  { file: "data/my-deck.json", label: "My deck" },
];
```

Bad decks don't fail silently — the loader validates every question and lists
all problems (missing fields, duplicate ids, an `answer` that matches no
option, …) in an error panel. `data/broken-deck.json` is a deliberate demo of
this.

## Project structure

```
index.html                  # app shell (single page) — Tailwind tokens + pane layout
assets/
  css/shell.css             # pane geometry: single column → .two-col at ≥1024px
  css/style.css             # component styling, themed from the token palette
  js/app.js                 # quiz logic + mini-markdown renderer (no dependencies)
  js/bundled-decks.js       # GENERATED snapshot of data/*.json (file:// fallback)
  vendor/tailwind.js        # Tailwind Play CDN runtime, vendored (offline)
  fonts/                    # Google Fonts woff2 + fonts.css (vendored, offline)
  schema.md                 # DATA CONTRACT — read this before authoring decks
  question-bank.schema.json # JSON Schema (draft 2020-12) for deck files
data/
  sample-questions.json     # sample deck (9 questions, all fields exercised)
  stress-deck.json          # integration-test deck (long rationale, table, image)
  broken-deck.json          # demo deck that triggers the error panel
docs/screenshots/           # README screenshots
tests/
  smoke.mjs                 # dependency-free smoke test (node tests/smoke.mjs)
  make_probe.mjs            # regenerates __probe.html from index.html
  make_bundled.mjs          # regenerates assets/js/bundled-decks.js from data/*.json
  cdp_probe.mjs             # headless Chrome/Edge geometry+errors probe (CDP)
TESTING.md                  # smoke test + automated probe + manual browser script
```

## Troubleshooting

- **A deck you added shows "fetch is blocked"** — on `file://` the bundled
  decks load from the embedded copy, but a *new* file added to `DECK_FILES`
  isn't embedded. Fix: run `node tests/make_bundled.mjs` (embeds all
  `data/*.json`), or serve the folder over `http://` (Installation, Mode 2),
  or just drag-and-drop the deck file.
- **"Could not load … — JSON syntax: …"** — the file isn't valid JSON (a
  trailing comma, smart quotes from a word processor, etc.). The error panel
  quotes the parser message; `python -m json.tool yourdeck.json` pinpoints it.
- **"N schema problem(s)" listed per question** — the JSON parses but a field
  violates the contract: missing `id`/`topic`/`prompt`/`answer`, duplicate ids,
  an `answer` that matches no `options[].label`, unknown fields, etc. Each
  line names the question and field.
- **Page renders unstyled / icons show as text** — `assets/vendor/tailwind.js`
  or `assets/fonts/` missing (e.g. a partial clone or a stale cache). Both are
  committed; hard-refresh, or re-clone.
- **Progress doesn't persist** — `localStorage` is blocked (private/windowed
  modes) or full. The app keeps working for the session either way.
- **A free-text answer is marked wrong though you think it's right** —
  matching is exact after trimming/lowercasing and collapsing whitespace;
  add variants with `answer: "x / y / z"` (or `"x or y"`).

## Known limitations & possible improvements

- **No shuffling or spaced repetition** — questions run in deck order.
  (Shuffle mode and per-topic drills are natural next steps.)
- **Grading is minimal** — multiple choice is exact-label; free text is exact
  string match with `/`-separated alternatives. No fuzzy/partial credit.
- **The markdown renderer is deliberately tiny** (`renderRichText` in
  `assets/js/app.js`): bold, italic, code, lists, tables, headings, images,
  and a whitelist of inline tags. Extend it there if you need more.
- **Progress is browser-local only** — no export of results, no sync between
  devices.
- **Bundled-deck drift on `file://`** — `assets/js/bundled-decks.js` is a
  generated snapshot of `data/*.json`. After editing a deck, run
  `node tests/make_bundled.mjs`; the smoke test fails if the snapshot drifts.
  (Over `http://` the live files are fetched, so this only matters for
  `file://` use.)

## Testing

```sh
node tests/smoke.mjs   # wiring, DOM ids, data contract, geometry invariants
```

Cross-browser layout probe (headless Chrome/Edge via CDP):

```sh
node tests/make_probe.mjs && python -m http.server 8123
node tests/cdp_probe.mjs 9222 "http://127.0.0.1:8123/__probe.html?deck=data/sample-questions.json" 360 740
```

See [TESTING.md](TESTING.md) for the full manual browser test script
(browsers, viewports, accessibility checks).

## License

Apache-2.0 — see [LICENSE](LICENSE).