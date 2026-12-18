import { KATEGORIJE } from '../kategorijeIOznake';
import { PALETE, infoKategorije, type Boje } from '../lib/kategorije';

/** Boje za karticu i ilustraciju kategorije (iz fajla u kategorije/). */
export function bojeKategorije(kategorija: string): Boje {
  return PALETE[infoKategorije(KATEGORIJE, kategorija).boja];
}

/** Jednostavna SVG ilustracija za kategoriju (dekorativna). */
export function Ilustracija({ kategorija, velicina = 72 }: { kategorija: string; velicina?: number }) {
  const info = infoKategorije(KATEGORIJE, kategorija);
  const b = PALETE[info.boja];
  const zajednicko = { width: velicina, height: velicina, viewBox: '0 0 64 64', 'aria-hidden': true, focusable: false } as const;
  const linija = { stroke: b.boja, strokeWidth: 2.5, strokeLinecap: 'round', strokeLinejoin: 'round', fill: 'none' } as const;

  switch (info.slicica) {
    case 'piletina':
      return (
        <svg {...zajednicko}>
          <ellipse cx="27" cy="27" rx="16" ry="13" transform="rotate(-35 27 27)" fill={b.akcenat} />
          <path d="M37 37 L47 47" {...linija} strokeWidth={5} stroke="#FFF8EC" />
          <path d="M37 37 L47 47" {...linija} />
          <circle cx="49" cy="46" r="4" fill="#FFF8EC" stroke={b.boja} strokeWidth={2.5} />
          <circle cx="46" cy="50" r="4" fill="#FFF8EC" stroke={b.boja} strokeWidth={2.5} />
          <path d="M18 22 q6 -6 14 -4" {...linija} stroke="#FFF8EC" />
        </svg>
      );
    case 'meso':
      return (
        <svg {...zajednicko}>
          <path d="M8 30 h48 a24 18 0 0 1 -48 0 z" fill={b.akcenat} />
          <path d="M8 30 h48" {...linija} />
          <circle cx="22" cy="27" r="6" fill={b.boja} />
          <circle cx="34" cy="25" r="6" fill={b.boja} />
          <circle cx="44" cy="28" r="5" fill={b.boja} />
          <path d="M24 14 q2 -4 0 -7 M32 14 q2 -4 0 -7 M40 14 q2 -4 0 -7" {...linija} />
        </svg>
      );
    case 'svinjetina':
      return (
        <svg {...zajednicko}>
          <path d="M10 34 c0 -14 14 -20 26 -18 c12 2 18 10 16 20 c-2 10 -14 14 -26 12 c-10 -2 -16 -6 -16 -14 z" fill={b.akcenat} />
          <path d="M20 30 c4 -6 14 -8 20 -4" {...linija} stroke="#FFF8EC" />
          <circle cx="40" cy="36" r="4" fill="#FFF8EC" />
          <path d="M10 34 c0 -14 14 -20 26 -18 c12 2 18 10 16 20 c-2 10 -14 14 -26 12 c-10 -2 -16 -6 -16 -14 z" {...linija} />
        </svg>
      );
    case 'riba':
      return (
        <svg {...zajednicko}>
          <path d="M8 32 c8 -12 22 -16 34 -8 l12 -8 v32 l-12 -8 c-12 8 -26 4 -34 -8 z" fill={b.akcenat} />
          <path d="M8 32 c8 -12 22 -16 34 -8 l12 -8 v32 l-12 -8 c-12 8 -26 4 -34 -8 z" {...linija} />
          <circle cx="18" cy="30" r="2.5" fill={b.boja} />
          <path d="M28 24 q4 8 0 16 M34 25 q3 7 0 14" {...linija} stroke="#FFF8EC" />
        </svg>
      );
    case 'salata':
      return (
        <svg {...zajednicko}>
          <path d="M18 30 c-4 -12 6 -18 12 -12 c2 -8 14 -8 14 2 c8 -2 12 8 6 12" fill={b.akcenat} />
          <circle cx="40" cy="26" r="4" fill="#D2553C" />
          <path d="M8 32 h48 a24 18 0 0 1 -48 0 z" fill="#FFF8EC" />
          <path d="M8 32 h48 a24 18 0 0 1 -48 0 z" {...linija} />
          <path d="M30 22 v-8 M30 18 l-4 -4" {...linija} />
        </svg>
      );
    default:
      return (
        <svg {...zajednicko}>
          <rect x="12" y="24" width="40" height="26" rx="6" fill={b.akcenat} />
          <path d="M8 24 h48" {...linija} />
          <path d="M26 18 h12" {...linija} />
          <path d="M22 12 q2 -3 0 -6 M32 12 q2 -3 0 -6 M42 12 q2 -3 0 -6" {...linija} />
        </svg>
      );
  }
}
