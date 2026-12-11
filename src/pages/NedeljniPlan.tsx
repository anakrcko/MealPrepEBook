import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import { useKuvarica } from '../store/Kuvarica';
import { IzborRecepta } from '../components/IzborRecepta';
import { Ilustracija } from '../components/Ilustracija';
import { IkonaHvataljka, IkonaMinus, IkonaPlus, IkonaX } from '../components/Ikone';
import { Potvrda } from '../components/Modal';
import { DANI, OBROCI, aktivniObroci, nasumicnoPopuni, porcijeZaDan, prazanPlan, tekstSkuvaj } from '../lib/plan';
import { cinijaRec, porcijaRec } from '../lib/mnozine';
import { sadrzi } from '../lib/tekst';
import type { DanKuvanja, Obrok, Recept } from '../lib/tipovi';

type Cilj = { dan: DanKuvanja; obrok: Obrok };

function Prevlaciv({ recept }: { recept: Recept }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: `r:${recept.id}`, data: { receptId: recept.id } });
  return (
    <li>
      <button
        type="button"
        ref={setNodeRef}
        className={`prevlaciv${isDragging ? ' vuce-se' : ''}`}
        {...listeners}
        {...attributes}
        aria-roledescription="recept za prevlačenje"
        aria-label={`Prevuci recept ${recept.naziv} na obrok`}
      >
        <IkonaHvataljka size={18} />
        <span>{recept.naziv}</span>
      </button>
    </li>
  );
}

function SlotObroka({
  cilj,
  recept,
  porcije,
  nosim,
  onIzaberi,
  onUkloni,
  onNosim,
}: {
  cilj: Cilj;
  recept: Recept | undefined;
  porcije: number;
  nosim: boolean;
  onIzaberi: () => void;
  onUkloni: () => void;
  onNosim: (v: boolean) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: `s:${cilj.dan}:${cilj.obrok}`, data: cilj });
  const obrokNaziv = OBROCI.find((o) => o.id === cilj.obrok)!.naziv;
  const danNaziv = DANI.find((d) => d.id === cilj.dan)!.naziv;
  return (
    <div ref={setNodeRef} className={`slot${isOver ? ' slot-iznad' : ''}${recept ? '' : ' slot-prazan'}`}>
      <p className="slot-obrok">{obrokNaziv}</p>
      {recept ? (
        <>
          <div className="slot-recept">
            <Ilustracija kategorija={recept.kategorija} velicina={40} />
            <div>
              <Link to={`/recept/${encodeURIComponent(recept.id)}`} className="slot-naziv">
                {recept.naziv}
              </Link>
              <p className="sitno">{tekstSkuvaj(recept, porcije)}</p>
            </div>
          </div>
          <label className="cekboks">
            <input type="checkbox" checked={nosim} onChange={(e) => onNosim(e.target.checked)} />
            <span>Nosim na posao u staklenoj činiji</span>
          </label>
          <div className="slot-akcije">
            <button type="button" className="dugme dugme-malo" onClick={onIzaberi}>
              Promeni
            </button>
            <button type="button" className="dugme-ikona" aria-label={`Ukloni ${recept.naziv} (${danNaziv}, ${obrokNaziv.toLowerCase()})`} onClick={onUkloni}>
              <IkonaX />
            </button>
          </div>
        </>
      ) : (
        <button type="button" className="dugme dugme-izaberi" onClick={onIzaberi}>
          + Izaberi recept
          <span className="sitno"> ili ga prevuci ovde</span>
        </button>
      )}
    </div>
  );
}

function Brojac({ oznaka, vrednost, min, max, onPromena }: { oznaka: string; vrednost: number; min: number; max: number; onPromena: (n: number) => void }) {
  return (
    <div className="podesavanje">
      <span id={`lbl-${oznaka}`}>{oznaka}</span>
      <div className="brojac" role="group" aria-labelledby={`lbl-${oznaka}`}>
        <button type="button" className="dugme-ikona" aria-label={`${oznaka}: manje`} disabled={vrednost <= min} onClick={() => onPromena(vrednost - 1)}>
          <IkonaMinus />
        </button>
        <output aria-live="polite">
          <strong>{vrednost}</strong>
        </output>
        <button type="button" className="dugme-ikona" aria-label={`${oznaka}: više`} disabled={vrednost >= max} onClick={() => onPromena(vrednost + 1)}>
          <IkonaPlus />
        </button>
      </div>
    </div>
  );
}

export function NedeljniPlan() {
  const { stanje, postaviPlan, postaviUPlan, postaviNosimUPlanu, postaviPodesavanja } = useKuvarica();
  const { plan, podesavanja: pod, recepti } = stanje;
  const [izbor, setIzbor] = useState<Cilj | null>(null);
  const [ciscenje, setCiscenje] = useState(false);
  const [vuce, setVuce] = useState<Recept | null>(null);
  const [upit, setUpit] = useState('');
  const [paletaOtvorena, setPaletaOtvorena] = useState(false);

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 8 } }),
    useSensor(KeyboardSensor),
  );

  const poId = new Map(recepti.map((r) => [r.id, r]));
  const obroci = aktivniObroci(pod);
  const popunjeno = DANI.reduce((n, d) => n + obroci.filter((o) => plan[d.id][o].receptId).length, 0);

  const naPocetak = (e: DragStartEvent) => setVuce(poId.get(e.active.data.current?.receptId) ?? null);
  const naKraj = (e: DragEndEvent) => {
    setVuce(null);
    const c = e.over?.data.current as Cilj | undefined;
    const id = e.active.data.current?.receptId as string | undefined;
    if (c && id) postaviUPlan(c.dan, c.obrok, id);
  };

  const paleta = recepti.filter((r) => sadrzi(r.naziv, upit)).sort((a, b) => a.naziv.localeCompare(b.naziv, 'sr'));

  return (
    <DndContext
      sensors={sensors}
      onDragStart={naPocetak}
      onDragEnd={naKraj}
      onDragCancel={() => setVuce(null)}
      accessibility={{
        announcements: {
          onDragStart: ({ active }) => `Podignut recept ${poId.get(active.data.current?.receptId)?.naziv ?? ''}.`,
          onDragOver: ({ over }) => (over ? `Iznad: ${opisCilja(over.data.current as Cilj)}.` : 'Nije iznad obroka.'),
          onDragEnd: ({ over }) => (over ? `Recept postavljen: ${opisCilja(over.data.current as Cilj)}.` : 'Prevlačenje otkazano.'),
          onDragCancel: () => 'Prevlačenje otkazano.',
        },
      }}
    >
      <div className="naslov-strane">
        <h1>Nedeljni plan</h1>
        <p className="podnaslov">
          Kuvaš nedeljom, utorkom, četvrtkom i subotom. Svako kuvanje pokriva i sledeći dan (osim subote).
        </p>
      </div>

      <section className="kartica podesavanja" aria-label="Podešavanja plana">
        <Brojac oznaka="Porcija po obroku" vrednost={pod.porcijaPoObroku} min={1} max={12} onPromena={(n) => postaviPodesavanja({ porcijaPoObroku: n })} />
        <Brojac oznaka="Činija na posao po danu" vrednost={pod.cinijaPoDanu} min={0} max={8} onPromena={(n) => postaviPodesavanja({ cinijaPoDanu: n })} />
        <div className="prekidaci">
          <label className="prekidac">
            <input type="checkbox" role="switch" checked={pod.planirajDorucak} onChange={(e) => postaviPodesavanja({ planirajDorucak: e.target.checked })} />
            <span>Planiraj i doručak</span>
          </label>
          <label className="prekidac">
            <input type="checkbox" role="switch" checked={pod.planirajVeceru} onChange={(e) => postaviPodesavanja({ planirajVeceru: e.target.checked })} />
            <span>Planiraj i večeru</span>
          </label>
        </div>
      </section>

      <div className="akcije">
        <button type="button" className="dugme dugme-glavno" onClick={() => postaviPlan((p) => nasumicnoPopuni(p, recepti, pod))} disabled={recepti.length === 0}>
          Nasumično popuni nedelju
        </button>
        <button type="button" className="dugme" onClick={() => setCiscenje(true)} disabled={popunjeno === 0}>
          Očisti plan
        </button>
        <button type="button" className="dugme" aria-expanded={paletaOtvorena} aria-controls="paleta" onClick={() => setPaletaOtvorena((x) => !x)}>
          {paletaOtvorena ? 'Sakrij recepte za prevlačenje' : 'Prevuci recepte'}
        </button>
      </div>

      {paletaOtvorena && (
        <section id="paleta" className="kartica paleta" aria-label="Recepti za prevlačenje">
          <label className="polje">
            <span>Nađi recept</span>
            <input type="search" value={upit} onChange={(e) => setUpit(e.target.value)} />
          </label>
          <p className="sitno">Na telefonu zadrži prst na receptu pa ga prevuci na obrok. Tastaturom: razmak za podizanje, strelice, pa razmak za spuštanje.</p>
          <ul className="paleta-lista">
            {paleta.map((r) => (
              <Prevlaciv key={r.id} recept={r} />
            ))}
          </ul>
        </section>
      )}

      <div className="dani">
        {DANI.map((d) => {
          const porcije = porcijeZaDan(d.id, pod);
          return (
            <section key={d.id} className="kartica dan" aria-labelledby={`dan-${d.id}`}>
              <header className="dan-glava">
                <h2 id={`dan-${d.id}`}>{d.naziv}</h2>
                <p className="sitno">
                  za {d.pokriva.join(' + ').toLowerCase()} · {porcije} {porcijaRec(porcije)} po obroku
                </p>
              </header>
              {obroci.map((o) => {
                const slot = plan[d.id][o];
                return (
                  <SlotObroka
                    key={o}
                    cilj={{ dan: d.id, obrok: o }}
                    recept={slot.receptId ? poId.get(slot.receptId) : undefined}
                    porcije={porcije}
                    nosim={slot.nosim}
                    onIzaberi={() => setIzbor({ dan: d.id, obrok: o })}
                    onUkloni={() => postaviUPlan(d.id, o, null)}
                    onNosim={(v) => postaviNosimUPlanu(d.id, o, v)}
                  />
                );
              })}
              {obroci.some((o) => plan[d.id][o].nosim && plan[d.id][o].receptId) && (
                <p className="sitno">
                  Na posao:{' '}
                  {obroci.filter((o) => plan[d.id][o].nosim && plan[d.id][o].receptId).length * d.pokriva.length * pod.cinijaPoDanu}{' '}
                  {cinijaRec(obroci.filter((o) => plan[d.id][o].nosim && plan[d.id][o].receptId).length * d.pokriva.length * pod.cinijaPoDanu)}
                </p>
              )}
            </section>
          );
        })}
      </div>

      {popunjeno > 0 && (
        <div className="akcije">
          <Link to="/spisak" className="dugme dugme-glavno">
            Spisak za kupovinu
          </Link>
          <Link to="/kuvanje" className="dugme">
            Plan kuvanja
          </Link>
        </div>
      )}

      <DragOverlay>{vuce ? <div className="prevlaciv prevlaciv-senka">{vuce.naziv}</div> : null}</DragOverlay>

      <IzborRecepta
        otvoren={izbor !== null}
        naslov={izbor ? `${DANI.find((d) => d.id === izbor.dan)!.naziv} – ${OBROCI.find((o) => o.id === izbor.obrok)!.naziv.toLowerCase()}` : ''}
        recepti={recepti}
        obrok={izbor?.obrok}
        onIzaberi={(id) => izbor && postaviUPlan(izbor.dan, izbor.obrok, id)}
        onUkloni={izbor && plan[izbor.dan][izbor.obrok].receptId ? () => postaviUPlan(izbor.dan, izbor.obrok, null) : undefined}
        onZatvori={() => setIzbor(null)}
      />

      <Potvrda
        otvoren={ciscenje}
        naslov="Očisti plan?"
        poruka="Svi izabrani obroci za ovu nedelju biće uklonjeni."
        potvrdi="Očisti"
        opasno
        onOtkazi={() => setCiscenje(false)}
        onPotvrdi={() => {
          postaviPlan(() => prazanPlan());
          setCiscenje(false);
        }}
      />
    </DndContext>
  );
}

function opisCilja(c: Cilj | undefined): string {
  if (!c) return '';
  return `${DANI.find((d) => d.id === c.dan)!.naziv}, ${OBROCI.find((o) => o.id === c.obrok)!.naziv.toLowerCase()}`;
}
