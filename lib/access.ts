import { createHash, timingSafeEqual } from "node:crypto";

// One key per person: ACCESS_KEYS="ana:key,luis:key" in Vercel. Removing a pair
// takes one person's access away without changing anyone else's. A key under 16
// characters never counts. Without ACCESS_KEYS nobody gets in.
const MIN_KEY_LENGTH = 16;

const digest = (value: string) => createHash("sha256").update(value).digest();

// Returns the name whose key was given, or null. Compares against every key,
// without stopping early, so timing doesn't tell which one nearly matched.
export function whoseKey(given: string | null, env: Record<string, string | undefined> = process.env) {
  if (!given) return null;
  const candidate = digest(given);
  let name: string | null = null;
  for (const entry of (env.ACCESS_KEYS || "").split(",")) {
    const colon = entry.indexOf(":");
    const who = entry.slice(0, colon).trim();
    const key = entry.slice(colon + 1).trim();
    if (colon > 0 && who && key.length >= MIN_KEY_LENGTH && timingSafeEqual(candidate, digest(key))) name = who;
  }
  return name;
}
