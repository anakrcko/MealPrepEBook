import type { DanKuvanja, Plan, Podesavanja, Recept } from './tipovi';
import { OZNAKA_ZAMRZAVA } from './tipovi';
import { DANI, OBROCI, stavkePlana, tekstSkuvaj, type StavkaPlana } from './plan';
import { formatFaktor } from './kolicine';
import { cinijaRec, danRec } from './mnozine';

export type Cinije = {
  recept: Recept;
  broj: number;
  naslov: string;
  zajedno: string;
  odvojeno: string;
  podgrevanje: string;
};

export type Cuvanje = { recept: Recept; mesto: 'frizider' | 'zamrzivac' | 'oba'; tekst: string };

export type JeloDana = StavkaPlana & { obrokNaziv: string; skuvaj: string };

export type DanPlanaKuvanja = {
  dan: DanKuvanja;
  naziv: string;
  pokriva: string[];
  jela: JeloDana[];
  koraci: string[];
  cinije: Cinije[];
  cuvanje: Cuvanje[];
  ukupnoCinija: number;
};

function malo(s: string): string {
  return s ? s.charAt(0).toLowerCase() + s.slice(1) : s;
}

function bezTacke(s: string): string {
  return s.trim().replace(/[.\s]+$/, '');
}

export function generisiPlanKuvanja(plan: Plan, recepti: Recept[], pod: Podesavanja): DanPlanaKuvanja[] {
  const sve = stavkePlana(plan, recepti, pod);
  const out: DanPlanaKuvanja[] = [];

  for (const d of DANI) {
    const jela: JeloDana[] = sve
      .filter((s) => s.dan === d.id)
      .map((s) => ({
        ...s,
        obrokNaziv: OBROCI.find((o) => o.id === s.obrok)!.naziv,
        skuvaj: tekstSkuvaj(s.recept, s.porcije),
      }));
    if (jela.length === 0) continue;

    const brojDana = d.pokriva.length;
    const poVremenu = [...jela].sort((a, b) => b.recept.vreme - a.recept.vreme);
    const koraci: string[] = [];

    // 1. priprema
    koraci.push(
      `Priprema namirnica: izvadi i odmeri sve sastojke za ${poVremenu
        .map((j) => j.recept.naziv)
        .join(' i ')}. Operi i iseci povrće, meso očisti i iseci pre nego što upališ šporet.`,
    );

    // 2. najduže jelo prvo, pa ostala
    poVremenu.forEach((j, i) => {
      const uvod = i === 0 ? `Prvo kreni sa onim što najduže traje – ${j.recept.naziv} (oko ${j.recept.vreme} min)` : `Zatim ${j.recept.naziv} (oko ${j.recept.vreme} min)`;
      koraci.push(j.recept.fazaStart ? `${uvod}: ${malo(bezTacke(j.recept.fazaStart))}.` : `${uvod}.`);
    });

    // 3. dok se kuva
    for (const j of poVremenu) {
      if (j.recept.fazaDok) koraci.push(`Dok se ${j.recept.naziv} kuva: ${malo(bezTacke(j.recept.fazaDok))}.`);
    }

    // Doručak ne mora istog dana
    const dorucci = poVremenu.filter((j) => j.obrok === 'dorucak');
    if (dorucci.length) {
      koraci.push(
        `Doručak (${dorucci.map((j) => j.recept.naziv).join(', ')}) ne mora danas: možeš da ga spremiš i veče pre, pa ga ujutru samo izvadiš iz frižidera.`,
      );
    }

    // 4. dupla količina
    const veci = poVremenu.filter((j) => j.faktor > 1);
    if (veci.length) {
      const spisak = veci.map((j) => `${j.recept.naziv} (${formatFaktor(j.faktor)})`).join(', ');
      koraci.push(
        `Veća količina – ${spisak}: uzmi veću šerpu ili dva pleha, ne pretrpavaj tiganj (meso prži u turama), računaj 10–15 min duže i začine dodaj postepeno, uz probanje.`,
      );
    }

    // 5. hlađenje i pakovanje
    koraci.push(
      'Hlađenje: ostavi jela da se ohlade najviše 1–2 h na sobnoj temperaturi (brže će se ohladiti u plićim posudama), pa ih spakuj i odmah stavi u frižider ili zamrzivač.',
    );

    const cinije: Cinije[] = jela.map((j) => {
      if (j.nosim) {
        const broj = brojDana * pod.cinijaPoDanu;
        return {
          recept: j.recept,
          broj,
          naslov: `${broj} ${cinijaRec(broj)} za posao (${d.pokriva.join(' i ')}) – ${j.recept.naziv}`,
          zajedno: j.recept.pakZajedno,
          odvojeno: j.recept.pakOdvojeno,
          podgrevanje: j.recept.podgrevanje,
        };
      }
      const naslov =
        brojDana > 1
          ? `1 veća posuda za sutra (${d.pokriva[1]}) – ${j.recept.naziv}`
          : `Jede se isti dan; ostatak u 1 posudu – ${j.recept.naziv}`;
      return {
        recept: j.recept,
        broj: 1,
        naslov,
        zajedno: '',
        odvojeno: '',
        podgrevanje: j.recept.podgrevanje,
      };
    });

    const cuvanje: Cuvanje[] = jela.map((j) => {
      const zamrzava = j.recept.tags.includes(OZNAKA_ZAMRZAVA);
      const dana = j.recept.dana;
      if (dana < brojDana) {
        return zamrzava
          ? {
              recept: j.recept,
              mesto: 'oba',
              tekst: `${j.recept.naziv}: u frižideru stoji samo ${dana} ${danRec(dana)}, pa porcije za ${d.pokriva[brojDana - 1]} stavi u zamrzivač i odmrzni ih u frižideru veče pre.`,
            }
          : {
              recept: j.recept,
              mesto: 'frizider',
              tekst: `${j.recept.naziv}: frižider, ali stoji samo ${dana} ${danRec(dana)}, pa ga pojedi prvog dana.`,
            };
      }
      return {
        recept: j.recept,
        mesto: 'frizider',
        tekst: `${j.recept.naziv}: frižider, do ${dana} ${danRec(dana)}.${zamrzava ? ' Ako ti se planovi promene, može i u zamrzivač.' : ' Ne zamrzavati.'}`,
      };
    });

    out.push({
      dan: d.id,
      naziv: d.naziv,
      pokriva: d.pokriva,
      jela,
      koraci,
      cinije,
      cuvanje,
      ukupnoCinija: cinije.reduce((s, c) => s + c.broj, 0),
    });
  }
  return out;
}
