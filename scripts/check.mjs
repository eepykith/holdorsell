// Pre-deploy checks on dist/. Exit 1 on any failure; daily.sh deploys only if this passes.
import fs from 'node:fs';
import path from 'node:path';
const root = new URL('..', import.meta.url).pathname;
const dist = root + 'dist';
const fails = [];
const fail = (m) => fails.push(m);
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
if (!fs.existsSync(dist)) { console.error('dist/ missing'); process.exit(1); }
const files = walk(dist);
const html = files.filter((f) => f.endsWith('.html'));
for (const req of ['index.html', 'products/index.html', 'sets/index.html', 'calendar/index.html', 'hold-or-sell/index.html', 'method/index.html', 'affiliate-disclosure/index.html', 'about/index.html', 'privacy/index.html', 'sitemap-index.xml', 'llms.txt', 'robots.txt'])
  if (!fs.existsSync(path.join(dist, req))) fail(`missing ${req}`);
const productPages = html.filter((f) => f.includes('/p/'));
if (productPages.length < 50 || productPages.length > 100) fail(`product pages: ${productPages.length} (want 50-100)`);
const exists = (u) => {
  const clean = decodeURI(u.split('#')[0].split('?')[0]);
  if (!clean || clean === '/') return fs.existsSync(path.join(dist, 'index.html'));
  const p = path.join(dist, clean);
  return fs.existsSync(p) && fs.statSync(p).isFile() || fs.existsSync(path.join(p, 'index.html'));
};
let links = 0;
for (const f of html) {
  const s = fs.readFileSync(f, 'utf8').replace(/<script(?![^>]*ld\+json)[^>]*>[\s\S]*?<\/script>/g, '');
  const rel = path.relative(dist, f);
  if (/>\s*(NaN|undefined|null)\s*</.test(s) || /\$NaN|NaN%|Infinity/.test(s)) fail(`${rel}: NaN/undefined in output`);
  if (!/<title>[^<]{10,}<\/title>/.test(s)) fail(`${rel}: missing/short title`);
  if (!/<meta name="description" content="[^"]{30,}"/.test(s)) fail(`${rel}: missing/short description`);
  for (const m of s.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)) { try { JSON.parse(m[1]); } catch { fail(`${rel}: bad JSON-LD`); } }
  for (const m of s.matchAll(/\s(?:href|src)="(\/[^"]*)"/g)) { links++; if (!exists(m[1])) fail(`${rel}: broken internal link ${m[1]}`); }
}
const meta = JSON.parse(fs.readFileSync(root + 'data/meta.json', 'utf8'));
const ageDays = (Date.now() - Date.parse(meta.dataDate + 'T20:00:00Z')) / 864e5;
if (ageDays > 3) fail(`price data is ${ageDays.toFixed(1)} days old (${meta.dataDate})`);
const home = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');
if (!home.includes('$')) fail('home page shows no prices');
if (fails.length) { console.error(`CHECKS FAILED (${fails.length}):\n- ` + [...new Set(fails)].slice(0, 40).join('\n- ')); process.exit(1); }
console.log(`Checks passed: ${html.length} pages, ${productPages.length} product pages, ${links} internal links OK, data ${meta.dataDate}.`);
