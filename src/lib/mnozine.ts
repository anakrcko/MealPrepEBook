import type { Jedinica } from './tipovi';

type Oblici = [string, string, string];

/** [jednina (1), paukal (2–4), množina (5+)] */
const OBLICI: Partial<Record<Jedinica, Oblici>> = {
  kašika: ['kašika', 'kašike', 'kašika'],
  kašičica: ['kašičica', 'kašičice', 'kašičica'],
  čen: ['čen', 'čena', 'čenova'],
  veza: ['veza', 'veze', 'veza'],
  prstohvat: ['prstohvat', 'prstohvata', 'prstohvata'],
};

/** Indeks oblika za broj: 0 = jednina, 1 = paukal (2–4), 2 = množina. */
export function oblikZaBroj(n: number): 0 | 1 | 2 {
  if (!Number.isInteger(n)) return 1; // 1,5 kašike, 2,5 čena
  const d = Math.abs(n) % 10;
  const s = Math.abs(n) % 100;
  if (d === 1 && s !== 11) return 0;
  if (d >= 2 && d <= 4 && (s < 12 || s > 14)) return 1;
  return 2;
}

export function oblik(oblici: Oblici, n: number): string {
  return oblici[oblikZaBroj(n)];
}

/** Jedinica u ispravnom obliku za datu količinu (g, kg, ml, l, kom se ne menjaju). */
export function jedinicaZaBroj(u: Jedinica, n: number): string {
  const o = OBLICI[u];
  return o ? oblik(o, n) : u;
}

export function porcijaRec(n: number): string {
  return oblik(['porcija', 'porcije', 'porcija'], n);
}

export function danRec(n: number): string {
  return oblik(['dan', 'dana', 'dana'], n);
}

export function cinijaRec(n: number): string {
  return oblik(['staklena činija', 'staklene činije', 'staklenih činija'], n);
}

export function sastojakRec(n: number): string {
  return oblik(['sastojka', 'sastojka', 'sastojaka'], n);
}
