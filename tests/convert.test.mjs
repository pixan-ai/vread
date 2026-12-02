// Acceptance checks for vread's conversion route. They read the source, so they
// run without a network or API keys: `npm test`.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (file) => readFileSync(new URL(`../${file}`, import.meta.url), "utf8");
const route = read("app/api/convert/route.ts");

// claude-sonnet-4-20250514 was retired on 2026-06-15: every conversion failed.
// The model comes from CLAUDE_MODEL, Sonnet 5.5 by default, so it can change in
// Vercel without new code.
test("the model comes from CLAUDE_MODEL, Sonnet 5.5 by default", () => {
  assert.match(route, /process\.env\.CLAUDE_MODEL \|\| "claude-sonnet-5-5"/);
  assert.doesNotMatch(route, /claude-sonnet-4-20250514/);
});

// Thinking settings are per model (between_tools only on Sonnet 5.5, disabled is
// a 400 there): the request sends none, and sets the effort every current model
// accepts. CLAUDE_EFFORT, low by default, from a fixed list.
test("no thinking setting; effort from CLAUDE_EFFORT, low by default", () => {
  assert.doesNotMatch(route, /\bthinking:/);
  assert.doesNotMatch(route, /\b(temperature|top_p|top_k):/);
  assert.match(route, /const EFFORTS = \["low", "medium", "high", "xhigh", "max"\]/);
  assert.match(route, /EFFORTS\.includes\(process\.env\.CLAUDE_EFFORT[^)]*\) \? process\.env\.CLAUDE_EFFORT : "low"/);
  assert.match(route, /output_config: \{ effort: EFFORT \}/);
});

// On Vercel a function stops at 300 s, so a long document has to be cut: vread
// reads the first MAX_CHARS characters (20,000 by default) and says so.
test("a conversion reads at most MAX_CHARS characters, 20,000 by default, and says so", () => {
  assert.match(route, /export const maxDuration = 300;/);
  assert.match(route, /Number\(process\.env\.MAX_CHARS\) \|\| 20_000/);
  assert.match(route, /text\.length > MAX_CHARS/);
  assert.match(route, /Reading the first/);
});
