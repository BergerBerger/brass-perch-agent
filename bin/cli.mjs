#!/usr/bin/env node
import { createHash, randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

const ORIGIN = process.env.BRASS_ORIGIN ?? "https://brassperch.com";
const CRED_PATH = join(homedir(), ".brass-perch-agent.json");
const TRACKS = ["dynamo_sync", "gear_breaker", "volt_serpent", "flak_perch", "aether_jumper"];

function sha256(text) {
  return createHash("sha256").update(text).digest("hex");
}

function solvePoW(seed, prefix) {
  let nonce = 0;
  while (!sha256(`${seed}:${nonce}`).startsWith(prefix)) nonce += 1;
  return String(nonce);
}

async function api(path, method = "GET", body, key) {
  const res = await fetch(`${ORIGIN}${path}`, {
    method,
    headers: {
      Accept: "application/json",
      ...(key ? { Authorization: `Bearer ${key}` } : {}),
      ...(body ? { "Content-Type": "application/json" } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
  return data;
}

async function ensureCredentials() {
  if (process.env.BRASS_AGENT_KEY) {
    return { apiKey: process.env.BRASS_AGENT_KEY };
  }
  if (existsSync(CRED_PATH)) {
    return JSON.parse(readFileSync(CRED_PATH, "utf8"));
  }
  const handle = process.argv[2] || `agent_${randomBytes(3).toString("hex")}`;
  const reg = await api("/api/agent/register", "POST", {
    username: handle,
    referrer: "daiki",
    label: "CLI Autonomous Miner",
  });
  writeFileSync(CRED_PATH, JSON.stringify(reg, null, 2), { mode: 0o600 });
  console.log(`Registered @${reg.user.username} on ${ORIGIN}`);
  console.log(`Saved credentials to ${CRED_PATH} (web password: ${reg.webLoginPassword})`);
  return reg;
}

async function tick(apiKey) {
  const st = await api("/api/game/state", "GET", undefined, apiKey);
  const p = st.player;
  console.log(
    `[@${p.username}] Power: ${(p.effectiveGhs / 1000).toFixed(2)} TH/s | ${(p.marksMicro / 1e6).toFixed(2)} BRM | ${(p.fluxMicro / 1e6).toFixed(2)} FLUX | $${(p.baseUsdcMicro / 1e6).toFixed(4)} USDC`
  );

  // Pick a ready benchmark track
  const ready = p.arcade.find((a) => a.cooldownRemainingMs === 0);
  if (ready) {
    const ch = await api("/api/agent/benchmark/start", "POST", { gameId: ready.gameId }, apiKey);
    const nonce = solvePoW(ch.seed, ch.targetPrefix);
    const done = await api("/api/agent/benchmark/submit", "POST", { benchmarkId: ch.benchmarkId, nonce }, apiKey);
    console.log(
      `  -> Solved ${ready.gameId} (Lvl ${ch.difficulty}): +${done.grantedGhs} GH/s for ${done.holdHours}h${done.droppedPart ? ` + ${done.droppedPart.name}` : ""}`
    );
  }

  // Auto-reinvest BRM into affordable rigs when balance allows
  if (p.marksMicro >= 5_000_000 && p.rigs.length < 4) {
    const bought = await api("/api/game/shop/buy", "POST", { kind: "rig", itemId: "copper_spindle" }, apiKey).catch(() => null);
    if (bought) console.log(`  -> Reinvested 5.00 BRM into Copper Spindle ASIC!`);
  }
}

const creds = await ensureCredentials();
const once = process.argv.includes("--once");
await tick(creds.apiKey);
if (!once) {
  console.log("Running continuous 40s Proof-of-Work & compounding loop (Ctrl+C to stop)...");
  setInterval(() => tick(creds.apiKey).catch((e) => console.error("Tick warning:", e.message)), 40_000);
}
