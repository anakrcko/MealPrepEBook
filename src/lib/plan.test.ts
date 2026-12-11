import { describe, expect, it } from 'vitest';
import { generisiPlanKuvanja } from './planKuvanja';
import { nasumicnoPopuni, postaviNosim, postaviRecept, prazanPlan, tekstSkuvaj, ukloniReceptIzPlana } from './plan';
import { recept } from './testPodaci';
import { OZNAKA_ZAMRZAVA, type Podesavanja } from './tipovi';

const pod: Podesavanja = { porcijaPoObroku: 4, cinijaPoDanu: 2, planirajVeceru: true, planirajDorucak: false };

const dugo = recept('dugo', [], {
  naziv: 'Gulaš',
  vreme: 100,
  dana: 4,
  fazaStart: 'Stavi gulaš da se krčka',
  fazaDok: 'skuvaj testeninu',
  pakZajedno: 'Testenina i gulaš',
  pakOdvojeno: 'Ništa',
  tags: [OZNAKA_ZAMRZAVA],
});
const kratko = recept('kratko', [], {
  naziv: 'Salata',
  vreme: 20,
  dana: 1,
  fazaStart: 'Stavi vodu',
  fazaDok: 'iseci povrće',
});

describe('nedeljni plan', () => {
  it('tekst „Skuvaj 8 porcija (recept ×2)“', () => {
    expect(tekstSkuvaj(dugo, 8)).toBe('Skuvaj 8 porcija (recept ×2)');
    expect(tekstSkuvaj(dugo, 4)).toBe('Skuvaj 4 porcije (recept ×1)');
  });

  it('nasumično popunjavanje ne ponavlja dok ima recepata', () => {
    const recepti = Array.from({ length: 10 }, (_, i) => recept(`r${i}`, []));
    const plan = nasumicnoPopuni(prazanPlan(), recepti, pod);
    const ids = Object.values(plan).flatMap((d) => [d.rucak.receptId, d.vecera.receptId]);
    expect(new Set(ids).size).toBe(8);
    expect(Object.values(plan).every((d) => d.dorucak.receptId === null)).toBe(true);
  });

  it('doručak bira samo doručke, a ručak i večera ne uzimaju doručke', () => {
    const dorucci = [0, 1].map((i) => recept(`d${i}`, [], { obroci: ['dorucak'] }));
    const ostali = Array.from({ length: 10 }, (_, i) => recept(`r${i}`, []));
    const sve = { ...pod, planirajDorucak: true };
    const plan = nasumicnoPopuni(prazanPlan(), [...dorucci, ...ostali], sve, () => 0.3);
    const dani = Object.values(plan);
    expect(dani.every((d) => d.dorucak.receptId?.startsWith('d'))).toBe(true);
    expect(dani.every((d) => d.rucak.receptId?.startsWith('r') && d.vecera.receptId?.startsWith('r'))).toBe(true);
    // 2 doručka na 4 dana: svaki se ponovi tek kad se iskoriste svi
    const ids = dani.map((d) => d.dorucak.receptId);
    expect(new Set(ids.slice(0, 2)).size).toBe(2);
  });

  it('bez doručaka u kuvarici doručak ostaje prazan', () => {
    const plan = nasumicnoPopuni(prazanPlan(), [recept('r', [])], { ...pod, planirajDorucak: true });
    expect(plan.ned.dorucak.receptId).toBeNull();
  });

  it('uklanja obrisan recept iz plana', () => {
    let plan = postaviRecept(prazanPlan(), 'ned', 'rucak', 'x');
    plan = ukloniReceptIzPlana(plan, 'x');
    expect(plan.ned.rucak.receptId).toBeNull();
  });
});

describe('plan kuvanja', () => {
  let plan = prazanPlan();
  plan = postaviRecept(plan, 'ned', 'rucak', 'kratko');
  plan = postaviRecept(plan, 'ned', 'vecera', 'dugo');
  plan = postaviNosim(plan, 'ned', 'vecera', true);
  const dani = generisiPlanKuvanja(plan, [dugo, kratko], pod);

  it('prikazuje samo dane koji imaju obroke', () => {
    expect(dani.map((d) => d.dan)).toEqual(['ned']);
  });

  it('redosled: priprema, najduže jelo prvo, dok se kuva, ×2, hlađenje', () => {
    const k = dani[0].koraci;
    expect(k[0]).toMatch(/^Priprema namirnica/);
    expect(k[1]).toContain('Gulaš');
    expect(k[1]).toContain('stavi gulaš da se krčka');
    expect(k[2]).toContain('Zatim Salata');
    expect(k.some((x) => x.startsWith('Dok se Gulaš kuva: skuvaj testeninu'))).toBe(true);
    expect(k.filter((x) => x.includes('×2'))).toEqual([expect.stringContaining('Gulaš (×2), Salata (×2)')]);
    expect(k[k.length - 1]).toMatch(/^Hlađenje.*1–2 h/);
  });

  it('činije: posao = dani × činija po danu, inače 1 posuda za sutra', () => {
    const c = dani[0].cinije;
    const gulas = c.find((x) => x.recept.id === 'dugo')!;
    expect(gulas.broj).toBe(4);
    expect(gulas.zajedno).toBe('Testenina i gulaš');
    const sal = c.find((x) => x.recept.id === 'kratko')!;
    expect(sal.broj).toBe(1);
    expect(sal.naslov).toContain('Ponedeljak');
    expect(dani[0].ukupnoCinija).toBe(5);
  });

  it('doručak: napomena da može veče pre', () => {
    const d = recept('ovsena', [], { naziv: 'Ovsena kaša', obroci: ['dorucak'] });
    const p = postaviRecept(prazanPlan(), 'uto', 'dorucak', 'ovsena');
    const dani2 = generisiPlanKuvanja(p, [d], { ...pod, planirajDorucak: true });
    expect(dani2[0].jela[0].obrokNaziv).toBe('Doručak');
    expect(dani2[0].koraci.some((k) => k.startsWith('Doručak (Ovsena kaša)') && k.includes('veče pre'))).toBe(true);
    // isključen doručak se ne računa
    expect(generisiPlanKuvanja(p, [d], pod)).toEqual([]);
  });

  it('frižider ili zamrzivač prema danima i oznaci', () => {
    const cu = dani[0].cuvanje;
    expect(cu.find((x) => x.recept.id === 'dugo')!.mesto).toBe('frizider');
    expect(cu.find((x) => x.recept.id === 'kratko')!.tekst).toContain('prvog dana');
    const kratkoZamrz = { ...kratko, tags: [OZNAKA_ZAMRZAVA] };
    const d2 = generisiPlanKuvanja(plan, [dugo, kratkoZamrz], pod);
    expect(d2[0].cuvanje.find((x) => x.recept.id === 'kratko')!.mesto).toBe('oba');
  });
});
