#!/usr/bin/env node
/**
 * HeavyWheels smoke driver
 * ────────────────────────
 * Drives the two RUNNING services over HTTP and asserts they respond correctly.
 * This is the agent path: start both servers (see SKILL.md), then run this.
 *
 * Usage (from repo root):
 *   node .claude/skills/run-heavywheels/driver.mjs
 *   $env:SELLER_ID="<userId>"; node .claude/skills/run-heavywheels/driver.mjs   # also checks public profile
 *   $env:API="http://localhost:5000/api"; $env:WEB="http://localhost:3000"; node ...
 *
 * Exit code 0 = all checks passed, 1 = at least one failed.
 * Uses Node's global fetch (Node 18+). No dependencies.
 */

const API = process.env.API || "http://localhost:5000/api";
const WEB = process.env.WEB || "http://localhost:3000";
const ORIGIN = API.replace(/\/api\/?$/, ""); // backend root, where /health lives
const SELLER_ID = process.env.SELLER_ID || "";

let pass = 0, fail = 0;
const okMsg = (n) => { console.log(`  PASS  ${n}`); pass++; };
const failMsg = (n, d) => { console.log(`  FAIL  ${n}${d ? `  — ${d}` : ""}`); fail++; };

async function fetchText(url, opts) {
  const res = await fetch(url, opts);
  const body = await res.text();
  let json = null;
  try { json = JSON.parse(body); } catch { /* non-JSON (HTML pages) */ }
  return { res, body, json };
}
async function run(name, fn) { try { await fn(); } catch (e) { failMsg(name, e.message); } }

console.log(`\nHeavyWheels smoke driver`);
console.log(`  API ${API}`);
console.log(`  WEB ${WEB}\n`);

console.log("Backend API (Express :5000)");
await run("health", async () => {
  const { res, json } = await fetchText(`${ORIGIN}/health`);
  if (res.status !== 200) throw new Error(`HTTP ${res.status} (backend down?)`);
  if (!json?.success) throw new Error("body.success not true");
  okMsg(`GET /health → 200  "${json.message}"  (uptime ${json.uptime})`);
});
await run("vehicles list", async () => {
  const { res, json } = await fetchText(`${API}/vehicles`);
  if (res.status !== 200) throw new Error(`HTTP ${res.status}`);
  if (!json?.success || !Array.isArray(json.data)) throw new Error("not a listings payload");
  okMsg(`GET /api/vehicles → 200  (${json.data.length} items, total ${json.pagination?.total ?? "?"})`);
});
await run("auth guard", async () => {
  const { res } = await fetchText(`${API}/users/profile`);
  if (res.status !== 401) throw new Error(`expected 401, got ${res.status}`);
  okMsg(`GET /api/users/profile (no token) → 401  (route is protected)`);
});

if (SELLER_ID) {
  console.log("\nPublic seller profile (phone gating)");
  await run("guest profile omits phone", async () => {
    const { res, json } = await fetchText(`${API}/users/${SELLER_ID}`);
    if (res.status !== 200) throw new Error(`HTTP ${res.status}`);
    const p = json?.data?.profile;
    if (!p) throw new Error("no profile in payload");
    if ("phone" in p) throw new Error("phone leaked to an unauthenticated viewer!");
    okMsg(`GET /api/users/${SELLER_ID} → 200  (guest: no phone, name "${p.name}", plan ${p.plan})`);
  });
}

console.log("\nFrontend (Next.js :3000)");
for (const path of ["/", "/vehicles", "/parts"]) {
  await run(`page ${path}`, async () => {
    const { res, body } = await fetchText(`${WEB}${path}`);
    if (res.status !== 200) throw new Error(`HTTP ${res.status} (frontend down?)`);
    if (!/<html/i.test(body)) throw new Error("no <html> in response");
    okMsg(`GET ${path} → 200  (${body.length} bytes HTML)`);
  });
}

console.log(`\n${fail === 0 ? "ALL PASS" : "FAILURES"}: ${pass} passed, ${fail} failed\n`);
// Use exitCode (not process.exit) so in-flight handles close cleanly and Node
// exits naturally — avoids the Windows UV_HANDLE_CLOSING assertion noise.
process.exitCode = fail === 0 ? 0 : 1;
