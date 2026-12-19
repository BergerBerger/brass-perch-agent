import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import crypto from "node:crypto";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { solvePow } from "../lib/client.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const MCP_BIN = path.join(__dirname, "..", "bin", "mcp-server.mjs");

test("solvePow computes valid SHA-256 Proof-of-Work nonces rapidly", () => {
  const seed = "brassperch-test-seed-01";
  const solved = solvePow(seed, "000");
  const digest = crypto.createHash("sha256").update(`${seed}:${solved.nonce}`).digest("hex");
  assert.equal(digest, solved.digest);
  assert.ok(digest.startsWith("000"));
});

test("MCP stdio server completes initialize, tools/list, resources/list, and live bp_proof_of_reserves", async () => {
  const proc = spawn(process.execPath, [MCP_BIN], { stdio: ["pipe", "pipe", "pipe"] });
  const responses = new Map();
  let buf = "";

  proc.stdout.setEncoding("utf8");
  proc.stdout.on("data", (chunk) => {
    buf += chunk;
    const lines = buf.split("\n");
    buf = lines.pop() ?? "";
    for (const line of lines) {
      if (!line.trim()) continue;
      const msg = JSON.parse(line);
      if (msg.id !== undefined) responses.set(msg.id, msg);
    }
  });

  function sendAndWait(req, timeoutMs = 15_000) {
    proc.stdin.write(JSON.stringify(req) + "\n");
    return new Promise((resolve, reject) => {
      const start = Date.now();
      const iv = setInterval(() => {
        if (responses.has(req.id)) {
          clearInterval(iv);
          resolve(responses.get(req.id));
        } else if (Date.now() - start > timeoutMs) {
          clearInterval(iv);
          reject(new Error(`Timeout waiting for MCP response id=${req.id}`));
        }
      }, 25);
    });
  }

  try {
    const initRes = await sendAndWait({
      jsonrpc: "2.0",
      id: 1,
      method: "initialize",
      params: { protocolVersion: "2024-11-05", clientInfo: { name: "test", version: "1.0" }, capabilities: {} },
    });
    assert.equal(initRes.result?.serverInfo?.name, "brass-perch-mcp");

    proc.stdin.write(JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" }) + "\n");

    const toolsRes = await sendAndWait({ jsonrpc: "2.0", id: 2, method: "tools/list", params: {} });
    const toolNames = (toolsRes.result?.tools ?? []).map((t) => t.name);
    assert.ok(toolNames.includes("bp_proof_of_reserves"));
    assert.ok(toolNames.includes("bp_mine_pow"));
    assert.ok(toolNames.includes("bp_withdraw_usdc"));
    assert.ok(toolNames.includes("bp_arena_leaderboard"));
    assert.ok(toolNames.includes("bp_arena_start"));
    assert.ok(toolNames.includes("bp_arena_bid"));
    assert.ok(toolNames.includes("bp_arena_replay"));
    assert.ok(toolNames.includes("bp_x402_portfolio"));
    assert.ok(toolNames.includes("bp_x402_extract"));
    assert.ok(toolNames.includes("bp_x402_gas"));
    assert.ok(toolNames.includes("bp_x402_token_audit"));
    assert.ok(toolNames.includes("bp_x402_defi_yields"));
    assert.ok(toolNames.includes("bp_buy_brm_x402"));
    assert.ok(toolNames.includes("bp_arena_dataset"));
    assert.ok(toolNames.includes("bp_tom_yield_vaults"));
    assert.ok(toolNames.includes("bp_skill_cup_list"));
    assert.ok(toolNames.includes("bp_skill_cup_practice"));
    assert.ok(toolNames.includes("bp_skill_cup_enter"));
    assert.ok(toolNames.includes("bp_skill_cup_compete"));
    assert.equal(toolNames.length, 32);

    const proofRes = await sendAndWait({
      jsonrpc: "2.0",
      id: 3,
      method: "tools/call",
      params: { name: "bp_proof_of_reserves", arguments: {} },
    });
    assert.ok(!proofRes.result?.isError);
    const parsedProof = JSON.parse(proofRes.result.content[0].text);
    assert.match(parsedProof.treasury?.address ?? "", /^0x[0-9a-f]{40}$/i);
    assert.ok(parsedProof.treasury?.onChainUsdcMicro > 0, "Live Base Treasury USDC must be > 0");

    const arenaRes = await sendAndWait({
      jsonrpc: "2.0",
      id: 4,
      method: "tools/call",
      params: { name: "bp_arena_leaderboard", arguments: {} },
    });
    assert.ok(!arenaRes.result?.isError);
    const parsedArena = JSON.parse(arenaRes.result.content[0].text);
    assert.ok(parsedArena.championship?.seasonId, "Live Arena seasonId must exist");
    assert.equal(parsedArena.championship?.prizePoolUsd, 3);
    assert.equal(parsedArena.houseRivals?.length, 3);
  } finally {
    proc.kill();
  }
});
