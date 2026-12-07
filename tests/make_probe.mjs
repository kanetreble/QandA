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
/* Generated probe — see tests/make_probe.mjs */
window.__probe = {errs: []};
var oe = console.error;
console.error = function(){ window.__probe.errs.push(Array.prototype.join.call(arguments, ' ')); oe.apply(console, arguments); };
addEventListener('error', function(e){ window.__probe.errs.push('onerror: ' + e.message); });
setTimeout(function () {
  var qp = document.getElementById('question-pane'), ap = document.getElementById('answer-pane');
  var p = window.__probe;
  p.ratio = qp ? +(qp.getBoundingClientRect().height / innerHeight).toFixed(3) : null;
  p.pageScrollbar = document.documentElement.scrollHeight > innerHeight + 1;
  p.hOverflow = document.documentElement.scrollWidth > innerWidth + 1;
  p.qpVisible = !!(qp && qp.getBoundingClientRect().height > 50);
  p.progress = (document.getElementById('progress') || {}).textContent;
  p.promptLen = ((document.getElementById('q-prompt') || {}).textContent || '').length;
  p.apFills = ap ? ap.getBoundingClientRect().height > 50 : null;
  var d = document.createElement('div'); d.id = 'probe-result';
  d.textContent = 'PROBE ' + JSON.stringify(p);
  document.body.appendChild(d);
}, 1500);
</script>
`;

const out = src.includes('</body>')
  ? src.replace('</body>', probe + '</body>')
  : src + probe;
writeFileSync(join(root, '__probe.html'), out);
console.log('wrote __probe.html');