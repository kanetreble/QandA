// Generate __probe.html from index.html with an injected measurement script.
// Usage: node tests/make_probe.mjs   (run from the repo root)
// The probe records geometry + console errors into #probe-result after the
// deck renders, so headless browsers can verify the layout invariants.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = readFileSync(join(root, 'index.html'), 'utf8');

const probe = `
<script>
/* Generated probe — see tests/make_probe.mjs.
   Two-stage: (1) with the question open but UNANSWERED the layout must be a
   single column (answer pane hidden); (2) answer Q1, then the panes must sit
   side by side at >=1024px with both fitting their content (no scroll). */
window.__probe = {errs: []};
/* Determinism: force "reset saved answers" so stage 1 always sees the fresh
   unanswered state, whatever the profile's localStorage holds. */
var rb = document.getElementById('reset-answers');
if (rb) rb.checked = true;
var oe = console.error;
console.error = function(){ window.__probe.errs.push(Array.prototype.join.call(arguments, ' ')); oe.apply(console, arguments); };
addEventListener('error', function(e){ window.__probe.errs.push('onerror: ' + e.message); });

function trackCount() {
  var sg = document.getElementById('study-grid');
  if (!sg) return null;
  return getComputedStyle(sg).gridTemplateColumns.split(' ').filter(Boolean).length;
}
function apWidth() {
  var ap = document.getElementById('answer-pane');
  return ap ? ap.getBoundingClientRect().width : -1;
}

setTimeout(function () {
  var p = window.__probe;
  /* Stage 1 — unanswered: single column everywhere. */
  p.soloTracks = trackCount();
  p.soloApHidden = apWidth() === 0;

  /* Answer Q1 (first option + Check answer) to trigger the two-column state. */
  var opt = document.querySelector('#q-options .option-btn');
  if (opt) opt.click();
  var chk = document.getElementById('check-answer');
  if (chk && !chk.disabled) chk.click();

  setTimeout(function () {
    var qp = document.getElementById('question-pane'), ap = document.getElementById('answer-pane');
    var qr = qp ? qp.getBoundingClientRect() : null;
    var ar = ap ? ap.getBoundingClientRect() : null;
    p.splitTracks = trackCount();
    p.ratio = qr && ar && ar.width > 0 ? +(qr.width / ar.width).toFixed(3) : null;
    p.sideBySide = !!(qr && ar && ar.width > 0 && Math.abs(qr.top - ar.top) < 4 && qr.right <= ar.left + 2);
    p.pageScrollbar = document.documentElement.scrollHeight > innerHeight + 1;
    p.hOverflow = document.documentElement.scrollWidth > innerWidth + 1;
    p.qpVisible = !!(qr && qr.height > 50);
    p.apFills = !!(ar && ar.height > 50);
    /* Fit-to-page: at >=1024px the panes must not need internal scrolling. */
    p.fitQ = !!(qp && qp.scrollHeight <= qp.clientHeight + 2);
    p.fitA = !!(ap && ap.scrollHeight <= ap.clientHeight + 2);
    p.progress = (document.getElementById('progress') || {}).textContent;
    p.promptLen = ((document.getElementById('q-prompt') || {}).textContent || '').length;
    var d = document.createElement('div'); d.id = 'probe-result';
    d.textContent = 'PROBE ' + JSON.stringify(p);
    document.body.appendChild(d);
  }, 600);
}, 1500);
</script>
`;

const out = src.includes('</body>')
  ? src.replace('</body>', probe + '</body>')
  : src + probe;
writeFileSync(join(root, '__probe.html'), out);
console.log('wrote __probe.html');