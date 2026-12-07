// Build-time data model. Everything shown on the site comes from data/ (TCGCSV pulls + sourced MSRP table).
import fs from 'node:fs';
import path from 'node:path';
import { productType } from '../../scripts/tcgcsv.mjs';

const DATA = path.resolve(process.cwd(), 'data');
const readJson = (f) => JSON.parse(fs.readFileSync(path.join(DATA, f), 'utf8'));
const DAY = 864e5;

export const SITE = {
  name: 'Hold or Sell',
  url: 'https://holdorsell.pages.dev',
  tagline: 'Sealed Pokémon TCG prices vs MSRP, with a plain-English hold-or-sell signal.',
};

export const slugify = (s) =>
  s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const catalogFile = readJson('catalog.json');
const msrpFile = readJson('msrp.json');
const meta = readJson('meta.json');

const snapshots = fs
  .readdirSync(path.join(DATA, 'snapshots'))
  .filter((f) => f.endsWith('.json'))
  .sort()
  .map((f) => readJson(path.join('snapshots', f)));

export const DATA_DATE = meta.dataDate;
export const DATA_UPDATED = meta.lastUpdated;
export const SNAPSHOT_COUNT = snapshots.length;
export const FIRST_SNAPSHOT = snapshots[0]?.date;
export const MSRP_SOURCES = msrpFile.sources;
export const MSRP_RULES = msrpFile.typeRules;
const excl = new RegExp(msrpFile.excludePattern);

function msrpFor(p) {
  const o = msrpFile.products[String(p.id)];
  if (o) return { msrp: o.msrp, source: o.source, also: o.also || null, basis: 'product' };
  if (excl.test(p.name)) return null;
  for (const r of msrpFile.typeRules) if (r.type === p.type && new RegExp(r.sets).test(p.set)) return { msrp: r.msrp, source: r.source, basis: 'type' };
  return null;
}

function nearest(hist, targetMs, tolDays) {
  let best = null;
  for (const h of hist) {
    const d = Math.abs(h.t - targetMs);
    if (d <= tolDays * DAY && (!best || d < Math.abs(best.t - targetMs))) best = h;
  }
  return best;
}
const pct = (a, b) => (a != null && b ? (a / b - 1) * 100 : null);

const nowMs = Date.parse(DATA_DATE + 'T00:00:00Z');

function signals(p) {
  const s = [];
  const add = (key, label, vote, why) => s.push({ key, label, vote, why });
  const { ch30, ch90, ratio, ageDays } = p;
  if (ch30 == null) add('m30', '30-day price change', 'none', 'Not enough history yet.');
  else if (ch30 >= 15) add('m30', '30-day price change', 'sell', `Up ${ch30.toFixed(0)}% in 30 days. Fast run-ups often give some back, so this rule favors taking the gain.`);
  else if (ch30 <= -15) add('m30', '30-day price change', 'hold', `Down ${Math.abs(ch30).toFixed(0)}% in 30 days. Selling now would lock in a recent drop.`);
  else add('m30', '30-day price change', 'neutral', `${ch30 >= 0 ? 'Up' : 'Down'} ${Math.abs(ch30).toFixed(0)}% in 30 days, inside the ±15% band.`);

  if (ch90 == null) add('m90', '90-day trend', 'none', 'Not enough history yet.');
  else if (ch90 >= 10) add('m90', '90-day trend', 'hold', `Up ${ch90.toFixed(0)}% over 90 days, a steady uptrend.`);
  else if (ch90 <= -10) add('m90', '90-day trend', 'sell', `Down ${Math.abs(ch90).toFixed(0)}% over 90 days, a steady downtrend.`);
  else add('m90', '90-day trend', 'neutral', `${ch90 >= 0 ? 'Up' : 'Down'} ${Math.abs(ch90).toFixed(0)}% over 90 days, inside the ±10% band.`);

  if (ratio == null) add('msrp', 'Price vs MSRP', 'none', 'MSRP unknown for this product, so this rule is skipped.');
  else if (ratio >= 2 && ageDays != null && ageDays < 365) add('msrp', 'Price vs MSRP', 'sell', `${ratio.toFixed(2)}× MSRP while under a year old. New products can still get restocks or reprints.`);
  else if (ratio <= 1.15) add('msrp', 'Price vs MSRP', 'hold', `${ratio.toFixed(2)}× MSRP. Little premium to capture by selling now.`);
  else add('msrp', 'Price vs MSRP', 'neutral', `${ratio.toFixed(2)}× MSRP.`);

  if (ageDays == null) add('age', 'Time since release', 'none', 'Release date unknown.');
  else if (ageDays < 120) add('age', 'Time since release', 'sell', `Released ${ageDays} days ago. The launch window is when restocks are most common.`);
  else if (ageDays >= 730) add('age', 'Time since release', 'hold', `Released ${(ageDays / 365).toFixed(1)} years ago, well past its main retail window.`);
  else add('age', 'Time since release', 'neutral', `Released ${ageDays} days ago.`);

  const hold = s.filter((x) => x.vote === 'hold').length;
  const sell = s.filter((x) => x.vote === 'sell').length;
  const scored = s.filter((x) => x.vote !== 'none').length;
  let verdict = 'Mixed signals';
  if (p.ch30 == null || scored < 3) verdict = 'Not enough data';
  else if (hold - sell >= 2) verdict = 'Leans hold';
  else if (sell - hold >= 2) verdict = 'Leans sell';
  return { list: s, hold, sell, verdict };
}

const all = catalogFile.products.map((p0) => {
  const p = { ...p0, type: productType(p0.name) }; // re-derive so classifier fixes apply without a re-pull
  const hist = [];
  for (const snap of snapshots) {
    const r = snap.prices[p.id];
    if (r && r.m != null) hist.push({ d: snap.date, t: Date.parse(snap.date + 'T00:00:00Z'), m: r.m, l: r.l ?? null });
  }
  const latestSnap = snapshots[snapshots.length - 1];
  const lr = latestSnap?.prices[p.id];
  const cur = lr?.m ?? null;
  const low = lr?.l ?? null;
  const ms = msrpFor(p);
  const released = p.released || p.setReleased || null;
  const ageDays = released ? Math.round((nowMs - Date.parse(released + 'T00:00:00Z')) / DAY) : null;
  const at = (days, tol) => nearest(hist, nowMs - days * DAY, tol)?.m ?? null;
  const o = {
    ...p,
    productReleased: p.released || null,
    slug: slugify(p.name) + '-' + p.id,
    setSlug: slugify(p.set.replace(/^[A-Z]+\d*:\s*/, '')),
    released,
    ageDays,
    cur,
    low,
    msrp: ms?.msrp ?? null,
    msrpSource: ms ? MSRP_SOURCES[ms.source] : null,
    msrpAlso: ms?.also ? MSRP_SOURCES[ms.also] : null,
    msrpBasis: ms?.basis ?? null,
    ratio: cur != null && ms ? cur / ms.msrp : null,
    hist,
  };
  o.ch7 = cur != null ? pct(cur, at(7, 3)) : null;
  o.ch30 = cur != null ? pct(cur, at(30, 6)) : null;
  o.ch90 = cur != null ? pct(cur, at(90, 12)) : null;
  o.ch365 = cur != null ? pct(cur, at(365, 20)) : null;
  o.signals = signals(o);
  return o;
});

export const ALL = all;
export const PRICED = all.filter((p) => p.cur != null);

// The products that get their own page: every priced product with a sourced MSRP,
// then the most valuable core sealed products without one, up to 100.
const CORE = new Set(['Elite Trainer Box', 'Pokémon Center ETB', 'Booster Box', 'Booster Bundle', 'Ultra-Premium Collection', 'Premium Collection', 'Build & Battle Box']);
const notBundle = (p) => !/Case|Costco|\[Set of|Bundle of|Half|Enhanced/.test(p.name);
const withMsrp = PRICED.filter((p) => p.msrp != null && notBundle(p) && !/Booster Pack$|Sleeved Booster Pack$/.test(p.name));
const extra = PRICED.filter((p) => p.msrp == null && CORE.has(p.type) && notBundle(p) && p.hist.length >= 2).sort((a, b) => b.cur - a.cur);
export const TRACKED = [...withMsrp, ...extra].slice(0, 100).sort((a, b) => (b.released || '').localeCompare(a.released || '') || b.cur - a.cur);
export const TRACKED_IDS = new Set(TRACKED.map((p) => p.id));

export const SETS = (() => {
  const m = new Map();
  for (const p of all) {
    if (!m.has(p.setSlug)) m.set(p.setSlug, { slug: p.setSlug, name: p.set, released: p.setReleased, products: [] });
    m.get(p.setSlug).products.push(p);
  }
  return [...m.values()].sort((a, b) => b.released.localeCompare(a.released));
})();

export const money = (v) => (v == null ? '—' : '$' + v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
export const signed = (v, d = 1) => (v == null ? '—' : (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(d) + '%');
export const fmtDate = (d) => (d ? new Date(d + 'T12:00:00Z').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' }) : '—');
