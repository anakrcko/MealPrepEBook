import { useState } from 'react';
import type { Recept } from '../lib/tipovi';
import { sadrzi } from '../lib/tekst';
import { Modal } from './Modal';
import { Ilustracija } from './Ilustracija';

type Props = {
  otvoren: boolean;
  naslov: string;
  recepti: Recept[];
  onIzaberi: (id: string) => void;
  onZatvori: () => void;
  onUkloni?: () => void;
};

/** Modal sa pretragom za izbor recepta. */
export function IzborRecepta({ otvoren, naslov, recepti, onIzaberi, onZatvori, onUkloni }: Props) {
  const [upit, setUpit] = useState('');
  const lista = recepti
    .filter((r) => sadrzi(r.naziv, upit) || r.tags.some((t) => sadrzi(t, upit)))
    .sort((a, b) => a.naziv.localeCompare(b.naziv, 'sr'));

  const zatvori = () => {
    setUpit('');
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
        {lista.length === 0 && <li className="prazno">Nema recepata za „{upit}“.</li>}
      </ul>
    </Modal>
  );
}
