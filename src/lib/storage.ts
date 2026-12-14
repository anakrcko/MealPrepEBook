import type { DanKuvanja, Plan, Podesavanja, Recept, Slot, Stanje } from './tipovi';
import { SVI_OBROCI } from './tipovi';
import { prazanPlan } from './plan';
import { otisak, otisciZa, uskladi } from './sinhronizacija';

export const KLJUC = 'mealprep-kuvarica-v1';
export const VERZIJA_SEME = 4;

/** Recepti za doručak dodati u verziji 3 (za ispravku u migraciji na v4). */
const DORUCCI_IZ_V3 = [
  'ovsena-kasa-preko-noci', 'jaja-mafini-povrce', 'chia-puding', 'proteinske-palacinke',
  'burito-za-dorucak', 'pita-sa-sirom', 'integralni-sendvic-piletina',
];

export const PODRAZUMEVANA_PODESAVANJA: Podesavanja = {
  porcijaPoObroku: 4,
  cinijaPoDanu: 2,
  planirajVeceru: false,
  planirajDorucak: false,
};

/** Spaja sačuvan plan sa praznim, dan po dan i obrok po obrok (v2 → v3: dodat doručak). */
function spojiPlan(sacuvan: unknown): Plan {
  const plan = prazanPlan();
  if (!sacuvan || typeof sacuvan !== 'object') return plan;
  const s = sacuvan as Record<string, Record<string, Slot | undefined> | undefined>;
  for (const d of Object.keys(plan) as DanKuvanja[])
    for (const o of SVI_OBROCI) {
      const slot = s[d]?.[o];
      if (slot && typeof slot === 'object') plan[d][o] = { receptId: slot.receptId ?? null, nosim: !!slot.nosim };
    }
  return plan;
}

export function pocetnoStanje(recepti: Recept[]): Stanje {
  return {
    verzija: VERZIJA_SEME,
    recepti,
    plan: prazanPlan(),
    podesavanja: { ...PODRAZUMEVANA_PODESAVANJA },
    frizider: [],
    spisak: { kupljeno: [], sakriveno: [], rucne: [] },
    seed: { otisci: otisciZa(recepti) },
  };
}

/**
 * Dovodi sačuvane podatke na tekuću verziju šeme.
 * Kad se šema promeni: povećaj VERZIJA_SEME i dodaj korak za staru verziju.
 */
export function migriraj(sirovo: unknown, seed: Recept[]): Stanje {
  const osnova = pocetnoStanje(seed);
  if (!sirovo || typeof sirovo !== 'object') return osnova;
  const s = sirovo as Partial<Stanje>;
  const recepti = Array.isArray(s.recepti) ? s.recepti : osnova.recepti;

  // v1 → v2: nije bilo „seed“. Početni recepti koje korisnik već ima smatraju se nepromenjenim
  // (tako dobijaju buduće izmene iz CMS-a). Početni recept kog nema na uređaju ne može se
  // razlikovati od novog, pa se tretira kao nov i dodaje se.
  let seedStanje = s.seed;
  if (!seedStanje || typeof seedStanje.otisci !== 'object') {
    const otisci: Record<string, string> = {};
    for (const r of seed) {
      const lokalni = recepti.find((x) => x.id === r.id);
      if (lokalni) otisci[r.id] = otisak(lokalni);
    }
    seedStanje = { otisci };
  } else if ((s.verzija ?? 1) < 4) {
    // v3 → v4: ispravka. Prelaz sa v1 je doručke dodate u v3 greškom označio kao obrisane.
    const otisci = { ...seedStanje.otisci };
    for (const id of DORUCCI_IZ_V3) if (!recepti.some((x) => x.id === id)) delete otisci[id];
    seedStanje = { otisci };
  }

  return {
    verzija: VERZIJA_SEME,
    recepti,
    plan: spojiPlan(s.plan),
    podesavanja: { ...osnova.podesavanja, ...(s.podesavanja ?? {}) },
    frizider: Array.isArray(s.frizider) ? s.frizider : [],
    spisak: { ...osnova.spisak, ...(s.spisak ?? {}) },
    seed: seedStanje,
  };
}

/** Učitava sačuvano stanje i usklađuje ga sa početnim receptima. */
export function ucitaj(seed: Recept[]): Stanje {
  try {
    const raw = localStorage.getItem(KLJUC);
    if (!raw) return pocetnoStanje(seed);
    return uskladi(migriraj(JSON.parse(raw), seed), seed).stanje;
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
