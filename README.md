# QandA

A dependency-free, browser-based Q&A tool for clinical question practice
(MedPrep-style vignettes). Load a JSON deck of questions, answer them, and read
the rationale — no build step, no install, no account.

![Deck picker](docs/screenshots/deck-picker.png)

![A question answered, with the rationale in the answer pane](docs/screenshots/quiz-answered.png)

## Layout

The app is a **two-column study surface** (MedPrep exam design): the
**Exam Question** pane sits on the left and the **Answer & Rationale** pane on
the right, each about 50% of the viewport width. At ≥1024px the shell is
viewport-locked — the page never scrolls and each pane scrolls internally.
Below 1024px the columns stack and the page scrolls normally. Each pane is
capped by a metadata capsule showing the topic and `Q n / N`.

```
┌──────────────────────────────────────────────────────────────┐
│  [← Decks]   Deck title   [◀] [▶]   [🌙]                     │  toolbar
├────────────────────────────┬─────────────────────────────────┤
│   Cardiology · Q 01 / 09   │    Cardiology · Q 01 / 09       │  capsules
│  ┌──────────────────────┐  │  ┌───────────────────────────┐  │
│  │ exam card            │  │  │ question stem (echo)     │  │
│  │  prompt + options    │  │  ├───────────────────────────┤  │
│  │  [Check answer]      │  │  │ ✓ Correct — A. Acute…    │  │
│  └──────────────────────┘  │  │ rationale + source       │  │  answer pane
│  topic filter ▾ jump ▾     │  ├───────────────────────────┤  │  (review grid:
│  [◀] 1/9 [▶]               │  │ distractor cards         │  │   stem+callout
├────────────────────────────┤  ├───────────────────────────┤  │   vs distractors
│      question pane         │  │ Ready for Question 02?   │  │   + next card)
│      (~50% width)          │  │ [Next Question]          │  │
└────────────────────────────┴─────────────────────────────────┘
```

## Requirements

- **A modern browser** (Chrome, Edge, Firefox, Safari — anything with
  ES2020+, `localStorage`, and CSS `dvh` support). Verified end to end in
  Chrome and Edge; see [TESTING.md](TESTING.md).
- **Internet on first load** for three CDN assets: the Tailwind CDN runtime,
  Google Fonts (Archivo / PT Sans / PT Mono), and Material Symbols icons.
  After that the browser cache covers it.
- **Optional:** any static file server for fetch-based deck loading
  (the bundled deck picker and `?deck=` deep links need `http://`; see
  [Troubleshooting](#troubleshooting)). Drag-and-drop and the file picker
  work straight from the filesystem.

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
progress saving. The only limitation: `fetch()` of local files is blocked on
`file://` in most browsers, so the bundled deck list shows a ⚠ warning and
`?deck=` deep links fail. **Drag-and-drop a deck `.json` onto the page** (or
use the file picker) and you're practising in seconds.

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
`http://` you get everything: the bundled **deck picker**, `?deck=` deep links,
and auto-resume of your last deck.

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
4. **Deep link** (needs a server) — bookmark or share
   `index.html?deck=data/sample-questions.json`.

A **← Decks** button in the toolbar takes you back to the picker at any time.

### Answering and navigating

- Click an option (or type a free-text answer), then press **Check answer**.
  The correct option is highlighted green, a wrong pick red, and the verdict
  appears in the answer pane.
- Press **Reveal answer** (`R`) to skip — the answer and rationale show, and
  the question is marked *revealed* (◐) rather than wrong.
- **Navigate** with the ◀ ▶ toolbar buttons, the `←`/`→` arrow keys, or the
  **jump list** dropdown (each entry shows its position, topic, question
  snippet, and a ✓/✗/◐ status mark; the last entry is *Deck complete*).
- **Filter by topic** with the topic dropdown — the deck narrows to that
  topic's questions and your place is kept by question id.
- **Keyboard shortcuts** (while the quiz panel is open):

  | Key | Action |
  |-----|--------|
  | `←` / `→` | previous / next question |
  | `A`–`Z` | select the option with that label |
  | `1`–`9` | select the 1st–9th option |
  | `Enter` | check answer, then go to the next question |
  | `R` | reveal the answer |

- Finish the deck and a **score panel** appears: how many you answered
  correctly, how many you revealed, and a **Restart deck** button.

### Dark mode and progress persistence

- **Dark mode**: toggle with the moon/sun button in the toolbar. The default
  follows your system preference; your choice is saved
  (`localStorage` key `qanda-theme`) and applied before first paint on every
  later visit.
- **Progress**: per deck, the app saves your position, topic filter, and every
  answer to `localStorage` (key `qanda:v1:<deck>`). Close the tab, come back —
  you resume exactly where you left off. The last-used bundled deck is also
  remembered and auto-opens on load. (Decks loaded by drag-and-drop resume
  when you drop the same file again; progress is per browser, not synced.)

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
| `topic` | yes | Category shown as a badge and in the topic filter. Keep casing consistent. |
| `prompt` | yes | The question. Supports mini-markdown (`**bold**`, `*italic*`, `` `code` ``, `- lists`, tables, headings, images) and a few inline HTML tags. |
| `options` | no | `{label, text}` pairs for multiple choice. Omit for free-text questions. Labels ≤ 8 chars, unique. |
| `answer` | yes | For MC: the **`label`** of the correct option (case-sensitive, not the text). For free-text: the expected answer; `/` or `or` separates accepted alternatives. |
| `rationale` | no | Explanation shown in the answer pane after answering. Same rich-text rules; `\n\n` for new paragraphs. Strongly recommended. |
| `options[].note` | no | Per-option explanation on the distractor card in the answer pane — why that option is incorrect or less correct. Same rich-text rules. |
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
index.html                  # app shell (single page) — Tailwind tokens + split-pane layout
assets/
  css/shell.css             # pane geometry: two-column grid, viewport lock at ≥1024px
  css/style.css             # component styling, themed from the token palette
  js/app.js                 # quiz logic + mini-markdown renderer (no dependencies)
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
  cdp_probe.mjs             # headless Chrome/Edge geometry+errors probe (CDP)
TESTING.md                  # smoke test + automated probe + manual browser script
```

## Troubleshooting

- **Deck list shows ⚠ warnings / `?deck=` link fails / "fetch is blocked"** —
  you opened the file from `file://`, where browsers block `fetch()` of local
  files. Fix: serve the folder over `http://` (see Installation, Mode 2), or
  just drag-and-drop the deck file.
- **"Could not load … — JSON syntax: …"** — the file isn't valid JSON (a
  trailing comma, smart quotes from a word processor, etc.). The error panel
  quotes the parser message; `python -m json.tool yourdeck.json` pinpoints it.
- **"N schema problem(s)" listed per question** — the JSON parses but a field
  violates the contract: missing `id`/`topic`/`prompt`/`answer`, duplicate ids,
  an `answer` that matches no `options[].label`, unknown fields, etc. Each
  line names the question and field.
- **Page renders unstyled / icons missing** — the Tailwind CDN, Google Fonts
  and Material Symbols loads need internet on first load. Check the connection
  and hard-refresh.
- **Progress doesn't persist** — `localStorage` is blocked (private/windowed
  modes) or full. The app keeps working for the session either way.
- **A free-text answer is marked wrong though you think it's right** —
  matching is exact after trimming/lowercasing and collapsing whitespace;
  add variants with `answer: "x / y / z"` (or `"x or y"`).

## Known limitations & possible improvements

- **No shuffling or spaced repetition** — questions run in deck order; the
  topic filter is the only reordering. (Shuffle mode and per-topic drills are
  natural next steps.)
- **Grading is minimal** — multiple choice is exact-label; free text is exact
  string match with `/`-separated alternatives. No fuzzy/partial credit.
- **The markdown renderer is deliberately tiny** (`renderRichText` in
  `assets/js/app.js`): bold, italic, code, lists, tables, headings, images,
  and a whitelist of inline tags. Extend it there if you need more.
- **Progress is browser-local only** — no export of results, no sync between
  devices.
- **CDN dependencies** — Tailwind/fonts/icons load from CDNs (no build step by
  design). Self-hosting them would make the tool fully offline.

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