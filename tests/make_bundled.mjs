/* Regenerate assets/js/bundled-decks.js from data/*.json.
 * Usage: node tests/make_bundled.mjs
 */
import { readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const files = ["sample-questions.json", "stress-deck.json", "slides-demo.json", "broken-deck.json"];
const decks = {};
for (const f of files) {
  decks["data/" + f] = JSON.parse(await readFile(join(root, "data", f), "utf-8"));
}
const body = JSON.stringify(decks, null, 1);
const out = `/* QandA — bundled decks, embedded for file:// use.
 * GENERATED from data/*.json by tests/make_bundled.mjs — do not edit by hand;
 * re-run the generator after editing a deck, and \`node tests/smoke.mjs\`
 * fails if this file drifts from data/.
 * On http(s) the app fetches data/*.json directly; this copy is the fallback
 * when fetch is blocked (file://).
 */
globalThis.BUNDLED_DECKS = ${body};
`;
await writeFile(join(root, "assets/js/bundled-decks.js"), out, "utf-8");
console.log("wrote assets/js/bundled-decks.js");
