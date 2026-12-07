import { Link } from 'react-router-dom';
import { useKuvarica } from '../store/Kuvarica';
import { Ilustracija } from '../components/Ilustracija';
import { IkonaFrizider, IkonaSneg } from '../components/Ikone';
import { generisiPlanKuvanja } from '../lib/planKuvanja';
import { cinijaRec } from '../lib/mnozine';

export function PlanKuvanja() {
  const { stanje } = useKuvarica();
  const dani = generisiPlanKuvanja(stanje.plan, stanje.recepti, stanje.podesavanja);

  return (
    <>
      <div className="naslov-strane">
        <h1>Plan kuvanja</h1>
        <p className="podnaslov">Redosled rada, staklene činije i čuvanje za svaki dan kuvanja.</p>
      </div>

      {dani.length === 0 && (
        <div className="kartica prazno">
          <p>Još nema obroka u nedeljnom planu.</p>
          <Link to="/plan" className="dugme dugme-glavno">
            Otvori nedeljni plan
          </Link>
        </div>
      )}

      {dani.map((d) => (
        <section key={d.dan} className="kartica dan-kuvanja" aria-labelledby={`pk-${d.dan}`}>
          <header className="dan-glava">
            <h2 id={`pk-${d.dan}`}>{d.naziv}</h2>
            <p className="sitno">za {d.pokriva.join(' + ').toLowerCase()}</p>
          </header>

          <h3>Šta se kuva</h3>
          <ul className="jela">
            {d.jela.map((j) => (
              <li key={j.obrok}>
                <Ilustracija kategorija={j.recept.kategorija} velicina={40} />
                <div>
                  <p>
                    <span className="sitno">{j.obrokNaziv}: </span>
                    <Link to={`/recept/${encodeURIComponent(j.recept.id)}`}>
                      <strong>{j.recept.naziv}</strong>
                    </Link>
                  </p>
                  <p className="sitno">{j.skuvaj}</p>
                </div>
              </li>
            ))}
          </ul>

          <h3>Redosled rada</h3>
          <ol className="koraci">
            {d.koraci.map((k, i) => (
              <li key={i}>{k}</li>
            ))}
          </ol>

          <h3>Posude i staklene činije (ukupno {d.ukupnoCinija})</h3>
          <ul className="cinije">
            {d.cinije.map((c) => (
              <li key={c.recept.id + c.naslov} className="cinija">
                <p>
                  <strong>{c.naslov}</strong>
                </p>
                {(c.zajedno || c.odvojeno || c.podgrevanje) && (
                  <dl>
                    {c.zajedno && (
                      <>
                        <dt>Zajedno</dt>
                        <dd>{c.zajedno}</dd>
                      </>
                    )}
                    {c.odvojeno && (
                      <>
                        <dt>Odvojeno</dt>
                        <dd>{c.odvojeno}</dd>
                      </>
                    )}
                    {c.podgrevanje && (
                      <>
                        <dt>Podgrevanje</dt>
                        <dd>{c.podgrevanje}</dd>
                      </>
                    )}
                  </dl>
                )}
              </li>
            ))}
          </ul>
          {d.cinije.some((c) => c.broj > 1) && (
            <p className="sitno">
              Ukupno za posao: {d.cinije.filter((c) => c.broj > 1).reduce((s, c) => s + c.broj, 0)}{' '}
              {cinijaRec(d.cinije.filter((c) => c.broj > 1).reduce((s, c) => s + c.broj, 0))}.
            </p>
          )}

          <h3>Čuvanje</h3>
          <ul className="info-lista">
            {d.cuvanje.map((c) => (
              <li key={c.recept.id}>
                {c.mesto === 'frizider' ? <IkonaFrizider size={20} /> : <IkonaSneg size={20} />}
                <span>{c.tekst}</span>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}
