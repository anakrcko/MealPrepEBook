import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useKuvarica } from '../store/Kuvarica';
import { KarticaRecepta } from '../components/KarticaRecepta';
import { OZNAKE } from '../lib/tipovi';
import { sadrzi } from '../lib/tekst';

export function Recepti() {
  const { stanje } = useKuvarica();
  const [upit, setUpit] = useState('');
  const [izabrane, setIzabrane] = useState<string[]>([]);

  const sveOznake = useMemo(() => {
    const s = new Set<string>(OZNAKE);
    stanje.recepti.forEach((r) => r.tags.forEach((t) => s.add(t)));
    return [...s];
  }, [stanje.recepti]);

  const lista = stanje.recepti
    .filter((r) => sadrzi(r.naziv, upit))
    .filter((r) => izabrane.every((t) => r.tags.includes(t)))
    .sort((a, b) => a.naziv.localeCompare(b.naziv, 'sr'));

  const prebaci = (t: string) => setIzabrane((x) => (x.includes(t) ? x.filter((y) => y !== t) : [...x, t]));

  return (
    <>
      <div className="naslov-strane">
        <h1>Recepti</h1>
        <p className="podnaslov">{stanje.recepti.length} recepata u kuvarici</p>
      </div>

      <div className="kartica filteri">
        <label className="polje">
          <span>Pretraga po nazivu</span>
          <input type="search" value={upit} onChange={(e) => setUpit(e.target.value)} placeholder="npr. spagete, cufte…" />
        </label>
        <fieldset className="cipovi-grupa">
          <legend>Oznake (prikazuje recepte koji imaju sve izabrane)</legend>
          <div className="cipovi">
            {sveOznake.map((t) => (
              <button key={t} type="button" className="cip" aria-pressed={izabrane.includes(t)} onClick={() => prebaci(t)}>
                {t}
              </button>
            ))}
          </div>
          {izabrane.length > 0 && (
            <button type="button" className="dugme-link" onClick={() => setIzabrane([])}>
              Poništi filtere
            </button>
          )}
        </fieldset>
      </div>

      <p className="rezultat" aria-live="polite">
        {lista.length === stanje.recepti.length ? 'Prikazani su svi recepti.' : `Pronađeno: ${lista.length}`}
      </p>

      {lista.length > 0 ? (
        <div className="grid">
          {lista.map((r) => (
            <KarticaRecepta key={r.id} recept={r} />
          ))}
        </div>
      ) : (
        <div className="kartica prazno">
          <p>Nema recepata koji odgovaraju pretrazi.</p>
          <Link to="/dodaj" className="dugme dugme-glavno">
            Dodaj recept
          </Link>
        </div>
      )}
    </>
  );
}
