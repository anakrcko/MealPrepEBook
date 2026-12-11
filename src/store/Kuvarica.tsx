import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { DanKuvanja, Obrok, Plan, Podesavanja, Recept, Stanje, StanjeSpiska } from '../lib/tipovi';
import { pocetnoStanje, sacuvaj, ucitaj } from '../lib/storage';
import { ukloniReceptIzPlana, postaviRecept, postaviNosim } from '../lib/plan';
import { procitajIzvoz, spoji } from '../lib/uvozIzvoz';
import { otisciZa } from '../lib/sinhronizacija';
import { POCETNI_RECEPTI } from '../pocetniRecepti';

export const SEED: Recept[] = POCETNI_RECEPTI;

type Kontekst = {
  stanje: Stanje;
  sacuvajRecept: (r: Recept) => void;
  obrisiRecept: (id: string) => void;
  postaviNapomenu: (id: string, napomena: string) => void;
  uveziRecepte: (tekst: string) => { dodato: number; azurirano: number };
  vratiPocetne: () => void;
  postaviPlan: (fn: (p: Plan) => Plan) => void;
  postaviUPlan: (dan: DanKuvanja, obrok: Obrok, receptId: string | null) => void;
  postaviNosimUPlanu: (dan: DanKuvanja, obrok: Obrok, nosim: boolean) => void;
  postaviPodesavanja: (p: Partial<Podesavanja>) => void;
  postaviFrizider: (lista: string[]) => void;
  postaviSpisak: (fn: (s: StanjeSpiska) => StanjeSpiska) => void;
};

const Ctx = createContext<Kontekst | null>(null);

export function KuvaricaProvider({ children }: { children: ReactNode }) {
  const [stanje, setStanje] = useState<Stanje>(() => ucitaj(SEED));

  useEffect(() => {
    sacuvaj(stanje);
  }, [stanje]);

  // Sinhronizacija između otvorenih tabova.
  useEffect(() => {
    const h = (e: StorageEvent) => {
      if (e.key && e.newValue) setStanje(ucitaj(SEED));
    };
    window.addEventListener('storage', h);
    return () => window.removeEventListener('storage', h);
  }, []);

  const sacuvajRecept = useCallback((r: Recept) => {
    setStanje((s) => {
      const postoji = s.recepti.some((x) => x.id === r.id);
      return { ...s, recepti: postoji ? s.recepti.map((x) => (x.id === r.id ? r : x)) : [...s.recepti, r] };
    });
  }, []);

  const obrisiRecept = useCallback((id: string) => {
    setStanje((s) => ({ ...s, recepti: s.recepti.filter((r) => r.id !== id), plan: ukloniReceptIzPlana(s.plan, id) }));
  }, []);

  const postaviNapomenu = useCallback((id: string, napomena: string) => {
    setStanje((s) => ({ ...s, recepti: s.recepti.map((r) => (r.id === id ? { ...r, napomena } : r)) }));
  }, []);

  const uveziRecepte = useCallback(
    (tekst: string) => {
      const novi = procitajIzvoz(tekst); // baca grešku sa porukom
      const rez = spoji(stanje.recepti, novi);
      setStanje((s) => ({ ...s, recepti: spoji(s.recepti, novi).recepti }));
      return { dodato: rez.dodato, azurirano: rez.azurirano };
    },
    [stanje.recepti],
  );

  const vratiPocetne = useCallback(() => {
    setStanje((s) => {
      const ids = new Set(SEED.map((r) => r.id));
      let plan = s.plan;
      for (const r of s.recepti) if (!ids.has(r.id)) plan = ukloniReceptIzPlana(plan, r.id);
      return { ...s, recepti: pocetnoStanje(SEED).recepti, plan, seed: { otisci: otisciZa(SEED) } };
    });
  }, []);

  const postaviPlan = useCallback((fn: (p: Plan) => Plan) => setStanje((s) => ({ ...s, plan: fn(s.plan) })), []);
  const postaviUPlan = useCallback(
    (dan: DanKuvanja, obrok: Obrok, id: string | null) => setStanje((s) => ({ ...s, plan: postaviRecept(s.plan, dan, obrok, id) })),
    [],
  );
  const postaviNosimUPlanu = useCallback(
    (dan: DanKuvanja, obrok: Obrok, nosim: boolean) => setStanje((s) => ({ ...s, plan: postaviNosim(s.plan, dan, obrok, nosim) })),
    [],
  );
  const postaviPodesavanja = useCallback(
    (p: Partial<Podesavanja>) => setStanje((s) => ({ ...s, podesavanja: { ...s.podesavanja, ...p } })),
    [],
  );
  const postaviFrizider = useCallback((frizider: string[]) => setStanje((s) => ({ ...s, frizider })), []);
  const postaviSpisak = useCallback(
    (fn: (sp: StanjeSpiska) => StanjeSpiska) => setStanje((s) => ({ ...s, spisak: fn(s.spisak) })),
    [],
  );

  const v = useMemo<Kontekst>(
    () => ({
      stanje,
      sacuvajRecept,
      obrisiRecept,
      postaviNapomenu,
      uveziRecepte,
      vratiPocetne,
      postaviPlan,
      postaviUPlan,
      postaviNosimUPlanu,
      postaviPodesavanja,
      postaviFrizider,
      postaviSpisak,
    }),
    [stanje, sacuvajRecept, obrisiRecept, postaviNapomenu, uveziRecepte, vratiPocetne, postaviPlan, postaviUPlan, postaviNosimUPlanu, postaviPodesavanja, postaviFrizider, postaviSpisak],
  );

  return <Ctx.Provider value={v}>{children}</Ctx.Provider>;
}

export function useKuvarica(): Kontekst {
  const c = useContext(Ctx);
  if (!c) throw new Error('useKuvarica mora biti unutar KuvaricaProvider');
  return c;
}
