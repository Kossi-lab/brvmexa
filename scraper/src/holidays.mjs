// Jours sans séance à la BRVM : week-ends et jours fériés.
// Une seule liste pour tout le site : docs/assets/js/market.js (FERIES).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const MARKET_JS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'docs', 'assets', 'js', 'market.js');
let cache = null;
export function holidays() {
  if (cache) return cache;
  cache = new Set();
  try {
    const src = fs.readFileSync(MARKET_JS, 'utf8');
    const block = src.slice(src.indexOf('var FERIES'), src.indexOf('};', src.indexOf('var FERIES')));
    for (const m of block.matchAll(/'(\d{4}-\d{2}-\d{2})'\s*:/g)) cache.add(m[1]);
  } catch { /* liste indisponible : seuls les week-ends sont exclus */ }
  return cache;
}

/** true si aucune séance n'a lieu ce jour-là (date ISO AAAA-MM-JJ, heure d'Abidjan = GMT) */
export function isClosedDay(iso) {
  const j = new Date(`${iso}T12:00:00Z`).getUTCDay();
  return j === 0 || j === 6 || holidays().has(iso);
}

/** Dernier jour de séance au plus tard à cette date */
export function lastTradingDay(iso) {
  const d = new Date(`${iso}T12:00:00Z`);
  while (isClosedDay(d.toISOString().slice(0, 10))) d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}
