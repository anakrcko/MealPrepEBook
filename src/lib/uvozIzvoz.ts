import type { Recept, Sastojak } from './tipovi';
import { JEDINICE, KATEGORIJE, ODELJCI } from './tipovi';

export const APP_ID = 'mealprep-kuvarica';
export const VERZIJA_IZVOZA = 1;

export type Izvoz = { app: string; verzija: number; recepti: Recept[] };

export function izvezi(recepti: Recept[]): string {
  const podaci: Izvoz = { app: APP_ID, verzija: VERZIJA_IZVOZA, recepti };
  return JSON.stringify(podaci, null, 2);
}

const jeTekst = (x: unknown): x is string => typeof x === 'string';
const jeBroj = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);

function tekstIliPrazno(x: unknown): string {
  return jeTekst(x) ? x : '';
}

/** Proverava i čisti jedan recept. Baca Error sa razumljivom porukom. */
export function validirajRecept(x: unknown, redni: number): Recept {
  const gde = `Recept br. ${redni}`;
  if (!x || typeof x !== 'object') throw new Error(`${gde} nije ispravan objekat.`);
  const r = x as Record<string, unknown>;
  const ime = jeTekst(r.naziv) && r.naziv.trim() ? r.naziv.trim() : null;
  const opis = ime ? `${gde} („${ime}“)` : gde;

  if (!jeTekst(r.id) || !r.id.trim()) throw new Error(`${opis} nema polje „id“.`);
  if (!ime) throw new Error(`${opis} nema naziv.`);
  if (!jeTekst(r.kategorija) || !(KATEGORIJE as readonly string[]).includes(r.kategorija))
    throw new Error(`${opis}: nepoznata kategorija „${String(r.kategorija)}“. Dozvoljeno: ${KATEGORIJE.join(', ')}.`);
  for (const polje of ['porcije', 'vreme', 'dana'] as const) {
    if (!jeBroj(r[polje]) || (r[polje] as number) < 0)
      throw new Error(`${opis}: polje „${polje}“ mora biti broj.`);
  }
  if ((r.porcije as number) <= 0) throw new Error(`${opis}: broj porcija mora biti veći od 0.`);
  if (!Array.isArray(r.sastojci)) throw new Error(`${opis}: „sastojci“ moraju biti lista.`);
  if (!Array.isArray(r.koraci) || !r.koraci.every(jeTekst))
    throw new Error(`${opis}: „koraci“ moraju biti lista tekstova.`);
  if (r.tags !== undefined && (!Array.isArray(r.tags) || !r.tags.every(jeTekst)))
    throw new Error(`${opis}: „tags“ moraju biti lista tekstova.`);

  const sastojci: Sastojak[] = r.sastojci.map((s: unknown, i: number) => {
    const sg = `${opis}, sastojak br. ${i + 1}`;
    if (!s || typeof s !== 'object') throw new Error(`${sg} nije ispravan.`);
    const o = s as Record<string, unknown>;
    if (!jeTekst(o.n) || !o.n.trim()) throw new Error(`${sg} nema naziv.`);
    if (!(o.q === null || jeBroj(o.q))) throw new Error(`${sg} („${o.n}“): količina mora biti broj ili null.`);
    if (!jeTekst(o.u) || !(JEDINICE as readonly string[]).includes(o.u))
      throw new Error(`${sg} („${o.n}“): nepoznata jedinica „${String(o.u)}“.`);
    if (!jeTekst(o.k) || !(ODELJCI as readonly string[]).includes(o.k))
      throw new Error(`${sg} („${o.n}“): nepoznat odeljak „${String(o.k)}“.`);
    return { n: o.n.trim(), q: o.q as number | null, u: o.u as Sastojak['u'], k: o.k as Sastojak['k'] };
  });

  return {
    id: r.id.trim(),
    naziv: ime,
    kategorija: r.kategorija as Recept['kategorija'],
    tags: (r.tags as string[] | undefined) ?? [],
    porcije: r.porcije as number,
    vreme: r.vreme as number,
    dana: r.dana as number,
    sastojci,
    koraci: r.koraci as string[],
    pakZajedno: tekstIliPrazno(r.pakZajedno),
    pakOdvojeno: tekstIliPrazno(r.pakOdvojeno),
    podgrevanje: tekstIliPrazno(r.podgrevanje),
    fazaStart: tekstIliPrazno(r.fazaStart),
    fazaDok: tekstIliPrazno(r.fazaDok),
    napomena: tekstIliPrazno(r.napomena),
  };
}

/** Čita JSON izvoz (objekat sa „recepti“ ili čista lista). Baca Error sa porukom. */
export function procitajIzvoz(tekst: string): Recept[] {
  let podaci: unknown;
  try {
    podaci = JSON.parse(tekst);
  } catch {
    throw new Error('Fajl nije ispravan JSON. Proveri da li je to izvoz iz ove aplikacije.');
  }
  const lista = Array.isArray(podaci)
    ? podaci
    : podaci && typeof podaci === 'object' && Array.isArray((podaci as Izvoz).recepti)
      ? (podaci as Izvoz).recepti
      : null;
  if (!lista) throw new Error('U fajlu nema liste „recepti“.');
  if (lista.length === 0) throw new Error('Fajl ne sadrži nijedan recept.');
  const recepti = lista.map((x, i) => validirajRecept(x, i + 1));
  const ids = new Set<string>();
  for (const r of recepti) {
    if (ids.has(r.id)) throw new Error(`Id „${r.id}“ se ponavlja u fajlu.`);
    ids.add(r.id);
  }
  return recepti;
}

export type RezultatSpajanja = { recepti: Recept[]; dodato: number; azurirano: number };

/** Spaja po id: postojeći se zamenjuju, novi se dodaju na kraj. */
export function spoji(postojeci: Recept[], novi: Recept[]): RezultatSpajanja {
  const poId = new Map(novi.map((r) => [r.id, r]));
  let azurirano = 0;
  const rezultat = postojeci.map((r) => {
    const n = poId.get(r.id);
    if (n) {
      azurirano++;
      poId.delete(r.id);
      return n;
    }
    return r;
  });
  const dodati = [...poId.values()];
  return { recepti: [...rezultat, ...dodati], dodato: dodati.length, azurirano };
}
