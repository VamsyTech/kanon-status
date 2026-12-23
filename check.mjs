// Asks every address in targets.json, adds the answers to the history that the live
// page already carries, and writes site/history.json. No keys, no dependencies.
import { readFileSync, writeFileSync, copyFileSync } from "node:fs";

const SITE = process.env.SITE_URL || "https://status.kanon.systems", KEEP_DAYS = 90;
const targets = JSON.parse(readFileSync("targets.json", "utf8"));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// Down means three tries over half a minute all failed: one lost packet is not an outage.
export async function probe(t, tries = 3, pause = 15_000) {
  let last = "";
  for (let i = 0; i < tries; i++) {
    if (i) await wait(pause);
    const t0 = Date.now();
    try {
      const r = await fetch(t.url, { redirect: "manual", signal: AbortSignal.timeout(10_000), headers: { "user-agent": "kanon-status" } });
      await r.arrayBuffer();
      if (t.ok.includes(r.status)) return { ok: true, ms: Date.now() - t0 };
      last = `answered ${r.status}`;
    } catch (e) { last = e.name === "TimeoutError" ? "no answer in 10 seconds" : "could not connect"; }
  }
  return { ok: false, why: last };
}

export function add(history, results, now) {
  const day = now.toISOString().slice(0, 10), h = { at: now.toISOString(), checks: {} };
  const from = new Date(now - KEEP_DAYS * 86400_000).toISOString().slice(0, 10);
  for (const [key, r] of Object.entries(results)) {
    const old = history?.checks?.[key] || { days: {}, outages: [] };
    const days = Object.fromEntries(Object.entries(old.days).filter(([d]) => d > from)), d = days[day] || [0, 0];
    days[day] = [d[0] + (r.ok ? 1 : 0), d[1] + 1];
    const outages = old.outages.filter((o) => (o.to || h.at).slice(0, 10) > from), open = outages.find((o) => !o.to);
    if (!r.ok && !open) outages.unshift({ from: h.at, to: null, why: r.why });
    if (r.ok && open) open.to = h.at;
    h.checks[key] = { ok: r.ok, ms: r.ms ?? null, why: r.why ?? null, days, outages };
  }
  return h;
}

async function previous() {
  for (let i = 0; i < 3; i++) {
    const r = await fetch(`${SITE}/history.json?${Date.now()}`, { signal: AbortSignal.timeout(10_000) }).catch(() => null);
    if (r?.ok) return r.json();
    if (r?.status === 404) return null; // the first run
    await wait(5000);
  }
  // Without the history a new page would wipe 90 days of it: leave the live page alone.
  throw new Error("the live history could not be read");
}

if (process.argv[1]?.endsWith("check.mjs")) {
  const [before, results] = await Promise.all([process.env.FIRST_RUN ? null : previous(), Promise.all(targets.map(async (t) => [t.key, await probe(t)]))]);
  writeFileSync("site/history.json", JSON.stringify(add(before, Object.fromEntries(results), new Date())));
  writeFileSync("site/targets.json", JSON.stringify(targets.map(({ key, name, about, url }) => ({ key, name, about, url }))));
  copyFileSync("incidents.json", "site/incidents.json");
  console.log(results.map(([k, r]) => `${k}: ${r.ok ? `${r.ms} ms` : r.why}`).join("\n"));
}
