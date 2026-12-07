# Hold or Sell

Sealed Pokémon TCG prices vs MSRP, with a transparent, rule-based hold-or-sell signal. Live at https://holdorsell.pages.dev

- Data: TCGplayer market prices via [TCGCSV](https://tcgcsv.com/) (pulled once a day, following its usage notes). Daily snapshots accrue in `data/snapshots/`; older weekly/monthly points come from the TCGCSV price archive (`scripts/backfill.mjs`, each archive fetched once).
- MSRP: `data/msrp.json`, only where a cited source states it. Blank means unknown.
- Signals: four published rules, see `src/lib/data.mjs` and `/method/`. Not financial advice.
- Affiliate IDs: `src/config/affiliate.mjs` (placeholders; plain links until real IDs are added).

```
npm install
npm run pull      # fetch today's TCGCSV data
npm run build     # Astro static build -> dist/
npm run check     # pre-deploy checks
bash scripts/daily.sh [--no-deploy] [--force]
```

Unofficial fan site; not affiliated with Nintendo, The Pokémon Company, Creatures, GAME FREAK or TCGplayer.
