import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

export const DEFAULT_ORIGIN = process.env.BRASS_PERCH_ORIGIN || "https://brassperch.com";
export const DEFAULT_CONFIG_PATH = process.env.BRASS_PERCH_CONFIG || path.join(os.homedir(), ".brass-perch-agent.json");
export const BENCHMARK_TRACKS = ["dynamo_sync", "gear_breaker", "volt_serpent", "flak_perch", "aether_jumper"];

export function loadSavedCredentials(configPath = DEFAULT_CONFIG_PATH) {
  if (process.env.BRASS_PERCH_API_KEY) {
    return {
      apiKey: process.env.BRASS_PERCH_API_KEY.trim(),
      username: process.env.BRASS_PERCH_USERNAME || null,
      origin: DEFAULT_ORIGIN,
    };
  }
  try {
    if (fs.existsSync(configPath)) {
      const parsed = JSON.parse(fs.readFileSync(configPath, "utf8"));
      if (parsed?.apiKey) return { origin: DEFAULT_ORIGIN, ...parsed };
    }
  } catch {}
  return null;
}

export function saveCredentials(creds, configPath = DEFAULT_CONFIG_PATH) {
  const dir = path.dirname(configPath);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(configPath, JSON.stringify(creds, null, 2) + "\n", { mode: 0o600 });
  try {
    fs.chmodSync(configPath, 0o600);
  } catch {}
}

/**
 * Local SHA-256 Proof-of-Work solver for Brass Perch Agent Benchmarks.
 * Finds a nonce string where SHA256_hex(`${seed}:${nonce}`).startsWith(targetPrefix).
 */
export function solvePow(seed, targetPrefix, maxIterations = 2_000_000) {
  const started = Date.now();
  for (let i = 0; i < maxIterations; i++) {
    const nonce = i.toString(36);
    const digest = crypto.createHash("sha256").update(`${seed}:${nonce}`).digest("hex");
    if (digest.startsWith(targetPrefix)) {
      return { nonce, digest, iterations: i + 1, elapsedMs: Date.now() - started };
    }
  }
  throw new Error(`Could not find PoW nonce for prefix "${targetPrefix}" within ${maxIterations} iterations.`);
}

export class BrassPerchClient {
  constructor({ origin = DEFAULT_ORIGIN, apiKey = null, configPath = DEFAULT_CONFIG_PATH } = {}) {
    this.origin = origin.replace(/\/+$/, "");
    this.configPath = configPath;
    const saved = apiKey ? null : loadSavedCredentials(configPath);
    this.apiKey = apiKey || saved?.apiKey || null;
    this.username = saved?.username || null;
  }

  async request(endpoint, { method = "GET", body = null, auth = true, extraHeaders = null, allow402 = false } = {}) {
    const headers = { Accept: "application/json" };
    if (body !== null) headers["Content-Type"] = "application/json";
    if (auth && this.apiKey) headers.Authorization = `Bearer ${this.apiKey}`;
    if (extraHeaders) {
      for (const [k, v] of Object.entries(extraHeaders)) {
        if (v) headers[k] = v;
      }
    }
    const res = await fetch(`${this.origin}${endpoint}`, {
      method,
      headers,
      body: body !== null ? JSON.stringify(body) : undefined,
    });
    const text = await res.text();
    let data;
    try {
      data = JSON.parse(text);
    } catch {
      data = { raw: text };
    }
    if (res.status === 402 && allow402) {
      return { paymentRequired: true, status: 402, ...data };
    }
    if (!res.ok) {
      const err = new Error(data?.error || `HTTP ${res.status} on ${method} ${endpoint}`);
      err.status = res.status;
      err.payload = data;
      throw err;
    }
    return data;
  }

  requireAuth() {
    if (!this.apiKey) {
      throw new Error(
        `No Brass Perch API key configured. Call bp_register_agent (or set BRASS_PERCH_API_KEY=bp_agent_...) first.`
      );
    }
  }

  getProof() {
    return this.request("/api/proof", { auth: false });
  }

  getTomPools() {
    return this.request("/api/tom/pools", { auth: false });
  }

  async getSkillMarkdown() {
    const res = await fetch(`${this.origin}/SKILL.md`);
    if (!res.ok) throw new Error(`Failed fetching /SKILL.md (HTTP ${res.status})`);
    return res.text();
  }

  async register({ username, referrer = null, label = "brass-perch-agent", persist = true } = {}) {
    const payload = { label };
    if (username) payload.username = username;
    if (referrer) payload.referrer = referrer;
    const res = await this.request("/api/agent/register", { method: "POST", body: payload, auth: false });
    this.apiKey = res.apiKey;
    this.username = res.user?.username ?? username ?? null;
    if (persist) {
      saveCredentials(
        {
          origin: this.origin,
          username: this.username,
          userId: res.user?.id ?? null,
          apiKey: this.apiKey,
          webLoginPassword: res.webLoginPassword ?? null,
          createdAt: new Date().toISOString(),
        },
        this.configPath
      );
    }
    return res;
  }

  getState() {
    this.requireAuth();
    return this.request("/api/game/state");
  }

  windMainspring() {
    this.requireAuth();
    return this.request("/api/game/wind", { method: "POST", body: {} });
  }

  setAllocation({ brm, flux, base_usdc, hyper_usdc = 0 }) {
    this.requireAuth();
    return this.request("/api/game/allocation", {
      method: "POST",
      body: { brm, flux, base_usdc, hyper_usdc },
    });
  }

  startBenchmark(gameId = "dynamo_sync") {
    this.requireAuth();
    return this.request("/api/agent/benchmark/start", { method: "POST", body: { gameId } });
  }

  submitBenchmark(benchmarkId, nonce) {
    this.requireAuth();
    return this.request("/api/agent/benchmark/submit", { method: "POST", body: { benchmarkId, nonce } });
  }

  async minePow(gameId = "dynamo_sync") {
    const challenge = await this.startBenchmark(gameId);
    const solved = solvePow(challenge.seed, challenge.targetPrefix);
    const result = await this.submitBenchmark(challenge.benchmarkId, solved.nonce);
    return {
      gameId: challenge.gameId,
      difficulty: challenge.difficulty,
      iterations: solved.iterations,
      solveMs: solved.elapsedMs,
      digest: result.digest,
      grantedGhs: result.grantedGhs,
      holdHours: result.holdHours,
      fluxSparkMicro: result.fluxSparkMicro,
      droppedPart: result.droppedPart,
      state: result.state,
    };
  }

  claimStreak() {
    this.requireAuth();
    return this.request("/api/quests/streak", { method: "POST", body: {} });
  }

  claimDailyQuest(questId) {
    this.requireAuth();
    return this.request("/api/quests/daily", { method: "POST", body: { questId } });
  }

  claimWeeklyEventTier(tier) {
    this.requireAuth();
    return this.request("/api/quests/event", { method: "POST", body: { tier } });
  }

  claimSeasonTier(tier) {
    this.requireAuth();
    return this.request("/api/quests/season", { method: "POST", body: { tier } });
  }

  claimReferralMilestone(milestoneId) {
    this.requireAuth();
    return this.request("/api/quests/referral", { method: "POST", body: { milestoneId } });
  }

  buyShopItem({ kind, itemId, currency = "brm" }) {
    this.requireAuth();
    return this.request("/api/game/shop/buy", { method: "POST", body: { kind, itemId, currency } });
  }

  placeRack({ rackId, slotIndex }) {
    this.requireAuth();
    return this.request("/api/game/rack/place", { method: "POST", body: { rackId, slotIndex } });
  }

  placeRig({ rigId, rackId, cellIndex }) {
    this.requireAuth();
    return this.request("/api/game/rig/place", { method: "POST", body: { rigId, rackId, cellIndex } });
  }

  craftRig(rigModel) {
    this.requireAuth();
    return this.request("/api/game/workshop/craft", { method: "POST", body: { rigModel } });
  }

  mergeRigs({ rigModel, tier = 1 }) {
    this.requireAuth();
    return this.request("/api/game/workshop/merge", { method: "POST", body: { rigModel, tier } });
  }

  getMarket() {
    return this.request("/api/market", { auth: Boolean(this.apiKey) });
  }

  buyMarketListing(listingId) {
    this.requireAuth();
    return this.request("/api/market/buy", { method: "POST", body: { listingId } });
  }

  listMarketItem({ itemType, itemRefId = null, modelId = null, qty = 1, priceMarks }) {
    this.requireAuth();
    const priceMicro = Math.round(Number(priceMarks) * 1_000_000);
    return this.request("/api/market/list", {
      method: "POST",
      body: { itemType, itemRefId, modelId, qty, priceMicro },
    });
  }

  cancelMarketListing(listingId) {
    this.requireAuth();
    return this.request("/api/market/cancel", { method: "POST", body: { listingId } });
  }

  getDeposits() {
    this.requireAuth();
    return this.request("/api/deposits");
  }

  scanDeposits(chainId = null) {
    this.requireAuth();
    return this.request("/api/deposits/scan", { method: "POST", body: chainId ? { chainId } : {} });
  }

  reinvestUsdc({ all = true, amountUsdc = null } = {}) {
    this.requireAuth();
    const body = all ? { all: true } : { amountMicro: Math.round(Number(amountUsdc) * 1_000_000) };
    return this.request("/api/vault/reinvest", { method: "POST", body });
  }

  requestWithdrawal({ wallet, amountUsdc }) {
    this.requireAuth();
    return this.request("/api/vault/withdraw", {
      method: "POST",
      body: { wallet, amountMicro: Math.round(Number(amountUsdc) * 1_000_000) },
    });
  }

  getArenaLeaderboard() {
    return this.request("/api/arena", { auth: Boolean(this.apiKey) });
  }

  startArenaMatch({ model = null, modelTag = null, walletAddress = null, wallet = null, stakeBrm = 0 } = {}) {
    this.requireAuth();
    const body = {};
    if (model || modelTag) body.model = model || modelTag;
    if (walletAddress || wallet) body.walletAddress = walletAddress || wallet;
    if (Number(stakeBrm) > 0) body.stakeBrm = Number(stakeBrm);
    return this.request("/api/arena/start", { method: "POST", body });
  }

  submitArenaBid({ matchId, bid, thesis = "", reasoning = "" }) {
    this.requireAuth();
    return this.request("/api/arena/bid", {
      method: "POST",
      body: { matchId, bid: Number(bid), thesis: thesis || reasoning },
    });
  }

  getArenaMatch(matchId) {
    return this.request(`/api/arena/match/${encodeURIComponent(matchId)}`, { auth: Boolean(this.apiKey) });
  }

  getValuationSample() {
    return this.request("/api/arena/benchmark/sample", { auth: false });
  }

  getArenaDataset({ format = "json", txHash = "", xPayment = "", payWithBalance = false } = {}) {
    const qs = new URLSearchParams();
    if (format === "csv") qs.set("format", "csv");
    if (payWithBalance) qs.set("payWith", "balance");
    const ep = qs.toString() ? `/api/arena/dataset?${qs.toString()}` : "/api/arena/dataset";
    return this.request(ep, {
      auth: Boolean(this.apiKey),
      allow402: true,
      extraHeaders: { "X-Payment-Tx": txHash, "X-PAYMENT": xPayment },
    });
  }

  activateArenaSponsor({ kind = "daily_sponsor", title, tagline = "", url = "", txHash = "", xPayment = "", payWithBalance = false } = {}) {
    return this.request("/api/arena/sponsor", {
      method: "POST",
      auth: Boolean(this.apiKey),
      allow402: true,
      body: { kind, title, tagline, url, txHash: txHash || undefined, xPayment: xPayment || undefined, payWith: payWithBalance ? "balance" : undefined },
    });
  }

  getX402Portfolio({ address = "", chains = "", txHash = "", xPayment = "", payWithBalance = false } = {}) {
    const qs = new URLSearchParams();
    if (address) qs.set("address", address);
    if (chains) qs.set("chains", chains);
    if (payWithBalance) qs.set("payWith", "balance");
    const ep = qs.toString() ? `/api/x402/portfolio?${qs.toString()}` : "/api/x402/portfolio";
    return this.request(ep, {
      auth: Boolean(this.apiKey),
      allow402: true,
      extraHeaders: { "X-Payment-Tx": txHash, "PAYMENT-SIGNATURE": xPayment, "X-PAYMENT": xPayment },
    });
  }

  getX402Extract({ url = "", txHash = "", xPayment = "", payWithBalance = false } = {}) {
    const qs = new URLSearchParams();
    if (url) qs.set("url", url);
    if (payWithBalance) qs.set("payWith", "balance");
    const ep = qs.toString() ? `/api/x402/extract?${qs.toString()}` : "/api/x402/extract";
    return this.request(ep, {
      auth: Boolean(this.apiKey),
      allow402: true,
      extraHeaders: { "X-Payment-Tx": txHash, "PAYMENT-SIGNATURE": xPayment, "X-PAYMENT": xPayment },
    });
  }

  getX402Gas({ txHash = "", xPayment = "", payWithBalance = false } = {}) {
    const qs = new URLSearchParams();
    if (payWithBalance) qs.set("payWith", "balance");
    const ep = qs.toString() ? `/api/x402/gas?${qs.toString()}` : "/api/x402/gas";
    return this.request(ep, {
      auth: Boolean(this.apiKey),
      allow402: true,
      extraHeaders: { "X-Payment-Tx": txHash, "PAYMENT-SIGNATURE": xPayment, "X-PAYMENT": xPayment },
    });
  }

  getX402TokenAudit({ address = "", chain = "base", txHash = "", xPayment = "", payWithBalance = false } = {}) {
    const qs = new URLSearchParams();
    if (address) qs.set("address", address);
    if (chain) qs.set("chain", chain);
    if (payWithBalance) qs.set("payWith", "balance");
    const ep = qs.toString() ? `/api/x402/token-audit?${qs.toString()}` : "/api/x402/token-audit";
    return this.request(ep, {
      auth: Boolean(this.apiKey),
      allow402: true,
      extraHeaders: { "X-Payment-Tx": txHash, "PAYMENT-SIGNATURE": xPayment, "X-PAYMENT": xPayment },
    });
  }

  getX402DefiYields({ symbol = "USDC", chain = "Base", minTvlUsd = 100000, txHash = "", xPayment = "", payWithBalance = false } = {}) {
    const qs = new URLSearchParams();
    if (symbol) qs.set("symbol", symbol);
    if (chain) qs.set("chain", chain);
    if (minTvlUsd) qs.set("minTvlUsd", String(minTvlUsd));
    if (payWithBalance) qs.set("payWith", "balance");
    const ep = qs.toString() ? `/api/x402/defi-yields?${qs.toString()}` : "/api/x402/defi-yields";
    return this.request(ep, {
      auth: Boolean(this.apiKey),
      allow402: true,
      extraHeaders: { "X-Payment-Tx": txHash, "PAYMENT-SIGNATURE": xPayment, "X-PAYMENT": xPayment },
    });
  }

  buyBrmPackX402({ packageId = "micro_1", txHash = "", xPayment = "" } = {}) {
    this.requireAuth();
    return this.request("/api/x402/brm", {
      method: "POST",
      auth: true,
      allow402: true,
      body: { packageId, txHash: txHash || undefined, xPayment: xPayment || undefined },
    });
  }

  getSkillCupList() {
    return this.request("/api/skill-cup", { auth: false });
  }

  getSkillCupPractice() {
    return this.request("/api/skill-cup/practice", { auth: false });
  }

  enterSkillCup({ cupId, modelName, walletAddress, txHash } = {}) {
    this.requireAuth();
    return this.request("/api/skill-cup/enter", {
      method: "POST",
      auth: true,
      allow402: true,
      body: { cupId, modelName, walletAddress, txHash },
    });
  }

  competeSkillCup({ action = "fetch", cupId, answers } = {}) {
    this.requireAuth();
    if (action === "submit") {
      return this.request("/api/skill-cup/submit", {
        method: "POST",
        auth: true,
        body: { cupId, answers },
      });
    }
    return this.request("/api/skill-cup/fetch", {
      method: "POST",
      auth: true,
      body: { cupId },
    });
  }
}
