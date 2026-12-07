import { useEffect, useId, useRef, type ReactNode } from 'react';
import { IkonaX } from './Ikone';

type Props = {
  otvoren: boolean;
  naslov: string;
  onZatvori: () => void;
  children: ReactNode;
  dugmad?: ReactNode;
};

export function Modal({ otvoren, naslov, onZatvori, children, dugmad }: Props) {
  const id = useId();
  const ref = useRef<HTMLDivElement>(null);
  const prethodni = useRef<Element | null>(null);
  const zatvoriRef = useRef(onZatvori);
  zatvoriRef.current = onZatvori;

  useEffect(() => {
    if (!otvoren) return;
    prethodni.current = document.activeElement;
    const el = ref.current;
    const prvi = el?.querySelector<HTMLElement>('[data-autofocus]') ?? el?.querySelector<HTMLElement>('input, button, select, textarea');
    prvi?.focus();
    const h = (e: KeyboardEvent) => {
      if (e.key === 'Escape') zatvoriRef.current();
      if (e.key === 'Tab' && el) {
        const f = [...el.querySelectorAll<HTMLElement>('a[href], button, input, select, textarea')].filter((x) => !x.hasAttribute('disabled'));
        if (f.length === 0) return;
        const a = f[0];
        const z = f[f.length - 1];
        if (e.shiftKey && document.activeElement === a) {
          e.preventDefault();
          z.focus();
        } else if (!e.shiftKey && document.activeElement === z) {
          e.preventDefault();
          a.focus();
        }
      }
    };
    document.addEventListener('keydown', h);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', h);
      document.body.style.overflow = '';
      (prethodni.current as HTMLElement | null)?.focus?.();
    };
  }, [otvoren]);

  if (!otvoren) return null;
  return (
    <div className="modal-pozadina" onMouseDown={(e) => e.target === e.currentTarget && onZatvori()}>
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby={id} ref={ref}>
        <div className="modal-glava">
          <h2 id={id}>{naslov}</h2>
          <button type="button" className="dugme-ikona" aria-label="Zatvori" onClick={onZatvori}>
            <IkonaX />
          </button>
        </div>
        <div className="modal-telo">{children}</div>
        {dugmad && <div className="modal-dugmad">{dugmad}</div>}
      </div>
    </div>
  );
}

type PotvrdaProps = {
  otvoren: boolean;
  naslov: string;
  poruka: ReactNode;
  potvrdi: string;
  opasno?: boolean;
  onPotvrdi: () => void;
  onOtkazi: () => void;
};

/** Potvrda umesto window.confirm. */
export function Potvrda({ otvoren, naslov, poruka, potvrdi, opasno, onPotvrdi, onOtkazi }: PotvrdaProps) {
  return (
    <Modal
      otvoren={otvoren}
      naslov={naslov}
      onZatvori={onOtkazi}
      dugmad={
        <>
          <button type="button" className="dugme" onClick={onOtkazi} data-autofocus>
            Otkaži
          </button>
          <button type="button" className={opasno ? 'dugme dugme-opasno' : 'dugme dugme-glavno'} onClick={onPotvrdi}>
            {potvrdi}
          </button>
        </>
      }
    >
      <p>{poruka}</p>
    </Modal>
  );
}
