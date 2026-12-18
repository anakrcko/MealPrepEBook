import { kategorijeIzFajlova, oznakeIzFajlova } from './lib/kategorije';
import { OBAVEZNE_OZNAKE } from './lib/tipovi';

// Fajlovi iz foldera kategorije/ i oznake/ (uređuju se ručno ili preko Pages CMS-a).
const kategorije = import.meta.glob('/kategorije/*.json', { eager: true, import: 'default' }) as Record<string, unknown>;
const oznake = import.meta.glob('/oznake/*.json', { eager: true, import: 'default' }) as Record<string, unknown>;

export const KATEGORIJE = kategorijeIzFajlova(kategorije);
export const OZNAKE = oznakeIzFajlova(oznake, OBAVEZNE_OZNAKE);
