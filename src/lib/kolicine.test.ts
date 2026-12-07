import { describe, expect, it } from 'vitest';
import { formatBroj, formatirajKolicinu, parsirajBroj, skaliraj, zaokruzi } from './kolicine';
import { jedinicaZaBroj, oblikZaBroj, porcijaRec } from './mnozine';
import { normalizuj, sadrzi } from './tekst';

describe('formatBroj i parsirajBroj', () => {
  it('koristi decimalni zarez', () => {
    expect(formatBroj(1.5)).toBe('1,5');
    expect(formatBroj(2)).toBe('2');
    expect(formatBroj(0.333333)).toBe('0,33');
  });
  it('čita zarez i tačku', () => {
    expect(parsirajBroj('1,5')).toBe(1.5);
    expect(parsirajBroj('2.25')).toBe(2.25);
    expect(parsirajBroj('')).toBeNull();
    expect(parsirajBroj('abc')).toBeNull();
  });
});

describe('zaokruži i skaliraj', () => {
  it('g/ml na 5 ispod 100, inače na 10', () => {
    expect(zaokruzi(83, 'g')).toBe(85);
    expect(zaokruzi(452, 'g')).toBe(450);
    expect(zaokruzi(456, 'ml')).toBe(460);
    expect(zaokruzi(1, 'g')).toBe(5);
  });
  it('ostale jedinice na 0,5', () => {
    expect(zaokruzi(1.3, 'kom')).toBe(1.5);
    expect(zaokruzi(2.74, 'kašika')).toBe(2.5);
    expect(zaokruzi(0.1, 'čen')).toBe(0.5);
  });
  it('kg/l na 0,05', () => {
    expect(zaokruzi(1.23, 'kg')).toBe(1.25);
  });
  it('skalira recept za 4 na 6 porcija', () => {
    expect(skaliraj(600, 1.5, 'g')).toBe(900);
    expect(skaliraj(1, 1.5, 'kom')).toBe(1.5);
    expect(skaliraj(2, 0.5, 'čen')).toBe(1);
    expect(skaliraj(null, 2, 'po ukusu')).toBeNull();
  });
});

describe('množine', () => {
  it('oblik za broj', () => {
    expect(oblikZaBroj(1)).toBe(0);
    expect(oblikZaBroj(21)).toBe(0);
    expect(oblikZaBroj(11)).toBe(2);
    expect(oblikZaBroj(3)).toBe(1);
    expect(oblikZaBroj(13)).toBe(2);
    expect(oblikZaBroj(5)).toBe(2);
    expect(oblikZaBroj(1.5)).toBe(1);
  });
  it('kašika i čen', () => {
    expect(formatirajKolicinu(1, 'kašika')).toBe('1 kašika');
    expect(formatirajKolicinu(2, 'kašika')).toBe('2 kašike');
    expect(formatirajKolicinu(5, 'kašika')).toBe('5 kašika');
    expect(jedinicaZaBroj('čen', 1)).toBe('čen');
    expect(jedinicaZaBroj('čen', 3)).toBe('čena');
    expect(jedinicaZaBroj('čen', 6)).toBe('čenova');
    expect(formatirajKolicinu(1.5, 'kašičica')).toBe('1,5 kašičice');
    expect(formatirajKolicinu(600, 'g')).toBe('600 g');
    expect(formatirajKolicinu(null, 'po ukusu')).toBe('po ukusu');
  });
  it('porcije', () => {
    expect(porcijaRec(1)).toBe('porcija');
    expect(porcijaRec(2)).toBe('porcije');
    expect(porcijaRec(8)).toBe('porcija');
  });
});

describe('tekst', () => {
  it('pretraga bez kvačica', () => {
    expect(normalizuj('Špagete ĐUVEČ')).toBe('spagete djuvec');
    expect(sadrzi('Špagete bolonjeze', 'spagete')).toBe(true);
    expect(sadrzi('Ćufte u sosu', 'cuf')).toBe(true);
    expect(sadrzi('Musaka', 'lazanje')).toBe(false);
  });
});
