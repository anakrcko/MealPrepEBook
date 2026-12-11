import type { Recept, Stanje } from './tipovi';
import { ukloniReceptIzPlana } from './plan';

/** JSON sa sortiranim ključevima, da isti sadržaj uvek da isti tekst. */
function stabilno(x: unknown): string {
  if (Array.isArray(x)) return `[${x.map(stabilno).join(',')}]`;
  if (x && typeof x === 'object') {
    const o = x as Record<string, unknown>;
    return `{${Object.keys(o)
      .filter((k) => o[k] !== undefined)
      .sort()
      .map((k) => `${JSON.stringify(k)}:${stabilno(o[k])}`)
      .join(',')}}`;
  }
  return JSON.stringify(x);
}

/** Kratak otisak recepta (bez lične napomene). */
export function otisak(r: Recept): string {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { napomena, ...ostalo } = r;
  const s = stabilno(ostalo);
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36) + s.length.toString(36);
}

export function otisciZa(recepti: Recept[]): Record<string, string> {
  return Object.fromEntries(recepti.map((r) => [r.id, otisak(r)]));
}

export type RezultatUskladjivanja = {
  stanje: Stanje;
  dodato: string[];
  azurirano: string[];
  uklonjeno: string[];
};

/**
 * Usklađuje sačuvane recepte sa početnim receptima (iz foldera recepti/ tj. Pages CMS-a):
 * - novi početni recept se dodaje;
 * - izmenjen početni recept se ažurira samo ako ga korisnik nije menjao (napomena ostaje);
 * - recept uklonjen iz CMS-a se briše samo ako ga korisnik nije menjao;
 * - recept koji je korisnik obrisao ne vraća se.
 */
export function uskladi(stanje: Stanje, pocetni: Recept[]): RezultatUskladjivanja {
  const otisci = { ...stanje.seed.otisci };
  let recepti = [...stanje.recepti];
  let plan = stanje.plan;
  const dodato: string[] = [];
  const azurirano: string[] = [];
  const uklonjeno: string[] = [];
  const nadji = (id: string) => recepti.findIndex((r) => r.id === id);

  for (const r of pocetni) {
    const novi = otisak(r);
    const stari = otisci[r.id];
    const i = nadji(r.id);
    if (stari === undefined) {
      if (i === -1) {
        recepti.push(r);
        dodato.push(r.naziv);
      }
    } else if (stari !== novi && i !== -1 && otisak(recepti[i]) === stari) {
      recepti[i] = { ...r, napomena: recepti[i].napomena || r.napomena };
      azurirano.push(r.naziv);
    }
    otisci[r.id] = novi;
  }

  const ids = new Set(pocetni.map((r) => r.id));
  for (const id of Object.keys(otisci)) {
    if (ids.has(id)) continue;
    const i = nadji(id);
    if (i !== -1 && otisak(recepti[i]) === otisci[id]) {
      uklonjeno.push(recepti[i].naziv);
      recepti = recepti.filter((r) => r.id !== id);
      plan = ukloniReceptIzPlana(plan, id);
    }
    delete otisci[id];
  }

  if (!dodato.length && !azurirano.length && !uklonjeno.length && Object.keys(otisci).length === Object.keys(stanje.seed.otisci).length) {
    const isti = Object.keys(otisci).every((k) => otisci[k] === stanje.seed.otisci[k]);
    if (isti) return { stanje, dodato, azurirano, uklonjeno };
  }
  return { stanje: { ...stanje, recepti, plan, seed: { otisci } }, dodato, azurirano, uklonjeno };
}
