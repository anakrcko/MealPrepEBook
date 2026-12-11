import type { Recept } from './lib/tipovi';
import { receptiIzFajlova } from './lib/uvozIzvoz';

// Svi fajlovi iz foldera recepti/ (uređuju se ručno ili preko Pages CMS-a).
const fajlovi = import.meta.glob('/recepti/*.json', { eager: true, import: 'default' }) as Record<string, unknown>;

const rezultat = receptiIzFajlova(fajlovi);
if (rezultat.greske.length) console.warn('Neki recepti nisu učitani:\n' + rezultat.greske.join('\n'));

export const POCETNI_RECEPTI: Recept[] = rezultat.recepti;
export const GRESKE_POCETNIH: string[] = rezultat.greske;
