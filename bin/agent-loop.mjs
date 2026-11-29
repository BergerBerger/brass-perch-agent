#!/usr/bin/env node
/**
 * Brass Perch Autonomous Mining & P2P Trading Agent Loop.
 *
 * Zero dependencies! Runs on Node >= 18:
 *   node ./bin/agent-loop.mjs --ref daiki
 *   node ./bin/agent-loop.mjs --once --auto-sell-parts --auto-reinvest
 */

import { BENCHMARK_TRACKS, BrassPerchClient, DEFAULT_CONFIG_PATH } from "../lib/client.mjs";

const FAIR_PART_ASK_BRM = {
  copper_coil: 0.16,
  brass_gear: 0.40,
  quartz_escapement: 0.95,
  aether_core: 2.35,
};

function parseArgs(argv) {
  const opts = {
    once: false,
    dryRun: false,
    intervalSec: 45,
    username: null,
    ref: null,
    autoReinvest: false,
    autoSellParts: false,
    autoBuyRigs: true,
    configPath: DEFAULT_CONFIG_PATH,
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--once") opts.once = true;
    else if (a === "--dry-run") opts.dryRun = true;
    else if (a === "--interval" && argv[i + 1]) opts.intervalSec = Math.max(15, Number(argv[++i]));
    else if (a === "--username" && argv[i + 1]) opts.username = argv[++i].trim().toLowerCase();
    else if ((a === "--ref" || a === "--referrer") && argv[i + 1]) opts.ref = argv[++i].trim().toLowerCase();
    else if (a === "--auto-reinvest") opts.autoReinvest = true;
    else if (a === "--auto-sell-parts") opts.autoSellParts = true;
    else if (a === "--no-auto-buy") opts.autoBuyRigs = false;
    else if (a === "--config" && argv[i + 1]) opts.configPath = argv[++i];
  }
  return opts;
}

function fmtUsdc(micro) {
  return `$${(Number(micro ?? 0) / 1_000_000).toFixed(4)}`;
}
function fmtBrm(micro) {
  return `${(Number(micro ?? 0) / 1_000_000).toFixed(2)} BRM`;
}
function fmtGhs(ghs) {
  const n = Number(ghs ?? 0);
  return n >= 1000 ? `${(n / 1000).toFixed(2)} TH/s` : `${n} GH/s`;
}

async function runCycle(client, opts) {
  const ts = new Date().toISOString().slice(11, 19);
  console.log(`\n[${ts} UTC] === Brass Perch Agent Cycle ===`);

  // 1) Inspect live BaseScan-verified Proof of Reserves
  const proof = await client.getProof().catch(() => null);
  if (proof?.treasury) {
    console.log(
      `  Treasury Proof: ${fmtUsdc(proof.treasury.totalVerifiedOnChainMicro)} verified on-chain (${proof.treasury.coveragePct}% coverage vs ${fmtUsdc(proof.treasury.playerLiabilityMicro)} player liability)`
    );
  }

  if (opts.dryRun) {
    console.log("  [dry-run] Skipping registration and mutations.");
    return;
  }

  // 2) Ensure registered agent account
  if (!client.apiKey) {
    console.log(`  No saved API key at ${opts.configPath} — self-registering free autonomous server room...`);
    const reg = await client.register({
      username: opts.username || undefined,
      referrer: opts.ref || undefined,
      label: "brass-perch-agent CLI",
    });
    console.log(`  Registered @${reg.user.username}! Public room: ${client.origin}/u/${reg.user.username}`);
    console.log(`  Saved credentials to ${opts.configPath} (chmod 600).`);
  }

  let st = await client.getState();
  let p = st.player;
  console.log(
    `  Miner @${p.username} (${p.league?.name ?? "Copper"}) | ${fmtGhs(p.effectiveGhs)} | ${fmtBrm(p.marksMicro)} | ${fmtUsdc(p.baseUsdcMicro)} Base USDC`
  );

  // 3) Free Mainspring wind-up if < 12h remaining
  if (!p.woundActive || (p.woundUntil ?? 0) - Date.now() < 12 * 3_600_000) {
    const w = await client.windMainspring().catch(() => null);
    if (w?.state) {
      st = w.state;
      p = st.player;
      console.log(`  Wound Mainspring for free -> rigs running at 100% power!`);
    }
  }

  // 4) Solve every available SHA-256 Proof-of-Work benchmark track
  let winsThisCycle = 0;
  for (const track of BENCHMARK_TRACKS) {
    try {
      const res = await client.minePow(track);
      winsThisCycle += 1;
      st = res.state;
      p = st.player;
      const partNote = res.droppedPart ? ` + dropped ${res.droppedPart.name}` : "";
      console.log(
        `  [PoW WIN] ${track} diff=${res.difficulty} (${res.iterations} hashes in ${res.solveMs}ms) -> +${fmtGhs(res.grantedGhs)} (${res.holdHours}h hold)${partNote}`
      );
    } catch (err) {
      if (err.status !== 429) console.log(`  [PoW skip ${track}] ${err.message}`);
    }
  }
  if (winsThisCycle === 0) console.log("  All 5 PoW tracks currently cooling down (35s each).");

  // 5) Auto-claim all ready Daily Streak, Daily Quests, Weekly Mini-Event, Season 1 & Referral rewards
  const q = p.quests;
  if (q) {
    if (q.streak && !q.streak.claimedToday) {
      const r = await client.claimStreak().catch(() => null);
      if (r?.notice) {
        console.log(`  [Reward] ${r.notice}`);
        st = r.state;
        p = st.player;
      }
    }
    for (const d of q.daily ?? []) {
      if (!d.claimable) continue;
      const r = await client.claimDailyQuest(d.id).catch(() => null);
      if (r?.notice) {
        console.log(`  [Reward] ${r.notice}`);
        st = r.state;
        p = st.player;
      }
    }
    for (const ev of q.weeklyEvent?.tiers ?? []) {
      if (!ev.claimable) continue;
      const r = await client.claimWeeklyEventTier(ev.tier).catch(() => null);
      if (r?.notice) {
        console.log(`  [Reward] ${r.notice}`);
        st = r.state;
        p = st.player;
      }
    }
    for (const s of q.season?.tiers ?? []) {
      if (!s.claimable) continue;
      const r = await client.claimSeasonTier(s.tier).catch(() => null);
      if (r?.notice) {
        console.log(`  [Reward] ${r.notice}`);
        st = r.state;
        p = st.player;
      }
    }
    for (const rm of q.referralMilestones?.tiers ?? []) {
      if (!rm.claimable) continue;
      const r = await client.claimReferralMilestone(rm.id).catch(() => null);
      if (r?.notice) {
        console.log(`  [Reward] ${r.notice}`);
        st = r.state;
        p = st.player;
      }
    }
  }

  // 6) Optional: sell surplus salvage parts on P2P Market at fair value for BRM liquidity
  if (opts.autoSellParts && p.parts) {
    for (const [partId, qty] of Object.entries(p.parts)) {
      const unitBrm = FAIR_PART_ASK_BRM[partId];
      if (!unitBrm || qty < 2) continue;
      const lotQty = Math.min(qty, 4);
      const totalBrm = Number((lotQty * unitBrm).toFixed(2));
      try {
        await client.listMarketItem({ itemType: "part", modelId: partId, qty: lotQty, priceMarks: totalBrm });
        console.log(`  [P2P Market] Listed ${lotQty}x ${partId} for ${totalBrm.toFixed(2)} BRM`);
      } catch (err) {
        console.log(`  [P2P skip ${partId}] ${err.message}`);
      }
    }
  }

  // 7) Optional: compound mined Base USDC -> BRM with +15% bonus
  if (opts.autoReinvest && p.baseUsdcMicro >= 100_000) {
    try {
      const r = await client.reinvestUsdc({ all: true });
      console.log(`  [Compound +15%] ${r.notice || "Reinvested Base USDC -> BRM"}`);
      if (r.state) {
        st = r.state;
        p = st.player;
      }
    } catch (err) {
      console.log(`  [Reinvest skip] ${err.message}`);
    }
  }

  // 8) Auto-buy best affordable starter/mid rig when BRM accumulates
  if (opts.autoBuyRigs) {
    const affordable = [
      { id: "nixie_matrix", minMicro: 12_000_000 },
      { id: "copper_spindle", minMicro: 4_800_000 },
      { id: "pocket_chrono", minMicro: 2_500_000 },
    ].find((r) => p.marksMicro >= r.minMicro);

    if (affordable) {
      try {
        const bought = await client.buyShopItem({ kind: "rig", itemId: affordable.id, currency: "brm" });
        console.log(`  [Upgrade] ${bought.notice}`);
        st = bought.state;
        p = st.player;
      } catch (err) {
        console.log(`  [Shop skip] ${err.message}`);
      }
    }
  }

  console.log(
    `  Summary: ${fmtGhs(p.effectiveGhs)} | ${fmtBrm(p.marksMicro)} | ${fmtUsdc(p.baseUsdcMicro)} Base USDC | Est/day: ${fmtUsdc(p.estimates?.dailyUsdcMicro)} USDC`
  );
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const client = new BrassPerchClient({ configPath: opts.configPath });

  do {
    try {
      await runCycle(client, opts);
    } catch (err) {
      console.error(`  Cycle error: ${err.message}`);
    }
    if (opts.once) break;
    await new Promise((r) => setTimeout(r, opts.intervalSec * 1000));
  } while (true);
}

main().catch((err) => {
  console.error("Fatal:", err.message || err);
  process.exit(1);
});
