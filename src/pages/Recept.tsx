import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useKuvarica } from '../store/Kuvarica';
import { BOJE_KATEGORIJA, Ilustracija } from '../components/Ilustracija';
import { IkonaFrizider, IkonaLjudi, IkonaMinus, IkonaPlus, IkonaSat, IkonaSneg } from '../components/Ikone';
import { Modal, Potvrda } from '../components/Modal';
import { putanjaSlike } from '../components/KarticaRecepta';
import { useObavestenje } from '../components/Obavestenje';
import { formatirajKolicinu, skaliraj } from '../lib/kolicine';
import { danRec, porcijaRec } from '../lib/mnozine';
import { DANI, OBROCI, obrociRecepta } from '../lib/plan';
import { NAZIVI_OBROKA, OZNAKA_STAKLO, OZNAKA_ZAMRZAVA, type DanKuvanja, type Obrok } from '../lib/tipovi';

export function ReceptStrana() {
  const { id } = useParams();
  const nav = useNavigate();
  const { stanje, obrisiRecept, postaviNapomenu, postaviUPlan, postaviPodesavanja } = useKuvarica();
  const recept = stanje.recepti.find((r) => r.id === id);
  const [porcije, setPorcije] = useState(recept?.porcije ?? 4);
  const [brisanje, setBrisanje] = useState(false);
  const [uPlan, setUPlan] = useState(false);
  const [dan, setDan] = useState<DanKuvanja>('ned');
  const [obrok, setObrok] = useState<Obrok>(recept ? obrociRecepta(recept)[0] : 'rucak');
  const [napomena, setNapomena] = useState(recept?.napomena ?? '');
  const [sacuvano, setSacuvano] = useState(true);
  const { prikazi, element } = useObavestenje();

  useEffect(() => {
    setPorcije(recept?.porcije ?? 4);
    setNapomena(recept?.napomena ?? '');
    if (recept) setObrok(obrociRecepta(recept)[0]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  // Napomena se sama čuva (sa kratkim zakašnjenjem).
  useEffect(() => {
    if (!recept) return;
    if (napomena === recept.napomena) {
      setSacuvano(true);
      return;
    }
    setSacuvano(false);
    const t = window.setTimeout(() => {
      postaviNapomenu(recept.id, napomena);
      setSacuvano(true);
    }, 500);
    return () => window.clearTimeout(t);
  }, [napomena, recept, postaviNapomenu]);

  if (!recept) {
    return (
      <div className="kartica prazno">
        <h1>Recept nije pronađen</h1>
        <p>Možda je obrisan.</p>
        <Link to="/" className="dugme dugme-glavno">
          Nazad na recepte
        </Link>
      </div>
    );
  }

  const faktor = porcije / recept.porcije;
  const b = BOJE_KATEGORIJA[recept.kategorija] ?? BOJE_KATEGORIJA.Ostalo;
  const zamrzava = recept.tags.includes(OZNAKA_ZAMRZAVA);

  const dodajUPlan = () => {
    if (obrok === 'vecera' && !stanje.podesavanja.planirajVeceru) postaviPodesavanja({ planirajVeceru: true });
    if (obrok === 'dorucak' && !stanje.podesavanja.planirajDorucak) postaviPodesavanja({ planirajDorucak: true });
    postaviUPlan(dan, obrok, recept.id);
    setUPlan(false);
    const d = DANI.find((x) => x.id === dan)!;
    prikazi(`Dodato u plan: ${d.naziv}, ${OBROCI.find((o) => o.id === obrok)!.naziv.toLowerCase()}.`);
  };

  return (
    <article className="recept">
      <Link to="/" className="nazad">
        ← Svi recepti
      </Link>

      {recept.slika && (
        <img className="recept-foto" src={putanjaSlike(recept.slika)} alt={`Fotografija: ${recept.naziv}`} />
      )}
      <header className="recept-glava kartica" style={{ background: b.pozadina }}>
        {!recept.slika && <Ilustracija kategorija={recept.kategorija} velicina={96} />}
        <div>
          <p className="kategorija-oznaka" style={{ color: b.boja }}>
            {recept.kategorija}
          </p>
          <h1>{recept.naziv}</h1>
          <ul className="meta meta-velika">
            <li>
              <IkonaSat size={18} /> {recept.vreme} min
            </li>
            <li>
              <IkonaLjudi size={18} /> {recept.porcije} {porcijaRec(recept.porcije)}
            </li>
            <li>
              <IkonaFrizider size={18} /> {recept.dana} {danRec(recept.dana)} u frižideru
            </li>
          </ul>
          <p className="obroci-tekst">Za: {obrociRecepta(recept).map((o) => NAZIVI_OBROKA[o].toLowerCase()).join(', ')}</p>
          {recept.tags.length > 0 && (
            <ul className="oznake-mini" aria-label="Oznake">
              {recept.tags.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          )}
        </div>
      </header>

      <div className="akcije">
        <button type="button" className="dugme dugme-glavno" onClick={() => setUPlan(true)}>
          Dodaj u nedeljni plan
        </button>
        <Link to={`/izmeni/${encodeURIComponent(recept.id)}`} className="dugme">
          Izmeni
        </Link>
        <button type="button" className="dugme dugme-opasno-obris" onClick={() => setBrisanje(true)}>
          Obriši
        </button>
      </div>

      <div className="recept-kolone">
        <section className="kartica" aria-labelledby="h-sastojci">
          <h2 id="h-sastojci">Sastojci</h2>
          <div className="brojac" role="group" aria-label="Broj porcija">
            <button type="button" className="dugme-ikona" aria-label="Manje porcija" onClick={() => setPorcije((p) => Math.max(1, p - 1))} disabled={porcije <= 1}>
              <IkonaMinus />
            </button>
            <output aria-live="polite">
              <strong>{porcije}</strong> {porcijaRec(porcije)}
            </output>
            <button type="button" className="dugme-ikona" aria-label="Više porcija" onClick={() => setPorcije((p) => Math.min(40, p + 1))}>
              <IkonaPlus />
            </button>
          </div>
          {faktor !== 1 && (
            <p className="sitno">
              Količine su preračunate sa {recept.porcije} na {porcije} {porcijaRec(porcije)}.{' '}
              <button type="button" className="dugme-link" onClick={() => setPorcije(recept.porcije)}>
                Vrati
              </button>
            </p>
          )}
          <ul className="sastojci">
            {recept.sastojci.map((s, i) => {
              const q = skaliraj(s.q, faktor, s.u);
              const kol = formatirajKolicinu(q, s.u);
              return (
                <li key={i}>
                  <span className="kolicina">{kol}</span>
                  <span>{s.n}</span>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="kartica" aria-labelledby="h-koraci">
          <h2 id="h-koraci">Priprema</h2>
          <ol className="koraci">
            {recept.koraci.map((k, i) => (
              <li key={i}>{k}</li>
            ))}
          </ol>
        </section>
      </div>

      <section className="kartica" aria-labelledby="h-cuvanje">
        <h2 id="h-cuvanje">Čuvanje i pakovanje</h2>
        <ul className="info-lista">
          <li>
            <IkonaFrizider size={20} />
            <span>
              U frižideru stoji <strong>{recept.dana} {danRec(recept.dana)}</strong>.
            </span>
          </li>
          <li>
            <IkonaSneg size={20} />
            <span>{zamrzava ? 'Sme u zamrzivač.' : 'Ne preporučuje se zamrzavanje.'}</span>
          </li>
        </ul>
        {(recept.pakZajedno || recept.pakOdvojeno || recept.podgrevanje) && (
          <div className="pakovanje">
            {recept.tags.includes(OZNAKA_STAKLO) && <p className="sitno">Ovaj recept je pogodan za nošenje u staklenoj činiji.</p>}
            <dl>
              {recept.pakZajedno && (
                <>
                  <dt>Zajedno u činiji</dt>
                  <dd>{recept.pakZajedno}</dd>
                </>
              )}
              {recept.pakOdvojeno && (
                <>
                  <dt>Odvojeno</dt>
                  <dd>{recept.pakOdvojeno}</dd>
                </>
              )}
              {recept.podgrevanje && (
                <>
                  <dt>Podgrevanje</dt>
                  <dd>{recept.podgrevanje}</dd>
                </>
              )}
            </dl>
          </div>
        )}
      </section>

      <section className="kartica" aria-labelledby="h-napomena">
        <h2 id="h-napomena">Moja napomena</h2>
        <label className="polje">
          <span>Napomena se sama čuva</span>
          <textarea rows={3} value={napomena} onChange={(e) => setNapomena(e.target.value)} placeholder="npr. sledeći put manje soli, deca vole sa kačkavaljem…" />
        </label>
        <p className="sitno" aria-live="polite">
          {sacuvano ? 'Sačuvano.' : 'Čuvam…'}
        </p>
      </section>

      <Potvrda
        otvoren={brisanje}
        naslov="Obriši recept?"
        poruka={`„${recept.naziv}“ će biti obrisan iz kuvarice i iz nedeljnog plana.`}
        potvrdi="Obriši"
        opasno
        onOtkazi={() => setBrisanje(false)}
        onPotvrdi={() => {
          obrisiRecept(recept.id);
          nav('/');
        }}
      />

      <Modal
        otvoren={uPlan}
        naslov="Dodaj u nedeljni plan"
        onZatvori={() => setUPlan(false)}
        dugmad={
          <>
            <button type="button" className="dugme" onClick={() => setUPlan(false)}>
              Otkaži
            </button>
            <button type="button" className="dugme dugme-glavno" onClick={dodajUPlan}>
              Dodaj
            </button>
          </>
        }
      >
        <fieldset className="radio-grupa">
          <legend>Dan kuvanja</legend>
          {DANI.map((d) => (
            <label key={d.id} className="radio">
              <input type="radio" name="dan" checked={dan === d.id} onChange={() => setDan(d.id)} />
              <span>
                {d.naziv} <small>(za {d.pokriva.join(' + ').toLowerCase()})</small>
              </span>
            </label>
          ))}
        </fieldset>
        <fieldset className="radio-grupa">
          <legend>Obrok</legend>
          {OBROCI.map((o) => (
            <label key={o.id} className="radio">
              <input type="radio" name="obrok" checked={obrok === o.id} onChange={() => setObrok(o.id)} />
              <span>{o.naziv}</span>
            </label>
          ))}
        </fieldset>
        {stanje.plan[dan][obrok].receptId && (
          <p className="sitno">
            Već je izabrano: {stanje.recepti.find((r) => r.id === stanje.plan[dan][obrok].receptId)?.naziv}. Biće zamenjeno.
          </p>
        )}
      </Modal>
      {element}
    </article>
  );
}
