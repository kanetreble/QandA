/* QandA — browser-based Q&A tool. No dependencies, no build step.
 *
 * Runs from file:// and from a static server.
 * Data contract: assets/schema.md (JSON Schema: assets/question-bank.schema.json).
 * Decks accept either { deck: { title, description, questions: [...] } } or a bare array.
 *
 * Loading a deck:
 *   1. Drag-and-drop or file picker (any .json file, works on file://).
 *   2. Built-in deck picker (DECK_FILES below, fetched — needs http://).
 *   3. Deep link: index.html?deck=data/sample-questions.json
 *
 * Progress (current question, topic filter, per-question answers) is stored
 * per deck in localStorage under "qanda:v1:<deckKey>".
 */
"use strict";

/* Register a bundled deck for the built-in picker here. */
const DECK_FILES = [
  { file: "data/sample-questions.json", label: "Sample deck" },
  { file: "data/stress-deck.json", label: "Stress deck (long/short/table/image)" },
  { file: "data/slides-demo.json", label: "Slides demo (text + picture slides)" },
  { file: "data/broken-deck.json", label: "Broken deck (error-panel demo)" },
];

const LS_PREFIX = "qanda:v1:";
const ID_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const KNOWN_Q_FIELDS = ["id", "topic", "type", "title", "content", "image", "prompt", "options", "answer", "rationale", "difficulty", "tags", "source"];
const KNOWN_DECK_FIELDS = ["title", "description", "questions"];

/* ------------------------------------------------------------------ state */
let deck = null;              // { title, description, questions }
let deckKey = "";             // localStorage key for this deck's progress
let order = [];               // question indexes, topic filter applied
let current = 0;              // position within `order` (== order.length at end)
let selectedLabel = null;
let answered = false;
const records = new Map();    // qid -> { status: "correct"|"wrong"|"revealed", selected, text }

const $ = (id) => document.getElementById(id);

/* ------------------------------------------------------------- validation
 * Hand-rolled mirror of assets/question-bank.schema.json. Produces readable,
 * per-question errors instead of failing silently.
 */
function describeType(v) {
  if (v === null) return "null";
  if (Array.isArray(v)) return "array";
  return typeof v; // string | number | boolean | object | undefined
}

function validateDeck(raw, fallbackTitle) {
  const errors = [];
  let title = fallbackTitle || "Untitled deck";
  let description = "";
  let questions = null;

  if (Array.isArray(raw)) {
    questions = raw;
  } else if (raw && typeof raw === "object" && "deck" in raw) {
    const d = raw.deck;
    if (!d || typeof d !== "object" || Array.isArray(d)) {
      errors.push({ where: "deck", msg: "must be an object." });
    } else {
      if (d.title !== undefined) {
        if (typeof d.title === "string" && d.title) title = d.title;
        else errors.push({ where: "deck.title", msg: "must be a non-empty string." });
      }
      if (d.description !== undefined) {
        if (typeof d.description === "string") description = d.description;
        else errors.push({ where: "deck.description", msg: "must be a string." });
      }
      questions = d.questions;
      if (questions !== undefined && !Array.isArray(questions)) {
        errors.push({ where: "deck.questions", msg: "must be an array." });
      }
      const extra = Object.keys(d).filter((k) => !KNOWN_DECK_FIELDS.includes(k));
      if (extra.length) errors.push({ where: "deck", msg: `unknown field(s): ${extra.join(", ")}.` });
    }
  } else {
    errors.push({ where: "file", msg: `expected a top-level array or { "deck": { … } }, got ${describeType(raw)}.` });
  }

  if (!Array.isArray(questions)) {
    if (errors.length === 0) errors.push({ where: "deck.questions", msg: "missing (required)." });
    questions = [];
  } else if (questions.length === 0) {
    errors.push({ where: "deck.questions", msg: "must contain at least 1 question." });
  }

  const seenIds = new Map();
  questions.forEach((q, i) => {
    const idHint = q && typeof q.id === "string" && q.id ? ` "${q.id}"` : "";
    const at = (field) => `question #${i}${idHint}${field ? " → " + field : ""}`;
    if (!q || typeof q !== "object" || Array.isArray(q)) {
      errors.push({ where: at(""), msg: `expected an object, got ${describeType(q)}.` });
      return;
    }
    const extra = Object.keys(q).filter((k) => !KNOWN_Q_FIELDS.includes(k));
    if (extra.length) errors.push({ where: at(""), msg: `unknown field(s): ${extra.join(", ")}.` });

    if (typeof q.id !== "string" || !q.id) {
      errors.push({ where: at("id"), msg: "missing or not a string (required)." });
    } else if (!ID_PATTERN.test(q.id)) {
      errors.push({ where: at("id"), msg: `"${q.id}" must be lowercase and hyphenated (e.g. "cardiology-001").` });
    } else if (seenIds.has(q.id)) {
      errors.push({ where: at("id"), msg: `duplicate id — first used by question #${seenIds.get(q.id)}.` });
    } else {
      seenIds.set(q.id, i);
    }

    const isSlide = q.type === "slide";
    if (q.type !== undefined && !isSlide) {
      errors.push({ where: at("type"), msg: `unknown type — use "slide", or omit it for a question.` });
    }
    if (isSlide) {
      /* Slide: a written-content page. Only content is required; topic,
         title and image are optional; question fields are not used. */
      if (typeof q.content !== "string" || !q.content.trim()) errors.push({ where: at("content"), msg: "missing or empty (required for slides)." });
      for (const f of ["topic", "title", "image"]) {
        if (q[f] !== undefined && typeof q[f] !== "string") errors.push({ where: at(f), msg: "must be a string." });
      }
      for (const f of ["prompt", "options", "answer", "rationale"]) {
        if (q[f] !== undefined) errors.push({ where: at(f), msg: "not used on slides — move the text into content." });
      }
    } else {
      if (typeof q.topic !== "string" || !q.topic) errors.push({ where: at("topic"), msg: "missing or empty (required)." });
      if (typeof q.prompt !== "string" || !q.prompt) errors.push({ where: at("prompt"), msg: "missing or empty (required)." });
      if (typeof q.answer !== "string" || !q.answer) errors.push({ where: at("answer"), msg: "missing or empty (required)." });
    }

    if (q.options !== undefined) {
      if (!Array.isArray(q.options)) {
        errors.push({ where: at("options"), msg: "must be an array (or omitted for free-text questions)." });
      } else {
        const labels = new Set();
        q.options.forEach((opt, j) => {
          const oAt = at(`options[${j}]`);
          if (!opt || typeof opt !== "object" || Array.isArray(opt)) {
            errors.push({ where: oAt, msg: `expected an object, got ${describeType(opt)}.` });
            return;
          }
          const oExtra = Object.keys(opt).filter((k) => k !== "label" && k !== "text" && k !== "note");
          if (oExtra.length) errors.push({ where: oAt, msg: `unknown field(s): ${oExtra.join(", ")}.` });
          if (typeof opt.label !== "string" || !opt.label || opt.label.length > 8) {
            errors.push({ where: oAt + ".label", msg: "must be a non-empty string of at most 8 characters." });
          } else if (labels.has(opt.label)) {
            errors.push({ where: oAt + ".label", msg: `duplicate label "${opt.label}".` });
          } else {
            labels.add(opt.label);
          }
          if (typeof opt.text !== "string" || !opt.text) errors.push({ where: oAt + ".text", msg: "missing or empty (required)." });
          if (opt.note !== undefined && typeof opt.note !== "string") errors.push({ where: oAt + ".note", msg: "must be a string." });
        });
        if (q.options.length > 0 && typeof q.answer === "string" && !labels.has(q.answer)) {
          errors.push({ where: at("answer"), msg: `"${q.answer}" does not match any options[].label.` });
        }
      }
    }

    if (q.rationale !== undefined && typeof q.rationale !== "string") errors.push({ where: at("rationale"), msg: "must be a string." });
    if (q.difficulty !== undefined && !["easy", "medium", "hard"].includes(q.difficulty)) {
      errors.push({ where: at("difficulty"), msg: `must be "easy", "medium" or "hard", got ${JSON.stringify(q.difficulty)}.` });
    }
    if (q.tags !== undefined && (!Array.isArray(q.tags) || q.tags.some((t) => typeof t !== "string"))) {
      errors.push({ where: at("tags"), msg: "must be an array of strings." });
    }
    if (q.source !== undefined && typeof q.source !== "string") errors.push({ where: at("source"), msg: "must be a string." });
  });

  return { title, description, questions, errors };
}

/* ---------------------------------------------------------- rich text util
 * Escapes HTML, then applies the mini-markdown subset documented in schema.md:
 * **bold**, *italic*, `code`, "- " lists, blank-line paragraphs.
 * Whitelisted inline HTML tags (<em> <strong> <i> <b> <br> <sub> <sup>)
 * survive by being un-escaped afterwards.
 */
function renderRichText(text) {
  const html = String(text)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/!\[([^\]]*)\]\(([^)]+)\)/g, '<img src="$2" alt="$1" loading="lazy">')
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/(^|[\s(])\*(?!\s)(.+?)\*(?=[\s.,;:!?)]|$)/g, "$1<em>$2</em>")
    .replace(/`(.+?)`/g, "<code>$1</code>")
    .replace(/&lt;(\/?(?:em|strong|i|b|br|sub|sup))&gt;/gi, "<$1>");
  const blocks = html.split(/\n{2,}/).map((block) => {
    const lines = block.split("\n");
    const isList = lines.every((l) => /^\s*[-*]\s+/.test(l));
    const isTable = lines.length >= 2 &&
      lines.every((l) => /^\s*\|.*\|\s*$/.test(l)) &&
      /^\s*\|[\s:|-]+\|\s*$/.test(lines[1]);
    if (isTable) {
      const cells = (l) => l.trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim());
      const head = cells(lines[0]);
      const body = lines.slice(2).map(cells);
      return "<table><thead><tr>" + head.map((c) => `<th>${c}</th>`).join("") +
        "</tr></thead><tbody>" +
        body.map((r) => "<tr>" + r.map((c) => `<td>${c}</td>`).join("") + "</tr>").join("") +
        "</tbody></table>";
    }
    if (isList) {
      return "<ul>" + lines.map((l) => "<li>" + l.replace(/^\s*[-*]\s+/, "") + "</li>").join("") + "</ul>";
    }
    const headingOnly = lines.length === 1 && /^\s*#{1,3}\s+/.test(lines[0]);
    if (headingOnly) {
      return '<h4 class="rt-h">' + lines[0].replace(/^\s*#{1,3}\s+/, "") + "</h4>";
    }
    return "<p>" + lines.join("<br>") + "</p>";
  });
  return blocks.join("");
}

/* ------------------------------------------------------ progress storage */
function storageKey() { return LS_PREFIX + deckKey; }
const LAST_DECK_KEY = LS_PREFIX + "last";

/* Flatten mini-markdown to plain speech text for aria-live announcements:
 * images -> alt, links -> text, drop heading/inline markers, collapse
 * whitespace. Tables become a run of cell words. */
function flattenText(text) {
  return String(text)
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/^\s*#{1,3}\s+/gm, "")
    .replace(/[`*|]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function saveProgress() {
  const recs = {};
  for (const [id, r] of records) recs[id] = r;
  try {
    localStorage.setItem(storageKey(), JSON.stringify({
      index: current,
      records: recs,
    }));
    if (deckKey) localStorage.setItem(LAST_DECK_KEY, deckKey);
  } catch (_) { /* storage full or blocked (private mode) — non-fatal */ }
}

function loadSaved() {
  try { return JSON.parse(localStorage.getItem(storageKey()) || "null"); }
  catch (_) { return null; }
}

const RESET_KEY = LS_PREFIX + "reset";

/* The deck picker's "Reset saved answers" checkbox: when checked, a deck loads
 * fresh — stored records and position are ignored (and overwritten on the
 * first answer). Persisted across sessions so the choice sticks. */
function resetChecked() {
  const box = $("reset-answers");
  return Boolean(box && box.checked);
}

/* ------------------------------------------------- fit-to-page (no scroll)
 * At >=1024px the shell is viewport-locked, so long prompts/rationales would
 * otherwise scroll inside their pane. After every render, each visible pane's
 * .pane-inner is scaled to make better use of the screen: zoomed DOWN
 * (bounded by FIT_MIN) until it fits, or zoomed UP (bounded by FIT_MAX)
 * when short content would only partly fill the pane — text grows to fill
 * the space instead of leaving the box empty. Below 1024px the page stacks
 * and scrolls normally, so zoom is cleared. */
const FIT_MIN = 0.6;      /* scale-down floor: below this the pane scrolls */
const FIT_MAX = 1.8;      /* scale-up cap — text grows to ~1.8x at most.
                           * Higher caps made short questions comically
                           * big AND overflowed the pane (inner taller
                           * than the viewport -> pane scrollbar). 1.8x
                           * keeps the box <= pane at any window height. */
const FIT_FILL = 0.8;     /* scale-up target: content fills ~80% of the pane */
const BOX_FILL_MIN = 0.7; /* the 70-90% rule: minimum box height */
const BOX_FILL_MAX = 0.9; /* ...and the cap — a box never fills the pane */

/* The pane's primary box: the visible slide, or an UNANSWERED question
 * card. Answered questions carry the callout as well — there the natural
 * heights + zoom already fill the pane, so no floor is applied (the group
 * is still vertically centred by the pane's flex layout). */
function primaryBox(inner) {
  const visible = [...inner.querySelectorAll("#slide-card, #question-card")]
    .filter((c) => !c.hidden);
  if (visible.length !== 1) return null;
  const box = visible[0];
  if (box.id === "question-card" && answered) return null;
  return box;
}

function fitPane(pane) {
  if (!pane || pane.hidden) return;
  const inner = pane.querySelector(".pane-inner");
  if (!inner) return;
  inner.style.zoom = "";
  const cards = [...inner.querySelectorAll("#slide-card, #question-card")];
  cards.forEach((c) => { c.style.minHeight = ""; c.style.maxHeight = ""; });
  if (!window.matchMedia("(min-width: 1024px)").matches) return;
  if (inner.getBoundingClientRect().width === 0) return; /* display:none pane */
  const avail = pane.clientHeight;
  const need0 = inner.getBoundingClientRect().height;
  if (avail <= 0 || need0 <= 0) return;
  let z = 1;
  if (need0 > avail) {
    /* too tall — shrink (iteratively: rounding can leave a sliver over) */
    for (let i = 0; i < 4; i++) {
      const need = inner.getBoundingClientRect().height;
      if (need <= avail + 0.5) break;
      z = Math.max(FIT_MIN, z * (avail / need) * 0.99);
      inner.style.zoom = z.toFixed(3);
    }
  } else if (need0 < avail * FIT_FILL) {
    /* too short — scale the text UP so the box fills the screen */
    z = Math.min(FIT_MAX, (avail * FIT_FILL) / need0);
    inner.style.zoom = z.toFixed(3);
  }
  /* 70-90% rule: the primary box never falls below 70% of the pane and
   * never exceeds 90%. Heights are divided by z because CSS zoom scales
   * them — the rendered box lands on the rule either way. Content stays
   * TOP-ALIGNED inside the box; the pane's flex layout centres it. */
  const box = primaryBox(inner);
  if (box) {
    box.style.minHeight = Math.round((avail * BOX_FILL_MIN) / z) + "px";
    box.style.maxHeight = Math.round((avail * BOX_FILL_MAX) / z) + "px";
  }
}

let fitQueued = false;
function fitPanes() {
  if (fitQueued) return;
  fitQueued = true;
  requestAnimationFrame(() => {
    fitQueued = false;
    fitPane($("question-pane"));
    fitPane($("answer-pane"));
  });
}

let fitResizeTimer = null;
window.addEventListener("resize", () => {
  clearTimeout(fitResizeTimer);
  fitResizeTimer = setTimeout(fitPanes, 150);
});
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => fitPanes());

/* ------------------------------------------------------------- quiz logic */
function filteredIndexes() {
  return deck.questions.map((_, i) => i);
}

function computeScore() {
  let correct = 0, attempted = 0, revealed = 0;
  for (const qi of order) {
    const r = records.get(deck.questions[qi].id);
    if (!r) continue;
    if (r.status === "revealed") revealed += 1;
    else { attempted += 1; if (r.status === "correct") correct += 1; }
  }
  return { correct, attempted, revealed };
}

function announce(msg) {
  const el = $("sr-live");
  if (el) el.textContent = msg;
}

/* The single metadata capsule, centred at the BOTTOM of the page in every
 * state (question, answered, slide, deck-complete). One capsule per page —
 * the old per-pane duplicates were removed. */
function setCapsule(topic, labelText) {
  $("capsule-bar").hidden = false;
  $("capsule-topic").textContent = topic || "";
  $("capsule-dot").hidden = !topic;
  $("capsule-progress").textContent = labelText;
}
function hideCapsule() { $("capsule-bar").hidden = true; }

/* The answer callout (correct answer + rationale) sits directly BELOW the
 * question card in the left pane; the right pane holds the distractor
 * cards. Both are hidden while the question is unanswered. */
function renderAnswerPane(q, rec) {
  const callout = $("answer-callout");
  const block = $("distractor-block");

  if (!rec) {
    callout.hidden = true;
    block.hidden = true;
    return;
  }

  callout.hidden = false;
  callout.dataset.status = rec.status;
  const badge = $("answer-badge");
  badge.dataset.status = rec.status;
  $("answer-badge-icon").textContent =
    rec.status === "correct" ? "check_circle" : rec.status === "wrong" ? "cancel" : "visibility";
  $("answer-badge-text").textContent =
    rec.status === "correct" ? "Correct" : rec.status === "wrong" ? "Not quite" : "Revealed";

  const ansOpt = Array.isArray(q.options) ? q.options.find((o) => o.label === q.answer) : null;
  $("answer-letter").textContent = ansOpt ? ansOpt.label : "";
  $("answer-text").textContent = ansOpt ? ansOpt.text : q.answer;

  // Rationale lives inside the callout now.
  if (q.rationale) {
    $("q-rationale").innerHTML = renderRichText(q.rationale);
    $("q-rationale").hidden = false;
  } else {
    $("q-rationale").innerHTML = "";
    $("q-rationale").hidden = true;
  }
  const src = $("q-source");
  src.hidden = !q.source;
  src.textContent = q.source || "";

  // Distractor breakdown: every non-answer option gets a card. The card the
  // learner picked (on a wrong answer) is flagged "Your pick"; others
  // "Incorrect". Per-option explanations come from the optional `note` field.
  renderDistractors(q, rec);
}

function renderDistractors(q, rec) {
  const block = $("distractor-block");
  const list = $("distractor-list");
  list.innerHTML = "";

  const options = Array.isArray(q.options) ? q.options : [];
  const distractors = options.filter((o) => o.label !== q.answer);
  if (!distractors.length) { block.hidden = true; return; }
  block.hidden = false;

  distractors.forEach((opt) => {
    const picked = rec && rec.status === "wrong" && rec.selected === opt.label;
    const card = document.createElement("article");
    card.className = "distractor-card" + (picked ? " picked" : "");

    const header = document.createElement("header");
    header.className = "distractor-header";
    const title = document.createElement("div");
    title.className = "distractor-title";
    const key = document.createElement("span");
    key.className = "distractor-key";
    key.textContent = opt.label;
    const name = document.createElement("h4");
    name.className = "distractor-name";
    name.innerHTML = renderRichText(opt.text);
    title.append(key, name);

    const badge = document.createElement("span");
    badge.className = "opt-badge";
    badge.innerHTML =
      `<span class="material-symbols-outlined" aria-hidden="true">${picked ? "highlight_off" : "cancel"}</span>`;
    badge.append(document.createTextNode(picked ? "Your pick" : "Incorrect"));

    header.append(title, badge);
    card.appendChild(header);

    if (opt.note) {
      const note = document.createElement("div");
      note.className = "distractor-note";
      note.innerHTML = renderRichText(opt.note);
      card.appendChild(note);
    }
    list.appendChild(card);
  });
}

/* A slide: a written-content page with no question. With a picture the card
 * splits into two columns (content | picture); without one it stays single
 * column, like the question pages. fitPanes() scales the whole card to
 * maximise screen use, exactly like the question pages. */
function currentIsSlide() {
  return current < order.length && deck.questions[order[current]].type === "slide";
}

function renderSlide(q) {
  answered = false;
  selectedLabel = null;
  $("study-grid").classList.remove("two-col");
  $("question-card").hidden = true;
  $("slide-card").hidden = false;
  $("score-panel").hidden = true;
  $("q-feedback").hidden = true;
  $("check-answer").hidden = true;
  $("reveal-answer").hidden = true;
  $("answer-callout").hidden = true;
  $("distractor-block").hidden = true;
  const card = $("slide-card");
  card.classList.toggle("has-image", Boolean(q.image));
  const title = $("slide-title");
  title.hidden = !q.title;
  title.textContent = q.title || "";
  $("slide-content").innerHTML = renderRichText(q.content || "");
  const src = $("slide-source");
  src.hidden = !q.source;
  src.textContent = q.source || "";
  const fig = $("slide-figure");
  const img = $("slide-image");
  if (q.image) {
    fig.hidden = false;
    img.src = q.image;
    img.alt = q.title || q.topic || "Slide picture";
  } else {
    fig.hidden = true;
    img.removeAttribute("src");
  }
  const pad2 = (n) => String(n).padStart(2, "0");
  setCapsule(q.topic, `Slide ${pad2(current + 1)} / ${pad2(order.length)}`);
  announce(`Slide ${current + 1} of ${order.length}. ${flattenText(q.title || q.content || "")}`);
  fitPanes();
}

function renderQuestion() {
  if (current >= order.length) {
    /* Deck-complete: single column — the score panel stands alone. */
    $("study-grid").classList.remove("two-col");
    $("question-card").hidden = true;
    $("slide-card").hidden = true;
    $("score-panel").hidden = false;
    const s = computeScore();
    $("score-summary").textContent =
      `You answered ${s.correct} of ${s.attempted} questions correctly.` +
      (s.revealed ? ` ${s.revealed} revealed without answering.` : "");
    $("answer-callout").hidden = true;
    $("distractor-block").hidden = true;
    const lastQ = deck.questions[order[order.length - 1]];
    setCapsule(lastQ && lastQ.topic,
      `Q ${String(order.length).padStart(2, "0")} / ${String(order.length).padStart(2, "0")}`);
    announce("Deck complete. " + $("score-summary").textContent);
    return;
  }

  $("question-card").hidden = false;
  $("score-panel").hidden = true;
  const q = deck.questions[order[current]];
  if (q.type === "slide") { renderSlide(q); return; }
  $("slide-card").hidden = true;
  const rec = records.get(q.id) || null;
  answered = Boolean(rec);
  selectedLabel = rec && rec.selected != null ? rec.selected : null;

  /* Single column while the question is open. Answered MC questions get the
     two-column layout — distractor cards beside the question — but only when
     there ARE distractors; free-text answers keep the callout single-column
     below the question. */
  const hasDistractors =
    Array.isArray(q.options) && q.options.some((o) => o.label !== q.answer);
  $("study-grid").classList.toggle("two-col", answered && hasDistractors);

  const pad2 = (n) => String(n).padStart(2, "0");
  setCapsule(q.topic, `Q ${pad2(current + 1)} / ${pad2(order.length)}`);

  const diff = $("q-difficulty");
  if (q.difficulty) {
    diff.hidden = false;
    diff.textContent = q.difficulty;
    diff.dataset.d = q.difficulty;
  } else {
    diff.hidden = true;
  }

  $("q-prompt").innerHTML = renderRichText(q.prompt);

  const opts = $("q-options");
  const free = $("q-freetext");
  opts.innerHTML = "";
  const options = Array.isArray(q.options) ? q.options : [];
  const hasOptions = options.length > 0;

  if (hasOptions) {
    opts.hidden = false;
    free.hidden = true;
    options.forEach((opt) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "option-btn";
      btn.dataset.label = opt.label;
      btn.innerHTML = `<span class="radio-dot" aria-hidden="true"></span><span class="opt-label"></span><span class="opt-text"></span>`;
      btn.querySelector(".opt-label").textContent = opt.label + ".";
      btn.querySelector(".opt-text").innerHTML = renderRichText(opt.text);
      if (rec) {
        btn.disabled = true;
        if (opt.label === q.answer) btn.classList.add("correct");
        else if (opt.label === rec.selected) btn.classList.add("wrong");
      } else {
        btn.addEventListener("click", () => selectOption(opt.label));
        if (opt.label === selectedLabel) btn.classList.add("selected");
      }
      opts.appendChild(btn);
    });
  } else {
    opts.hidden = true;
    free.hidden = false;
    const inp = $("freetext-answer");
    inp.value = rec && rec.text != null ? rec.text : "";
    inp.disabled = answered;
    if (!answered) inp.focus();
  }

  /* Short one-line options beside a long stem leave the options column
     mostly empty — stack instead: prompt on top, options in a two-column
     grid below (CSS .opts-stacked). Longer options keep side-by-side. */
  if (hasOptions) {
    const optLens = options.map((o) => flattenText(o.text).length);
    const maxOptLen = Math.max(...optLens);
    const stemLen = flattenText(q.prompt).length;
    $("question-card").classList.toggle(
      "opts-stacked", maxOptLen <= 48 && stemLen >= maxOptLen * 2);
  } else {
    $("question-card").classList.remove("opts-stacked");
  }

  const fb = $("q-feedback");
  if (rec) {
    fb.hidden = false;
    if (rec.status === "correct") {
      fb.className = "q-feedback ok";
      fb.textContent = "✓ Correct";
    } else if (rec.status === "wrong") {
      fb.className = "q-feedback bad";
      fb.textContent = `✗ Not quite — see the answer & rationale pane.`;
    } else {
      fb.className = "q-feedback revealed";
      fb.textContent = `◐ Answer revealed — see the answer & rationale pane.`;
    }
  } else {
    fb.hidden = true;
  }
  renderAnswerPane(q, rec);

  const flatPrompt = flattenText(q.prompt);
  announce(`Question ${current + 1} of ${order.length}. ${q.topic}. ${flatPrompt}`);

  $("check-answer").hidden = answered;
  $("check-answer").disabled = hasOptions && !selectedLabel;
  $("reveal-answer").hidden = answered;

  fitPanes();
}

function selectOption(label) {
  if (answered || current >= order.length) return;
  selectedLabel = label;
  document.querySelectorAll("#q-options .option-btn").forEach((b) =>
    b.classList.toggle("selected", b.dataset.label === label));
  $("check-answer").disabled = false;
}

function isCorrect(q, givenLabel, givenText) {
  if (Array.isArray(q.options) && q.options.length > 0) return givenLabel === q.answer;
  const norm = (s) => String(s).trim().toLowerCase().replace(/\s+/g, " ");
  const expected = norm(q.answer).split(/\s*(?:\/|\bor\b)\s*/);
  return expected.includes(norm(givenText));
}

function checkAnswer() {
  if (answered || current >= order.length || currentIsSlide()) return;
  const q = deck.questions[order[current]];
  const hasOptions = Array.isArray(q.options) && q.options.length > 0;
  if (hasOptions && !selectedLabel) return;
  const text = hasOptions ? "" : $("freetext-answer").value;
  if (!hasOptions && !text.trim()) { $("freetext-answer").focus(); return; }

  const correct = isCorrect(q, selectedLabel, text);
  records.set(q.id, {
    status: correct ? "correct" : "wrong",
    selected: hasOptions ? selectedLabel : null,
    text: hasOptions ? "" : text,
  });
  renderQuestion();
  saveProgress();
  announce(correct ? "Correct." : `Not quite. The answer is ${q.answer}.`);
}

function revealAnswer() {
  if (answered || current >= order.length || currentIsSlide()) return;
  const q = deck.questions[order[current]];
  records.set(q.id, { status: "revealed", selected: null, text: "" });
  renderQuestion();
  saveProgress();
  announce(`Answer revealed: ${q.answer}.`);
}

/* R resets the current question: clears its stored record (correct/wrong/
 * revealed) and any selection, returning it to the fresh unanswered state. */
function resetQuestion() {
  if (current >= order.length || currentIsSlide()) return;  // slides have nothing to reset
  const q = deck.questions[order[current]];
  const had = records.delete(q.id);
  selectedLabel = null;
  answered = false;
  renderQuestion();
  saveProgress();
  announce(had ? "Question reset — answer it again." : "Question cleared.");
}

function go(delta) {
  const next = Math.min(Math.max(current + delta, 0), order.length);
  if (next === current) return;
  current = next;
  renderQuestion();
  saveProgress();
}

function restartDeck() {
  records.clear();
  order = filteredIndexes();
  current = 0;
  renderQuestion();
  saveProgress();
}

/* ------------------------------------------------------------ deck loading */
function loadDeckRaw(raw, key, displayName) {
  const result = validateDeck(raw, displayName);
  if (result.errors.length) {
    showError(displayName, result.errors);
    return;
  }
  deck = { title: result.title, description: result.description, questions: result.questions };
  deckKey = key;
  records.clear();

  const saved = resetChecked() ? null : loadSaved();
  if (saved && saved.records && typeof saved.records === "object") {
    for (const [id, r] of Object.entries(saved.records)) {
      if (r && typeof r.status === "string") {
        records.set(id, {
          status: r.status,
          selected: r.selected != null ? r.selected : null,
          text: r.text != null ? r.text : "",
        });
      }
    }
  }
  order = filteredIndexes();
  current = saved && Number.isInteger(saved.index)
    ? Math.min(Math.max(saved.index, 0), order.length)
    : 0;

  $("error-panel").hidden = true;
  showQuizPanel();
}

async function fetchDeck(path) {
  try {
    const res = await fetch(path);
    if (!res.ok) throw new Error(`HTTP ${res.status} for ${path}`);
    return await res.json();
  } catch (e) {
    /* file:// blocks fetch — fall back to the embedded copy of bundled decks. */
    const embedded = globalThis.BUNDLED_DECKS && globalThis.BUNDLED_DECKS[path];
    if (embedded !== undefined) return embedded;
    throw e;
  }
}

function readDeckFile(file) {
  file.text().then((text) => {
    let raw;
    try {
      raw = JSON.parse(text);
    } catch (e) {
      showError(file.name, [{ where: "JSON syntax", msg: e.message }]);
      return;
    }
    loadDeckRaw(raw, "file:" + file.name, file.name.replace(/\.json$/i, "") || file.name);
  }).catch((e) => showError(file.name, [{ where: "file", msg: e.message }]));
}

function showError(sourceName, errors) {
  const panel = $("error-panel");
  panel.innerHTML = "";
  const h = document.createElement("p");
  h.className = "error-heading";
  h.textContent = `Could not load “${sourceName}” — ${errors.length} problem${errors.length === 1 ? "" : "s"}:`;
  panel.appendChild(h);
  const ul = document.createElement("ul");
  errors.forEach((e) => {
    const li = document.createElement("li");
    li.textContent = (e.where ? e.where + ": " : "") + e.msg;
    ul.appendChild(li);
  });
  if (location.protocol === "file:" && !String(sourceName).startsWith("file:")) {
    const li = document.createElement("li");
    li.className = "error-hint";
    li.textContent = "Tip: on file:// browsers block fetch() of local files — serve the folder over http:// or drag-and-drop the file instead.";
    ul.appendChild(li);
  }
  panel.appendChild(ul);
  panel.hidden = false;
  $("setup-panel").hidden = false;
  $("quiz-panel").hidden = true;
  $("study-grid").classList.remove("two-col");
  hideCapsule();
  fitPanes();
}

async function buildDeckList() {
  const list = $("deck-list");
  list.innerHTML = "";
  for (const entry of DECK_FILES) {
    let raw = null, preview = null, err = null;
    try {
      raw = await fetchDeck(entry.file);
      preview = validateDeck(raw, entry.label);
    } catch (e) {
      err = e;
    }
    const row = document.createElement("button");
    row.type = "button";
    row.className = "deck-item";
    row.setAttribute("role", "listitem");
    const name = document.createElement("div");
    name.className = "deck-name";
    const desc = document.createElement("div");
    desc.className = "deck-desc";
    if (err) {
      name.textContent = entry.file;
      desc.textContent = "⚠ " + err.message +
        (location.protocol === "file:" ? " (fetch is blocked on file:// — serve over http:// or drop the file)" : "");
      row.disabled = true;
    } else if (preview.errors.length) {
      name.textContent = entry.file;
      desc.textContent = `⚠ ${preview.errors.length} schema problem(s) — click for details`;
      row.addEventListener("click", () => showError(entry.file, preview.errors));
    } else {
      name.textContent = `${preview.title} (${preview.questions.length} items)`;
      desc.textContent = preview.description || entry.file;
      row.addEventListener("click", () => loadDeckRaw(raw, entry.file, preview.title));
    }
    row.append(name, desc);
    list.appendChild(row);
  }
}

/* --------------------------------------------------------------- UI wiring */
function showQuizPanel() {
  $("setup-panel").hidden = true;
  $("quiz-panel").hidden = false;
  renderQuestion();
}

/* Back to the deck picker (backtick shortcut — the toolbar is gone). */
function showDecks() {
  $("quiz-panel").hidden = true;
  $("setup-panel").hidden = false;
  $("error-panel").hidden = true;
  $("study-grid").classList.remove("two-col");
  $("capsule-progress").textContent = "";
  hideCapsule();
  fitPanes();
}

/* Dark mode without a header button: T toggles, choice persists. */
function toggleTheme() {
  const dark = document.documentElement.classList.toggle("dark");
  try { localStorage.setItem("qanda-theme", dark ? "dark" : "light"); } catch (_) {}
}

function onGlobalKey(ev) {
  if ($("quiz-panel").hidden) return;
  const tag = (ev.target.tagName || "").toLowerCase();
  const typing = tag === "input" || tag === "textarea";
  if (ev.key === "ArrowRight" && !typing) { go(1); return; }
  if (ev.key === "ArrowLeft" && !typing) { go(-1); return; }
  if (typing || tag === "select") return;
  if (ev.key === "`") { showDecks(); return; }
  if (ev.key === "Enter") {
    /* Enter #1 checks/reveals the answer and STAYS on the question; Enter
       #2 advances. Navigation is otherwise the keyboard's job (←/→) — the
       old "Ready for Question xx" card is gone. preventDefault stops the
       native activation of whatever control still has focus (option buttons,
       Check answer) from acting on the same keypress; a focused
       reveal-answer button handles its own Enter via click. */
    if (ev.target.id === "reveal-answer") return;  // its own click reveals
    ev.preventDefault();
    if (!answered && current < order.length) {
      /* Slides have nothing to check — Enter just advances. */
      if (currentIsSlide()) go(1);
      else checkAnswer();
      return;
    }
    if (current < order.length) go(1);
    return;
  }
  if (ev.key.toLowerCase() === "r") { resetQuestion(); return; }
  // Select an MC option by its label (A–Z) or by number (1–9).
  if (current < order.length && !answered) {
    const q = deck.questions[order[current]];
    const opts = Array.isArray(q.options) ? q.options : [];
    if (!opts.length) return;
    const keyUp = ev.key.toUpperCase();
    let idx = opts.findIndex((o) => o.label.toUpperCase() === keyUp);
    if (idx < 0 && /^[1-9]$/.test(ev.key)) idx = Number(ev.key) - 1;
    if (idx >= 0 && idx < opts.length) selectOption(opts[idx].label);
  }
}

async function init() {
  /* Drag-and-drop drop-zone (works on file:// and http://). */
  const dz = $("dropzone");
  dz.addEventListener("click", () => $("deck-file").click());
  dz.addEventListener("keydown", (ev) => {
    if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); $("deck-file").click(); }
  });
  let dragDepth = 0;
  window.addEventListener("dragenter", (ev) => { ev.preventDefault(); dragDepth += 1; document.body.classList.add("dragging"); });
  window.addEventListener("dragover", (ev) => ev.preventDefault());
  window.addEventListener("dragleave", () => {
    dragDepth = Math.max(0, dragDepth - 1);
    if (dragDepth === 0) document.body.classList.remove("dragging");
  });
  window.addEventListener("drop", (ev) => {
    ev.preventDefault();
    dragDepth = 0;
    document.body.classList.remove("dragging");
    const f = ev.dataTransfer && ev.dataTransfer.files && ev.dataTransfer.files[0];
    if (f) readDeckFile(f);
  });

  $("deck-file").addEventListener("change", (ev) => {
    const f = ev.target.files[0];
    if (f) readDeckFile(f);
    ev.target.value = "";
  });

  const resetBox = $("reset-answers");
  try {
    const v = localStorage.getItem(RESET_KEY);
    if (v !== null) resetBox.checked = v === "1";
  } catch (_) { /* storage blocked — keep the HTML default */ }
  resetBox.addEventListener("change", () => {
    try { localStorage.setItem(RESET_KEY, resetBox.checked ? "1" : "0"); } catch (_) {}
  });

  document.addEventListener("keydown", (ev) => {
    if (ev.metaKey || ev.ctrlKey || ev.altKey) return;
    const tag = (ev.target.tagName || "").toLowerCase();
    if (tag === "input" || tag === "textarea" || tag === "select") return;
    if (ev.key === "t" || ev.key === "T") toggleTheme();
  });

  $("check-answer").addEventListener("click", checkAnswer);
  $("reveal-answer").addEventListener("click", revealAnswer);
  $("restart-quiz").addEventListener("click", restartDeck);
  $("freetext-answer").addEventListener("keydown", (ev) => {
    if (ev.key === "Enter" && !ev.isComposing) {
      if (answered) go(1); else checkAnswer();
    }
  });
  document.addEventListener("keydown", onGlobalKey);

  /* Deep link: ?deck=data/sample-questions.json — else resume the last deck. */
  const deckParam = new URLSearchParams(location.search).get("deck");
  if (deckParam) {
    fetchDeck(deckParam)
      .then((raw) => loadDeckRaw(raw, "url:" + deckParam, deckParam))
      .catch((e) => {
        buildDeckList();
        showError(deckParam, [{ where: "fetch", msg: e.message }]);
      });
    return;
  }
  await buildDeckList();
  let lastKey = null;
  try { lastKey = localStorage.getItem(LAST_DECK_KEY); } catch (_) { /* ignore */ }
  if (lastKey) {
    const entry = DECK_FILES.find((d) => d.file === lastKey);
    const path = entry ? entry.file : (lastKey.startsWith("url:") ? lastKey.slice(4) : null);
    if (path) {
      try {
        const raw = await fetchDeck(path);
        loadDeckRaw(raw, lastKey, entry ? entry.label : path);
      } catch (_) { /* last deck no longer fetchable — stay on the deck list */ }
    }
    /* "file:" decks can't be re-fetched; re-dropping the same file resumes them. */
  }
}

init();