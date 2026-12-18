/**
 * Kategorije i oznake se uređuju kao fajlovi (folderi kategorije/ i oznake/),
 * ručno ili preko Pages CMS-a. Ovde je čista logika za njihovo čitanje.
 */

export const PALETE = {
  zlatna: { pozadina: '#F6E6C4', boja: '#6E460C', akcenat: '#D9A441' },
  crvena: { pozadina: '#F4D8CC', boja: '#7E2A18', akcenat: '#B9533A' },
  roze: { pozadina: '#F5DCE1', boja: '#7D2840', akcenat: '#C8697F' },
  plava: { pozadina: '#D6E6F0', boja: '#1F4E6B', akcenat: '#5B93B5' },
  zelena: { pozadina: '#DDEBD4', boja: '#2F5529', akcenat: '#6E9E5E' },
  narandzasta: { pozadina: '#FBE3CF', boja: '#7A3A0C', akcenat: '#E08A45' },
  braon: { pozadina: '#E8E2DA', boja: '#4A3F35', akcenat: '#9C8B78' },
  ljubicasta: { pozadina: '#E5E0F0', boja: '#463A70', akcenat: '#8C7BBF' },
} as const;
export type Paleta = keyof typeof PALETE;
export type Boje = (typeof PALETE)[Paleta];

export const SLICICE = ['piletina', 'meso', 'svinjetina', 'riba', 'salata', 'posuda'] as const;
export type Slicica = (typeof SLICICE)[number];

export type InfoKategorije = { naziv: string; boja: Paleta; slicica: Slicica; redosled: number };

/** Koristi se kada folder kategorije/ ne postoji ili je prazan. */
export const PODRAZUMEVANE_KATEGORIJE: InfoKategorije[] = [
  { naziv: 'Piletina', boja: 'zlatna', slicica: 'piletina', redosled: 1 },
  { naziv: 'Mleveno meso', boja: 'crvena', slicica: 'meso', redosled: 2 },
  { naziv: 'Svinjetina', boja: 'roze', slicica: 'svinjetina', redosled: 3 },
  { naziv: 'Riba', boja: 'plava', slicica: 'riba', redosled: 4 },
  { naziv: 'Salate', boja: 'zelena', slicica: 'salata', redosled: 5 },
  { naziv: 'Ostalo', boja: 'ljubicasta', slicica: 'posuda', redosled: 99 },
];

export const NEPOZNATA: InfoKategorije = { naziv: 'Ostalo', boja: 'ljubicasta', slicica: 'posuda', redosled: 99 };

const jeTekst = (x: unknown): x is string => typeof x === 'string' && x.trim() !== '';

function poredak(a: { naziv: string; redosled?: number }, b: { naziv: string; redosled?: number }) {
  return (a.redosled ?? 50) - (b.redosled ?? 50) || a.naziv.localeCompare(b.naziv, 'sr');
}

/** Čita kategorije iz mape „putanja → sadržaj“. Neispravne preskače, duplikate spaja. */
export function kategorijeIzFajlova(fajlovi: Record<string, unknown>): InfoKategorije[] {
  const poNazivu = new Map<string, InfoKategorije>();
  for (const sadrzaj of Object.values(fajlovi)) {
    if (!sadrzaj || typeof sadrzaj !== 'object') continue;
    const o = sadrzaj as Record<string, unknown>;
    if (!jeTekst(o.naziv)) continue;
    const naziv = o.naziv.trim();
    const boja = jeTekst(o.boja) && o.boja in PALETE ? (o.boja as Paleta) : 'ljubicasta';
    const slicica = jeTekst(o.slicica) && (SLICICE as readonly string[]).includes(o.slicica) ? (o.slicica as Slicica) : 'posuda';
    const redosled = typeof o.redosled === 'number' && Number.isFinite(o.redosled) ? o.redosled : 50;
    if (!poNazivu.has(naziv)) poNazivu.set(naziv, { naziv, boja, slicica, redosled });
  }
  const lista = [...poNazivu.values()].sort(poredak);
  return lista.length ? lista : PODRAZUMEVANE_KATEGORIJE;
}

/** Čita oznake iz mape „putanja → sadržaj“, uz obavezne (od kojih zavisi logika aplikacije). */
export function oznakeIzFajlova(fajlovi: Record<string, unknown>, obavezne: readonly string[]): string[] {
  const lista: { naziv: string; redosled?: number }[] = [];
  for (const sadrzaj of Object.values(fajlovi)) {
    if (!sadrzaj || typeof sadrzaj !== 'object') continue;
    const o = sadrzaj as Record<string, unknown>;
    if (!jeTekst(o.naziv)) continue;
    lista.push({ naziv: o.naziv.trim(), redosled: typeof o.redosled === 'number' ? o.redosled : undefined });
  }
  const nazivi = lista.sort(poredak).map((x) => x.naziv);
  return [...new Set([...nazivi, ...obavezne])];
}

/** Podaci za prikaz kategorije; nepoznata kategorija dobija izgled „Ostalo“. */
export function infoKategorije(lista: InfoKategorije[], naziv: string): InfoKategorije {
  return lista.find((k) => k.naziv === naziv) ?? { ...NEPOZNATA, naziv };
}
