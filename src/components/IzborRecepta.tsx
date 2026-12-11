import { useState } from 'react';
import { NAZIVI_OBROKA, type Obrok, type Recept } from '../lib/tipovi';
import { sadrzi } from '../lib/tekst';
import { zaObrok } from '../lib/plan';
import { Modal } from './Modal';
import { Ilustracija } from './Ilustracija';

type Props = {
  otvoren: boolean;
  naslov: string;
  recepti: Recept[];
  onIzaberi: (id: string) => void;
  onZatvori: () => void;
  onUkloni?: () => void;
  /** Ako je zadat, prvo se prikazuju samo recepti za taj obrok. */
  obrok?: Obrok;
};

/** Modal sa pretragom za izbor recepta. */
export function IzborRecepta({ otvoren, naslov, recepti, onIzaberi, onZatvori, onUkloni, obrok }: Props) {
  const [upit, setUpit] = useState('');
  const [sviObroci, setSviObroci] = useState(false);
  const filtrirajObrok = !!obrok && !sviObroci;
  const lista = recepti
    .filter((r) => !filtrirajObrok || zaObrok(r, obrok!))
    .filter((r) => sadrzi(r.naziv, upit) || r.tags.some((t) => sadrzi(t, upit)))
    .sort((a, b) => a.naziv.localeCompare(b.naziv, 'sr'));

  const zatvori = () => {
    setUpit('');
    setSviObroci(false);
    onZatvori();
  };

  return (
    <Modal
      otvoren={otvoren}
      naslov={naslov}
      onZatvori={zatvori}
      dugmad={
        onUkloni && (
          <button
            type="button"
            className="dugme"
            onClick={() => {
              onUkloni();
              zatvori();
            }}
          >
            Isprazni obrok
          </button>
        )
      }
    >
      <label className="polje">
        <span>Pretraga</span>
        <input type="search" value={upit} onChange={(e) => setUpit(e.target.value)} placeholder="npr. piletina, spagete…" data-autofocus />
      </label>
      {obrok && (
        <label className="cekboks">
          <input type="checkbox" checked={sviObroci} onChange={(e) => setSviObroci(e.target.checked)} />
          <span>Prikaži sve recepte, ne samo za {NAZIVI_OBROKA[obrok].toLowerCase()}</span>
        </label>
      )}
      <ul className="izbor-lista">
        {lista.map((r) => (
          <li key={r.id}>
            <button
              type="button"
              className="izbor-stavka"
              onClick={() => {
                onIzaberi(r.id);
                zatvori();
              }}
            >
              <Ilustracija kategorija={r.kategorija} velicina={36} />
              <span>
                <strong>{r.naziv}</strong>
                <small>
                  {r.kategorija} · {r.vreme} min
                </small>
              </span>
            </button>
          </li>
        ))}
        {lista.length === 0 && (
          <li className="prazno">
            {upit ? `Nema recepata za „${upit}“.` : `Još nema recepata za ${obrok ? NAZIVI_OBROKA[obrok].toLowerCase() : 'ovaj obrok'}.`}
            {filtrirajObrok && ' Uključi „Prikaži sve recepte“ ili dodaj recept sa tim obrokom.'}
          </li>
        )}
      </ul>
    </Modal>
  );
}
