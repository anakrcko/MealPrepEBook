import { Link } from 'react-router-dom';
import type { Recept } from '../lib/tipovi';
import { BOJE_KATEGORIJA, Ilustracija } from './Ilustracija';
import { IkonaLjudi, IkonaSat, IkonaFrizider } from './Ikone';
import { danRec } from '../lib/mnozine';

export function KarticaRecepta({ recept, dodatak }: { recept: Recept; dodatak?: React.ReactNode }) {
  const b = BOJE_KATEGORIJA[recept.kategorija] ?? BOJE_KATEGORIJA.Ostalo;
  return (
    <article className="kartica kartica-recepta">
      <Link to={`/recept/${encodeURIComponent(recept.id)}`} className="kartica-link">
        <div className="kartica-slika" style={{ background: b.pozadina }}>
          <Ilustracija kategorija={recept.kategorija} />
          <span className="kategorija-oznaka" style={{ color: b.boja }}>
            {recept.kategorija}
          </span>
        </div>
        <div className="kartica-telo">
          <h3>{recept.naziv}</h3>
          <ul className="meta" aria-label="Osnovni podaci">
            <li>
              <IkonaSat size={16} /> {recept.vreme} min
            </li>
            <li>
              <IkonaLjudi size={16} /> {recept.porcije} porc.
            </li>
            <li>
              <IkonaFrizider size={16} /> {recept.dana} {danRec(recept.dana)}
            </li>
          </ul>
          {recept.tags.length > 0 && (
            <ul className="oznake-mini" aria-label="Oznake">
              {recept.tags.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          )}
        </div>
      </Link>
      {dodatak && <div className="kartica-dodatak">{dodatak}</div>}
    </article>
  );
}
