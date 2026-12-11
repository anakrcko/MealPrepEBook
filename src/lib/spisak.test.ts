import { describe, expect, it } from 'vitest';
import { formatStavke, grupisi, saberi, spisakIzPlana, tekstZaKopiranje } from './spisak';
import { prazanPlan, postaviRecept } from './plan';
import { recept } from './testPodaci';

const piletina = (id: string, q: number, u: 'g' | 'kg' = 'g') =>
  recept(id, [
    { n: 'Pileći file', q, u, k: 'meso' },
    { n: 'crni luk', q: 1, u: 'kom', k: 'povrce' },
    { n: 'so', q: null, u: 'po ukusu', k: 'zacini' },
  ]);

describe('sabiranje spiska', () => {
  it('3 recepta × 600 g piletine = 1,8 kg', () => {
    const st = saberi([piletina('a', 600), piletina('b', 600), piletina('c', 0.6, 'kg')].map((r) => ({ recept: r, faktor: 1 })));
    const p = st.find((s) => s.naziv === 'Pileći file')!;
    expect(formatStavke(p)).toBe('1,8 kg');
    expect(p.za).toEqual(['a', 'b', 'c']);
  });

  it('ispod 1 kg ostaje u gramima', () => {
    const st = saberi([{ recept: piletina('a', 300), faktor: 1 }, { recept: piletina('b', 150), faktor: 1 }]);
    expect(formatStavke(st.find((s) => s.naziv === 'Pileći file')!)).toBe('450 g');
  });

  it('l i ml se sabiraju', () => {
    const a = recept('a', [{ n: 'mleko', q: 0.5, u: 'l', k: 'mlecno' }]);
    const b = recept('b', [{ n: 'Mleko', q: 700, u: 'ml', k: 'mlecno' }]);
    const st = saberi([{ recept: a, faktor: 1 }, { recept: b, faktor: 1 }]);
    expect(st).toHaveLength(1);
    expect(formatStavke(st[0])).toBe('1,2 l');
  });

  it('komadi se zaokružuju naviše', () => {
    const st = saberi([{ recept: piletina('a', 100), faktor: 1.5 }, { recept: piletina('b', 100), faktor: 1 }]);
    expect(formatStavke(st.find((s) => s.naziv === 'crni luk')!)).toBe('3 kom');
  });

  it('„po ukusu“ je jedna stavka bez količine', () => {
    const st = saberi([{ recept: piletina('a', 100), faktor: 1 }, { recept: piletina('b', 100), faktor: 1 }]);
    const so = st.find((s) => s.naziv === 'so')!;
    expect(formatStavke(so)).toBe('');
    expect(so.za).toEqual(['a', 'b']);
  });

  it('pravi se iz plana sa porcijama po danu', () => {
    let plan = prazanPlan();
    plan = postaviRecept(plan, 'ned', 'rucak', 'a'); // 2 dana × 4 = 8 porcija → ×2
    plan = postaviRecept(plan, 'sub', 'rucak', 'b'); // 1 dan → ×1
    plan = postaviRecept(plan, 'uto', 'vecera', 'a'); // večera isključena → ne računa se
    const st = spisakIzPlana(plan, [piletina('a', 600), piletina('b', 600)], {
      porcijaPoObroku: 4,
      cinijaPoDanu: 2,
      planirajVeceru: false,
      planirajDorucak: false,
    });
    expect(formatStavke(st.find((s) => s.naziv === 'Pileći file')!)).toBe('1,8 kg');
  });

  it('grupiše po odeljcima i kopira samo nekupljeno i nesakriveno', () => {
    const st = saberi([{ recept: piletina('a', 600), faktor: 1 }]);
    const grupe = grupisi(st);
    expect(grupe.map((g) => g.naziv)).toEqual(['Meso', 'Povrće i voće', 'Začini']);
    const luk = st.find((s) => s.naziv === 'crni luk')!.kljuc;
    const so = st.find((s) => s.naziv === 'so')!.kljuc;
    const tekst = tekstZaKopiranje(grupe, [luk], [so]);
    expect(tekst).toContain('MESO\n- Pileći file – 600 g');
    expect(tekst).not.toContain('crni luk');
    expect(tekst).not.toContain('ZAČINI');
  });
});
