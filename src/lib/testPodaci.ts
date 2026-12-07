import type { Recept, Sastojak } from './tipovi';

export function recept(id: string, sastojci: Sastojak[], izmene: Partial<Recept> = {}): Recept {
  return {
    id,
    naziv: id,
    kategorija: 'Ostalo',
    tags: [],
    porcije: 4,
    vreme: 30,
    dana: 3,
    sastojci,
    koraci: ['Skuvaj.'],
    pakZajedno: '',
    pakOdvojeno: '',
    podgrevanje: '',
    fazaStart: '',
    fazaDok: '',
    napomena: '',
    ...izmene,
  };
}
