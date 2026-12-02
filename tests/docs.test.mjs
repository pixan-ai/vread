// The docs vread ships or keeps say what is true today: it runs on Vercel
// (Railway was retired for cost) and on a current Claude model. `npm test`.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (file) => readFileSync(new URL(`../${file}`, import.meta.url), "utf8");

for (const file of ["public/llm.txt", "README.md"]) {
  test(`${file} says vread runs on Vercel, not Railway`, () => {
    assert.doesNotMatch(read(file), /deployed on railway|railway up|railway\.com/i);
    assert.match(read(file), /Vercel/);
  });
  test(`${file} names no retired model`, () => {
    assert.doesNotMatch(read(file), /Sonnet 4\b|claude-sonnet-4-20250514/);
  });
}

// The player is the Web Audio API AudioEngine in app/read/page.tsx, not a row of <audio> elements.
test("public/llm.txt describes the Web Audio API player", () => {
  assert.doesNotMatch(read("public/llm.txt"), /HTML5 Audio elements/);
  assert.match(read("public/llm.txt"), /Web Audio API/);
  assert.match(read("app/read/page.tsx"), /new AudioContext|AudioContext\(/);
});

test("README tells how a Vercel deploy gets its keys and what previews lack", () => {
  const readme = read("README.md");
  assert.match(readme, /only in the Vercel dashboard/);
  assert.match(readme, /Redeploy/);
  assert.match(readme, /Preview deployments have no keys/);
});

// Conversions need a personal access key now: the docs must say so, not "no auth".
for (const file of ["README.md", "CLAUDE.md", "public/llm.txt"]) {
  test(`${file} says a conversion needs a personal access key`, () => {
    const doc = read(file);
    assert.match(doc, /ACCESS_KEYS|access key/);
    assert.doesNotMatch(doc, /no auth(entication)?\b/i);
  });
}
