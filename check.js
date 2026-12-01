// CI check used to test Prefill's check-then-merge flow.
// Fails when index.html contains the word BROKEN.
const fs = require("node:fs");
const html = fs.readFileSync("index.html", "utf8");
const lines = html.split("\n");
const bad = lines.map((line, i) => [i + 1, line]).filter(([, line]) => line.includes("BROKEN"));
if (bad.length > 0) {
  for (const [n, line] of bad) console.error(`index.html:${n}: contains the word BROKEN: ${line.trim()}`);
  console.error("The page must not contain the word BROKEN.");
  process.exit(1);
}
console.log("index.html is fine.");
