// Daily pull: sealed English Pokémon products + prices from TCGCSV -> data/catalog.json + data/snapshots/<date>.json
import fs from 'node:fs';
import { get, sleep, POKEMON, isTrackedGroup, isSealed, productType } from './tcgcsv.mjs';

const root = new URL('..', import.meta.url).pathname;
const metaPath = root + 'data/meta.json';
const meta = fs.existsSync(metaPath) ? JSON.parse(fs.readFileSync(metaPath, 'utf8')) : {};

const lastUpdated = (await get('/last-updated.txt', { json: false })).trim();
const dataDate = new Date(lastUpdated).toISOString().slice(0, 10); // TCGCSV build date (UTC)
const snapPath = `${root}data/snapshots/${dataDate}.json`;
if (meta.lastUpdated === lastUpdated && fs.existsSync(snapPath) && !process.argv.includes('--force')) {
  console.log(`TCGCSV unchanged (${lastUpdated}); nothing to pull.`);
  process.exit(0);
}

const groups = (await get(`/tcgplayer/${POKEMON}/groups`)).results.filter(isTrackedGroup);
console.log(`Tracking ${groups.length} sets`);
const catalog = [];
const prices = {};
for (const g of groups) {
  await sleep(150);
  const products = (await get(`/tcgplayer/${POKEMON}/${g.groupId}/products`)).results.filter(isSealed);
  await sleep(150);
  const pr = (await get(`/tcgplayer/${POKEMON}/${g.groupId}/prices`)).results;
  const byId = new Map();
  for (const r of pr) if (!byId.has(r.productId) || r.subTypeName === 'Normal') byId.set(r.productId, r);
  for (const p of products) {
    catalog.push({
      id: p.productId,
      name: p.name,
      groupId: g.groupId,
      set: g.name,
      setReleased: (g.publishedOn || '').slice(0, 10),
      type: productType(p.name),
      released: (p.presaleInfo?.releasedOn || '').slice(0, 10) || null,
      presale: !!p.presaleInfo?.isPresale,
      url: p.url,
    });
    const r = byId.get(p.productId);
    if (r && (r.marketPrice != null || r.lowPrice != null)) prices[p.productId] = { m: r.marketPrice, l: r.lowPrice };
  }
}
if (catalog.length < 200 || Object.keys(prices).length < 100) throw new Error(`Suspiciously small pull: ${catalog.length} products, ${Object.keys(prices).length} prices`);

catalog.sort((a, b) => a.id - b.id);
fs.writeFileSync(root + 'data/catalog.json', JSON.stringify({ source: 'TCGCSV (tcgcsv.com), mirror of TCGplayer catalog', lastUpdated, products: catalog }, null, 0));
fs.writeFileSync(snapPath, JSON.stringify({ date: dataDate, source: 'tcgcsv-daily', lastUpdated, prices }));
fs.writeFileSync(metaPath, JSON.stringify({ ...meta, lastUpdated, dataDate, pulledAt: new Date().toISOString(), products: catalog.length, priced: Object.keys(prices).length }, null, 2));
console.log(`Saved ${catalog.length} sealed products, ${Object.keys(prices).length} priced, snapshot ${dataDate}`);
