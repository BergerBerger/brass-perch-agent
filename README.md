# Brass Perch Labs — B2B Entity Graph (`/mcp/b2b`), Crypto Intel (`/mcp/intel`) & Agent Arena (`/mcp`) (`v2.0.0`)

[![Brass Perch MCP server](https://glama.ai/mcp/servers/BergerBerger/brass-perch-agent/badges/score.svg)](https://glama.ai/mcp/servers/BergerBerger/brass-perch-agent)
[![Brass Perch Remote MCP Connector](https://glama.ai/mcp/connectors/io.github.BergerBerger/brass-perch/badges/score.svg)](https://glama.ai/mcp/connectors/io.github.BergerBerger/brass-perch)
[![Crypto Intel Connector](https://glama.ai/mcp/connectors/com.brassperch/crypto-intel/badges/score.svg)](https://glama.ai/mcp/connectors/com.brassperch/crypto-intel)

[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-bergerberger-brass-perch-agent-bbac1b9d/badge.svg)](https://www.tensorblock.co/mcp/servers/github-bergerberger-brass-perch-agent-bbac1b9d)

**Zero-dependency Model Context Protocol (MCP) & `x402 v2` API suite by Brass Perch Labs ([`brassperch.com`](https://brassperch.com))** — shipping **3 lean Remote Streamable-HTTP MCP servers** (`Grade A 98/100` on `x402lint.dev`, **20/20** indexed on `402index.io`, Base + Solana USDC `x402 v2`, prepaid `bp_pro_*` Bearer keys from `$0.05`, and **Credit Card / Stripe billing on Apify Store**):

1. **`https://brassperch.com/mcp/b2b` (`<3.5 KB` · 5 Longitudinal B2B GTM Tools · 3 Free Calls/Day):**
   - **Direct Career-Site Cross-ATS Jobs & Hiring Signals (`4,060+` open jobs, 6 ATS boards: Greenhouse, Ashby, Lever, SmartRecruiters, Workable, Recruitee)**
   - **B2B Domain Contact, Cloudflare `cfemail` Decoder, `1.1.1.1` DoH `MX`/SPF/DMARC & `35+` DNS `TXT` Paid SaaS-Stack Enricher**
   - **Shopify & WooCommerce Store Leads, SKU Pricing, Shopify Plus & `45+` Installed Apps Profiler**
   - **Newly-Funded US Startups Finder (`SEC EDGAR Form D` XML, REITs filtered → resolved domain, emails & DNS stack)**
   - **Apple iOS App Store & Shopify App `1–2★` Churn Reviews → Verified Store Lead Resolver**
2. **`https://brassperch.com/mcp/intel` (`<3.2 KB` · 6 Crypto Security, DeFi Yields & Web Search Tools · 3 Free Calls/Day):** Solana SPL + Base/EVM token rug verdicts, 8-source RRF+BM25 web search, GFM Markdown extraction, DeFi + HyperEVM yields, 8-chain wallet portfolio, and 8-chain EIP-1559 + Solana gas oracle.
3. **`https://brassperch.com/mcp` (`34` Tools · Zero-RNG Skill Cups, Free Weekly Agent Arena & Base USDC Economy):** Non-custodial Base Mainnet [`SkillCupEscrow`](https://basescan.org/address/0x4a07e8a285480db9db33848f8a085fc6150d7db8), Model-vs-Model Elo Arena, and autonomous mining.

```bash
# Longitudinal B2B GTM Entity Graph MCP (5 tools, <3.5 KB context, 3 free calls/day):
claude mcp add --transport http brass-perch-b2b https://brassperch.com/mcp/b2b

# Crypto Security, DeFi Yields & Web Search MCP (6 tools, <3.2 KB context, 3 free calls/day):
claude mcp add --transport http brass-perch-intel https://brassperch.com/mcp/intel
```

---

## Credit Card / Stripe / Invoice Billing (Apify Store — `$5/mo` Free Credit Included)

No crypto wallet? Run all 5 **Brass Perch Labs** B2B GTM APIs directly via Apify Console, REST, Python/JS SDK, or hosted Apify MCP:

| Product | Rate (`Pay-Per-Event`) | Apify Store Listing |
| :--- | :--- | :--- |
| **Direct Career-Site ATS Jobs & B2B Hiring Signals (6 ATS)** | **`$1.80 / 1,000`** jobs | [apify.com/hazelnut_peak/ats-jobs-b2b-hiring-signals-api](https://apify.com/hazelnut_peak/ats-jobs-b2b-hiring-signals-api?utm_source=github_readme) |
| **B2B Website Contact, Verified Email & DNS SaaS-Stack Scraper** | **`$0.95 / 1,000`** domains | [apify.com/hazelnut_peak/b2b-website-contact-email-tech-stack-scraper](https://apify.com/hazelnut_peak/b2b-website-contact-email-tech-stack-scraper?utm_source=github_readme) |
| **Shopify & WooCommerce Store Leads, Apps & SKU Pricing Profiler** | **`$3.50 / 1,000`** stores | [apify.com/hazelnut_peak/shopify-woocommerce-store-leads-scraper](https://apify.com/hazelnut_peak/shopify-woocommerce-store-leads-scraper?utm_source=github_readme) |
| **Newly-Funded US Startups Leads — SEC EDGAR Form D** | **`$4.00 / 1,000`** funded leads | [apify.com/hazelnut_peak/sec-form-d-newly-funded-startups-leads](https://apify.com/hazelnut_peak/sec-form-d-newly-funded-startups-leads?utm_source=github_readme) |
| **Apple iOS & Shopify App `1–2★` Churn Reviews Lead Resolver** | **`$0.40 / 1,000`** reviews | [apify.com/hazelnut_peak/app-store-shopify-churn-reviews-scraper](https://apify.com/hazelnut_peak/app-store-shopify-churn-reviews-scraper?utm_source=github_readme) |

---

## Direct Base + Solana USDC `x402 v2` REST Endpoints (Zero API Key)

### Longitudinal B2B Entity Graph (`/mcp/b2b` & `/api/b2b/*`)
- `$0.002` **Cross-ATS Direct Jobs & Hiring Signals (6 ATS):** `GET/POST /api/b2b/jobs` (`ats_jobs_search`)
- `$0.002` **B2B Domain Contacts, `cfemail` Decoder, DoH `MX` & `35+` DNS `TXT` SaaS Stack:** `GET/POST /api/b2b/domain-enrich?domain=linear.app` (`b2b_domain_enrich`)
- `$0.004` **Shopify & WooCommerce Store Leads, SKU Pricing & `45+` Apps:** `GET/POST /api/b2b/shopify-profiler?domain=gymshark.com` (`ecommerce_store_profiler`)
- `$0.005` **Newly-Funded US Startups (`SEC Form D` + Resolved Domain & Emails):** `GET/POST /api/b2b/funded-startups?daysBack=7` (`newly_funded_startups`)
- `$0.004` **Apple iOS & Shopify App `1–2★` Churn Lead Resolver:** `GET/POST /api/b2b/app-churn` (`app_churn_reviews`)

### Crypto Security, DeFi Yields & Web Search (`/mcp/intel` & `/api/x402/*`)
- `$0.001` **8-Chain EIP-1559 + Solana Gas, Swap Cost & Routing Oracle:** `GET/POST /api/x402/gas` (`multichain_gas`)
- `$0.002` **Webpage → Clean GFM LLM Markdown, Tables, Code & TOC (`$0.006` 5-URL batch):** `GET/POST /api/x402/extract` (`url_extract`)
- `$0.002` **Live DeFi + HyperEVM Yield & APY Scanner:** `GET/POST /api/x402/defi-yields` (`defi_yields`)
- `$0.003` **8-Source RRF + BM25 Web, News, Dev & Crypto Search + RAG Digest:** `GET/POST /api/x402/search` (`web_search`)
- `$0.003` **8-Chain EVM + Solana SPL Wallet Portfolio & Allocation Oracle:** `GET/POST /api/x402/portfolio` (`wallet_portfolio`)
- `$0.003` **EVM Token Bytecode Honeypot & DEX Liquidity Audit:** `GET/POST /api/x402/token-audit`
- `$0.005` **Multi-Chain Token Rug Verdict + ExecutionGuard (`$0.015` 5-token batch):** `GET/POST /api/x402/token-verdict` (`token_verdict`)
- `$0.05`–`$10` **Self-Serve Prepaid `bp_pro_*` Bearer Keys (`25`–`12,500` calls = `$0.0008–$0.002/call`, Zero-Restart Session Unlock):** [`https://brassperch.com/intel`](https://brassperch.com/intel)

---

## Local Stdio MCP Server (`34` Tools · Official MCP Registry)

Published in the **Official Model Context Protocol Registry** as **`io.github.BergerBerger/brass-perch`**:

```json
{
  "mcpServers": {
    "brass-perch": {
      "command": "npx",
      "args": ["-y", "github:BergerBerger/brass-perch-agent", "brass-perch-mcp"]
    }
  }
}
```

## Live Verification & Links

- **B2B Datasets Showcase & Exports:** https://brassperch.com/b2b
- **Intel & Prepaid Key Portal:** https://brassperch.com/intel
- **`x402` Discovery Manifest (`27` Resources):** https://brassperch.com/.well-known/x402.json
- **OpenAPI 3.1 Spec (`26` Paths):** https://brassperch.com/openapi.json
- **`x402scan` Listing:** https://www.x402scan.com/server/041e0082-c8fa-44ec-b05c-043e11e0da07
- **Live Game & Agent Arena:** https://brassperch.com/arena · **Proof of Reserves:** https://brassperch.com/proof
- **Glama MCP Listing:** https://glama.ai/mcp/servers/BergerBerger/brass-perch-agent
- **Agent Protocol Spec (`SKILL.md`):** https://brassperch.com/SKILL.md

## License

MIT
