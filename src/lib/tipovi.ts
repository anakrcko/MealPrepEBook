export const JEDINICE = [
  'g', 'kg', 'ml', 'l', 'kom', 'kašika', 'kašičica', 'čen', 'veza', 'prstohvat', 'po ukusu',
] as const;
export type Jedinica = (typeof JEDINICE)[number];

export const ODELJCI = ['meso', 'povrce', 'mlecno', 'testenine', 'konzerve', 'zacini', 'ostalo'] as const;
export type Odeljak = (typeof ODELJCI)[number];

export const NAZIVI_ODELJAKA: Record<Odeljak, string> = {
  meso: 'Meso',
  povrce: 'Povrće i voće',
  mlecno: 'Mlečno',
  testenine: 'Testenine i žitarice',
  konzerve: 'Konzerve i sosovi',
  zacini: 'Začini',
  ostalo: 'Ostalo',
};

/** Naziv kategorije; spisak kategorija je u folderu kategorije/ (vidi src/lib/kategorije.ts). */
export type Kategorija = string;

export const OZNAKA_STAKLO = 'Za poneti u staklenoj činiji';
export const OZNAKA_CUVA = 'Čuva se 3+ dana';
export const OZNAKA_ZAMRZAVA = 'Može da se zamrzne';

/** Oznake od kojih zavisi logika aplikacije: uvek postoje, čak i ako se obrišu iz oznake/. */
export const OBAVEZNE_OZNAKE = [OZNAKA_STAKLO, OZNAKA_CUVA, OZNAKA_ZAMRZAVA] as const;

export type Sastojak = { n: string; q: number | null; u: Jedinica; k: Odeljak };

export type Recept = {
  id: string;
  naziv: string;
  kategorija: Kategorija;
  tags: string[];
  porcije: number;
  vreme: number;
  dana: number;
  sastojci: Sastojak[];
  koraci: string[];
  pakZajedno: string;
  pakOdvojeno: string;
  podgrevanje: string;
  fazaStart: string;
  fazaDok: string;
  napomena: string;
  /** Za koje obroke je recept. Ako nije zadato: ručak i večera. */
  obroci?: Obrok[];
  /** Putanja do fotografije, npr. „/slike/musaka.jpg“ (iz Pages CMS-a). */
  slika?: string;
};

export type DanKuvanja = 'ned' | 'uto' | 'cet' | 'sub';
export const SVI_OBROCI = ['dorucak', 'rucak', 'vecera'] as const;
export type Obrok = (typeof SVI_OBROCI)[number];
export const NAZIVI_OBROKA: Record<Obrok, string> = { dorucak: 'Doručak', rucak: 'Ručak', vecera: 'Večera' };

export type Slot = { receptId: string | null; nosim: boolean };
export type PlanDana = { dorucak: Slot; rucak: Slot; vecera: Slot };
export type Plan = Record<DanKuvanja, PlanDana>;

export type Podesavanja = {
  porcijaPoObroku: number;
  cinijaPoDanu: number;
  planirajVeceru: boolean;
  planirajDorucak: boolean;
};

export type RucnaStavka = { id: string; tekst: string; k: Odeljak };

export type StanjeSpiska = {
  kupljeno: string[];
  sakriveno: string[];
  rucne: RucnaStavka[];
};

export type Stanje = {
  verzija: number;
  recepti: Recept[];
  plan: Plan;
  podesavanja: Podesavanja;
  frizider: string[];
  spisak: StanjeSpiska;
  /** Otisci početnih recepata pri poslednjem usklađivanju (id → otisak). */
  seed: { otisci: Record<string, string> };
};
