# QandA

A dependency-free, browser-based Q&A tool for clinical question practice
(MedPrep-style vignettes). Open `index.html` and practise.

## Layout

```
index.html                  # app shell (single page) — Tailwind tokens + split-pane layout
assets/
  css/shell.css             # pane geometry: 50dvh question pane, filling answer pane
  css/style.css             # component styling, themed from the token palette
  js/app.js                 # quiz logic + mini-markdown renderer
  schema.md                 # DATA CONTRACT — read this before authoring decks
  question-bank.schema.json # JSON Schema (draft 2020-12) for deck files
data/
  sample-questions.json     # sample deck (9 questions, all fields exercised)
  stress-deck.json          # integration-test deck (long rationale, table, image)
  broken-deck.json          # demo deck that triggers the error panel
tests/
  smoke.mjs                 # dependency-free smoke test (node tests/smoke.mjs)
  make_probe.mjs            # regenerates __probe.html from index.html
  cdp_probe.mjs             # headless Chrome/Edge geometry+errors probe (CDP)
TESTING.md                  # smoke test + automated probe + manual browser script
```

## Using the tool

- Serve the folder over http (`python -m http.server`, VS Code Live Server, etc.)
  and open `index.html` — `fetch()` is blocked on `file://` in most browsers.
  Opening straight from the filesystem also works: drag-and-drop and the file
  picker load decks without a server.
- Pick a deck, filter by topic, answer, and read the rationale — the correct
  answer and rationale appear in the answer pane below the question.
- Keyboard: `←`/`→` navigate · `A`–`D` or `1`–`9` pick option · `Enter`
  check/next · `R` reveal.
- Dark mode toggles from the toolbar and persists across reloads; per-deck
  progress (answers, position, topic filter) is saved to `localStorage`.
- Any deck JSON can be loaded ad hoc with the "load a deck file" picker or by
  dropping it on the page; deep-link with `?deck=data/sample-questions.json`.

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

## Authoring a deck

See **[assets/schema.md](assets/schema.md)** — it is the full data contract:
file shape (wrapped `{deck: …}` or bare array), per-field rules for
`id`/`topic`/`prompt`/`options`/`answer`/`rationale`, markdown support, and a
step-by-step guide for adding a new deck file.

## License

Apache-2.0 — see [LICENSE](LICENSE).