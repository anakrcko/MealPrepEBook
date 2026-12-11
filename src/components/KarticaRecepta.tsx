import { Link } from 'react-router-dom';
import { NAZIVI_OBROKA, type Recept } from '../lib/tipovi';
import { obrociRecepta } from '../lib/plan';
import { BOJE_KATEGORIJA, Ilustracija } from './Ilustracija';
import { IkonaLjudi, IkonaSat, IkonaFrizider } from './Ikone';
import { danRec } from '../lib/mnozine';

/** „/slike/x.jpg“ iz CMS-a → relativna putanja, da radi i kad sajt nije u korenu domena. */
export function putanjaSlike(s: string): string {
  return /^https?:\/\//.test(s) ? s : s.replace(/^\/+/, '');
}

export function KarticaRecepta({ recept, dodatak }: { recept: Recept; dodatak?: React.ReactNode }) {
  const b = BOJE_KATEGORIJA[recept.kategorija] ?? BOJE_KATEGORIJA.Ostalo;
  return (
    <article className="kartica kartica-recepta">
      <Link to={`/recept/${encodeURIComponent(recept.id)}`} className="kartica-link">
        {recept.slika ? (
          <div className="kartica-foto">
            <img src={putanjaSlike(recept.slika)} alt="" loading="lazy" />
            <span className="kategorija-oznaka foto-oznaka" style={{ color: b.boja, background: b.pozadina }}>
              {recept.kategorija}
            </span>
          </div>
        ) : (
          <div className="kartica-slika" style={{ background: b.pozadina }}>
            <Ilustracija kategorija={recept.kategorija} />
            <span className="kategorija-oznaka" style={{ color: b.boja }}>
              {recept.kategorija}
            </span>
          </div>
        )}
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
          <p className="obroci-tekst">{obrociRecepta(recept).map((o) => NAZIVI_OBROKA[o]).join(' · ')}</p>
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
