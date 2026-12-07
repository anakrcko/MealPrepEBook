import { describe, expect, it } from 'vitest';
import { izvezi, procitajIzvoz, spoji } from './uvozIzvoz';
import { migriraj, VERZIJA_SEME } from './storage';
import { recept } from './testPodaci';
import seed from '../../seed/recepti.json';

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

  it('početni seed fajl je ispravan', () => {
    const r = procitajIzvoz(JSON.stringify(seed));
    expect(r.length).toBeGreaterThanOrEqual(15);
    expect(r.every((x) => x.porcije === 4)).toBe(true);
  });

  it('jasne poruke o grešci', () => {
    expect(() => procitajIzvoz('nije json')).toThrow(/nije ispravan JSON/);
    expect(() => procitajIzvoz('{"x":1}')).toThrow(/nema liste/);
    expect(() => procitajIzvoz(JSON.stringify([{ ...a, kategorija: 'Riba' }]))).toThrow(/nepoznata kategorija „Riba“/);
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
});
