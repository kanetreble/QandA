# QandA

A dependency-free, browser-based Q&A tool for clinical question practice
(MedPrep-style vignettes). Open `index.html` and practise.

## Layout

```
index.html                  # app shell (single page)
assets/
  css/style.css             # styling
  js/app.js                 # quiz logic + mini-markdown renderer
  schema.md                 # DATA CONTRACT — read this before authoring decks
  question-bank.schema.json # JSON Schema (draft 2020-12) for deck files
data/
  sample-questions.json     # sample deck (9 questions, all fields exercised)
```

## Using the tool

- Serve the folder over http (`python -m http.server`, VS Code Live Server, etc.)
  and open `index.html` — `fetch()` is blocked on `file://` in most browsers.
- Pick a deck, filter by topic, answer, and read the rationale.
- Any deck JSON can be loaded ad hoc with the "load a deck file" picker.

## Authoring a deck

See **[assets/schema.md](assets/schema.md)** — it is the full data contract:
file shape (wrapped `{deck: …}` or bare array), per-field rules for
`id`/`topic`/`prompt`/`options`/`answer`/`rationale`, markdown support, and a
step-by-step guide for adding a new deck file.

## License

Apache-2.0 — see [LICENSE](LICENSE).