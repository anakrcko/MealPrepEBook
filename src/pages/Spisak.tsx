import { useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useKuvarica } from '../store/Kuvarica';
import { IkonaKopiraj, IkonaOko, IkonaX } from '../components/Ikone';
import { Modal, Potvrda } from '../components/Modal';
import { useObavestenje } from '../components/Obavestenje';
import { formatStavke, grupisi, rucnaUStavku, spisakIzPlana, tekstZaKopiranje, type StavkaSpiska } from '../lib/spisak';
import { NAZIVI_ODELJAKA, ODELJCI, type Odeljak } from '../lib/tipovi';

export function Spisak() {
  const { stanje, postaviSpisak } = useKuvarica();
  const { kupljeno, sakriveno, rucne } = stanje.spisak;
  const [novo, setNovo] = useState('');
  const [odeljak, setOdeljak] = useState<Odeljak>('ostalo');
  const [prikaziSakriveno, setPrikaziSakriveno] = useState(false);
  const [rucnoKopiranje, setRucnoKopiranje] = useState<string | null>(null);
  const [ponistavanje, setPonistavanje] = useState(false);
  const { prikazi, element } = useObavestenje();

  const sve = useMemo(
    () => [...spisakIzPlana(stanje.plan, stanje.recepti, stanje.podesavanja), ...rucne.map(rucnaUStavku)],
    [stanje.plan, stanje.recepti, stanje.podesavanja, rucne],
  );
  const grupe = useMemo(() => grupisi(sve), [sve]);
  const kSet = new Set(kupljeno);
  const sSet = new Set(sakriveno);
  const vidljive = sve.filter((s) => !sSet.has(s.kljuc));
  const brojKupljenih = vidljive.filter((s) => kSet.has(s.kljuc)).length;
  const sakriveneStavke = sve.filter((s) => sSet.has(s.kljuc));

  const prebaciKupljeno = (k: string) =>
    postaviSpisak((s) => ({ ...s, kupljeno: s.kupljeno.includes(k) ? s.kupljeno.filter((x) => x !== k) : [...s.kupljeno, k] }));
  const sakrij = (k: string) => postaviSpisak((s) => ({ ...s, sakriveno: [...s.sakriveno.filter((x) => x !== k), k] }));
  const vrati = (k: string) => postaviSpisak((s) => ({ ...s, sakriveno: s.sakriveno.filter((x) => x !== k) }));
  const ukloniRucnu = (k: string) =>
    postaviSpisak((s) => ({ ...s, rucne: s.rucne.filter((r) => `rucno|${r.id}` !== k), kupljeno: s.kupljeno.filter((x) => x !== k) }));

  const dodaj = (e: FormEvent) => {
    e.preventDefault();
    if (!novo.trim()) return;
    const id = Math.random().toString(36).slice(2, 9);
    postaviSpisak((s) => ({ ...s, rucne: [...s.rucne, { id, tekst: novo.trim(), k: odeljak }] }));
    setNovo('');
    prikazi(`Dodato: ${novo.trim()} (${NAZIVI_ODELJAKA[odeljak]}).`);
  };

  const kopiraj = async () => {
    const tekst = tekstZaKopiranje(grupe, kupljeno, sakriveno);
    if (!tekst) {
      prikazi('Nema nekupljenih stavki za kopiranje.');
      return;
    }
    const mobilni = window.matchMedia('(pointer: coarse)').matches;
    if (mobilni && typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: 'Spisak za kupovinu', text: tekst });
        return;
      } catch (err) {
        if ((err as Error).name === 'AbortError') return;
      }
    }
    try {
      if (!navigator.clipboard) throw new Error('nema clipboard');
      await navigator.clipboard.writeText(tekst);
      prikazi('Spisak je kopiran.');
    } catch {
      setRucnoKopiranje(tekst);
    }
  };

  const stavka = (s: StavkaSpiska) => {
    const kupljena = kSet.has(s.kljuc);
    const kol = formatStavke(s);
    const rucna = s.kljuc.startsWith('rucno|');
    return (
      <li key={s.kljuc} className={`stavka${kupljena ? ' kupljena' : ''}`}>
        <label className="stavka-cek">
          <input type="checkbox" checked={kupljena} onChange={() => prebaciKupljeno(s.kljuc)} />
          <span className="stavka-tekst">
            <span className="stavka-naziv">
              {s.naziv}
              {kol && <span className="stavka-kol"> {kol}</span>}
            </span>
            {s.za.length > 0 && <small className="stavka-za">za: {s.za.join(', ')}</small>}
          </span>
        </label>
        {rucna ? (
          <button type="button" className="dugme-ikona" aria-label={`Obriši ${s.naziv}`} onClick={() => ukloniRucnu(s.kljuc)}>
            <IkonaX />
          </button>
        ) : (
          <button type="button" className="dugme dugme-malo" onClick={() => sakrij(s.kljuc)} aria-label={`Imam kod kuće: ${s.naziv}`}>
            Imam kod kuće
          </button>
        )}
      </li>
    );
  };

  return (
    <>
      <div className="naslov-strane">
        <h1>Spisak za kupovinu</h1>
        <p className="podnaslov">
          {sve.length === 0 ? 'Spisak se pravi sam iz nedeljnog plana.' : `Kupljeno ${brojKupljenih} od ${vidljive.length}`}
        </p>
      </div>

      {sve.length > 0 && (
        <div className="akcije akcije-lepljive">
          <button type="button" className="dugme dugme-glavno" onClick={kopiraj}>
            <IkonaKopiraj size={20} /> Kopiraj spisak
          </button>
          <button type="button" className="dugme" onClick={() => setPonistavanje(true)} disabled={kupljeno.length === 0}>
            Poništi kupljeno
          </button>
        </div>
      )}

      {sve.length === 0 && (
        <div className="kartica prazno">
          <p>Plan je prazan. Izaberi obroke u nedeljnom planu ili ručno dodaj stavku ispod.</p>
          <Link to="/plan" className="dugme dugme-glavno">
            Otvori nedeljni plan
          </Link>
        </div>
      )}

      {grupe.map((g) => {
        const st = g.stavke.filter((s) => !sSet.has(s.kljuc));
        if (st.length === 0) return null;
        return (
          <section key={g.k} className="kartica odeljak" aria-labelledby={`od-${g.k}`}>
            <h2 id={`od-${g.k}`}>{g.naziv}</h2>
            <ul className="stavke">
              {st.map(stavka)}
            </ul>
          </section>
        );
      })}

      <section className="kartica">
        <h2>Dodaj stavku</h2>
        <form onSubmit={dodaj} className="red-dodaj red-dodaj-tri">
          <label className="polje">
            <span>Stavka</span>
            <input value={novo} onChange={(e) => setNovo(e.target.value)} placeholder="npr. deterdžent, 2 l mleka" />
          </label>
          <label className="polje">
            <span>Odeljak</span>
            <select value={odeljak} onChange={(e) => setOdeljak(e.target.value as Odeljak)}>
              {ODELJCI.map((k) => (
                <option key={k} value={k}>
                  {NAZIVI_ODELJAKA[k]}
                </option>
              ))}
            </select>
          </label>
          <button type="submit" className="dugme dugme-glavno">
            Dodaj
          </button>
        </form>
      </section>

      {sakriveneStavke.length > 0 && (
        <section className="kartica">
          <button type="button" className="dugme" aria-expanded={prikaziSakriveno} onClick={() => setPrikaziSakriveno((x) => !x)}>
            <IkonaOko size={20} /> {prikaziSakriveno ? 'Sakrij' : 'Prikaži'} „imam kod kuće“ ({sakriveneStavke.length})
          </button>
          {prikaziSakriveno && (
            <ul className="stavke stavke-sakrivene">
              {sakriveneStavke.map((s) => (
                <li key={s.kljuc} className="stavka">
                  <span className="stavka-tekst">
                    <span className="stavka-naziv">
                      {s.naziv} <span className="stavka-kol">{formatStavke(s)}</span>
                    </span>
                  </span>
                  <button type="button" className="dugme dugme-malo" onClick={() => vrati(s.kljuc)} aria-label={`Vrati na spisak: ${s.naziv}`}>
                    Vrati na spisak
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      <Modal otvoren={rucnoKopiranje !== null} naslov="Kopiraj ručno" onZatvori={() => setRucnoKopiranje(null)}>
        <label className="polje">
          <span>Označi tekst i kopiraj ga</span>
          <textarea readOnly rows={14} value={rucnoKopiranje ?? ''} onFocus={(e) => e.target.select()} data-autofocus />
        </label>
      </Modal>

      <Potvrda
        otvoren={ponistavanje}
        naslov="Poništi kupljeno?"
        poruka="Sve stavke će ponovo biti nekupljene."
        potvrdi="Poništi"
        onOtkazi={() => setPonistavanje(false)}
        onPotvrdi={() => {
          postaviSpisak((s) => ({ ...s, kupljeno: [] }));
          setPonistavanje(false);
        }}
      />
      {element}
    </>
  );
}
