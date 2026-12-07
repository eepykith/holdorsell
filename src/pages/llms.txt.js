import { SITE, TRACKED, SETS, DATA_DATE, money, signed } from '../lib/data.mjs';
export function GET() {
  const lines = [
    `# ${SITE.name}`, '', `> ${SITE.tagline} Data as of ${DATA_DATE}. Prices: TCGplayer market prices via TCGCSV. MSRP only where sourced. Signals are rule-based and not financial advice.`, '',
    '## Key pages',
    `- [Home: movers and price vs MSRP](${SITE.url}/)`, `- [All tracked products](${SITE.url}/products/)`, `- [Hold-or-sell helper](${SITE.url}/hold-or-sell/)`,
    `- [Release calendar](${SITE.url}/calendar/)`, `- [Method and rules](${SITE.url}/method/)`, `- [Affiliate disclosure](${SITE.url}/affiliate-disclosure/)`, '',
    '## Products',
    ...TRACKED.map((p) => `- [${p.name}](${SITE.url}/p/${p.slug}/): ${money(p.cur)}${p.msrp ? `, MSRP ${money(p.msrp)}` : ''}, 30d ${signed(p.ch30)}, ${p.signals.verdict}`), '',
    '## Sets',
    ...SETS.filter((s) => s.products.some((p) => p.cur != null)).map((s) => `- [${s.name}](${SITE.url}/sets/${s.slug}/)`), '',
  ];
  return new Response(lines.join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
