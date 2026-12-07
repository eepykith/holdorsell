// Shared TCGCSV helpers. Usage notes we follow (https://tcgcsv.com/docs):
// custom User-Agent, ~150ms between requests, backend only, once a day, check last-updated.txt first.
export const UA = 'HoldOrSell/0.1 (+https://holdorsell.pages.dev; sealed Pokemon price tracker)';
export const BASE = 'https://tcgcsv.com';
export const POKEMON = 3; // English Pokémon
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function get(path, { json = true, tries = 3 } = {}) {
  for (let i = 1; i <= tries; i++) {
    const res = await fetch(BASE + path, { headers: { 'User-Agent': UA } });
    if (res.ok) return json ? res.json() : res.text();
    if (i === tries) throw new Error(`${path} -> HTTP ${res.status}`);
    await sleep(2000 * i);
  }
}

// Which TCGCSV groups (sets) we track: Sword & Shield, Scarlet & Violet and Mega Evolution expansions.
export function isTrackedGroup(g) {
  const n = g.name;
  if (!/^(SWSH|SV|ME)(\d\d)?:/.test(n)) return false;
  if (/Promo|Energies|Trainer Gallery|Galarian Gallery|Classic Collection$/i.test(n)) return false;
  return true;
}

// Sealed = product with no card number/rarity, minus code cards, jumbo/oversized cards and similar.
export function isSealed(p) {
  const ext = p.extendedData || [];
  if (ext.some((e) => e.name === 'Number' || e.name === 'Rarity')) return false;
  if (/code card|jumbo|oversize|\bdeck box\b only|sticker sheet|^energy\b/i.test(p.name)) return false;
  return true;
}

export function productType(name) {
  const n = name.toLowerCase();
  if (/\bcase\b/.test(n)) return 'Case';
  if (/display/.test(n)) return 'Display';
  if (/pokemon center elite trainer box/.test(n)) return 'Pokémon Center ETB';
  if (/elite trainer box/.test(n)) return 'Elite Trainer Box';
  if (/booster box/.test(n)) return 'Booster Box';
  if (/booster bundle/.test(n)) return 'Booster Bundle';
  if (/sleeved booster/.test(n)) return 'Sleeved Booster Pack';
  if (/booster pack/.test(n)) return 'Booster Pack';
  if (/build & battle|build and battle/.test(n)) return 'Build & Battle Box';
  if (/ultra-premium collection|ultra premium collection/.test(n)) return 'Ultra-Premium Collection';
  if (/premium collection/.test(n)) return 'Premium Collection';
  if (/mini tin/.test(n)) return 'Mini Tin';
  if (/\btin\b/.test(n)) return 'Tin';
  if (/blister/.test(n)) return 'Blister';
  if (/collection/.test(n)) return 'Collection';
  if (/deck/.test(n)) return 'Deck';
  return 'Other';
}
