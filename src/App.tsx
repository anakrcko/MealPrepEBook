import { useEffect } from 'react';
import { NavLink, Route, Routes, useLocation } from 'react-router-dom';
import { IkonaFrizider, IkonaKalendar, IkonaKnjiga, IkonaKorpa, IkonaLonac, IkonaPlus } from './components/Ikone';
import { Recepti } from './pages/Recepti';
import { ReceptStrana } from './pages/Recept';
import { FormaRecepta } from './pages/FormaRecepta';
import { Frizider } from './pages/Frizider';
import { NedeljniPlan } from './pages/NedeljniPlan';
import { Spisak } from './pages/Spisak';
import { PlanKuvanja } from './pages/PlanKuvanja';

const MENI = [
  { to: '/', naziv: 'Recepti', kratko: 'Recepti', Ikona: IkonaKnjiga },
  { to: '/frizider', naziv: 'Šta imam u frižideru', kratko: 'Frižider', Ikona: IkonaFrizider },
  { to: '/plan', naziv: 'Nedeljni plan', kratko: 'Plan', Ikona: IkonaKalendar },
  { to: '/spisak', naziv: 'Spisak za kupovinu', kratko: 'Kupovina', Ikona: IkonaKorpa },
  { to: '/kuvanje', naziv: 'Plan kuvanja', kratko: 'Kuvanje', Ikona: IkonaLonac },
  { to: '/dodaj', naziv: 'Dodaj recept', kratko: 'Dodaj', Ikona: IkonaPlus },
];

export function App() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div className="aplikacija">
      <a href="#sadrzaj" className="preskoci" onClick={(e) => { e.preventDefault(); document.getElementById('sadrzaj')?.focus(); }}>
        Preskoči na sadržaj
      </a>
      <header className="zaglavlje">
        <div className="zaglavlje-unutra">
          <p className="logo">
            <span className="logo-znak" aria-hidden="true">
              <IkonaLonac size={22} />
            </span>
            Meal prep kuvarica
          </p>
          <nav aria-label="Glavni meni" className="meni-gore">
            {MENI.map(({ to, naziv }) => (
              <NavLink key={to} to={to} end={to === '/'} className="meni-stavka">
                {naziv}
              </NavLink>
            ))}
          </nav>
        </div>
      </header>

      <main id="sadrzaj" tabIndex={-1} className="sadrzaj">
        <Routes>
          <Route path="/" element={<Recepti />} />
          <Route path="/recept/:id" element={<ReceptStrana />} />
          <Route path="/dodaj" element={<FormaRecepta />} />
          <Route path="/izmeni/:id" element={<FormaRecepta />} />
          <Route path="/frizider" element={<Frizider />} />
          <Route path="/plan" element={<NedeljniPlan />} />
          <Route path="/spisak" element={<Spisak />} />
          <Route path="/kuvanje" element={<PlanKuvanja />} />
          <Route path="*" element={<Recepti />} />
        </Routes>
      </main>

      <nav aria-label="Glavni meni" className="meni-dole">
        {MENI.map(({ to, naziv, kratko, Ikona }) => (
          <NavLink key={to} to={to} end={to === '/'} className="meni-dole-stavka" aria-label={naziv}>
            <Ikona size={22} />
            <span aria-hidden="true">{kratko}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
