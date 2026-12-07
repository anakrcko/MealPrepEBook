import type { Recept } from './tipovi';
import { normalizuj } from './tekst';

/** Namirnice koje se podrazumevaju i ne računaju. */
const ZANEMARI = new Set(
  [
    'so', 'morska so', 'biber', 'crni biber', 'mleveni biber', 'so i biber',
    'ulje', 'maslinovo ulje', 'suncokretovo ulje', 'voda', 'topla voda', 'hladna voda',
  ].map(normalizuj),
);

export function seZanemaruje(naziv: string): boolean {
  return ZANEMARI.has(normalizuj(naziv));
}

/** Koreni za reči koje imaju više oblika. */
const KORENI: [RegExp, string][] = [
  [/^pil(e|ec|eci|eca|ece|eceg|etin|etina|etine|etinu|ica)/, 'pile'],
  [/^svinj/, 'svinj'],
  [/^junet|^junec|^junec/, 'junet'],
  [/^mleven/, 'mleven'],
  [/^batak|^bataci|^batake/, 'batak'],
  [/^jaj/, 'jaje'],
  [/^pecurk|^sampinjon/, 'pecurk'],
];

const NASTAVCI = ['ama', 'ima', 'om', 'og', 'ih', 'a', 'e', 'i', 'o', 'u'];

export function koren(rec: string): string {
  for (const [re, k] of KORENI) if (re.test(rec)) return k;
  for (const n of NASTAVCI) {
    if (rec.endsWith(n) && rec.length - n.length >= 4) return rec.slice(0, -n.length);
  }
  return rec;
}

export function tokeni(naziv: string): string[] {
  return normalizuj(naziv).split(' ').filter(Boolean).map(koren);
}

/**
 * Izabrana namirnica pokriva sastojak ako se svaka njena reč (koren) nalazi u sastojku.
 * „piletina“ → pokriva „pileći file“ i „pileći batak“; „pileći file“ ne pokriva „pileći batak“.
 */
export function pokriva(imam: string, sastojak: string): boolean {
  const a = tokeni(imam);
  if (a.length === 0) return false;
  const b = new Set(tokeni(sastojak));
  return a.every((t) => b.has(t));
}

export type Poklapanje = {
  recept: Recept;
  imam: number;
  ukupno: number;
  fali: string[];
  procenat: number;
};

export function poklopi(recept: Recept, frizider: string[]): Poklapanje {
  const vidjeno = new Set<string>();
  const potrebno: string[] = [];
  for (const s of recept.sastojci) {
    const kljuc = normalizuj(s.n);
    if (!kljuc || seZanemaruje(s.n) || vidjeno.has(kljuc)) continue;
    vidjeno.add(kljuc);
    potrebno.push(s.n);
  }
  const fali = potrebno.filter((s) => !frizider.some((f) => pokriva(f, s)));
  const ukupno = potrebno.length;
  const imam = ukupno - fali.length;
  return { recept, imam, ukupno, fali, procenat: ukupno ? Math.round((imam / ukupno) * 100) : 0 };
}

export function rangiraj(recepti: Recept[], frizider: string[]): Poklapanje[] {
  return recepti
    .map((r) => poklopi(r, frizider))
    .sort(
      (a, b) =>
        b.procenat - a.procenat || a.fali.length - b.fali.length || a.recept.naziv.localeCompare(b.recept.naziv, 'sr'),
    );
}

/** Sve namirnice iz recepata (bez podrazumevanih), za predloge. */
export function sveNamirnice(recepti: Recept[]): string[] {
  const m = new Map<string, string>();
  for (const r of recepti)
    for (const s of r.sastojci) {
      const k = normalizuj(s.n);
      if (k && !m.has(k)) m.set(k, s.n.trim().toLowerCase());
    }
  return [...m.values()].sort((a, b) => a.localeCompare(b, 'sr'));
}

/** Najčešće namirnice (za brze čipove), uz uopštene nazive mesa. */
export function najcesce(recepti: Recept[], broj = 14): string[] {
  const brojac = new Map<string, { naziv: string; n: number }>();
  for (const r of recepti) {
    const uRec = new Set<string>();
    for (const s of r.sastojci) {
      const k = normalizuj(s.n);
      if (!k || seZanemaruje(s.n) || uRec.has(k)) continue;
      uRec.add(k);
      const e = brojac.get(k) ?? { naziv: s.n.trim().toLowerCase(), n: 0 };
      e.n++;
      brojac.set(k, e);
    }
  }
  const osnovne = ['piletina', 'mleveno meso', 'svinjetina'];
  const ostale = [...brojac.values()]
    .sort((a, b) => b.n - a.n || a.naziv.localeCompare(b.naziv, 'sr'))
    .map((e) => e.naziv)
    .filter((n) => !osnovne.some((o) => pokriva(o, n)));
  return [...osnovne, ...ostale].slice(0, broj);
}
