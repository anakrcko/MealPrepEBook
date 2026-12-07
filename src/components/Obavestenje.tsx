import { useCallback, useEffect, useRef, useState } from 'react';

/** Kratka poruka koju čitači ekrana najavljuju (aria-live). */
export function useObavestenje() {
  const [poruka, setPoruka] = useState<{ tekst: string; vrsta: 'ok' | 'greska' } | null>(null);
  const t = useRef<number>();
  const prikazi = useCallback((tekst: string, vrsta: 'ok' | 'greska' = 'ok') => {
    setPoruka({ tekst, vrsta });
    window.clearTimeout(t.current);
    if (vrsta === 'ok') t.current = window.setTimeout(() => setPoruka(null), 3500);
  }, []);
  useEffect(() => () => window.clearTimeout(t.current), []);
  const element = (
    <div className="obavestenje-mesto" aria-live="polite" role="status">
      {poruka && (
        <div className={`obavestenje obavestenje-${poruka.vrsta}`}>
          <span>{poruka.tekst}</span>
          <button type="button" className="dugme-link" onClick={() => setPoruka(null)}>
            Zatvori
          </button>
        </div>
      )}
    </div>
  );
  return { prikazi, element };
}
