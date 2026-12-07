import type { Jedinica } from './tipovi';
import { jedinicaZaBroj } from './mnozine';

/** Broj sa decimalnim zarezom, najviše 2 decimale, bez suvišnih nula. */
export function formatBroj(n: number): string {
  const r = Math.round(n * 100) / 100;
  return r.toString().replace('.', ',');
}

/** Čita broj sa zarezom ili tačkom („1,5“ → 1.5). Prazno → null. */
export function parsirajBroj(s: string): number | null {
  const t = s.trim().replace(',', '.');
  if (t === '') return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
}

function naKorak(n: number, korak: number): number {
  return Math.round(n / korak) * korak;
}

/**
 * Pametno zaokruživanje:
 * g/ml → na 5 (ispod 100) ili na 10; kg/l → na 0,05; sve ostalo → na 0,5.
 * Pozitivna količina nikad ne pada na 0.
 */
export function zaokruzi(q: number, u: Jedinica): number {
  if (q <= 0) return 0;
  let r: number;
  if (u === 'g' || u === 'ml') {
    r = q < 100 ? naKorak(q, 5) : naKorak(q, 10);
    if (r === 0) r = 5;
  } else if (u === 'kg' || u === 'l') {
    r = naKorak(q, 0.05);
    if (r === 0) r = 0.05;
  } else {
    r = naKorak(q, 0.5);
    if (r === 0) r = 0.5;
  }
  return Math.round(r * 100) / 100;
}

export function skaliraj(q: number | null, faktor: number, u: Jedinica): number | null {
  if (q === null) return null;
  if (faktor === 1) return q;
  return zaokruzi(q * faktor, u);
}

/** „2 kašike“, „600 g“, „po ukusu“; prazan string kad količina nije zadata. */
export function formatirajKolicinu(q: number | null, u: Jedinica): string {
  if (u === 'po ukusu') return 'po ukusu';
  if (q === null) return '';
  return `${formatBroj(q)} ${jedinicaZaBroj(u, q)}`;
}

/** Faktor kao tekst: 2 → „×2“, 1.5 → „×1,5“. */
export function formatFaktor(f: number): string {
  return `×${formatBroj(f)}`;
}
