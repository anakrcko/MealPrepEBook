import type { DanKuvanja, Obrok, Plan, Podesavanja, Recept, Slot } from './tipovi';
import { formatFaktor } from './kolicine';
import { porcijaRec } from './mnozine';

export type InfoDana = { id: DanKuvanja; naziv: string; pokriva: string[] };

export const DANI: InfoDana[] = [
  { id: 'ned', naziv: 'Nedelja', pokriva: ['Nedelja', 'Ponedeljak'] },
  { id: 'uto', naziv: 'Utorak', pokriva: ['Utorak', 'Sreda'] },
  { id: 'cet', naziv: 'Četvrtak', pokriva: ['Četvrtak', 'Petak'] },
  { id: 'sub', naziv: 'Subota', pokriva: ['Subota'] },
];

export const OBROCI: { id: Obrok; naziv: string }[] = [
  { id: 'rucak', naziv: 'Ručak' },
  { id: 'vecera', naziv: 'Večera' },
];

export function infoDana(id: DanKuvanja): InfoDana {
  return DANI.find((d) => d.id === id)!;
}

const prazanSlot = (): Slot => ({ receptId: null, nosim: false });

export function prazanPlan(): Plan {
  return {
    ned: { rucak: prazanSlot(), vecera: prazanSlot() },
    uto: { rucak: prazanSlot(), vecera: prazanSlot() },
    cet: { rucak: prazanSlot(), vecera: prazanSlot() },
    sub: { rucak: prazanSlot(), vecera: prazanSlot() },
  };
}

/** Obroci koji se računaju (večera samo ako je uključena). */
export function aktivniObroci(pod: Podesavanja): Obrok[] {
  return pod.planirajVeceru ? ['rucak', 'vecera'] : ['rucak'];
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

/** Popunjava sve aktivne obroke nasumično, bez ponavljanja dok ima recepata. */
export function nasumicnoPopuni(plan: Plan, recepti: Recept[], pod: Podesavanja, rng: () => number = Math.random): Plan {
  if (recepti.length === 0) return plan;
  let spremnik: Recept[] = [];
  const sledeci = () => {
    if (spremnik.length === 0) spremnik = promesaj(recepti, rng);
    return spremnik.pop()!;
  };
  let novi = plan;
  for (const d of DANI) for (const o of aktivniObroci(pod)) novi = postaviRecept(novi, d.id, o, sledeci().id);
  return novi;
}
