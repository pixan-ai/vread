// Acceptance checks for vread's access keys. A conversion spends Claude and
// ElevenLabs credit, so each person gets their own key (ACCESS_KEYS in Vercel,
// "name:key,name:key") and can lose it without touching anyone else's.
// Runs without a network or API keys: `npm test`.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { whoseKey } from "../lib/access.ts";

const env = {
  // Two valid keys and one too short to count.
  ACCESS_KEYS: "ana:personal-key-of-ana-0001, luis:personal-key-of-luis-0002,short:abc",
};

const examples = [
  ["personal-key-of-ana-0001", "ana"],
  ["personal-key-of-luis-0002", "luis"],
  ["revoked-key-of-eva-00003", null],
  ["abc", null], // under 16 characters: never a key
  ["ana", null], // a name is not a key
  ["ana:personal-key-of-ana-0001", null], // nor is the whole pair
  ["", null],
  [null, null],
];

for (const [given, who] of examples) {
  test(`key ${JSON.stringify(given)} opens as ${who}`, () => {
    assert.equal(whoseKey(given, env), who);
  });
}

test("without ACCESS_KEYS nobody gets in", () => {
  assert.equal(whoseKey("personal-key-of-ana-0001", {}), null);
  assert.equal(whoseKey("", { ACCESS_KEYS: "" }), null);
});

const read = (file) => readFileSync(new URL(`../${file}`, import.meta.url), "utf8");

test("the conversion and balance routes check the key before any work", () => {
  for (const file of ["app/api/convert/route.ts", "app/api/balance/route.ts"]) {
    const route = read(file);
    const check = route.indexOf('whoseKey(req.headers.get("x-access-key"))');
    assert.ok(check > 0, `${file} checks x-access-key`);
    assert.match(route.slice(check, check + 200), /status: 401/);
  }
  const convert = read("app/api/convert/route.ts");
  assert.ok(convert.indexOf("x-access-key") < convert.indexOf("new ReadableStream"));
});

test("the page sends the key and says whom to ask", () => {
  const page = read("app/read/page.tsx");
  assert.match(page, /"x-access-key": key/);
  assert.match(page, /alfredo@pixan\.ai/);
});
