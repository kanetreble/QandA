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
  broken-deck.json          # demo deck that triggers the error panel
tests/
  smoke.mjs                 # dependency-free smoke test (node tests/smoke.mjs)
TESTING.md                  # smoke test + manual browser test script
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

See [TESTING.md](TESTING.md) for the full manual browser test script
(browsers, viewports, accessibility checks).

## Authoring a deck

See **[assets/schema.md](assets/schema.md)** — it is the full data contract:
file shape (wrapped `{deck: …}` or bare array), per-field rules for
`id`/`topic`/`prompt`/`options`/`answer`/`rationale`, markdown support, and a
step-by-step guide for adding a new deck file.

## License

Apache-2.0 — see [LICENSE](LICENSE).