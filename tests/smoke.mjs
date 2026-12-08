// QandA smoke test — dependency-free, run with:  node tests/smoke.mjs
//
// Checks the things that silently break during integration:
//   1. index.html wires up app.js + both stylesheets (no placeholder leftovers)
//   2. every element id app.js looks up exists in index.html
//   3. the bundled decks parse and satisfy the data contract (assets/schema.md)
//   4. the broken deck actually produces validation errors
//   5. shell.css keeps the two-column side-by-side geometry (>=1024px)
//   6. vendored offline assets exist and bundled-decks.js matches data/*.json
// Exits non-zero on the first failure group.

import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => readFileSync(join(root, p), "utf8");

let failures = 0;
const ok = (msg) => console.log("  ok  " + msg);
const bad = (msg) => { failures++; console.log(" FAIL " + msg); };

// ---------------------------------------------------------------- 1. wiring
console.log("index.html wiring");
const html = read("index.html");
for (const needle of [
  'assets/js/app.js',
  'assets/css/shell.css',
  'assets/css/style.css',
  'id="question-pane"',
  'id="answer-pane"',
  'id="answer-callout"',
  'id="distractor-block"',
  "localStorage.getItem('qanda-theme')",
  'id="tailwind-config"',
  'assets/vendor/tailwind.js',
  'assets/fonts/fonts.css',
  'assets/js/bundled-decks.js',
  'id="reset-answers"',
  'id="study-grid"',
  'id="capsule-bar"',
  'id="slide-card"',
]) {
  if (html.includes(needle)) ok(needle);
  else bad("index.html missing: " + needle);
}
if (/Answer &amp; Rationale — MedPrep/.test(html) || /4AT/.test(html)) {
  bad("placeholder shell content still present");
} else {
  ok("no placeholder content");
}
/* Simplification pass: toolbar, keyhint and stem echo must stay removed. */
for (const gone of ["back-to-decks", "keyhint", "answer-stem", "btn-theme", "prev-question", "next-question", "topic-filter", "jump-list", "quiz-nav", 'id="q-capsule"', 'id="a-capsule"', 'id="q-topic"', 'id="a-topic"', 'id="a-progress"', 'id="next-card"', 'id="next-inline"', 'id="next-title"', 'id="answer-empty"', 'id="answer-grid"', 'class="review-grid"']) {
  if (html.includes(gone)) bad("index.html still contains removed: " + gone);
  else ok("index.html free of: " + gone);
}

// ------------------------------------------------------- 2. app.js DOM ids
console.log("app.js ↔ index.html ids");
const app = read("assets/js/app.js");
// syntax check first — a broken app.js silently empties the deck list
{
  const { execFileSync } = await import("node:child_process");
  try {
    execFileSync(process.execPath, ["--check", join(root, "assets/js/app.js")], { stdio: "pipe" });
    ok("app.js parses (node --check)");
  } catch (e) {
    bad("app.js syntax error: " + String(e.stderr || e.message).split("\n").slice(0, 3).join(" "));
  }
}
const ids = new Set();
for (const m of app.matchAll(/\$\("([a-z0-9-]+)"\)/gi)) ids.add(m[1]);
for (const m of app.matchAll(/getElementById\("([a-z0-9-]+)"\)/gi)) ids.add(m[1]);
let missing = 0;
for (const id of [...ids].sort()) {
  if (!html.includes(`id="${id}"`)) { bad(`app.js references #${id} — not in index.html`); missing++; }
}
if (!missing) ok(`all ${ids.size} ids referenced by app.js exist in index.html`);

// --------------------------------------------------------- 3. data contract
console.log("bundled decks");
const ID_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;
function checkDeck(file, { expectErrors = false } = {}) {
  const raw = JSON.parse(read(file));
  const deck = Array.isArray(raw) ? { title: "(bare array)", questions: raw } : raw.deck;
  const problems = [];
  if (!deck || typeof deck.title !== "string" || !deck.title.trim()) problems.push("deck.title");
  if (!Array.isArray(deck.questions) || deck.questions.length === 0) problems.push("deck.questions");
  const seen = new Set();
  for (const [i, q] of (deck.questions || []).entries()) {
    const at = `q[${i}]`;
    if (typeof q.id !== "string" || !ID_RE.test(q.id)) problems.push(`${at}.id`);
    else if (seen.has(q.id)) problems.push(`${at}.id duplicate (${q.id})`);
    else seen.add(q.id);
    const isSlide = q.type === "slide";
    if (isSlide) {
      if (typeof q.content !== "string" || !q.content.trim()) problems.push(`${at}.content`);
    } else if (typeof q.prompt !== "string" || !q.prompt.trim()) {
      problems.push(`${at}.prompt`);
    }
    if (q.options !== undefined) {
      if (!Array.isArray(q.options) || q.options.length < 2) problems.push(`${at}.options`);
      else {
        const labels = q.options.map((o) => o.label);
        if (new Set(labels).size !== labels.length) problems.push(`${at}.options duplicate labels`);
        if (!labels.includes(q.answer)) problems.push(`${at}.answer not among option labels`);
      }
    } else if (!isSlide && (typeof q.answer !== "string" || !q.answer.trim())) {
      problems.push(`${at}.answer (free-text)`);
    }
    if (q.rationale !== undefined && typeof q.rationale !== "string") problems.push(`${at}.rationale`);
    if (Array.isArray(q.options)) {
      q.options.forEach((o, j) => {
        if (o.note !== undefined && typeof o.note !== "string") problems.push(`${at}.options[${j}].note`);
      });
    }
    if (q.difficulty !== undefined && !["easy", "medium", "hard"].includes(q.difficulty)) problems.push(`${at}.difficulty`);
  }
  const hasErrors = problems.length > 0;
  if (hasErrors === expectErrors) {
    ok(`${file}: ${expectErrors ? problems.length + " expected error(s)" : (deck.questions || []).length + " questions, contract OK"}`);
  } else {
    bad(`${file}: ${expectErrors ? "expected errors, got none" : "unexpected: " + problems.join("; ")}`);
  }
}
checkDeck("data/sample-questions.json");
checkDeck("data/stress-deck.json");
checkDeck("data/slides-demo.json");
checkDeck("data/broken-deck.json", { expectErrors: true });

// ------------------------------------------------------------ 5. geometry
console.log("shell.css geometry");
const shell = read("assets/css/shell.css");
for (const needle of [
  "grid-template-columns: 1fr 1fr",   // two columns once answered
  "#study-grid.two-col",              // ...gated on the .two-col state class
  "display: none",                    // single column until then
  "min-width: 1024px",
  "overflow-y: auto",                 // fit-floor safety net
  "overscroll-behavior",
  "#capsule-bar",                     // single capsule bar (now at the bottom)
  "margin-block: auto",               // boxes vertically centred in the pane
]) {
  if (shell.includes(needle)) ok("shell.css contains: " + needle);
  else bad("shell.css missing: " + needle);
}
for (const needle of ["fitPanes", "FIT_MIN", "FIT_MAX", "FIT_FILL", "BOX_FILL_MIN", "BOX_FILL_MAX", "primaryBox", "opts-stacked", 'ev.key === "`"', "function resetQuestion", "function renderSlide", "function currentIsSlide"]) {
  if (app.includes(needle)) ok("app.js contains: " + needle);
  else bad("app.js missing: " + needle);
}
if (app.includes("next-inline")) bad("app.js still references next-inline");
else ok("app.js free of next-inline");
const css = read("assets/css/style.css");
for (const needle of [".opts-stacked #q-options", "grid-template-columns: 1fr 1fr"]) {
  if (css.includes(needle)) ok("style.css contains: " + needle);
  else bad("style.css missing: " + needle);
}

// ------------------------------------------------------- 6. offline assets
console.log("offline assets");
for (const f of ["assets/vendor/tailwind.js", "assets/fonts/fonts.css"]) {
  try { read(f); ok(f + " present"); } catch { bad(f + " missing"); }
}
{
  const src = read("assets/js/bundled-decks.js");
  const bundle = new Function(src + "\nreturn globalThis.BUNDLED_DECKS;")();
  for (const f of ["sample-questions.json", "stress-deck.json", "slides-demo.json", "broken-deck.json"]) {
    const key = "data/" + f;
    if (!(key in bundle)) { bad(`bundled-decks.js missing ${key}`); continue; }
    const live = JSON.parse(read(key));
    if (JSON.stringify(bundle[key]) !== JSON.stringify(live)) {
      bad(`bundled-decks.js drifted from ${key} — run: node tests/make_bundled.mjs`);
    }
  }
  ok("bundled-decks.js matches data/*.json");
}

console.log(failures ? `\n${failures} failure(s)` : "\nAll smoke checks passed.");
process.exit(failures ? 1 : 0);