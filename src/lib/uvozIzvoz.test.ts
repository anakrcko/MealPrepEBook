import { describe, expect, it } from 'vitest';
import { izvezi, procitajIzvoz, receptiIzFajlova, spoji } from './uvozIzvoz';
import { migriraj, VERZIJA_SEME } from './storage';
import { recept } from './testPodaci';
import { GRESKE_POCETNIH, POCETNI_RECEPTI } from '../pocetniRecepti';

const a = recept('a', [{ n: 'pirinač', q: 300, u: 'g', k: 'testenine' }], { naziv: 'A' });
const b = recept('b', [], { naziv: 'B' });

describe('izvoz i uvoz', () => {
  it('izvoz → uvoz vraća iste recepte', () => {
    const tekst = izvezi([a, b]);
    expect(JSON.parse(tekst).app).toBe('mealprep-kuvarica');
    expect(procitajIzvoz(tekst)).toEqual([a, b]);
  });

  it('prihvata i čistu listu', () => {
    expect(procitajIzvoz(JSON.stringify([a]))).toEqual([a]);
  });

  it('svi fajlovi u recepti/ su ispravni', () => {
    expect(GRESKE_POCETNIH).toEqual([]);
    expect(POCETNI_RECEPTI.length).toBeGreaterThanOrEqual(15);
    expect(POCETNI_RECEPTI.every((x) => x.porcije === 4)).toBe(true);
    expect(POCETNI_RECEPTI.find((r) => r.id === 'musaka')?.naziv).toBe('Musaka');
  });

  it('fajl iz CMS-a: id iz imena fajla, prazna polja se popravljaju, loši fajlovi se preskaču', () => {
    const { recepti, greske } = receptiIzFajlova({
      '/recepti/sarma.json': {
        naziv: 'Sarma',
        kategorija: 'Ostalo',
        porcije: 4,
        vreme: 120,
        dana: 4,
        tags: null,
        sastojci: [
          { n: 'kiseli kupus', q: 1, u: 'kom', k: 'povrce' },
          { n: 'biber', q: null, u: 'po ukusu', k: 'zacini' },
          { n: 'so' },
          { n: '', q: 1 },
        ],
        koraci: ['Uvij sarmu.', ''],
        napomena: null,
        slika: '/slike/sarma.jpg',
      },
      '/recepti/losa.json': { naziv: 'Loša', kategorija: 'Riba' },
    });
    expect(greske).toHaveLength(1);
    expect(greske[0]).toContain('losa.json');
    expect(recepti).toHaveLength(1);
    const s = recepti[0];
    expect(s.id).toBe('sarma');
    expect(s.tags).toEqual([]);
    expect(s.napomena).toBe('');
    expect(s.koraci).toEqual(['Uvij sarmu.']);
    expect(s.sastojci).toHaveLength(3);
    expect(s.sastojci[2]).toEqual({ n: 'so', q: null, u: 'po ukusu', k: 'ostalo' });
    expect(s.slika).toBe('/slike/sarma.jpg');
  });

  it('jasne poruke o grešci', () => {
    expect(() => procitajIzvoz('nije json')).toThrow(/nije ispravan JSON/);
    expect(() => procitajIzvoz('{"x":1}')).toThrow(/nema liste/);
    expect(() => procitajIzvoz(JSON.stringify([{ ...a, kategorija: '' }]))).toThrow(/nema kategoriju/);
    // Nova kategorija (npr. dodata u CMS-u) je dozvoljena.
    expect(procitajIzvoz(JSON.stringify([{ ...a, kategorija: 'Dezerti' }]))[0].kategorija).toBe('Dezerti');
    expect(() =>
      procitajIzvoz(JSON.stringify([{ ...a, sastojci: [{ n: 'so', q: 1, u: 'šolja', k: 'zacini' }] }])),
    ).toThrow(/sastojak br\. 1 \(„so“\): nepoznata jedinica „šolja“/);
    expect(() => procitajIzvoz(JSON.stringify([a, a]))).toThrow(/ponavlja/);
  });

  it('spaja po id', () => {
    const izmenjen = { ...a, naziv: 'A2' };
    const c = recept('c', [], { naziv: 'C' });
    const r = spoji([a, b], [izmenjen, c]);
    expect(r.recepti.map((x) => x.naziv)).toEqual(['A2', 'B', 'C']);
    expect(r.dodato).toBe(1);
    expect(r.azurirano).toBe(1);
  });
});

describe('migracija', () => {
  it('dopunjava stara stanja bez verzije', () => {
    const s = migriraj({ recepti: [a], frizider: ['piletina'] }, [b]);
    expect(s.verzija).toBe(VERZIJA_SEME);
    expect(s.recepti).toEqual([a]);
    expect(s.podesavanja.porcijaPoObroku).toBe(4);
    expect(s.plan.ned.rucak.receptId).toBeNull();
  });

  it('stari plan bez doručka (v2) zadržava obroke i dobija prazan doručak', () => {
    const stari = { ned: { rucak: { receptId: 'a', nosim: true }, vecera: { receptId: null, nosim: false } } };
    const s = migriraj({ recepti: [a], plan: stari, podesavanja: { porcijaPoObroku: 3 } }, [a]);
    expect(s.plan.ned.rucak).toEqual({ receptId: 'a', nosim: true });
    expect(s.plan.ned.dorucak).toEqual({ receptId: null, nosim: false });
    expect(s.plan.sub.vecera.receptId).toBeNull();
    expect(s.podesavanja).toMatchObject({ porcijaPoObroku: 3, planirajDorucak: false });
  });

  it('proverava polje „obroci“', () => {
    expect(procitajIzvoz(JSON.stringify([{ ...a, obroci: ['dorucak'] }]))[0].obroci).toEqual(['dorucak']);
    expect(() => procitajIzvoz(JSON.stringify([{ ...a, obroci: ['uzina'] }]))).toThrow(/obroci/);
  });
});
