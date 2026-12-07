/* QandA — browser-based Q&A tool. No dependencies.
 *
 * Data contract: assets/schema.md (JSON Schema: assets/question-bank.schema.json).
 * Decks accept either { deck: { title, questions: [...] } } or a bare array.
 *
 * To register a new deck for the built-in picker, add its path to DECK_FILES
 * below. Authors can also load any deck ad hoc with the file picker.
 */
"use strict";

const DECK_FILES = [
  { file: "data/sample-questions.json", label: "Sample deck" },
];

/* ------------------------------------------------------------------ state */
let deck = null;            // { title, description, questions: [...] }
let order = [];             // question indexes into the filtered deck
let current = 0;            // position in `order`
let selectedLabel = null;
let answered = false;
let score = { correct: 0, attempted: 0 };

const $ = (id) => document.getElementById(id);

/* ------------------------------------------------------------- deck utils */
function normalizeDeck(raw, fallbackTitle) {
  let title = fallbackTitle;
  let description = "";
  let questions;
  if (Array.isArray(raw)) {
    questions = raw;
  } else if (raw && typeof raw === "object" && raw.deck) {
    title = raw.deck.title || title;
    description = raw.deck.description || "";
    questions = raw.deck.questions || [];
  } else {
    throw new Error("Unrecognised deck shape (expected { deck: {...} } or an array).");
  }
  questions.forEach((q, i) => {
    if (!q || !q.id || !q.topic || !q.prompt || q.answer == null) {
      throw new Error(`Question #${i} is missing id/topic/prompt/answer.`);
    }
  });
  return { title, description, questions };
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
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/(^|[\s(])\*(?!\s)(.+?)\*(?=[\s.,;:!?)]|$)/g, "$1<em>$2</em>")
    .replace(/`(.+?)`/g, "<code>$1</code>")
    .replace(/&lt;(\/?(?:em|strong|i|b|br|sub|sup))&gt;/gi, "<$1>");
  const blocks = html.split(/\n{2,}/).map((block) => {
    const lines = block.split("\n");
    const isList = lines.every((l) => /^\s*[-*]\s+/.test(l));
    if (isList) {
      return "<ul>" + lines.map((l) => "<li>" + l.replace(/^\s*[-*]\s+/, "") + "</li>").join("") + "</ul>";
    }
    return "<p>" + lines.join("<br>") + "</p>";
  });
  return blocks.join("");
}

/* ------------------------------------------------------------- quiz logic */
function filteredIndexes() {
  const topic = $("topic-filter").value;
  return deck.questions
    .map((q, i) => i)
    .filter((i) => topic === "__all__" || deck.questions[i].topic === topic);
}

function startQuiz() {
  order = filteredIndexes();
  current = 0;
  score = { correct: 0, attempted: 0 };
  $("score-panel").hidden = true;
  renderQuestion();
}

function renderQuestion() {
  answered = false;
  selectedLabel = null;
  if (current >= order.length) {
    $("question-card").hidden = true;
    $("score-panel").hidden = false;
    $("score-summary").textContent =
      `You answered ${score.correct} of ${score.attempted} questions correctly.`;
    return;
  }
  $("question-card").hidden = false;
  const q = deck.questions[order[current]];

  $("deck-title").textContent = deck.title;
  $("progress").textContent = `${current + 1} / ${order.length}`;
  $("q-topic").textContent = q.topic;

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
  if (options.length > 0) {
    opts.hidden = false;
    free.hidden = true;
    options.forEach((opt) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "option-btn";
      btn.dataset.label = opt.label;
      btn.innerHTML = `<span class="opt-label">${opt.label}.</span><span class="opt-text"></span>`;
      btn.querySelector(".opt-text").innerHTML = renderRichText(opt.text);
      btn.addEventListener("click", () => selectOption(btn, opt.label));
      opts.appendChild(btn);
    });
  } else {
    opts.hidden = true;
    free.hidden = false;
    $("freetext-answer").value = "";
    $("freetext-answer").focus();
  }

  $("check-answer").hidden = false;
  $("check-answer").disabled = options.length > 0;
  $("next-question").hidden = true;
  $("q-feedback").hidden = true;
  $("q-rationale").hidden = true;
  const src = $("q-source");
  src.hidden = !q.source;
  src.textContent = q.source || "";
}

function selectOption(btn, label) {
  if (answered) return;
  selectedLabel = label;
  document.querySelectorAll(".option-btn").forEach((b) => b.classList.remove("selected"));
  btn.classList.add("selected");
  $("check-answer").disabled = false;
}

function isCorrect(q, givenLabel, givenText) {
  if (Array.isArray(q.options) && q.options.length > 0) return givenLabel === q.answer;
  const norm = (s) => String(s).trim().toLowerCase().replace(/\s+/g, " ");
  const expected = norm(q.answer).split(/\s*(?:\/|\bor\b)\s*/);
  return expected.includes(norm(givenText));
}

function checkAnswer() {
  if (answered) return;
  const q = deck.questions[order[current]];
  const hasOptions = Array.isArray(q.options) && q.options.length > 0;
  const givenText = hasOptions ? null : $("freetext-answer").value;
  if (!hasOptions && !givenText.trim()) return;

  answered = true;
  score.attempted += 1;
  const correct = isCorrect(q, selectedLabel, givenText);
  if (correct) score.correct += 1;

  const fb = $("q-feedback");
  fb.hidden = false;
  fb.className = "q-feedback " + (correct ? "ok" : "bad");
  fb.textContent = correct ? "✓ Correct" : `✗ Not quite — answer: ${q.answer}`;

  if (hasOptions) {
    document.querySelectorAll(".option-btn").forEach((b) => {
      b.disabled = true;
      if (b.dataset.label === q.answer) b.classList.add("correct");
      else if (b.classList.contains("selected")) b.classList.add("wrong");
    });
  }

  const rat = $("q-rationale");
  if (q.rationale) {
    rat.hidden = false;
    rat.innerHTML = renderRichText(q.rationale);
  }
  $("check-answer").hidden = true;
  $("next-question").hidden = false;
  $("next-question").focus();
}

/* --------------------------------------------------------------- UI wiring */
function showQuizPanel() {
  $("setup-panel").hidden = true;
  $("quiz-panel").hidden = false;
  const sel = $("topic-filter");
  sel.innerHTML = "";
  const allOpt = document.createElement("option");
  allOpt.value = "__all__";
  allOpt.textContent = "All topics";
  sel.appendChild(allOpt);
  [...new Set(deck.questions.map((q) => q.topic))].sort().forEach((t) => {
    const o = document.createElement("option");
    o.value = t;
    o.textContent = t;
    sel.appendChild(o);
  });
  sel.onchange = startQuiz;
  startQuiz();
}

function loadDeck(raw, title) {
  try {
    deck = normalizeDeck(raw, title || "Untitled deck");
  } catch (e) {
    alert("Could not load deck: " + e.message);
    return;
  }
  showQuizPanel();
}

async function fetchDeck(entry) {
  const res = await fetch(entry.file);
  if (!res.ok) throw new Error(`${entry.file}: HTTP ${res.status}`);
  return res.json();
}

async function init() {
  const list = $("deck-list");
  for (const entry of DECK_FILES) {
    try {
      const raw = await fetchDeck(entry);
      const preview = normalizeDeck(raw, entry.label);
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "deck-item";
      btn.setAttribute("role", "listitem");
      btn.innerHTML =
        `<div class="deck-name"></div><div class="deck-desc"></div>`;
      btn.querySelector(".deck-name").textContent =
        preview.title + ` (${preview.questions.length} questions)`;
      btn.querySelector(".deck-desc").textContent =
        preview.description || entry.file;
      btn.addEventListener("click", () => loadDeck(raw, preview.title));
      list.appendChild(btn);
    } catch (e) {
      const row = document.createElement("div");
      row.className = "deck-item";
      row.innerHTML = `<div class="deck-name"></div><div class="deck-desc"></div>`;
      row.querySelector(".deck-name").textContent = entry.file;
      row.querySelector(".deck-desc").textContent = "⚠ " + e.message +
        (location.protocol === "file:" ? " (serve over http:// — fetch is blocked on file://)" : "");
      list.appendChild(row);
    }
  }

  $("deck-file").addEventListener("change", async (ev) => {
    const file = ev.target.files[0];
    if (!file) return;
    const raw = JSON.parse(await file.text());
    loadDeck(raw, file.name.replace(/\.json$/i, ""));
  });

  $("back-to-decks").addEventListener("click", () => {
    $("quiz-panel").hidden = true;
    $("setup-panel").hidden = false;
  });
  $("check-answer").addEventListener("click", checkAnswer);
  $("next-question").addEventListener("click", () => { current += 1; renderQuestion(); });
  $("restart-quiz").addEventListener("click", startQuiz);
  $("freetext-answer").addEventListener("keydown", (ev) => {
    if (ev.key === "Enter") { answered ? ((current += 1), renderQuestion()) : checkAnswer(); }
  });
}

init();