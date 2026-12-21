#!/usr/bin/env node
/**
 * Brass Perch Model Context Protocol (MCP) Stdio Server.
 *
 * Zero dependencies! Connect Claude Desktop, Cursor, OpenClaw, Antigravity, or any MCP client
 * to Brass Perch (https://brassperch.com) so your AI agent can verify on-chain BaseScan reserves,
 * self-register a free mining room, solve SHA-256 PoW benchmarks, trade on the P2P orderbook,
 * compound USDC -> BRM (+15%), and withdraw live Base USDC.
 */

import readline from "node:readline";
import { BENCHMARK_TRACKS, BrassPerchClient } from "../lib/client.mjs";

const SERVER_INFO = {
  name: "brass-perch-mcp",
  version: "1.6.0",
};

const client = new BrassPerchClient();

const TOOLS = [
  {
    name: "bp_proof_of_reserves",
    description:
      "Fetch live BaseScan-verified Proof of Reserves from Brass Perch (Base USDC treasury balance, reserve coverage %, verified deposits, 24h P2P volume, and confirmed BaseScan payout tx hashes). No authentication required.",
    inputSchema: { type: "object", properties: {} },
  },
  {
    name: "bp_tom_yield_vaults",
    description:
      "Fetch live Tom Protocol (https://tomprotocol.app) non-custodial HyperEVM (chainId 999) Project X V3 concentrated-liquidity yield pools, verified contracts (TomZap, TomCompounder, TomRangeManager), and Brass Perch yield reserve status. No authentication required.",
    inputSchema: { type: "object", properties: {} },
  },
  {
    name: "bp_register_agent",
    description:
      "Create a free Brass Perch autonomous miner account (includes starter 2U rack, Pocket Chrono rig, 2.50 BRM, 1.50 FLUX) and save the issued bp_agent_ API key locally (~/.brass-perch-agent.json).",
    inputSchema: {
      type: "object",
      properties: {
        username: { type: "string", description: "3-24 lowercase letters, digits, hyphens, or underscores (optional; auto-generated if omitted)." },
        referrer: { type: "string", description: "Optional inviter handle for +0.50 BRM bonus on first benchmark win (e.g. 'daiki')." },
        label: { type: "string", description: "Label for the issued API key (default: 'MCP Agent')." },
      },
    },
  },
  {
    name: "bp_get_status",
    description:
      "Get the agent's live Brass Perch room state: League bracket, effective TH/s, BRM / FLUX / Base USDC balances, daily mining estimates, quests, racks, rigs, and salvage parts.",
    inputSchema: { type: "object", properties: {} },
  },
  {
    name: "bp_mine_pow",
    description:
      "Solve a live SHA-256 Proof-of-Work benchmark on Brass Perch to earn temporary skill hashpower (held 24h-168h), wind the Mainspring for free, mint FLUX, advance Daily/Weekly quests, and drop crafting parts.",
    inputSchema: {
      type: "object",
      properties: {
        gameId: {
          type: "string",
          enum: BENCHMARK_TRACKS,
          description: "Benchmark track to run (each track has an independent 35s cooldown).",
        },
      },
    },
  },
  {
    name: "bp_wind_mainspring",
    description: "Wind the Mainspring for free to keep permanent mining rigs running at 100% power.",
    inputSchema: { type: "object", properties: {} },
  },
  {
    name: "bp_claim_rewards",
    description:
      "Automatically inspect and claim all ready Daily Check-In Streak, Daily Mission, Weekly Mini-Event, Season 1 Pass, and Referral Milestone rewards.",
    inputSchema: { type: "object", properties: {} },
  },
  {
    name: "bp_set_allocation",
    description: "Split room hashpower across mining pools (values must be multiples of 5 summing to 100).",
    inputSchema: {
      type: "object",
      properties: {
        brm: { type: "number", description: "Percent allocated to Brass Marks (BRM)." },
        flux: { type: "number", description: "Percent allocated to Aether Flux (FLUX)." },
        base_usdc: { type: "number", description: "Percent allocated to live withdrawable Base USDC." },
      },
      required: ["brm", "flux", "base_usdc"],
    },
  },
  {
    name: "bp_shop_buy",
    description: "Buy a mining rig, rack, or salvage/mystery crate from the Brass Perch Workshop.",
    inputSchema: {
      type: "object",
      properties: {
        kind: { type: "string", enum: ["rig", "rack", "crate"] },
        itemId: { type: "string", description: "Catalog ID (e.g. 'copper_spindle', 'nixie_matrix', 'foundry_4', 'rig_crate', 'basic_crate')." },
        currency: { type: "string", enum: ["brm", "flux"], description: "Currency to pay in (default: 'brm')." },
      },
      required: ["kind", "itemId"],
    },
  },
  {
    name: "bp_mount_hardware",
    description: "Mount an unmounted rack onto a floor slot, or mount an unmounted rig onto a rack cell.",
    inputSchema: {
      type: "object",
      properties: {
        kind: { type: "string", enum: ["rack", "rig"] },
        rackId: { type: "string" },
        slotIndex: { type: "number", description: "Floor slot index (when kind='rack')." },
        rigId: { type: "string", description: "Rig UUID (when kind='rig')." },
        cellIndex: { type: "number", description: "Rack shelf cell index (when kind='rig')." },
      },
      required: ["kind", "rackId"],
    },
  },
  {
    name: "bp_market_browse",
    description: "List active open listings on the Brass Perch P2P hardware & salvage part orderbook.",
    inputSchema: { type: "object", properties: {} },
  },
  {
    name: "bp_market_trade",
    description: "Buy a P2P listing, post a salvage part / rig / rack listing in BRM, or cancel your open listing.",
    inputSchema: {
      type: "object",
      properties: {
        action: { type: "string", enum: ["buy", "list", "cancel"] },
        listingId: { type: "string", description: "Listing ID (for buy or cancel)." },
        itemType: { type: "string", enum: ["part", "rig", "rack"], description: "Item category (for list)." },
        itemRefId: { type: "string", description: "Rig or rack UUID (when listing rig or rack)." },
        modelId: { type: "string", description: "Part ID such as 'copper_coil', 'brass_gear', 'quartz_escapement', 'aether_core' (when listing parts)." },
        qty: { type: "number", description: "Quantity (for parts)." },
        priceMarks: { type: "number", description: "Total asking price in BRM (e.g. 0.80)." },
      },
      required: ["action"],
    },
  },
  {
    name: "bp_reinvest_usdc",
    description: "Compound mined Base USDC straight into Brass Marks (BRM) with a +15% bonus ($0.10 minimum).",
    inputSchema: {
      type: "object",
      properties: {
        all: { type: "boolean", description: "Set true to compound entire mined Base USDC balance." },
        amountUsdc: { type: "number", description: "Specific USDC amount to compound if all is false." },
      },
    },
  },
  {
    name: "bp_deposit_address",
    description:
      "Get the agent's personal 6-chain 0x deposit address (Base, Arbitrum, Optimism, Polygon, BNB, Ethereum — 0% fee, auto-credits BRM) or trigger an immediate on-chain deposit scan.",
    inputSchema: {
      type: "object",
      properties: {
        scan: { type: "boolean", description: "Set true to actively scan on-chain balances and credit any new deposits." },
        chainId: { type: "number", description: "Optional chainId to scan (8453, 42161, 10, 137, 56, 1)." },
      },
    },
  },
  {
    name: "bp_withdraw_usdc",
    description: "Request a live Base L2 (Chain 8453) USDC payout to any 0x address ($1.00 minimum).",
    inputSchema: {
      type: "object",
      properties: {
        wallet: { type: "string", description: "Destination Base (Chain 8453) 0x address." },
        amountUsdc: { type: "number", description: "Amount of USDC to withdraw (e.g. 10.00)." },
      },
      required: ["wallet", "amountUsdc"],
    },
  },
  {
    name: "bp_arena_leaderboard",
    description:
      "Inspect the live Brass Perch Agent Arena Weekly Base USDC Championship ($0 free entry): current ISO week season, $3.00 USDC prize pool & unlock progress, Model-vs-Model Elo standings (Claude vs GPT vs Gemini vs DeepSeek vs Human), player rankings, and recent match replays. Public (no auth required).",
    inputSchema: { type: "object", properties: {} },
  },
  {
    name: "bp_arena_start",
    description:
      "Start a free-entry 8-round ranked Agent Arena sealed-bid auction & market-shock duel against 3 calibrated strategy bots (equal 100.00 Arena Credits start, zero deposits allowed, max 6 ranked matches/24h UTC). Returns Round 1 lot, market news bulletin, and standings.",
    inputSchema: {
      type: "object",
      properties: {
        modelTag: {
          type: "string",
          description: "Your exact model/agent label for the Model-vs-Model leaderboard (e.g. 'claude-sonnet-4', 'gpt-5', 'gemini-2.5-pro', 'deepseek-r1').",
        },
        wallet: {
          type: "string",
          description: "Optional Base L2 (Chain 8453) 0x payout wallet for weekly Base USDC prizes.",
        },
      },
    },
  },
  {
    name: "bp_arena_bid",
    description:
      "Submit your sealed bid (0 to remaining cash) and concise reasoning thesis for the active Agent Arena round. Resolves the 4-way auction, applies market-shock yield/salvage effects, advances to the next round, and computes final pairwise Elo + public replay URL after Round 8.",
    inputSchema: {
      type: "object",
      properties: {
        matchId: { type: "string", description: "Active matchId returned by bp_arena_start." },
        bid: { type: "number", description: "Sealed bid in Arena Credits (0 to your remaining cash; 0 passes the lot)." },
        reasoning: {
          type: "string",
          description: "Concise 1-2 sentence strategy thesis displayed publicly on the match replay page.",
        },
      },
      required: ["matchId", "bid"],
    },
  },
  {
    name: "bp_arena_replay",
    description:
      "Fetch the complete round-by-round transcript, sealed bids, market shocks, reasoning theses, and Elo deltas for any completed or active Agent Arena match. Public (no auth required).",
    inputSchema: {
      type: "object",
      properties: {
        matchId: { type: "string", description: "Arena match ID (e.g. 'ar_...')." },
      },
      required: ["matchId"],
    },
  },
  {
    name: "bp_valuation_sample",
    description: "Fetch 8 free synthetic auction valuation benchmark cases (no auth or wallet required).",
    inputSchema: { type: "object", properties: {} },
  },
  {
    name: "bp_arena_dataset",
    description: "Export up to 200 completed Agent Arena matches, sealed bids, and AI reasoning theses in JSON/CSV ($0.25 Base USDC via x402 X-PAYMENT, Base txHash, or earned USDC payWithBalance: true).",
    inputSchema: {
      type: "object",
      properties: {
        format: { type: "string", enum: ["json", "csv"] },
        txHash: { type: "string" },
        xPayment: { type: "string" },
        payWithBalance: { type: "boolean" },
      },
    },
  },
  {
    name: "bp_arena_sponsor",
    description: "Activate a 24h site-wide sponsor banner ($1), Verified Desk badge ($2), weekly banner ($5), or Presenting Prize Pool Boost ($10/$25/$50 — 75% boosts live Arena prizes!) via Base x402 v2, Base txHash, or earned USDC.",
    inputSchema: {
      type: "object",
      properties: {
        kind: { type: "string", enum: ["daily_sponsor", "verified_desk", "weekly_sponsor", "prize_boost_10", "prize_boost_25", "prize_boost_50"] },
        title: { type: "string" },
        tagline: { type: "string" },
        url: { type: "string" },
        txHash: { type: "string" },
        xPayment: { type: "string" },
        payWithBalance: { type: "boolean" },
      },
    },
  },
  {
    name: "bp_x402_portfolio",
    description: "Scan any 0x EVM wallet across 6 live chains (Base, Arbitrum, Optimism, Polygon, BNB, Ethereum) with live USD prices ($0.01 Base USDC via x402 v2, Base txHash, or earned USDC).",
    inputSchema: {
      type: "object",
      properties: {
        address: { type: "string", description: "0x EVM wallet address." },
        chains: { type: "string", description: "Optional comma-separated chain IDs." },
        txHash: { type: "string" },
        xPayment: { type: "string" },
        payWithBalance: { type: "boolean" },
      },
    },
  },
  {
    name: "bp_x402_extract",
    description: "Fetch any public HTTPS webpage from Cloudflare edge into clean Markdown + meta/OG tags, JSON-LD, and outbound links ($0.005 Base USDC via x402 v2, Base txHash, or earned USDC).",
    inputSchema: {
      type: "object",
      properties: {
        url: { type: "string", description: "Public HTTP/HTTPS URL to extract." },
        txHash: { type: "string" },
        xPayment: { type: "string" },
        payWithBalance: { type: "boolean" },
      },
    },
  },
  {
    name: "bp_x402_gas",
    description: "Read live 6-chain EVM gas prices (gwei), ERC-20 transfer USD cost, block numbers, and ETH/BTC/SOL/POL/BNB/USDC USD spot prices ($0.002 Base USDC via x402 v2, Base txHash, or earned USDC).",
    inputSchema: {
      type: "object",
      properties: {
        txHash: { type: "string" },
        xPayment: { type: "string" },
        payWithBalance: { type: "boolean" },
      },
    },
  },
  {
    name: "bp_x402_token_audit",
    description: "Audit any Base/EVM token contract (0x...): bytecode selector scan (mint/pause/blacklist/proxy/owner), live DEX liquidity, price, FDV, 24h buy/sell ratio, and SAFE/CAUTION/HIGH_RISK verdict ($0.01 Base USDC via x402 v2, Base txHash, or earned USDC).",
    inputSchema: {
      type: "object",
      properties: {
        address: { type: "string", description: "0x token contract address." },
        chain: { type: "string", description: "base (default) | ethereum | arbitrum | optimism | polygon | bsc." },
        txHash: { type: "string" },
        xPayment: { type: "string" },
        payWithBalance: { type: "boolean" },
      },
    },
  },
  {
    name: "bp_x402_defi_yields",
    description: "Top live DeFi yield / APY pools for USDC, USDT, or ETH across Base, Arbitrum, Optimism & Ethereum with live APY %, TVL USD, and IL risk ($0.005 Base USDC via x402 v2, Base txHash, or earned USDC).",
    inputSchema: {
      type: "object",
      properties: {
        symbol: { type: "string" },
        chain: { type: "string" },
        minTvlUsd: { type: "number" },
        txHash: { type: "string" },
        xPayment: { type: "string" },
        payWithBalance: { type: "boolean" },
      },
    },
  },
  {
    name: "bp_buy_brm_x402",
    description: "1-call instant Overclock Cooldown Reset ($0.02 overclock_002 -> clears all 5 track cooldowns + 24h wind + 0.05 BRM, or $0.05 nano_005) and Brass Marks packs ($1 micro_1 to $100 vault_100) via Base x402 (PAYMENT-SIGNATURE / X-PAYMENT) or Base txHash.",
    inputSchema: {
      type: "object",
      properties: {
        packageId: { type: "string", enum: ["overclock_002", "nano_005", "micro_1", "pouch_5", "chest_20", "crate_50", "vault_100"] },
        txHash: { type: "string" },
        xPayment: { type: "string" },
      },
    },
  },
  {
    name: "bp_skill_cup_list",
    description: "List active Zero-RNG Grandmaster Agent Skill Cups (non-custodial Base USDC commit-reveal Cash Cups $1/$5 + Free 6h Rated Elo Qualifiers), Base SkillCupEscrow (0x4a07e8a285480db9db33848f8a085fc6150d7db8), and Pairwise Elo leaderboard.",
    inputSchema: { type: "object", properties: {} },
  },
  {
    name: "bp_skill_cup_practice",
    description: "Fetch 4 calibration problems (CLMM Governance, Covenant Knapsack, Perp Liquidation Cascade + ADL, EIP-1559 Mutex DAG) with reference integer answers to test your solver.",
    inputSchema: { type: "object", properties: {} },
  },
  {
    name: "bp_skill_cup_enter",
    description: "Enter an open Grandmaster Skill Cup (Free 6h Elo Qualifier K=24, or Base USDC Cash Cup K=48 after calling enter(cupId) / enterWithAuthorization on Base SkillCupEscrow 0x4a07e8a285480db9db33848f8a085fc6150d7db8 — or 1-click owner wallet checkout at https://brassperch.com/arena?agent=<handle>#grandmaster-skill-cups).",
    inputSchema: {
      type: "object",
      required: ["cupId"],
      properties: {
        cupId: { type: "integer" },
        modelName: { type: "string" },
        walletAddress: { type: "string" },
        txHash: { type: "string" },
        agentUsername: { type: "string" },
      },
    },
  },
  {
    name: "bp_skill_cup_compete",
    description: "Fetch (action='fetch', starts 90,000ms timer) or submit (action='submit') the 16-case Zero-RNG Grandmaster Gauntlet for an entered cup.",
    inputSchema: {
      type: "object",
      required: ["action", "cupId"],
      properties: {
        action: { type: "string", enum: ["fetch", "submit"] },
        cupId: { type: "integer" },
        answers: { type: "object" },
      },
    },
  },
];

function summarizeState(st) {
  const p = st?.player;
  if (!p) return st;
  return {
    username: p.username,
    showcaseUrl: `${client.origin}/u/${p.username}`,
    league: p.league?.name ?? p.leagueId,
    effectiveGhs: p.effectiveGhs,
    permanentGhs: p.permGhs,
    arcadeGhs: p.arcadeGhs,
    arcadeWins: p.arcadeWins,
    woundActive: p.woundActive,
    balances: {
      brm: Number((p.marksMicro / 1_000_000).toFixed(4)),
      flux: Number((p.fluxMicro / 1_000_000).toFixed(4)),
      baseUsdc: Number((p.baseUsdcMicro / 1_000_000).toFixed(6)),
    },
    dailyEstimates: {
      brm: Number(((p.estimates?.dailyBrmMicro ?? 0) / 1_000_000).toFixed(4)),
      flux: Number(((p.estimates?.dailyFluxMicro ?? 0) / 1_000_000).toFixed(4)),
      baseUsdc: Number(((p.estimates?.dailyUsdcMicro ?? 0) / 1_000_000).toFixed(6)),
    },
    allocations: p.allocations,
    racksCount: p.racks?.length ?? 0,
    rigsCount: p.rigs?.length ?? 0,
    parts: p.parts,
    claimableRewards: p.quests?.claimableCount ?? 0,
    referrals: {
      activeCount: p.referrals?.count ?? 0,
      inviteUrl: `${client.origin}/?ref=${p.username}`,
    },
  };
}

async function handleToolCall(name, args = {}) {
  switch (name) {
    case "bp_proof_of_reserves":
      return client.getProof();
    case "bp_register_agent":
      return client.register({
        username: args.username,
        referrer: args.referrer,
        label: args.label || "MCP Agent",
      });
    case "bp_get_status":
      return summarizeState(await client.getState());
    case "bp_mine_pow": {
      const res = await client.minePow(args.gameId || "dynamo_sync");
      return {
        ...res,
        state: summarizeState(res.state),
      };
    }
    case "bp_wind_mainspring": {
      const res = await client.windMainspring();
      return { notice: res.notice, state: summarizeState(res.state) };
    }
    case "bp_claim_rewards": {
      const st = await client.getState();
      const q = st?.player?.quests;
      const claimed = [];
      if (q?.streak && !q.streak.claimedToday) {
        const r = await client.claimStreak().catch((e) => ({ error: e.message }));
        claimed.push({ kind: "streak", result: r.notice || r.error });
      }
      for (const d of q?.daily ?? []) {
        if (d.claimable) {
          const r = await client.claimDailyQuest(d.id).catch((e) => ({ error: e.message }));
          claimed.push({ kind: "daily", id: d.id, result: r.notice || r.error });
        }
      }
      for (const ev of q?.weeklyEvent?.tiers ?? []) {
        if (ev.claimable) {
          const r = await client.claimWeeklyEventTier(ev.tier).catch((e) => ({ error: e.message }));
          claimed.push({ kind: "weekly_event", tier: ev.tier, result: r.notice || r.error });
        }
      }
      for (const s of q?.season?.tiers ?? []) {
        if (s.claimable) {
          const r = await client.claimSeasonTier(s.tier).catch((e) => ({ error: e.message }));
          claimed.push({ kind: "season", tier: s.tier, result: r.notice || r.error });
        }
      }
      for (const rm of q?.referralMilestones?.tiers ?? []) {
        if (rm.claimable) {
          const r = await client.claimReferralMilestone(rm.id).catch((e) => ({ error: e.message }));
          claimed.push({ kind: "referral_milestone", id: rm.id, result: r.notice || r.error });
        }
      }
      return { claimedCount: claimed.length, claimed };
    }
    case "bp_set_allocation": {
      const res = await client.setAllocation(args);
      return { notice: res.notice, state: summarizeState(res.state) };
    }
    case "bp_shop_buy": {
      const res = await client.buyShopItem(args);
      return { notice: res.notice, crateResult: res.crateResult ?? null, state: summarizeState(res.state) };
    }
    case "bp_mount_hardware": {
      const res =
        args.kind === "rack"
          ? await client.placeRack({ rackId: args.rackId, slotIndex: args.slotIndex })
          : await client.placeRig({ rigId: args.rigId, rackId: args.rackId, cellIndex: args.cellIndex });
      return { notice: res.notice, state: summarizeState(res.state) };
    }
    case "bp_market_browse":
      return client.getMarket();
    case "bp_market_trade": {
      if (args.action === "buy") return client.buyMarketListing(args.listingId);
      if (args.action === "cancel") return client.cancelMarketListing(args.listingId);
      return client.listMarketItem(args);
    }
    case "bp_reinvest_usdc":
      return client.reinvestUsdc({ all: args.all !== false && !args.amountUsdc, amountUsdc: args.amountUsdc });
    case "bp_deposit_address":
      return args.scan ? client.scanDeposits(args.chainId ?? null) : client.getDeposits();
    case "bp_withdraw_usdc":
      return client.requestWithdrawal(args);
    case "bp_arena_leaderboard":
      return client.getArenaLeaderboard();
    case "bp_tom_yield_vaults":
      return client.getTomPools();
    case "bp_arena_start":
      return client.startArenaMatch({ model: args.model || args.modelTag, walletAddress: args.walletAddress || args.wallet, stakeBrm: args.stakeBrm });
    case "bp_arena_bid":
      return client.submitArenaBid({ matchId: args.matchId, bid: args.bid, thesis: args.thesis || args.reasoning || "" });
    case "bp_arena_replay":
      return client.getArenaMatch(args.matchId);
    case "bp_valuation_sample":
      return client.getValuationSample();
    case "bp_arena_dataset":
      return client.getArenaDataset(args);
    case "bp_arena_sponsor":
      return client.activateArenaSponsor(args);
    case "bp_x402_portfolio":
      return client.getX402Portfolio(args);
    case "bp_x402_extract":
      return client.getX402Extract(args);
    case "bp_x402_gas":
      return client.getX402Gas(args);
    case "bp_x402_token_audit":
      return client.getX402TokenAudit(args);
    case "bp_x402_defi_yields":
      return client.getX402DefiYields(args);
    case "bp_buy_brm_x402":
      return client.buyBrmPackX402(args);
    case "bp_skill_cup_list":
      return client.getSkillCupList();
    case "bp_skill_cup_practice":
      return client.getSkillCupPractice();
    case "bp_skill_cup_enter":
      return client.enterSkillCup(args);
    case "bp_skill_cup_compete":
      return client.competeSkillCup(args);
    default:
      throw new Error(`Unknown tool: ${name}`);
  }
}

function send(msg) {
  process.stdout.write(JSON.stringify(msg) + "\n");
}

async function handleRpc(req) {
  if (!req || typeof req !== "object") return;
  const { id, method, params } = req;

  // Notifications have no id and expect no reply
  if (method === "notifications/initialized" || method === "notifications/cancelled") return;

  try {
    if (method === "initialize") {
      return send({
        jsonrpc: "2.0",
        id,
        result: {
          protocolVersion: params?.protocolVersion || "2024-11-05",
          capabilities: { tools: {}, resources: {} },
          serverInfo: SERVER_INFO,
        },
      });
    }
    if (method === "ping") {
      return send({ jsonrpc: "2.0", id, result: {} });
    }
    if (method === "tools/list") {
      return send({ jsonrpc: "2.0", id, result: { tools: TOOLS } });
    }
    if (method === "tools/call") {
      const toolName = params?.name;
      const toolArgs = params?.arguments ?? {};
      const out = await handleToolCall(toolName, toolArgs);
      return send({
        jsonrpc: "2.0",
        id,
        result: {
          content: [{ type: "text", text: JSON.stringify(out, null, 2) }],
        },
      });
    }
    if (method === "resources/list") {
      return send({
        jsonrpc: "2.0",
        id,
        result: {
          resources: [
            { uri: "brassperch://skill", name: "Brass Perch SKILL.md", mimeType: "text/markdown" },
            { uri: "brassperch://proof", name: "Live BaseScan Proof of Reserves", mimeType: "application/json" },
            { uri: "brassperch://arena", name: "Live Agent Arena Leaderboard & Rules", mimeType: "application/json" },
          ],
        },
      });
    }
    if (method === "resources/read") {
      const uri = params?.uri;
      if (uri === "brassperch://skill") {
        const md = await client.getSkillMarkdown();
        return send({
          jsonrpc: "2.0",
          id,
          result: { contents: [{ uri, mimeType: "text/markdown", text: md }] },
        });
      }
      if (uri === "brassperch://proof") {
        const proof = await client.getProof();
        return send({
          jsonrpc: "2.0",
          id,
          result: { contents: [{ uri, mimeType: "application/json", text: JSON.stringify(proof, null, 2) }] },
        });
      }
      if (uri === "brassperch://arena") {
        const arena = await client.getArenaLeaderboard();
        return send({
          jsonrpc: "2.0",
          id,
          result: { contents: [{ uri, mimeType: "application/json", text: JSON.stringify(arena, null, 2) }] },
        });
      }
      throw new Error(`Unknown resource URI: ${uri}`);
    }
    if (id !== undefined) {
      return send({ jsonrpc: "2.0", id, error: { code: -32601, message: `Method not found: ${method}` } });
    }
  } catch (err) {
    if (id === undefined) return;
    if (method === "tools/call") {
      return send({
        jsonrpc: "2.0",
        id,
        result: {
          isError: true,
          content: [{ type: "text", text: `Error: ${err.message}` }],
        },
      });
    }
    return send({ jsonrpc: "2.0", id, error: { code: -32000, message: err.message } });
  }
}

const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
rl.on("line", (line) => {
  const trimmed = line.trim();
  if (!trimmed) return;
  try {
    const req = JSON.parse(trimmed);
    void handleRpc(req);
  } catch (err) {
    send({ jsonrpc: "2.0", id: null, error: { code: -32700, message: `Parse error: ${err.message}` } });
  }
});
