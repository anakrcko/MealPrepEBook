import { describe, expect, it } from 'vitest';
import { poklopi, pokriva, rangiraj, seZanemaruje } from './frizider';
import { recept } from './testPodaci';

describe('poklapanje namirnica', () => {
  it('piletina pokriva pileći file i pileći batak', () => {
    expect(pokriva('piletina', 'pileći file')).toBe(true);
    expect(pokriva('piletina', 'Pileći batak')).toBe(true);
  });
  it('pileći file NE pokriva pileći batak', () => {
    expect(pokriva('pileći file', 'pileći batak')).toBe(false);
    expect(pokriva('pileci file', 'pileći file')).toBe(true);
  });
  it('svinjetina pokriva svinjske šnicle', () => {
    expect(pokriva('svinjetina', 'svinjske šnicle')).toBe(true);
    expect(pokriva('svinjetina', 'svinjski vrat')).toBe(true);
  });
  it('bez obzira na kvačice i oblik reči', () => {
    expect(pokriva('pecurke', 'pečurke')).toBe(true);
    expect(pokriva('paprika', 'paprike')).toBe(true);
    expect(pokriva('sargarepa', 'Šargarepa')).toBe(true);
  });
  it('ne meša različite namirnice', () => {
    expect(pokriva('crni luk', 'beli luk')).toBe(false);
    expect(pokriva('piletina', 'svinjske šnicle')).toBe(false);
  });
  it('so, biber, ulje, maslinovo ulje i voda se ne računaju', () => {
    for (const n of ['so', 'Biber', 'ulje', 'Maslinovo ulje', 'voda']) expect(seZanemaruje(n)).toBe(true);
    expect(seZanemaruje('pavlaka')).toBe(false);
  });
});

describe('rangiranje recepata', () => {
  const kari = recept('kari', [
    { n: 'pileći file', q: 600, u: 'g', k: 'meso' },
    { n: 'pirinač', q: 300, u: 'g', k: 'testenine' },
    { n: 'pavlaka', q: 200, u: 'ml', k: 'mlecno' },
    { n: 'peršun', q: 1, u: 'veza', k: 'povrce' },
    { n: 'so', q: null, u: 'po ukusu', k: 'zacini' },
    { n: 'ulje', q: 2, u: 'kašika', k: 'ostalo' },
  ]);
  const snicle = recept('snicle', [
    { n: 'svinjske šnicle', q: 700, u: 'g', k: 'meso' },
    { n: 'pečurke', q: 400, u: 'g', k: 'povrce' },
  ]);

  it('broji samo prave sastojke i kaže šta fali', () => {
    const p = poklopi(kari, ['piletina', 'pirinac']);
    expect(p.ukupno).toBe(4);
    expect(p.imam).toBe(2);
    expect(p.fali).toEqual(['pavlaka', 'peršun']);
    expect(p.procenat).toBe(50);
  });

  it('ređa po procentu', () => {
    const r = rangiraj([kari, snicle], ['svinjetina', 'pečurke', 'piletina']);
    expect(r.map((x) => x.recept.id)).toEqual(['snicle', 'kari']);
    expect(r[0].procenat).toBe(100);
  });
});
