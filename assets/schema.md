# Q&A Deck Schema

This document is the data contract for every deck file in `data/`. A deck is a
single JSON file consumed by the browser tool (`index.html` + `assets/js/app.js`).
A machine-readable version lives at [`question-bank.schema.json`](question-bank.schema.json)
(JSON Schema draft 2020-12) if you want editor/CI validation.

## File shape

A deck file is either:

1. **Wrapped** (preferred for new decks):

   ```json
   {
     "deck": {
       "title": "Deck title",
       "description": "Optional one-liner shown in the UI",
       "questions": [ ... ]
     }
   }
   ```

2. **Bare array** (tolerated for quick/legacy decks):

   ```json
   [ ... ]
   ```

The loader accepts both. When wrapped, the title is used as the deck heading;
when bare, the filename is used instead.

## Question item

| Field       | Type                | Required | Description |
|-------------|---------------------|----------|-------------|
| `id`        | string              | yes      | Unique within the deck. Convention: `<topic-slug>-<n>`, e.g. `cardiology-001`. Never reuse an id, even after editing. |
| `topic`     | string              | yes      | Category shown in the capsule, e.g. `"Cardiology"`, `"Pharmacology"`. Use consistent casing. Optional on slides. |
| `type`      | string              | no       | `"slide"` turns the item into a written-content **slide** (see below). Omit for a normal question. |
| `title`     | string              | no       | Slide heading (slides only). |
| `content`   | string              | slide    | Slide body — rich text, same rules as `prompt`. Required for slides. |
| `image`     | string              | no       | Slide picture (file path or data URI). Present → the slide card splits into two columns; absent → single column. |
| `prompt`    | string              | yes      | The question text. May contain **markdown** (bold, italic, lists, line breaks via `\n`) and inline HTML (`<em>`, `<strong>`, `<br>`). |
| `options`   | array of objects    | no       | Present for multiple-choice questions. Omit (or `[]`) for free-text questions. |
| `options[].label`   | string    | yes*     | Unique option identifier, e.g. `"A"`, `"B"`, … or `"opt1"`. This is what `answer` references. |
| `options[].text`    | string    | yes*     | Option body. Same markdown/HTML rules as `prompt`. |
| `options[].note`    | string    | no       | Per-option explanation shown on the distractor card in the answer pane ("Why the other options are incorrect or less correct"). Same markdown/HTML rules. Recommended for MC questions — the design's review column is built around it. |
| `answer`    | string              | yes      | For multiple choice: the **`label`** of the correct option (NOT the text, NOT the index). For free-text: the expected answer string; the tool compares case-insensitively after trimming. |
| `rationale` | string              | no       | Explanation shown after answering. Rich text — same markdown/HTML rules as `prompt`. May be multi-paragraph (use `\n\n` between paragraphs). Strongly recommended; the tool is for learning, not just scoring. |
| `difficulty`| string              | no       | `"easy" \| "medium" \| "hard"`. Used for filtering/sorting. |
| `tags`      | array of strings    | no       | Free-form keywords for search. |
| `source`    | string              | no       | Citation, e.g. `"MedPrep Module 3"` or `"ANZSCO guideline 2024"`. |

\* required only when `options` is present.

### Rules that keep the tool working

- `id` values are unique per deck — the app uses them as DOM keys and for progress tracking.
- `answer` must match an `options[].label` exactly (case-sensitive) when the question has options.
- Markdown is rendered by a tiny built-in renderer supporting: `**bold**`, `*italic*`,
  `` `code` ``, `- lists`, and paragraphs. Inline HTML passes through. If you need
  something fancier, extend `assets/js/app.js` (see `renderRichText`).

## Example item

```json
{
  "id": "cardiology-001",
  "topic": "Cardiology",
  "prompt": "A 62-year-old man presents with **crushing central chest pain** radiating to his left arm, diaphoresis, and ECG changes in V2–V4. What is the most likely diagnosis?",
  "options": [
    { "label": "A", "text": "Acute anterior STEMI" },
    { "label": "B", "text": "Pulmonary embolism", "note": "More classically pleuritic pain with hypoxia and sinus tachycardia rather than localised ST elevation." },
    { "label": "C", "text": "Aortic dissection", "note": "Tearing pain radiating to the back, often with asymmetric pulses." },
    { "label": "D", "text": "Pericarditis", "note": "Positional pain (worse lying flat, better sitting forward) with diffuse concave ST elevation and PR depression." }
  ],
  "answer": "A",
  "rationale": "Anterior lead changes (V2–V4) plus a typical ischaemic pain pattern localise to the LAD territory.\n\nPE would more classically present with pleuritic pain and hypoxia; dissection pain is tearing and may radiate to the back; pericarditis pain is positional (worse lying flat, better sitting forward).",
  "difficulty": "easy",
  "tags": ["ACS", "ECG"],
  "source": "MedPrep-style clinical vignette"
}
```

## Slide items

A deck item with `"type": "slide"` is a **slide**: a written-content page with
no question, options or answer. Slides share the deck, the navigation
(`←`/`→`, `Enter`), the capsule and the fit-to-page scaling with questions —
and can be mixed freely with them in one deck.

Layout rule: **with an `image` the slide card splits into two columns**
(content left, picture right, once the card is ≥640px wide — it stacks below
that); **without one it stays single column**, like the question pages.

`prompt`, `options`, `answer` and `rationale` are not used on slides (a
validation error if present). `topic`, `title`, `image` and `source` are
optional; `content` is required.

### Example slide

```json
{
  "id": "study-skills-002",
  "type": "slide",
  "topic": "Study skills",
  "title": "Spaced repetition",
  "image": "assets/img/forgetting-curve.svg",
  "content": "Review material at *increasing intervals*.\n\nEach successful recall flattens the forgetting curve.",
  "source": "Cepeda et al. 2006"
}
```

## Adding a new deck file

1. Create `data/<deck-slug>.json` (lowercase, hyphenated filename, e.g.
   `data/neurology-essentials.json`).
2. Use the **wrapped** shape (`{ "deck": { "title": ..., "questions": [...] } }`).
3. Validate against `question-bank.schema.json` (any JSON Schema linter, or
   `python -m json.tool <deck>.json` for a syntax check).
4. Give every item a unique `id` and a `topic` consistent with existing decks.
5. Open `index.html` (served over http) and load your deck with the file picker —
   or register it permanently by adding a line to `DECK_FILES` in
   `assets/js/app.js`.
6. Commit.

## Style notes for authors

- Write prompts as real vignettes where possible (patient, findings, question) —
  that is the MedPrep house style.
- Keep `rationale` teaching-focused: explain *why the right answer is right* and
  *why the best distractors are wrong*.
- For MC questions, also fill `options[].note` on the distractors — one or two
  sentences each explaining why that option is incorrect or less correct. These
  render as the per-option cards in the answer pane's review column.
- Unicode is fine (µg, ±, →, —, accented names); the file is UTF-8, no BOM.