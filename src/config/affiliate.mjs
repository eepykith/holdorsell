// ONE place for affiliate IDs. TCGplayer (Impact) is active since Dec 16, 2026. eBay Partner Network links are live since Dec 16, 2026.
// While enabled is false (or the ID is still the placeholder), the site uses plain, untracked links.
// To turn one on: paste the real ID, set enabled: true, rebuild. Then update /affiliate-disclosure/ wording and business/STATE.md.
export const AFFILIATE = {
  ebay: {
    enabled: true,
    campid: '5339276026', // eBay Partner Network campaign ID (EPN dashboard > Campaigns)
  },
  tcgplayer: {
    enabled: true,
    // Impact tracking link prefix for TCGplayer, e.g. https://tcgplayer.pxf.io/c/<id>/<ad>/<campaign>
    impactPrefix: 'https://partner.tcgplayer.com/c/8417494/1830156/21018',
  },
};

const live = (v) => v && !String(v).includes('PLACEHOLDER');
export const anyAffiliateActive = () =>
  (AFFILIATE.ebay.enabled && live(AFFILIATE.ebay.campid)) || (AFFILIATE.tcgplayer.enabled && live(AFFILIATE.tcgplayer.impactPrefix));

export function tcgplayerLink(productUrl) {
  const t = AFFILIATE.tcgplayer;
  if (t.enabled && live(t.impactPrefix)) return `${t.impactPrefix}?u=${encodeURIComponent(productUrl)}`;
  return productUrl;
}

export function ebayLink(query) {
  const base = `https://www.ebay.com/sch/i.html?_nkw=${encodeURIComponent(query)}&LH_BIN=1`;
  const e = AFFILIATE.ebay;
  if (e.enabled && live(e.campid)) return `${base}&mkcid=1&mkrid=711-53200-19255-0&siteid=0&campid=${encodeURIComponent(e.campid)}&toolid=10001&mkevt=1`;
  return base;
}

export const linkRel = () => (anyAffiliateActive() ? 'sponsored nofollow noopener' : 'nofollow noopener');
