import { useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useKuvarica } from '../store/Kuvarica';
import { IkonaX } from '../components/Ikone';
import { Ilustracija } from '../components/Ilustracija';
import { najcesce, rangiraj, sveNamirnice } from '../lib/frizider';
import { normalizuj, sadrzi } from '../lib/tekst';
import { sastojakRec } from '../lib/mnozine';

export function Frizider() {
  const { stanje, postaviFrizider } = useKuvarica();
  const [unos, setUnos] = useState('');
  const izabrane = stanje.frizider;

  const predlozi = useMemo(() => sveNamirnice(stanje.recepti), [stanje.recepti]);
  const brzi = useMemo(() => najcesce(stanje.recepti), [stanje.recepti]);
  const imaU = (n: string) => izabrane.some((x) => normalizuj(x) === normalizuj(n));

  const dodaj = (n: string) => {
    const t = n.trim().toLowerCase();
    if (!t || imaU(t)) return;
    postaviFrizider([...izabrane, t]);
  };
  const ukloni = (n: string) => postaviFrizider(izabrane.filter((x) => x !== n));

  const posalji = (e: FormEvent) => {
    e.preventDefault();
    dodaj(unos);
    setUnos('');
  };

  const filtrirani = unos.trim() ? predlozi.filter((p) => sadrzi(p, unos) && !imaU(p)).slice(0, 6) : [];
  const rezultati = izabrane.length ? rangiraj(stanje.recepti, izabrane) : [];

  return (
    <>
      <div className="naslov-strane">
        <h1>Šta imam u frižideru</h1>
        <p className="podnaslov">Izaberi namirnice, a kuvarica će predložiti šta možeš da skuvaš. So, biber, ulje i voda se podrazumevaju.</p>
      </div>

      <section className="kartica">
        <form onSubmit={posalji} className="red-dodaj">
          <label className="polje">
            <span>Dodaj namirnicu</span>
            <input value={unos} onChange={(e) => setUnos(e.target.value)} placeholder="npr. piletina, pavlaka…" autoComplete="off" />
          </label>
          <button type="submit" className="dugme dugme-glavno">
            Dodaj
          </button>
        </form>
        {filtrirani.length > 0 && (
          <ul className="predlozi" aria-label="Predlozi">
            {filtrirani.map((p) => (
              <li key={p}>
                <button
                  type="button"
                  className="cip"
                  onClick={() => {
                    dodaj(p);
                    setUnos('');
                  }}
                >
                  + {p}
                </button>
              </li>
            ))}
          </ul>
        )}

        <h2 className="h3">Brzi izbor</h2>
        <div className="cipovi">
          {brzi.map((n) => (
            <button key={n} type="button" className="cip" aria-pressed={imaU(n)} onClick={() => (imaU(n) ? ukloni(izabrane.find((x) => normalizuj(x) === normalizuj(n))!) : dodaj(n))}>
              {n}
            </button>
          ))}
        </div>

        <h2 className="h3">Imam ({izabrane.length})</h2>
        {izabrane.length === 0 ? (
          <p className="sitno">Još ništa nije izabrano.</p>
        ) : (
          <>
            <ul className="cipovi">
              {izabrane.map((n) => (
                <li key={n}>
                  <span className="cip cip-izabran">
                    {n}
                    <button type="button" className="cip-x" aria-label={`Ukloni ${n}`} onClick={() => ukloni(n)}>
                      <IkonaX size={16} />
                    </button>
                  </span>
                </li>
              ))}
            </ul>
            <button type="button" className="dugme-link" onClick={() => postaviFrizider([])}>
              Isprazni sve
            </button>
          </>
        )}
      </section>

      {rezultati.length > 0 && (
        <section aria-labelledby="h-predlog">
          <h2 id="h-predlog">Šta mogu da skuvam</h2>
          <ul className="lista-poklapanja">
            {rezultati.map((p) => (
              <li key={p.recept.id} className="kartica poklapanje">
                <Ilustracija kategorija={p.recept.kategorija} velicina={48} />
                <div className="poklapanje-telo">
                  <h3>
                    <Link to={`/recept/${encodeURIComponent(p.recept.id)}`}>{p.recept.naziv}</Link>
                  </h3>
                  <p>
                    Imaš {p.imam} od {p.ukupno} {sastojakRec(p.ukupno)}
                    {p.fali.length > 0 ? (
                      <>
                        {' '}– fali ti: <span className="fali">{p.fali.join(', ')}</span>
                      </>
                    ) : (
                      <strong className="sve-imas"> – imaš sve!</strong>
                    )}
                  </p>
                  <div
                    className="progres"
                    role="progressbar"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={p.procenat}
                    aria-label={`${p.recept.naziv}: ${p.procenat}% sastojaka`}
                  >
                    <div className="progres-traka" style={{ width: `${p.procenat}%` }} />
                  </div>
                </div>
                <span className="procenat">{p.procenat}%</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
