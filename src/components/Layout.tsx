import { useEffect, useRef, useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { KomunikatFunkcji } from './FeatureNotice';
import { SzybkieWyszukiwanie } from '../moduly/wyszukiwanie/SzybkieWyszukiwanie';
import { Icon } from './Icons';
import { FormularzLogowania } from '../moduly/auth/Autoryzacja';
import { useAutoryzacja } from '../moduly/auth/useAutoryzacja';
import { etykietaGlownejRoli } from '../moduly/auth/uprawnienia';

const nawigacjaGlowna = [
  ['/', 'Start', 'home'], ['/projekty', 'Projekty', 'projects'], ['/glosowania', 'Głosowania', 'vote'],
  ['/recenzje', 'Recenzje / Testy', 'reviews'], ['/kategorie', 'Kategorie', 'projects'], ['/tresci', 'Aktualności', 'content'],
  ['/wspolpraca', 'Współpraca', 'briefcase'], ['/spolecznosc', 'Społeczność', 'people'],
  ['/sprzet-i-polecane', 'Sprzęt i polecane', 'tool'], ['/faq', 'FAQ', 'help'],
] as const;

const nawigacjaUzytkownika = [
  ['/moje-projekty', 'Moje projekty', 'projects'], ['/obserwowane', 'Obserwowane', 'activity'],
  ['/zapisane', 'Zapisane', 'bookmark'], ['/moja-aktywnosc', 'Moja aktywność', 'activity'],
] as const;

type Motyw = 'system' | 'light' | 'dark';

function PozycjeNawigacji({ pozycje, zamknij }: { pozycje: readonly (readonly [string, string, string])[]; zamknij: () => void }) {
  return pozycje.map(([to, etykieta, ikona]) => <NavLink key={to} to={to} end={to === '/'} aria-label={etykieta} title={etykieta} className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`} onClick={zamknij}><Icon name={ikona} size={18}/><span>{etykieta}</span></NavLink>);
}

export function Layout() {
  const [motyw, ustawMotyw] = useState<Motyw>(() => {
    try {
      const zapis = localStorage.getItem('pk-theme');
      return zapis === 'system' || zapis === 'light' ? zapis : 'dark';
    } catch { return 'dark'; }
  });
  const [bladMagazynu, ustawBladMagazynu] = useState('');
  const [czyWyszukiwanieOtwarte, ustawCzyWyszukiwanieOtwarte] = useState(false);
  const [czyMobile, ustawCzyMobile] = useState(() => window.matchMedia?.('(max-width: 700px)').matches ?? false);
  const menu = useRef<HTMLElement>(null);
  const przyciskMenu = useRef<HTMLButtonElement>(null);
  const [menuMobilneOtwarte, ustawMenuMobilneOtwarte] = useState(false);
  const [widokKompaktowy, ustawWidokKompaktowy] = useState(false);
  const [czyLogowanieOtwarte, ustawCzyLogowanieOtwarte] = useState(false);
  const { uzytkownik, ladowanie, wyloguj, bladSesji, bladWylogowania, wylogowywanie, ponowSesje } = useAutoryzacja();

  useEffect(() => {
    const korzen = document.documentElement;
    if (motyw === 'system') korzen.removeAttribute('data-theme'); else korzen.setAttribute('data-theme', motyw);
    try { localStorage.setItem('pk-theme', motyw); ustawBladMagazynu(''); }
    catch { ustawBladMagazynu('Motyw zmieniono tylko na tej stronie. Zapis ustawienia jest niedostępny.'); }
  }, [motyw]);

  useEffect(() => {
    const zapytanie = window.matchMedia?.('(max-width: 700px)');
    if (!zapytanie) return;
    const zmienRozmiar = () => { ustawCzyMobile(zapytanie.matches); ustawMenuMobilneOtwarte(false); };
    zapytanie.addEventListener('change', zmienRozmiar);
    return () => zapytanie.removeEventListener('change', zmienRozmiar);
  }, []);

  useEffect(() => {
    if (!czyMobile || !menuMobilneOtwarte) return;
    const poprzedniOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const przyciskDoPrzywrocenia = przyciskMenu.current;
    menu.current?.querySelector<HTMLElement>('button, a')?.focus();
    const obsluzKlawisz = (zdarzenie: KeyboardEvent) => {
      if (zdarzenie.key === 'Escape') ustawMenuMobilneOtwarte(false);
      if (zdarzenie.key !== 'Tab') return;
      const elementy = Array.from(menu.current?.querySelectorAll<HTMLElement>('a, button:not(:disabled), summary') ?? []);
      const pierwszy = elementy[0];
      const ostatni = elementy.at(-1);
      if (zdarzenie.shiftKey && document.activeElement === pierwszy) { zdarzenie.preventDefault(); ostatni?.focus(); }
      else if (!zdarzenie.shiftKey && document.activeElement === ostatni) { zdarzenie.preventDefault(); pierwszy?.focus(); }
    };
    document.addEventListener('keydown', obsluzKlawisz);
    return () => {
      document.removeEventListener('keydown', obsluzKlawisz);
      document.body.style.overflow = poprzedniOverflow;
      przyciskDoPrzywrocenia?.focus();
    };
  }, [czyMobile, menuMobilneOtwarte]);

  const zmienMotyw = () => ustawMotyw(obecny => obecny === 'system' ? 'light' : obecny === 'light' ? 'dark' : 'system');
  const etykietaMotywu = motyw === 'system' ? 'System' : motyw === 'light' ? 'Jasny' : 'Ciemny';
  const zamknijMenu = () => ustawMenuMobilneOtwarte(false);
  const rolaKonta = uzytkownik ? etykietaGlownejRoli(uzytkownik.role) : '';

  return <div className={`app-shell ${widokKompaktowy ? 'is-compact' : ''}`}>
    <aside ref={menu} id="menu-glowne" inert={czyMobile && !menuMobilneOtwarte} className={`sidebar ${menuMobilneOtwarte ? 'is-open' : ''}`}>
      <div className="sidebar-scroll">
        <button type="button" className="zamkniecie-menu-mobilnego icon-button" aria-label="Zamknij menu nawigacji" onClick={zamknijMenu}>×</button>
        <div className="brand-block"><NavLink to="/" className="brand" onClick={zamknijMenu}><div className="brand-mark">PK</div><div className="brand-copy"><strong>Po Kapiemu</strong><span>Projekty. Testy. Konkrety.</span></div></NavLink></div>
        <p className="sidebar-caption">CENTRUM DOWODZENIA</p>
        <nav className="side-nav" aria-label="Główna nawigacja"><PozycjeNawigacji pozycje={nawigacjaGlowna} zamknij={zamknijMenu}/></nav>
        <div className="sidebar-separator"/>
        <p className="sidebar-caption">MOJE</p>
        <nav className="side-nav" aria-label="Nawigacja użytkownika"><PozycjeNawigacji pozycje={nawigacjaUzytkownika} zamknij={zamknijMenu}/></nav>
        <div className="sidebar-separator"/>
        <section className="support-mini" aria-label="Wsparcie Po Kapiemu"><Icon name="coffee" size={20}/><div><b>Wesprzyj rozwój</b><span>Postaw kawę Po Kapiemu</span></div><NavLink to="/wsparcie" aria-label="Zobacz możliwości wsparcia"><Icon name="arrow" size={16}/></NavLink></section>
        <NavLink className="sidebar-add" to="/dodaj-pomysl"><Icon name="plus" size={18}/><span>Dodaj pomysł</span></NavLink>
        <div className="sidebar-social" aria-label="Media społecznościowe"><a href="https://www.youtube.com" aria-label="YouTube"><span>YT</span></a><a href="https://www.github.com" aria-label="GitHub"><span>GH</span></a><NavLink to="/kontakt" aria-label="Kontakt"><Icon name="mail" size={15}/></NavLink></div>
        <button className="theme-switch" onClick={zmienMotyw} aria-label={`Zmień motyw. Obecnie: ${etykietaMotywu}`}><Icon name={motyw === 'dark' ? 'moon' : 'sun'} size={17}/><span>Motyw: {etykietaMotywu}</span></button>
        <section className="profil-autoryzacji" aria-label="Konto użytkownika">
          {ladowanie
            ? <span className="stan-ladowania-konta" role="status">Sprawdzanie sesji…</span>
            : uzytkownik
              ? <><span className="profile-avatar">{uzytkownik.nazwaWyswietlana.charAt(0)}</span><span className="profile-copy"><b>{uzytkownik.nazwaWyswietlana}</b><small>{rolaKonta}</small></span><button type="button" disabled={wylogowywanie} onClick={() => void wyloguj()}>{wylogowywanie ? 'Wylogowywanie…' : 'Wyloguj'}</button></>
              : <button type="button" onClick={() => { zamknijMenu(); ustawCzyLogowanieOtwarte(true); }}><span className="profile-avatar">?</span><span className="profile-copy"><b>{bladSesji ? 'Sesja niezweryfikowana' : 'Gość'}</b><small>Zaloguj się do konta</small></span><Icon name="arrow" size={15}/></button>}
        </section>
        <div className="mini-status"><span className="pulse-dot"/> Po Kapiemu · beta</div>
      </div>
    </aside>
    {menuMobilneOtwarte && <button className="mobile-overlay" aria-label="Zamknij menu" onClick={zamknijMenu}/>}
    <main className="main-area" inert={czyMobile && menuMobilneOtwarte}>
      <header className="topbar">
        <div className="topbar-view"><span>Widok</span><button className={widokKompaktowy ? 'active' : ''} onClick={() => ustawWidokKompaktowy(true)}>Kompaktowy</button><button className={widokKompaktowy ? '' : 'active'} onClick={() => ustawWidokKompaktowy(false)}>Pełny</button></div>
        <button type="button" className="topbar-search" aria-haspopup="dialog" aria-expanded={czyWyszukiwanieOtwarte} onClick={() => ustawCzyWyszukiwanieOtwarte(true)}><Icon name="search" size={16}/><span>Szukaj projektów, pomysłów…</span><kbd>Ctrl K</kbd></button>
        <div className="topbar-actions">
          <NavLink className="button primary compact topbar-add" to="/dodaj-pomysl"><Icon name="plus" size={16}/><span>Dodaj pomysł</span></NavLink>
          <KomunikatFunkcji klasaPrzycisku="topbar-theme" etykieta="Informacja o powiadomieniach" tytul="Powiadomienia" opis="Centrum powiadomień jest w przygotowaniu. Będzie zbierać ważne zmiany w projektach i aktywność."><Icon name="bell" size={17}/></KomunikatFunkcji>
          <button className="topbar-theme" onClick={zmienMotyw} aria-label={`Zmień motyw. Obecnie: ${etykietaMotywu}`}><Icon name={motyw === 'dark' ? 'moon' : 'sun'} size={17}/></button>
          {ladowanie
            ? <span className="stan-ladowania-konta stan-ladowania-konta--topbar" role="status">Sprawdzanie sesji…</span>
            : uzytkownik
              ? <details className="account-menu-wrap"><summary className="account-button" aria-label={`Menu konta: ${uzytkownik.nazwaWyswietlana}, ${rolaKonta}`}><Icon name="user" size={16}/><span><b>{uzytkownik.nazwaWyswietlana}</b><small>{rolaKonta}</small></span></summary><nav className="account-menu" aria-label="Menu konta"><NavLink to="/moje-projekty">Moje projekty</NavLink><NavLink to="/obserwowane">Obserwowane</NavLink><NavLink to="/zapisane">Zapisane</NavLink><NavLink to="/moja-aktywnosc">Moja aktywność</NavLink><button type="button" disabled={wylogowywanie} onClick={() => void wyloguj()}>{wylogowywanie ? 'Wylogowywanie…' : 'Wyloguj'}</button></nav></details>
              : <button className="account-button" type="button" onClick={() => ustawCzyLogowanieOtwarte(true)}><Icon name="user" size={16}/><span>Zaloguj się</span></button>}
        </div>
      </header>
      <header className="mobile-header"><NavLink to="/" className="mobile-brand"><span className="brand-mark small">PK</span><strong>Po Kapiemu</strong></NavLink><button type="button" className="icon-button mobile-search" aria-label="Otwórz wyszukiwanie" aria-haspopup="dialog" aria-expanded={czyWyszukiwanieOtwarte} onClick={() => ustawCzyWyszukiwanieOtwarte(true)}><Icon name="search"/></button><button ref={przyciskMenu} className="icon-button" aria-controls="menu-glowne" aria-expanded={menuMobilneOtwarte} onClick={() => ustawMenuMobilneOtwarte(!menuMobilneOtwarte)} aria-label={menuMobilneOtwarte ? 'Zamknij menu' : 'Otwórz menu'}><Icon name="menu"/></button></header>
      {bladSesji && <div className="komunikat-stanu-konta" role="alert"><p>{bladSesji}</p><button type="button" className="button secondary compact" disabled={ladowanie} onClick={() => void ponowSesje()}>{ladowanie ? 'Sprawdzanie sesji…' : 'Sprawdź sesję ponownie'}</button></div>}
      {czyMobile && ladowanie && <p className="komunikat-stanu-konta" role="status">Sprawdzanie sesji…</p>}
      {bladWylogowania && <p className="komunikat-stanu-konta" role="alert">{bladWylogowania}</p>}
      {bladMagazynu && <p className="komunikat-stanu-konta" role="status">{bladMagazynu}</p>}
      <Outlet/>
      {czyLogowanieOtwarte && <FormularzLogowania zamknij={() => ustawCzyLogowanieOtwarte(false)}/>}
    </main>
    <SzybkieWyszukiwanie otwarte={czyWyszukiwanieOtwarte} ustawOtwarte={ustawCzyWyszukiwanieOtwarte}/>
  </div>;
}
