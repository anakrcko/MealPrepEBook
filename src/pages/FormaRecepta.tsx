import { useMemo, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useKuvarica } from '../store/Kuvarica';
import { IkonaX } from '../components/Ikone';
import { Modal, Potvrda } from '../components/Modal';
import { useObavestenje } from '../components/Obavestenje';
import { formatBroj, parsirajBroj } from '../lib/kolicine';
import { normalizuj, napraviId } from '../lib/tekst';
import { izvezi } from '../lib/uvozIzvoz';
import {
  JEDINICE, NAZIVI_OBROKA, NAZIVI_ODELJAKA, ODELJCI, SVI_OBROCI,
  type Jedinica, type Kategorija, type Obrok, type Odeljak, type Recept,
} from '../lib/tipovi';
import { KATEGORIJE, OZNAKE } from '../kategorijeIOznake';
import { obrociRecepta } from '../lib/plan';

type RedSastojka = { kljuc: number; n: string; q: string; u: Jedinica; k: Odeljak };

let brojac = 0;
const noviRed = (s?: Partial<RedSastojka>): RedSastojka => ({ kljuc: ++brojac, n: '', q: '', u: 'g', k: 'ostalo', ...s });

export function FormaRecepta() {
  const { id } = useParams();
  const nav = useNavigate();
  const { stanje, sacuvajRecept, uveziRecepte, vratiPocetne } = useKuvarica();
  const postojeci = id ? stanje.recepti.find((r) => r.id === id) : undefined;
  const { prikazi, element } = useObavestenje();

  const [naziv, setNaziv] = useState(postojeci?.naziv ?? '');
  const [kategorija, setKategorija] = useState<Kategorija>(postojeci?.kategorija ?? KATEGORIJE[0].naziv);
  // Ako je kategorija recepta u međuvremenu obrisana, i dalje se nudi da se ne izgubi.
  const naziviKategorija = KATEGORIJE.map((k) => k.naziv);
  if (!naziviKategorija.includes(kategorija)) naziviKategorija.push(kategorija);
  const [tags, setTags] = useState<string[]>(postojeci?.tags ?? []);
  const [obroci, setObroci] = useState<Obrok[]>(postojeci ? obrociRecepta(postojeci) : ['rucak', 'vecera']);
  const [novaOznaka, setNovaOznaka] = useState('');
  const [porcije, setPorcije] = useState(String(postojeci?.porcije ?? 4));
  const [vreme, setVreme] = useState(String(postojeci?.vreme ?? 30));
  const [dana, setDana] = useState(String(postojeci?.dana ?? 3));
  const [sastojci, setSastojci] = useState<RedSastojka[]>(
    postojeci?.sastojci.map((s) => noviRed({ n: s.n, q: s.q === null ? '' : formatBroj(s.q), u: s.u, k: s.k })) ?? [noviRed(), noviRed()],
  );
  const [koraci, setKoraci] = useState(postojeci?.koraci.join('\n') ?? '');
  const [pakZajedno, setPakZajedno] = useState(postojeci?.pakZajedno ?? '');
  const [pakOdvojeno, setPakOdvojeno] = useState(postojeci?.pakOdvojeno ?? '');
  const [podgrevanje, setPodgrevanje] = useState(postojeci?.podgrevanje ?? '');
  const [fazaStart, setFazaStart] = useState(postojeci?.fazaStart ?? '');
  const [fazaDok, setFazaDok] = useState(postojeci?.fazaDok ?? '');
  const [napomena, setNapomena] = useState(postojeci?.napomena ?? '');
  const [greske, setGreske] = useState<string[]>([]);
  const [vracanje, setVracanje] = useState(false);
  const [jsonZaKopiranje, setJsonZaKopiranje] = useState<string | null>(null);
  const [nalepljeno, setNalepljeno] = useState('');
  const fajlRef = useRef<HTMLInputElement>(null);
  const greskeRef = useRef<HTMLDivElement>(null);

  // Predlozi: postojeće namirnice + odeljak u kom se obično nalaze.
  const namirnice = useMemo(() => {
    const m = new Map<string, { n: string; u: Jedinica; k: Odeljak }>();
    for (const r of stanje.recepti) for (const s of r.sastojci) if (!m.has(normalizuj(s.n))) m.set(normalizuj(s.n), s);
    return m;
  }, [stanje.recepti]);

  const sveOznake = useMemo(() => {
    const s = new Set<string>(OZNAKE);
    stanje.recepti.forEach((r) => r.tags.forEach((t) => s.add(t)));
    tags.forEach((t) => s.add(t));
    return [...s];
  }, [stanje.recepti, tags]);

  const izmeniRed = (kljuc: number, izmena: Partial<RedSastojka>) =>
    setSastojci((rs) =>
      rs.map((r) => {
        if (r.kljuc !== kljuc) return r;
        const novi = { ...r, ...izmena };
        // Kad se izabere poznata namirnica, popuni odeljak i jedinicu.
        if (izmena.n !== undefined) {
          const poznata = namirnice.get(normalizuj(izmena.n));
          if (poznata && !r.n) Object.assign(novi, { k: poznata.k, u: poznata.u });
          else if (poznata) novi.k = poznata.k;
        }
        return novi;
      }),
    );

  const prebaciOznaku = (t: string) => setTags((x) => (x.includes(t) ? x.filter((y) => y !== t) : [...x, t]));

  const posalji = (e: FormEvent) => {
    e.preventDefault();
    const g: string[] = [];
    const p = parsirajBroj(porcije);
    const v = parsirajBroj(vreme);
    const d = parsirajBroj(dana);
    if (!naziv.trim()) g.push('Upiši naziv recepta.');
    if (obroci.length === 0) g.push('Izaberi bar jedan obrok (doručak, ručak ili večera).');
    if (p === null || p <= 0) g.push('Broj porcija mora biti veći od 0.');
    if (v === null || v < 0) g.push('Vreme pripreme mora biti broj minuta.');
    if (d === null || d < 0) g.push('Broj dana u frižideru mora biti broj.');
    const popunjeni = sastojci.filter((s) => s.n.trim());
    if (popunjeni.length === 0) g.push('Dodaj bar jedan sastojak.');
    popunjeni.forEach((s, i) => {
      if (s.q.trim() && parsirajBroj(s.q) === null) g.push(`Sastojak ${i + 1} („${s.n}“): količina nije broj. Koristi npr. 1,5.`);
    });
    const listaKoraka = koraci.split('\n').map((k) => k.trim()).filter(Boolean);
    if (listaKoraka.length === 0) g.push('Upiši bar jedan korak pripreme.');
    setGreske(g);
    if (g.length) {
      requestAnimationFrame(() => greskeRef.current?.focus());
      return;
    }

    const recept: Recept = {
      id: postojeci?.id ?? napraviId(naziv),
      naziv: naziv.trim(),
      kategorija,
      tags,
      obroci: SVI_OBROCI.filter((o) => obroci.includes(o)),
      porcije: p!,
      vreme: v!,
      dana: d!,
      sastojci: popunjeni.map((s) => ({
        n: s.n.trim(),
        q: s.u === 'po ukusu' ? null : parsirajBroj(s.q),
        u: s.u,
        k: s.k,
      })),
      koraci: listaKoraka,
      pakZajedno: pakZajedno.trim(),
      pakOdvojeno: pakOdvojeno.trim(),
      podgrevanje: podgrevanje.trim(),
      fazaStart: fazaStart.trim(),
      fazaDok: fazaDok.trim(),
      napomena: napomena.trim(),
      ...(postojeci?.slika ? { slika: postojeci.slika } : {}),
    };
    sacuvajRecept(recept);
    nav(`/recept/${encodeURIComponent(recept.id)}`);
  };

  const preuzmi = () => {
    const blob = new Blob([izvezi(stanje.recepti)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const datum = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `kuvarica-recepti-${datum}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    prikazi(`Preuzet je fajl sa ${stanje.recepti.length} recepata.`);
  };

  const kopirajJson = async () => {
    const tekst = izvezi(stanje.recepti);
    try {
      if (!navigator.clipboard) throw new Error();
      await navigator.clipboard.writeText(tekst);
      prikazi('JSON sa svim receptima je kopiran. Nalepi ga u belešku ili mejl.');
    } catch {
      setJsonZaKopiranje(tekst);
    }
  };

  const uvezi = async (f: File | undefined) => {
    if (!f) return;
    try {
      const tekst = await f.text();
      const r = uveziRecepte(tekst);
      prikazi(`Uvoz uspeo: dodato ${r.dodato}, izmenjeno ${r.azurirano}.`);
    } catch (err) {
      prikazi(`Uvoz nije uspeo: ${(err as Error).message}`, 'greska');
    } finally {
      if (fajlRef.current) fajlRef.current.value = '';
    }
  };

  return (
    <>
      <div className="naslov-strane">
        <h1>{postojeci ? 'Izmeni recept' : 'Dodaj recept'}</h1>
        {postojeci && (
          <Link to={`/recept/${encodeURIComponent(postojeci.id)}`} className="nazad">
            ← Nazad na recept
          </Link>
        )}
      </div>

      <form onSubmit={posalji} noValidate className="forma">
        {greske.length > 0 && (
          <div className="kartica greske" role="alert" tabIndex={-1} ref={greskeRef}>
            <h2>Proveri formu</h2>
            <ul>
              {greske.map((g) => (
                <li key={g}>{g}</li>
              ))}
            </ul>
          </div>
        )}

        <section className="kartica">
          <h2>Osnovno</h2>
          <label className="polje">
            <span>Naziv</span>
            <input value={naziv} onChange={(e) => setNaziv(e.target.value)} required />
          </label>
          <div className="red-polja">
            <label className="polje">
              <span>Kategorija</span>
              <select value={kategorija} onChange={(e) => setKategorija(e.target.value as Kategorija)}>
                {naziviKategorija.map((k) => (
                  <option key={k}>{k}</option>
                ))}
              </select>
            </label>
            <label className="polje">
              <span>Porcije</span>
              <input inputMode="numeric" value={porcije} onChange={(e) => setPorcije(e.target.value)} />
            </label>
            <label className="polje">
              <span>Vreme (min)</span>
              <input inputMode="numeric" value={vreme} onChange={(e) => setVreme(e.target.value)} />
            </label>
            <label className="polje">
              <span>Dana u frižideru</span>
              <input inputMode="numeric" value={dana} onChange={(e) => setDana(e.target.value)} />
            </label>
          </div>
          <fieldset className="cipovi-grupa">
            <legend>Obrok (može više)</legend>
            <div className="cipovi">
              {SVI_OBROCI.map((o) => (
                <button
                  key={o}
                  type="button"
                  className="cip"
                  aria-pressed={obroci.includes(o)}
                  onClick={() => setObroci((x) => (x.includes(o) ? x.filter((y) => y !== o) : [...x, o]))}
                >
                  {NAZIVI_OBROKA[o]}
                </button>
              ))}
            </div>
          </fieldset>
          <fieldset className="cipovi-grupa">
            <legend>Oznake</legend>
            <div className="cipovi">
              {sveOznake.map((t) => (
                <button key={t} type="button" className="cip" aria-pressed={tags.includes(t)} onClick={() => prebaciOznaku(t)}>
                  {t}
                </button>
              ))}
            </div>
            <div className="red-dodaj">
              <label className="polje">
                <span>Nova oznaka</span>
                <input
                  value={novaOznaka}
                  onChange={(e) => setNovaOznaka(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      if (novaOznaka.trim() && !tags.includes(novaOznaka.trim())) setTags([...tags, novaOznaka.trim()]);
                      setNovaOznaka('');
                    }
                  }}
                />
              </label>
              <button
                type="button"
                className="dugme"
                onClick={() => {
                  if (novaOznaka.trim() && !tags.includes(novaOznaka.trim())) setTags([...tags, novaOznaka.trim()]);
                  setNovaOznaka('');
                }}
              >
                Dodaj oznaku
              </button>
            </div>
          </fieldset>
        </section>

        <section className="kartica">
          <h2>Sastojci</h2>
          <p className="sitno">Količina može sa zarezom (npr. 1,5). Za „po ukusu“ ostavi količinu praznu.</p>
          <datalist id="namirnice">
            {[...namirnice.values()].map((s) => (
              <option key={s.n} value={s.n} />
            ))}
          </datalist>
          <ol className="sastojci-forma">
            {sastojci.map((s, i) => (
              <li key={s.kljuc} className="red-sastojka">
                <label className="polje polje-naziv">
                  <span>Namirnica {i + 1}</span>
                  <input list="namirnice" value={s.n} onChange={(e) => izmeniRed(s.kljuc, { n: e.target.value })} autoComplete="off" />
                </label>
                <label className="polje polje-kol">
                  <span>Količina</span>
                  <input inputMode="decimal" value={s.q} onChange={(e) => izmeniRed(s.kljuc, { q: e.target.value })} disabled={s.u === 'po ukusu'} />
                </label>
                <label className="polje polje-jed">
                  <span>Jedinica</span>
                  <select value={s.u} onChange={(e) => izmeniRed(s.kljuc, { u: e.target.value as Jedinica })}>
                    {JEDINICE.map((u) => (
                      <option key={u}>{u}</option>
                    ))}
                  </select>
                </label>
                <label className="polje polje-odeljak">
                  <span>Odeljak u prodavnici</span>
                  <select value={s.k} onChange={(e) => izmeniRed(s.kljuc, { k: e.target.value as Odeljak })}>
                    {ODELJCI.map((k) => (
                      <option key={k} value={k}>
                        {NAZIVI_ODELJAKA[k]}
                      </option>
                    ))}
                  </select>
                </label>
                <button
                  type="button"
                  className="dugme-ikona"
                  aria-label={`Ukloni sastojak ${i + 1}${s.n ? ` (${s.n})` : ''}`}
                  onClick={() => setSastojci((rs) => rs.filter((r) => r.kljuc !== s.kljuc))}
                >
                  <IkonaX />
                </button>
              </li>
            ))}
          </ol>
          <button type="button" className="dugme" onClick={() => setSastojci((rs) => [...rs, noviRed()])}>
            + Dodaj sastojak
          </button>
        </section>

        <section className="kartica">
          <h2>Priprema</h2>
          <label className="polje">
            <span>Koraci (jedan po redu)</span>
            <textarea rows={8} value={koraci} onChange={(e) => setKoraci(e.target.value)} />
          </label>
          <div className="red-polja">
            <label className="polje">
              <span>Šta se prvo započne (za plan kuvanja)</span>
              <input value={fazaStart} onChange={(e) => setFazaStart(e.target.value)} placeholder="npr. Stavi pirinač da se kuva" />
            </label>
            <label className="polje">
              <span>Šta se radi dok se kuva</span>
              <input value={fazaDok} onChange={(e) => setFazaDok(e.target.value)} placeholder="npr. iseci povrće za salatu" />
            </label>
          </div>
        </section>

        <section className="kartica">
          <h2>Pakovanje u staklene činije</h2>
          <label className="polje">
            <span>Šta ide zajedno</span>
            <input value={pakZajedno} onChange={(e) => setPakZajedno(e.target.value)} />
          </label>
          <label className="polje">
            <span>Šta ide odvojeno</span>
            <input value={pakOdvojeno} onChange={(e) => setPakOdvojeno(e.target.value)} />
          </label>
          <label className="polje">
            <span>Kako se podgreva</span>
            <input value={podgrevanje} onChange={(e) => setPodgrevanje(e.target.value)} />
          </label>
          <label className="polje">
            <span>Napomena</span>
            <textarea rows={3} value={napomena} onChange={(e) => setNapomena(e.target.value)} />
          </label>
        </section>

        <div className="akcije akcije-dno">
          <button type="submit" className="dugme dugme-glavno">
            {postojeci ? 'Sačuvaj izmene' : 'Sačuvaj recept'}
          </button>
          <button type="button" className="dugme" onClick={() => nav(-1)}>
            Otkaži
          </button>
        </div>
      </form>

      {!postojeci && (
        <section className="kartica rezervna" aria-labelledby="h-rezervna">
          <h2 id="h-rezervna">Rezervna kopija recepata</h2>
          <p className="sitno">
            Recepti se čuvaju samo u ovom pregledaču. Povremeno preuzmi fajl, pa ga uvezi na drugom telefonu ili posle brisanja podataka.
          </p>
          <div className="akcije">
            <button type="button" className="dugme" onClick={preuzmi}>
              Izvezi sve recepte (JSON)
            </button>
            <button type="button" className="dugme" onClick={kopirajJson}>
              Kopiraj recepte (JSON)
            </button>
            <label className="dugme dugme-fajl">
              Uvezi iz fajla
              <input ref={fajlRef} type="file" accept="application/json,.json" onChange={(e) => uvezi(e.target.files?.[0])} />
            </label>
            <button type="button" className="dugme dugme-opasno-obris" onClick={() => setVracanje(true)}>
              Vrati početne recepte
            </button>
          </div>
          <details className="nalepi">
            <summary>Uvezi nalepljeni JSON</summary>
            <label className="polje">
              <span>Nalepi sadržaj izvoza</span>
              <textarea rows={5} value={nalepljeno} onChange={(e) => setNalepljeno(e.target.value)} />
            </label>
            <button
              type="button"
              className="dugme"
              disabled={!nalepljeno.trim()}
              onClick={() => {
                try {
                  const r = uveziRecepte(nalepljeno);
                  setNalepljeno('');
                  prikazi(`Uvoz uspeo: dodato ${r.dodato}, izmenjeno ${r.azurirano}.`);
                } catch (err) {
                  prikazi(`Uvoz nije uspeo: ${(err as Error).message}`, 'greska');
                }
              }}
            >
              Uvezi
            </button>
          </details>
        </section>
      )}

      <Modal otvoren={jsonZaKopiranje !== null} naslov="Kopiraj recepte" onZatvori={() => setJsonZaKopiranje(null)}>
        <label className="polje">
          <span>Označi sav tekst i kopiraj ga</span>
          <textarea readOnly rows={14} value={jsonZaKopiranje ?? ''} onFocus={(e) => e.target.select()} data-autofocus />
        </label>
      </Modal>

      <Potvrda
        otvoren={vracanje}
        naslov="Vrati početne recepte?"
        poruka="Svi tvoji recepti i izmene biće zamenjeni početnim receptima. Preporuka: prvo izvezi rezervnu kopiju."
        potvrdi="Vrati početne"
        opasno
        onOtkazi={() => setVracanje(false)}
        onPotvrdi={() => {
          vratiPocetne();
          setVracanje(false);
          prikazi('Vraćeni su početni recepti.');
        }}
      />
      {element}
    </>
  );
}
