import type { Podesavanja, Recept, Stanje } from './tipovi';
import { prazanPlan } from './plan';

export const KLJUC = 'mealprep-kuvarica-v1';
export const VERZIJA_SEME = 1;

export const PODRAZUMEVANA_PODESAVANJA: Podesavanja = {
  porcijaPoObroku: 4,
  cinijaPoDanu: 2,
  planirajVeceru: false,
};

export function pocetnoStanje(recepti: Recept[]): Stanje {
  return {
    verzija: VERZIJA_SEME,
    recepti,
    plan: prazanPlan(),
    podesavanja: { ...PODRAZUMEVANA_PODESAVANJA },
    frizider: [],
    spisak: { kupljeno: [], sakriveno: [], rucne: [] },
  };
}

/**
 * Dovodi sačuvane podatke na tekuću verziju šeme.
 * Kad se šema promeni: povećaj VERZIJA_SEME i dodaj korak „if (v < N) { ... }“.
 */
export function migriraj(sirovo: unknown, seed: Recept[]): Stanje {
  const osnova = pocetnoStanje(seed);
  if (!sirovo || typeof sirovo !== 'object') return osnova;
  const s = sirovo as Partial<Stanje>;
  // v0 → v1: nije postojalo polje „verzija“; sve što fali dopunjava se podrazumevanim vrednostima.
  return {
    verzija: VERZIJA_SEME,
    recepti: Array.isArray(s.recepti) ? s.recepti : osnova.recepti,
    plan: { ...osnova.plan, ...(s.plan ?? {}) },
    podesavanja: { ...osnova.podesavanja, ...(s.podesavanja ?? {}) },
    frizider: Array.isArray(s.frizider) ? s.frizider : [],
    spisak: { ...osnova.spisak, ...(s.spisak ?? {}) },
  };
}

export function ucitaj(seed: Recept[]): Stanje {
  try {
    const raw = localStorage.getItem(KLJUC);
    if (!raw) return pocetnoStanje(seed);
    return migriraj(JSON.parse(raw), seed);
  } catch {
    return pocetnoStanje(seed);
  }
}

export function sacuvaj(stanje: Stanje): void {
  try {
    localStorage.setItem(KLJUC, JSON.stringify(stanje));
  } catch {
    /* pun ili nedostupan storage – ignoriši */
  }
}
