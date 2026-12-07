import type { Jedinica, Odeljak, Plan, Podesavanja, Recept, RucnaStavka } from './tipovi';
import { NAZIVI_ODELJAKA, ODELJCI } from './tipovi';
import { formatBroj, formatirajKolicinu, zaokruzi } from './kolicine';
import { normalizuj } from './tekst';
import { stavkePlana } from './plan';

type Porodica = 'masa' | 'zapremina' | 'bez' | Jedinica;

function porodica(u: Jedinica, q: number | null): Porodica {
  if (q === null || u === 'po ukusu') return 'bez';
  if (u === 'g' || u === 'kg') return 'masa';
  if (u === 'ml' || u === 'l') return 'zapremina';
  return u;
}

/** Pretvara u osnovnu jedinicu porodice (g ili ml). */
function uOsnovnu(q: number, u: Jedinica): number {
  if (u === 'kg' || u === 'l') return q * 1000;
  return q;
}

export type StavkaSpiska = {
  kljuc: string;
  naziv: string;
  kolicina: number | null; // u g / ml / izvornoj jedinici
  porodica: Porodica;
  k: Odeljak;
  za: string[];
};

export type UlazSpiska = { recept: Recept; faktor: number };

/** Sabira iste namirnice iz više recepata (g↔kg, ml↔l). */
export function saberi(ulazi: UlazSpiska[]): StavkaSpiska[] {
  const mapa = new Map<string, StavkaSpiska>();
  for (const { recept, faktor } of ulazi) {
    for (const s of recept.sastojci) {
      const ime = normalizuj(s.n);
      if (!ime) continue;
      const p = porodica(s.u, s.q);
      const kljuc = `${ime}|${p}`;
      let st = mapa.get(kljuc);
      if (!st) {
        st = { kljuc, naziv: s.n.trim(), kolicina: p === 'bez' ? null : 0, porodica: p, k: s.k, za: [] };
        mapa.set(kljuc, st);
      }
      if (p !== 'bez' && s.q !== null) st.kolicina = (st.kolicina ?? 0) + uOsnovnu(s.q, s.u) * faktor;
      if (!st.za.includes(recept.naziv)) st.za.push(recept.naziv);
    }
  }
  // Ako ista namirnica postoji i sa količinom, red „bez količine“ se pripaja njoj.
  for (const [kljuc, st] of mapa) {
    if (st.porodica !== 'bez') continue;
    const ime = kljuc.split('|')[0];
    const drugi = [...mapa.values()].find((x) => x !== st && x.kljuc.startsWith(ime + '|'));
    if (drugi) {
      for (const z of st.za) if (!drugi.za.includes(z)) drugi.za.push(z);
      mapa.delete(kljuc);
    }
  }
  return [...mapa.values()];
}

/** Tekst količine za stavku spiska: „1,8 kg“, „350 g“, „3 kom“, „2 kašike“. */
export function formatStavke(st: StavkaSpiska): string {
  const q = st.kolicina;
  if (q === null) return '';
  if (st.porodica === 'masa' || st.porodica === 'zapremina') {
    const [mala, velika] = st.porodica === 'masa' ? (['g', 'kg'] as const) : (['ml', 'l'] as const);
    if (q >= 1000) return `${formatBroj(zaokruzi(q / 1000, velika))} ${velika}`;
    return `${formatBroj(zaokruzi(q, mala))} ${mala}`;
  }
  const u = st.porodica as Jedinica;
  if (u === 'kom') return `${Math.ceil(q - 1e-9)} kom`;
  return formatirajKolicinu(Math.ceil(q * 2 - 1e-9) / 2, u);
}

export type GrupaSpiska = { k: Odeljak; naziv: string; stavke: StavkaSpiska[] };

export function grupisi(stavke: StavkaSpiska[]): GrupaSpiska[] {
  return ODELJCI.map((k) => ({
    k,
    naziv: NAZIVI_ODELJAKA[k],
    stavke: stavke.filter((s) => s.k === k).sort((a, b) => a.naziv.localeCompare(b.naziv, 'sr')),
  })).filter((g) => g.stavke.length > 0);
}

/** Spisak iz nedeljnog plana. */
export function spisakIzPlana(plan: Plan, recepti: Recept[], pod: Podesavanja): StavkaSpiska[] {
  return saberi(stavkePlana(plan, recepti, pod).map((s) => ({ recept: s.recept, faktor: s.faktor })));
}

export function rucnaUStavku(r: RucnaStavka): StavkaSpiska {
  return { kljuc: `rucno|${r.id}`, naziv: r.tekst, kolicina: null, porodica: 'bez', k: r.k, za: [] };
}

/** Tekst za kopiranje/deljenje: samo nekupljene i nesakrivene stavke, po odeljcima. */
export function tekstZaKopiranje(grupe: GrupaSpiska[], kupljeno: string[], sakriveno: string[]): string {
  const k = new Set(kupljeno);
  const s = new Set(sakriveno);
  const delovi: string[] = [];
  for (const g of grupe) {
    const redovi = g.stavke
      .filter((st) => !k.has(st.kljuc) && !s.has(st.kljuc))
      .map((st) => {
        const kol = formatStavke(st);
        return `- ${st.naziv}${kol ? ` – ${kol}` : ''}`;
      });
    if (redovi.length) delovi.push(`${g.naziv.toUpperCase()}\n${redovi.join('\n')}`);
  }
  return delovi.length ? `Spisak za kupovinu\n\n${delovi.join('\n\n')}` : '';
}
