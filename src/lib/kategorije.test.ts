import { describe, expect, it } from 'vitest';
import { infoKategorije, kategorijeIzFajlova, oznakeIzFajlova, PODRAZUMEVANE_KATEGORIJE } from './kategorije';
import { OBAVEZNE_OZNAKE } from './tipovi';
import { KATEGORIJE, OZNAKE } from '../kategorijeIOznake';
import { POCETNI_RECEPTI } from '../pocetniRecepti';

describe('kategorije i oznake iz fajlova', () => {
  it('čita, sređuje po redosledu i popravlja loše vrednosti', () => {
    const k = kategorijeIzFajlova({
      '/kategorije/b.json': { naziv: 'Dezerti', boja: 'nepostojeca', slicica: 'torta' },
      '/kategorije/a.json': { naziv: 'Riba', boja: 'plava', slicica: 'riba', redosled: 1 },
      '/kategorije/c.json': { naziv: '' },
      '/kategorije/d.json': { naziv: 'Riba', boja: 'zelena' },
    });
    expect(k).toEqual([
      { naziv: 'Riba', boja: 'plava', slicica: 'riba', redosled: 1 },
      { naziv: 'Dezerti', boja: 'ljubicasta', slicica: 'posuda', redosled: 50 },
    ]);
  });

  it('bez fajlova koristi podrazumevane', () => {
    expect(kategorijeIzFajlova({})).toBe(PODRAZUMEVANE_KATEGORIJE);
  });

  it('nepoznata kategorija dobija izgled „Ostalo“, ali zadržava naziv', () => {
    expect(infoKategorije(PODRAZUMEVANE_KATEGORIJE, 'Supe')).toMatchObject({ naziv: 'Supe', boja: 'ljubicasta', slicica: 'posuda' });
  });

  it('obavezne oznake uvek postoje', () => {
    const o = oznakeIzFajlova({ '/oznake/x.json': { naziv: 'Riba' } }, OBAVEZNE_OZNAKE);
    expect(o[0]).toBe('Riba');
    for (const t of OBAVEZNE_OZNAKE) expect(o).toContain(t);
  });

  it('fajlovi u kategorije/ i oznake/ su ispravni i pokrivaju sve recepte', () => {
    const nazivi = KATEGORIJE.map((k) => k.naziv);
    expect(nazivi).toContain('Riba');
    for (const r of POCETNI_RECEPTI) expect(nazivi).toContain(r.kategorija);
    for (const r of POCETNI_RECEPTI) for (const t of r.tags) expect(OZNAKE).toContain(t);
  });
});
