import { describe, expect, it } from 'vitest';
import { otisak, uskladi } from './sinhronizacija';
import { migriraj, pocetnoStanje } from './storage';
import { postaviRecept } from './plan';
import { recept } from './testPodaci';

const a = recept('a', [{ n: 'pirinač', q: 300, u: 'g', k: 'testenine' }], { naziv: 'A' });
const b = recept('b', [], { naziv: 'B' });

describe('otisak', () => {
  it('ne zavisi od napomene ni redosleda ključeva', () => {
    expect(otisak({ ...a, napomena: 'moja' })).toBe(otisak(a));
    const obrnut = Object.fromEntries(Object.entries(a).reverse()) as typeof a;
    expect(otisak(obrnut)).toBe(otisak(a));
    expect(otisak({ ...a, vreme: 31 })).not.toBe(otisak(a));
  });
});

describe('usklađivanje sa receptima iz CMS-a', () => {
  it('dodaje novi recept', () => {
    const c = recept('c', [], { naziv: 'C' });
    const r = uskladi(pocetnoStanje([a, b]), [a, b, c]);
    expect(r.dodato).toEqual(['C']);
    expect(r.stanje.recepti.map((x) => x.id)).toEqual(['a', 'b', 'c']);
  });

  it('ažurira nepromenjen recept i čuva ličnu napomenu', () => {
    let s = pocetnoStanje([a, b]);
    s = { ...s, recepti: s.recepti.map((x) => (x.id === 'a' ? { ...x, napomena: 'manje soli' } : x)) };
    const r = uskladi(s, [{ ...a, vreme: 45 }, b]);
    expect(r.azurirano).toEqual(['A']);
    const novi = r.stanje.recepti.find((x) => x.id === 'a')!;
    expect(novi.vreme).toBe(45);
    expect(novi.napomena).toBe('manje soli');
  });

  it('ne dira recept koji je korisnik izmenio', () => {
    let s = pocetnoStanje([a, b]);
    s = { ...s, recepti: s.recepti.map((x) => (x.id === 'a' ? { ...x, porcije: 6 } : x)) };
    const r = uskladi(s, [{ ...a, vreme: 45 }, b]);
    expect(r.azurirano).toEqual([]);
    expect(r.stanje.recepti.find((x) => x.id === 'a')!.porcije).toBe(6);
  });

  it('ne vraća recept koji je korisnik obrisao', () => {
    let s = pocetnoStanje([a, b]);
    s = { ...s, recepti: s.recepti.filter((x) => x.id !== 'b') };
    const r = uskladi(s, [a, { ...b, vreme: 99 }]);
    expect(r.stanje.recepti.map((x) => x.id)).toEqual(['a']);
  });

  it('uklanja recept obrisan iz CMS-a (i iz plana), ali ne i izmenjen', () => {
    let s = pocetnoStanje([a, b]);
    s = { ...s, plan: postaviRecept(s.plan, 'ned', 'rucak', 'b') };
    const r = uskladi(s, [a]);
    expect(r.uklonjeno).toEqual(['B']);
    expect(r.stanje.plan.ned.rucak.receptId).toBeNull();

    let s2 = pocetnoStanje([a, b]);
    s2 = { ...s2, recepti: s2.recepti.map((x) => (x.id === 'b' ? { ...x, vreme: 5 } : x)) };
    expect(uskladi(s2, [a]).stanje.recepti.map((x) => x.id)).toEqual(['a', 'b']);
  });

  it('ne pravi novo stanje kad nema promena', () => {
    const s = pocetnoStanje([a, b]);
    expect(uskladi(s, [a, b]).stanje).toBe(s);
  });

  it('migracija sa v1: postojeći recepti dobijaju izmene, obrisani se ne vraćaju', () => {
    const v1 = { recepti: [a], plan: undefined };
    const s = migriraj(v1, [a, b]);
    const r = uskladi(s, [{ ...a, vreme: 50 }, b]);
    expect(r.stanje.recepti.map((x) => [x.id, x.vreme])).toEqual([['a', 50]]);
  });
});
