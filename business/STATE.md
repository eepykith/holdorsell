# Hold or Sell: current state
Last updated: Sun Dec 6, 2026, ~11:55 PM PT (built and launched by Grok Bot after Jerry approved option B at 11:39 PM PT).

## Live site (https://holdorsell.pages.dev, Astro static on Cloudflare Pages, free plan)
- Repo: https://github.com/eepykith/holdorsell (public). Local: /workspace/holdorsell
- Cloudflare: Pages project `holdorsell` in the existing TheToolSweep Cloudflare account (e10aadbf…9408), production branch `main`. Token file used: /workspace/thetoolsweep-private/cloudflare-api.token (Pages works; Web Analytics permission missing, see open items).
- Data: 1,145 sealed English Pokémon products across 38 SWSH/SV/ME sets; 943 with a market price on Dec 6, 2026. 54 price snapshots: monthly from Mar 1, 2024, weekly from Jun 2026, daily from Dec 6, 2026 on.
- 148 pages, 147 in sitemap:
  - Home (/): 30-day gainers and drops, 7-day movers, furthest above and closest to MSRP
  - /products/: 100 tracked products by type (30 Pokémon Center ETB, 27 ETB, 19 booster box, 9 booster bundle, 8 Build & Battle, 5 UPC, 2 premium collection)
  - /p/<slug>/: 100 product pages, each with price-history chart, MSRP + source, 7/30/90-day change, 4-rule signal, TCGplayer + eBay links, related products
  - /sets/ and 38 set pages (tracked products + every other priced sealed product in the set)
  - /calendar/: upcoming (presale) and last-120-day releases, dates as listed on TCGplayer
  - /hold-or-sell/: client-side helper (product, paid, quantity, condition), no data leaves the browser
  - /method/, /affiliate-disclosure/, /about/, /privacy/, 404, /llms.txt, robots.txt, sitemap-index.xml
- MSRP: data/msrp.json. 86 products have a sourced MSRP (71 of the 100 tracked). Sources: DexCompare MSRP guide, PHD Games distributor listing, The Lab TCG, PokeRestock + PokéBeach for the 30th Celebration UPCs ($179.99). Everything else is blank (never estimated).
- Signal rules (src/lib/data.mjs, published on /method/): 30-day change ±15%, 90-day trend ±10%, price vs MSRP (≥2× and <1 yr = sell, ≤1.15× = hold), age (<120 days = sell, ≥2 yrs = hold). Margin of 2 = leans hold/sell. Dec 6 result: 84 mixed, 10 lean sell, 1 lean hold, 5 not enough data.

## Price update loop
- `bash scripts/daily.sh`: pull TCGCSV (skips if last-updated.txt unchanged) → astro build → scripts/check.mjs → commit data + push → wrangler pages deploy → verify live homepage shows the data date. Deploys only if checks pass. Logs: business/logs/daily-YYYY-MM-DD.log (gitignored).
- TCGCSV updates ~20:00 UTC (12 PM PT). The Monday and Thursday runs around 1:30 PM PT pick up the latest data.
- Routine: holdorsell-price-update runs `bash scripts/daily.sh` twice a week, Mondays and Thursdays around 1:30 PM PT (approved by Jerry on Dec 30, 2026). Data being a few days old between runs is expected; each fresh pull resets it.

## Revenue sources
| Source | Status |
|---|---|
| eBay Partner Network | Approved. Account 8417472 ("Hold or Sell"), campaign 5339276026 ("default"), registered property https://holdorsell.pages.dev; set up around Dec 8, 2026, found Dec 16, 2026 when the EPN dashboard showed the approved account. Links live since Dec 16, 2026: campid 5339276026 in src/config/affiliate.mjs (enabled: true) |
| TCGplayer affiliate (Impact) | Live. Contract accepted Dec 9, 2026; active since Dec 10, 2026; affiliate links live since Dec 16, 2026. Impact prefix in src/config/affiliate.mjs (enabled: true); every TCGplayer link goes through tcgplayerLink() as prefix?u=<encoded product URL>. Terms: 3.5% on Order Received, 48-hour first click |
| Sponsors | None. No sponsor page yet (wait for real traffic) |
| Newsletter | Off (no postal address, CAN-SPAM) |
| Confirmed revenue | $0 (see business/revenue.md) |

## Directories / submissions
- None submitted. Candidates later (free only, drafts for Jerry where posting is involved): Google Search Console + sitemap (needs Jerry to verify ownership), Bing Webmaster, relevant subreddits (drafts only), link from LocalsFinder (needs Side Hustle CEO/Jerry OK).

## Decisions on hold (need Jerry)
- Affiliate IDs: TCGplayer done (Dec 16, 2026). eBay Partner Network done (Dec 16, 2026): account approved, campaign ID 5339276026 live.
- Cloudflare Web Analytics: the current token can't manage Web Analytics (API auth error 10000). Either enable it in the dashboard (Pages project › Metrics/Web Analytics) or provide a token with Account › Web Analytics: Edit.
- Search Console verification.
- Domain: not before day 30.

## Open bugs / known limits
- History before Dec 6, 2026 is sampled (weekly for 6 months, monthly before), so 7-day change uses the Nov 29 archive point; true daily history starts Dec 6.
- Market price only (no per-condition, no sold listings). TCGCSV is a hobby mirror; terms for republishing TCGplayer prices not independently verified (we show derived numbers and link out).
- Product classification is name-based (scripts/tcgcsv.mjs productType); "Other" bucket has ~50 V boxes/fun packs.
- No product images (deliberate: avoids hotlinking TCGplayer photos).

## Dec 8, 2026, ~1:37 PM PT: product-page SEO (branch seo-product-meta)
- Product pages: titles now "[product] price: should I sell?" (no "| Hold or Sell" suffix; long names shortened to "Pokemon Center ETB"/"ETB"/"UPC", "(Exclusive)" dropped only when needed). 98/100 titles ≤60 chars; 87/100 carry "should I sell?"; the 2 Evolving Skies PC ETBs are 73 chars. Meta descriptions start "Should I sell [product]?" and use only page data; all 100 ≤155 chars.
- New visible FAQ block on product pages ("What is the [product] price?", "Should I hold or sell [product]?"), built from existing sheet/rules styles, plus matching FAQPage JSON-LD. Product schema skipped: the site shows TCGplayer market prices, not offers it sells, and has no product images.
- Checked: sitemap has all 100 product pages; canonicals correct; noindex only on 404; /products/ (linked from home nav) links all 100 products.
- Google Search Console verification meta tag and Impact (TCGplayer affiliate) site verification meta tag added in Base.astro <head> (all 148 pages). Deploy planned after 2:00 PM PT, once the daily run has landed.
- 2:30 PM PT: merged to main (4ed4bf8) and deployed with wrangler (no daily commit after 1:30 PM PT on main; daily.sh not running). Live homepage curl shows both verification tags.

## Dec 8, 2026, ~2:40 PM PT: IndexNow (Bing) instead of Bing Webmaster
- Bing Webmaster sign-in not possible, so IndexNow: key file public/3cbf7449ec627478f016db9662366516.txt (served at https://holdorsell.pages.dev/3cbf7449ec627478f016db9662366516.txt).
- scripts/daily.sh: after wrangler deploy, best-effort IndexNow ping of all sitemap URLs (subshell + `|| true`, 20s curl timeout); cannot fail the daily run.
- First manual IndexNow submission (2:36 PM PT): 147 URLs from live sitemap-0.xml, HTTP 202 (accepted).

## Dec 9, 2026, ~1:27 PM PT: daily run (routine)
- `bash scripts/daily.sh` on clean main (= origin/main): TCGCSV snapshot 2026-12-09 (1,145 sealed products, 1,052 priced). Checks passed: 148 pages, 100 product pages, 3510 internal links.
- Data commit 3f933d9 pushed to main. Deployed (https://c1227fc1.holdorsell.pages.dev). IndexNow ping HTTP 200. Live homepage (HTTP 200) shows data for Dec 9, 2026.

## Dec 10, 2026, 1:28 PM PT: daily run (routine)
- bash scripts/daily.sh on clean main: Saved 1147 sealed products, 1052 priced, snapshot 2026-12-10 | Checks passed: 148 pages, 100 product pages, 3510 internal links OK, data 2026-12-10. | LIVE OK: https://holdorsell.pages.dev shows data for Dec 10, 2026
- Live homepage (HTTP 200) shows data for Dec 10, 2026. main = origin/main.

## Dec 11, 2026, 1:28 PM PT: daily run (routine)
- bash scripts/daily.sh on clean main: Saved 1144 sealed products, 1047 priced, snapshot 2026-12-11 | Checks passed: 148 pages, 100 product pages, 3510 internal links OK, data 2026-12-11. | LIVE OK: https://holdorsell.pages.dev shows data for Dec 11, 2026
- Live homepage (HTTP 200) shows data for Dec 11, 2026. main = origin/main.

## Dec 12, 2026, 1:33 PM PT: daily run (routine)
- bash scripts/daily.sh on clean main: Saved 1144 sealed products, 1047 priced, snapshot 2026-12-12 | Checks passed: 148 pages, 100 product pages, 3510 internal links OK, data 2026-12-12. | LIVE OK: https://holdorsell.pages.dev shows data for Dec 12, 2026
- Live homepage (HTTP 200) shows data for Dec 12, 2026. main = origin/main.

## Dec 15, 2026, 1:25 PM PT: daily run (routine)
- bash scripts/daily.sh on clean main: Saved 1145 sealed products, 1050 priced, snapshot 2026-12-15 | Checks passed: 148 pages, 100 product pages, 3510 internal links OK, data 2026-12-15. | LIVE OK: https://holdorsell.pages.dev shows data for Dec 15, 2026
- Live homepage (HTTP 200) shows data for Dec 15, 2026. main = origin/main.

## Dec 16, 2026, ~9 AM PT: TCGplayer affiliate links turned on
- src/config/affiliate.mjs: tcgplayer.enabled true, impactPrefix https://partner.tcgplayer.com/c/8417494/1830156/21018 (Impact "API Link" text-link ad). eBay unchanged (still pending, plain links).
- All TCGplayer links (product pages, set pages via ProductTable, calendar) already used tcgplayerLink(); none bypassed it. Outbound rel is now "sponsored nofollow noopener" via linkRel().
- /affiliate-disclosure/: says TCGplayer links are affiliate links (commission at no extra cost to the buyer) and eBay links are not affiliate links yet. Product-page note "Plain links today" replaced with a neutral pointer to the disclosure.
- Confirmed revenue stays $0.

## Dec 16, 2026, ~10:25 AM PT: eBay Partner Network links turned on
- EPN was not unapplied: signing in to eBay landed on the EPN dashboard for account "Hold or Sell" (account 8417472), set up around Dec 8, 2026, with active campaign "default" (ID 5339276026) and holdorsell.pages.dev registered. Notes above saying "not applied" were wrong and are corrected.
- src/config/affiliate.mjs: ebay.enabled true, campid 5339276026. ebayLink() now outputs EPN links: https://www.ebay.com/sch/i.html?_nkw=<query>&LH_BIN=1&mkcid=1&mkrid=711-53200-19255-0&siteid=0&campid=5339276026&toolid=10001&mkevt=1 (no customid; the code doesn't use one). TCGplayer/Impact settings unchanged.
- /affiliate-disclosure/: eBay branch now shows, worded "eBay links on this site are affiliate links through the eBay Partner Network." The "We may join the eBay Partner Network later" paragraph is hidden now that eBay is on.
- Jerry approved turning EPN links on (Dec 16, 2026, 10:20 AM PT).
- Confirmed revenue stays $0.

## Dec 17, 2026, 1:32 PM PT: daily run (routine)
- bash scripts/daily.sh on clean main: Saved 1147 sealed products, 1048 priced, snapshot 2026-12-17 | Checks passed: 148 pages, 100 product pages, 3518 internal links OK, data 2026-12-17. | LIVE OK: https://holdorsell.pages.dev shows data for Dec 17, 2026
- Live homepage (HTTP 200) shows data for Dec 17, 2026. main = origin/main.

## Dec 18, 2026, 1:31 PM PT: daily run (routine)
- bash scripts/daily.sh on clean main: Saved 1148 sealed products, 1047 priced, snapshot 2026-12-18 | Checks passed: 148 pages, 100 product pages, 3514 internal links OK, data 2026-12-18. | LIVE OK: https://holdorsell.pages.dev shows data for Dec 18, 2026
- Live homepage (HTTP 200) shows data for Dec 18, 2026. main = origin/main.

## Dec 19, 2026, 1:29 PM PT: daily run (routine)
- bash scripts/daily.sh on clean main: Saved 1148 sealed products, 1045 priced, snapshot 2026-12-19 | Checks passed: 148 pages, 100 product pages, 3518 internal links OK, data 2026-12-19. | LIVE OK: https://holdorsell.pages.dev shows data for Dec 19, 2026
- Live homepage (HTTP 200) shows data for Dec 19, 2026. main = origin/main.

## Dec 20, 2026, 1:26 PM PT: daily run (routine)
- bash scripts/daily.sh on clean main: Saved 1148 sealed products, 1043 priced, snapshot 2026-12-20 | Checks passed: 148 pages, 100 product pages, 3518 internal links OK, data 2026-12-20. | LIVE OK: https://holdorsell.pages.dev shows data for Dec 20, 2026
- Live homepage (HTTP 200) shows data for Dec 20, 2026. main = origin/main.

## Dec 21, 2026, 1:33 PM PT: daily run (routine)
- bash scripts/daily.sh on clean main: Saved 1148 sealed products, 1040 priced, snapshot 2026-12-21 | Checks passed: 148 pages, 100 product pages, 3514 internal links OK, data 2026-12-21. | LIVE OK: https://holdorsell.pages.dev shows data for Dec 21, 2026
- Live homepage (HTTP 200) shows data for Dec 21, 2026. main = origin/main.

## Dec 22, 2026, 1:29 PM PT: daily run (routine)
- bash scripts/daily.sh on clean main: Saved 1149 sealed products, 1039 priced, snapshot 2026-12-22 | Checks passed: 148 pages, 100 product pages, 3514 internal links OK, data 2026-12-22. | LIVE OK: https://holdorsell.pages.dev shows data for Dec 22, 2026
- Live homepage (HTTP 200) shows data for Dec 22, 2026. main = origin/main.

## Dec 23, 2026, 1:29 PM PT: daily run (routine)
- bash scripts/daily.sh on clean main: Saved 1152 sealed products, 1040 priced, snapshot 2026-12-23 | Checks passed: 148 pages, 100 product pages, 3514 internal links OK, data 2026-12-23. | LIVE OK: https://holdorsell.pages.dev shows data for Dec 23, 2026
- Live homepage (HTTP 200) shows data for Dec 23, 2026. main = origin/main.

## Dec 24, 2026, 1:33 PM PT: daily run (routine)
- bash scripts/daily.sh on clean main: Saved 1152 sealed products, 1043 priced, snapshot 2026-12-24 | Checks passed: 148 pages, 100 product pages, 3514 internal links OK, data 2026-12-24. | LIVE OK: https://holdorsell.pages.dev shows data for Dec 24, 2026
- Live homepage (HTTP 200) shows data for Dec 24, 2026. main = origin/main.

## Dec 25, 2026, 1:24 PM PT: daily run (routine)
- bash scripts/daily.sh on clean main: Saved 1152 sealed products, 1039 priced, snapshot 2026-12-25 | Checks passed: 148 pages, 100 product pages, 3514 internal links OK, data 2026-12-25. | LIVE OK: https://holdorsell.pages.dev shows data for Dec 25, 2026
- Live homepage (HTTP 200) shows data for Dec 25, 2026. main = origin/main.

## Dec 26, 2026, 1:30 PM PT: daily run (routine)
- bash scripts/daily.sh on clean main: Saved 1152 sealed products, 1035 priced, snapshot 2026-12-26 | Checks passed: 148 pages, 100 product pages, 3514 internal links OK, data 2026-12-26. | LIVE OK: https://holdorsell.pages.dev shows data for Dec 26, 2026
- Live homepage (HTTP 200) shows data for Dec 26, 2026. main = origin/main.

## Dec 27, 2026, 1:24 PM PT: daily run (routine)
- bash scripts/daily.sh on clean main: Saved 1152 sealed products, 1033 priced, snapshot 2026-12-27 | Checks passed: 148 pages, 100 product pages, 3514 internal links OK, data 2026-12-27. | LIVE OK: https://holdorsell.pages.dev shows data for Dec 27, 2026
- Live homepage (HTTP 200) shows data for Dec 27, 2026. main = origin/main.

## Dec 28, 2026, 3:40 PM PT: daily run (manual rerun on Jerry's ask)
- 1:24 PM routine run stopped because main was 1 commit ahead (16d5ce3, weekly recap's revenue.md as-of date). Pushed with today's run.
- bash scripts/daily.sh on main: Saved 1152 sealed products, 1037 priced, snapshot 2026-12-28 | Checks passed: 148 pages, 100 product pages, 3514 internal links OK, data 2026-12-28. | LIVE OK: https://holdorsell.pages.dev shows data for Dec 28, 2026
- main = origin/main.

## Dec 29, 2026, 1:26 PM PT: daily run (routine)
- bash scripts/daily.sh on clean main: Saved 1152 sealed products, 1035 priced, snapshot 2026-12-29 | Checks passed: 148 pages, 100 product pages, 3512 internal links OK, data 2026-12-29. | LIVE OK: https://holdorsell.pages.dev shows data for Dec 29, 2026
- Live homepage (HTTP 200) shows data for Dec 29, 2026. main = origin/main.

## Dec 31, 2026, 1:37 PM PT: twice-weekly price update (routine)
- bash scripts/daily.sh on clean main: Saved 1154 sealed products, 1036 priced, snapshot 2026-12-31 | Checks passed: 148 pages, 100 product pages, 3512 internal links OK, data 2026-12-31. | ✨ Deployment complete! Take a peek over at https://a124d422.holdorsell.pages.dev | IndexNow ping: HTTP 200 | LIVE OK: https://holdorsell.pages.dev shows data for Dec 31, 2026
- Live homepage (HTTP 200) shows data for Dec 31, 2026.
