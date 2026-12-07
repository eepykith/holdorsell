// One-time history backfill from the TCGCSV price archive (https://tcgcsv.com/faq).
// Each archive is downloaded at most once (recorded in data/archive-fetched.json), only Pokémon prices
// for products in our catalog are kept, and the archive file is deleted after extraction.
// Usage: node scripts/backfill.mjs 2026-11-29 2026-11-22 ...   (or --plan for the default sample)
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { UA, sleep } from './tcgcsv.mjs';
import { path7za } from '7zip-bin';

const root = new URL('..', import.meta.url).pathname;
const fetchedPath = root + 'data/archive-fetched.json';
const fetched = fs.existsSync(fetchedPath) ? JSON.parse(fs.readFileSync(fetchedPath, 'utf8')) : [];
const catalog = JSON.parse(fs.readFileSync(root + 'data/catalog.json', 'utf8')).products;
const ids = new Set(catalog.map((p) => p.id));
const groups = [...new Set(catalog.map((p) => p.groupId))];

let dates = process.argv.slice(2).filter((a) => /^\d{4}-\d\d-\d\d$/.test(a));
if (process.argv.includes('--plan')) {
  const d = new Date('2026-11-29T00:00:00Z');
  for (let i = 0; i < 26; i++) dates.push(new Date(d - i * 7 * 864e5).toISOString().slice(0, 10)); // weekly, last 6 months
  for (let y = 2024, m = 3; y < 2026 || m <= 5; m++) { if (m > 12) { m = 1; y++; } dates.push(`${y}-${String(m).padStart(2, '0')}-01`); if (y === 2026 && m === 5) break; } // monthly before that
}
const tmp = '/tmp/holdorsell-archive';
fs.mkdirSync(tmp, { recursive: true });
for (const date of [...new Set(dates)]) {
  const out = `${root}data/snapshots/${date}.json`;
  if (fs.existsSync(out) || fetched.includes(date)) { console.log(`${date}: already have it`); continue; }
  const file = `${tmp}/prices-${date}.ppmd.7z`;
  const res = await fetch(`https://tcgcsv.com/archive/tcgplayer/prices-${date}.ppmd.7z`, { headers: { 'User-Agent': UA } });
  fetched.push(date);
  fs.writeFileSync(fetchedPath, JSON.stringify(fetched.sort(), null, 0));
  if (!res.ok) { console.log(`${date}: HTTP ${res.status}, skipped`); continue; }
  fs.writeFileSync(file, Buffer.from(await res.arrayBuffer()));
  fs.chmodSync(path7za, 0o755);
  execFileSync(path7za, ['x', `-o${tmp}`, file, `${date}/3/*`, '-y'], { stdio: 'ignore' });
  const prices = {};
  for (const g of groups) {
    const f = `${tmp}/${date}/3/${g}/prices`;
    if (!fs.existsSync(f)) continue;
    for (const r of JSON.parse(fs.readFileSync(f, 'utf8')).results) {
      if (!ids.has(r.productId) || (prices[r.productId] && r.subTypeName !== 'Normal')) continue;
      if (r.marketPrice != null || r.lowPrice != null) prices[r.productId] = { m: r.marketPrice, l: r.lowPrice };
    }
  }
  fs.writeFileSync(out, JSON.stringify({ date, source: 'tcgcsv-archive', prices }));
  fs.rmSync(file); fs.rmSync(`${tmp}/${date}`, { recursive: true, force: true });
  console.log(`${date}: ${Object.keys(prices).length} prices`);
  await sleep(1500);
}
