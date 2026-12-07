/** Mala slova, bez kvačica (č→c, ć→c, š→s, ž→z, đ→dj), sažeti razmaci. */
export function normalizuj(s: string): string {
  return s
    .toLowerCase()
    .replace(/đ/g, 'dj')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9 ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Da li tekst sadrži upit, bez obzira na kvačice i velika slova. */
export function sadrzi(tekst: string, upit: string): boolean {
  const u = normalizuj(upit);
  if (!u) return true;
  return normalizuj(tekst).includes(u);
}

export function napraviId(naziv: string): string {
  const osnova = normalizuj(naziv).replace(/ /g, '-').slice(0, 40) || 'recept';
  return `${osnova}-${Math.random().toString(36).slice(2, 7)}`;
}
