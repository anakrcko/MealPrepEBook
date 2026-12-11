import type { DanKuvanja, Obrok, Plan, Podesavanja, Recept, Slot } from './tipovi';
import { NAZIVI_OBROKA, SVI_OBROCI } from './tipovi';
import { formatFaktor } from './kolicine';
import { porcijaRec } from './mnozine';

export type InfoDana = { id: DanKuvanja; naziv: string; pokriva: string[] };

export const DANI: InfoDana[] = [
  { id: 'ned', naziv: 'Nedelja', pokriva: ['Nedelja', 'Ponedeljak'] },
  { id: 'uto', naziv: 'Utorak', pokriva: ['Utorak', 'Sreda'] },
  { id: 'cet', naziv: 'Četvrtak', pokriva: ['Četvrtak', 'Petak'] },
  { id: 'sub', naziv: 'Subota', pokriva: ['Subota'] },
];

export const OBROCI: { id: Obrok; naziv: string }[] = SVI_OBROCI.map((id) => ({ id, naziv: NAZIVI_OBROKA[id] }));

const PODRAZUMEVANI_OBROCI: Obrok[] = ['rucak', 'vecera'];

/** Za koje obroke je recept (stari recepti bez polja: ručak i večera). */
export function obrociRecepta(r: Recept): Obrok[] {
  return r.obroci && r.obroci.length ? r.obroci : PODRAZUMEVANI_OBROCI;
}

export function zaObrok(r: Recept, o: Obrok): boolean {
  return obrociRecepta(r).includes(o);
}

export function infoDana(id: DanKuvanja): InfoDana {
  return DANI.find((d) => d.id === id)!;
}

const prazanSlot = (): Slot => ({ receptId: null, nosim: false });

const prazanDan = () => ({ dorucak: prazanSlot(), rucak: prazanSlot(), vecera: prazanSlot() });

export function prazanPlan(): Plan {
  return { ned: prazanDan(), uto: prazanDan(), cet: prazanDan(), sub: prazanDan() };
}

/** Obroci koji se računaju (doručak i večera samo ako su uključeni). */
export function aktivniObroci(pod: Podesavanja): Obrok[] {
  return SVI_OBROCI.filter((o) => o === 'rucak' || (o === 'dorucak' ? pod.planirajDorucak : pod.planirajVeceru));
}

export function porcijeZaDan(dan: DanKuvanja, pod: Podesavanja): number {
  return pod.porcijaPoObroku * infoDana(dan).pokriva.length;
}

export function faktor(recept: Recept, porcije: number): number {
  return recept.porcije > 0 ? porcije / recept.porcije : 1;
}

/** „Skuvaj 8 porcija (recept ×2)“ */
export function tekstSkuvaj(recept: Recept, porcije: number): string {
  const f = faktor(recept, porcije);
  const deo = f === 1 ? 'recept ×1' : `recept ${formatFaktor(f)}`;
  return `Skuvaj ${porcije} ${porcijaRec(porcije)} (${deo})`;
}

export type StavkaPlana = {
  dan: DanKuvanja;
  obrok: Obrok;
  recept: Recept;
  porcije: number;
  faktor: number;
  nosim: boolean;
};

/** Svi popunjeni obroci u planu, sa izračunatim porcijama. */
export function stavkePlana(plan: Plan, recepti: Recept[], pod: Podesavanja): StavkaPlana[] {
  const poId = new Map(recepti.map((r) => [r.id, r]));
  const out: StavkaPlana[] = [];
  for (const d of DANI) {
    for (const o of aktivniObroci(pod)) {
      const slot = plan[d.id][o];
      const r = slot.receptId ? poId.get(slot.receptId) : undefined;
      if (!r) continue;
      const porcije = porcijeZaDan(d.id, pod);
      out.push({ dan: d.id, obrok: o, recept: r, porcije, faktor: faktor(r, porcije), nosim: slot.nosim });
    }
  }
  return out;
}

export function postaviRecept(plan: Plan, dan: DanKuvanja, obrok: Obrok, receptId: string | null): Plan {
  return { ...plan, [dan]: { ...plan[dan], [obrok]: { ...plan[dan][obrok], receptId } } };
}

export function postaviNosim(plan: Plan, dan: DanKuvanja, obrok: Obrok, nosim: boolean): Plan {
  return { ...plan, [dan]: { ...plan[dan], [obrok]: { ...plan[dan][obrok], nosim } } };
}

export function ukloniReceptIzPlana(plan: Plan, receptId: string): Plan {
  const novi = prazanPlan();
  for (const d of DANI)
    for (const o of OBROCI) {
      const s = plan[d.id][o.id];
      novi[d.id][o.id] = s.receptId === receptId ? { receptId: null, nosim: s.nosim } : { ...s };
    }
  return novi;
}

function promesaj<T>(niz: T[], rng: () => number): T[] {
  const a = [...niz];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Popunjava sve aktivne obroke nasumično, receptima za taj obrok,
 * bez ponavljanja dok ima recepata. Obrok za koji nema nijednog recepta ostaje kakav je.
 */
export function nasumicnoPopuni(plan: Plan, recepti: Recept[], pod: Podesavanja, rng: () => number = Math.random): Plan {
  const iskorisceni = new Set<string>();
  let novi = plan;
  for (const d of DANI)
    for (const o of aktivniObroci(pod)) {
      const kandidati = recepti.filter((r) => zaObrok(r, o));
      if (kandidati.length === 0) continue;
      let slobodni = kandidati.filter((r) => !iskorisceni.has(r.id));
      if (slobodni.length === 0) {
        kandidati.forEach((r) => iskorisceni.delete(r.id));
        slobodni = kandidati;
      }
      const izabran = promesaj(slobodni, rng)[0];
      iskorisceni.add(izabran.id);
      novi = postaviRecept(novi, d.id, o, izabran.id);
    }
  return novi;
}
