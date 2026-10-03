import { type FormEvent, type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { kontekstAutoryzacji, type KontekstAutoryzacji } from './kontekstAutoryzacji';
import type { Uzytkownik } from './portAutoryzacji';
import { useAutoryzacja } from './useAutoryzacja';
import { Przycisk } from '../../components/ui/ElementyUI';

const komunikatNiedostepnosci = 'Usługa logowania jest niedostępna. Spróbuj ponownie.';

async function pobierzUzytkownika(odpowiedz: Response, dopuszczalnyGosc: boolean) {
  const dane = await odpowiedz.json();
  const osoba = dane?.uzytkownik;
  if (dopuszczalnyGosc && osoba === null) return null;
  if (!osoba || typeof osoba.id !== 'string' || !osoba.id || typeof osoba.email !== 'string'
    || typeof osoba.nazwaWyswietlana !== 'string' || !Array.isArray(osoba.role)
    || !osoba.role.every((rola: unknown) => typeof rola === 'string')) throw new Error(komunikatNiedostepnosci);
  return osoba as Uzytkownik;
}

export function DostawcaAutoryzacji({ children: dzieci }: { children: ReactNode }) {
  const [uzytkownik, ustawUzytkownika] = useState<Uzytkownik | null>(null);
  const [ladowanie, ustawLadowanie] = useState(true);
  const [bladSesji, ustawBladSesji] = useState('');
  const [bladWylogowania, ustawBladWylogowania] = useState('');
  const [wylogowywanie, ustawWylogowywanie] = useState(false);
  const numerOperacji = useRef(0);

  const ponowSesje = useCallback(async () => {
    const numer = ++numerOperacji.current;
    ustawLadowanie(true);
    ustawBladSesji('');
    try {
      const odpowiedz = await fetch('/api/auth/session', { credentials: 'same-origin', signal: AbortSignal.timeout(10000) });
      if (!odpowiedz.ok) throw new Error(komunikatNiedostepnosci);
      const osoba = await pobierzUzytkownika(odpowiedz, true);
      if (numer === numerOperacji.current) ustawUzytkownika(osoba);
    } catch {
      if (numer === numerOperacji.current) ustawBladSesji('Nie można sprawdzić sesji. Usługa logowania jest niedostępna.');
    } finally {
      if (numer === numerOperacji.current) ustawLadowanie(false);
    }
  }, []);

  useEffect(() => {
    const operacje = numerOperacji;
    void ponowSesje();
    return () => { operacje.current++; };
  }, [ponowSesje]);

  const wartosc = useMemo<KontekstAutoryzacji>(() => ({
    uzytkownik,
    ladowanie,
    bladSesji,
    bladWylogowania,
    wylogowywanie,
    ponowSesje,
    zaloguj: async (email, haslo) => {
      try {
        const odpowiedz = await fetch('/api/auth/login', {
          method: 'POST',
          credentials: 'same-origin',
          signal: AbortSignal.timeout(10000),
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, haslo }),
        });
        if (odpowiedz.status === 401) return false;
        if (odpowiedz.status === 429) throw new Error('Zbyt wiele prób logowania. Spróbuj ponownie za kilka minut.');
        if (!odpowiedz.ok) throw new Error(komunikatNiedostepnosci);
        const osoba = await pobierzUzytkownika(odpowiedz, false);
        numerOperacji.current++;
        ustawUzytkownika(osoba);
        ustawLadowanie(false);
        ustawBladSesji('');
        ustawBladWylogowania('');
        return true;
      } catch (blad) {
        throw new Error(blad instanceof Error && blad.message.startsWith('Zbyt wiele') ? blad.message : komunikatNiedostepnosci);
      }
    },
    wyloguj: async () => {
      ustawWylogowywanie(true);
      ustawBladWylogowania('');
      try {
        const odpowiedz = await fetch('/api/auth/logout', { method: 'POST', credentials: 'same-origin', signal: AbortSignal.timeout(10000) });
        if (odpowiedz.status !== 204) throw new Error();
        numerOperacji.current++;
        ustawUzytkownika(null);
        ustawLadowanie(false);
        ustawBladSesji('');
      } catch {
        ustawBladWylogowania('Nie udało się potwierdzić wylogowania. Spróbuj ponownie.');
      } finally {
        ustawWylogowywanie(false);
      }
    },
  }), [ladowanie, uzytkownik, bladSesji, bladWylogowania, wylogowywanie, ponowSesje]);

  return <kontekstAutoryzacji.Provider value={wartosc}>{dzieci}</kontekstAutoryzacji.Provider>;
}

export function FormularzLogowania({ zamknij }: { zamknij: () => void }) {
  const { zaloguj } = useAutoryzacja();
  const [email, ustawEmail] = useState('');
  const [haslo, ustawHaslo] = useState('');
  const [blad, ustawBlad] = useState('');
  const [wysylanie, ustawWysylanie] = useState(false);
  const okno = useRef<HTMLDialogElement>(null);
  const elementOtwierajacy = useRef<HTMLElement | null>(document.activeElement as HTMLElement | null);

  useEffect(() => {
    const dialog = okno.current;
    const elementDoPrzywrocenia = elementOtwierajacy.current;
    if (!dialog) return;
    const poprzedniOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    if (!dialog.open) dialog.showModal();
    return () => {
      if (dialog.open) dialog.close();
      document.body.style.overflow = poprzedniOverflow;
      elementDoPrzywrocenia?.focus();
    };
  }, []);

  const obsluzWyslanie = async (zdarzenie: FormEvent<HTMLFormElement>) => {
    zdarzenie.preventDefault();
    ustawWysylanie(true);
    ustawBlad('');
    try {
      if (await zaloguj(email, haslo)) { zamknij(); return; }
      ustawBlad('Nieprawidłowy e-mail lub hasło.');
    } catch (blad) {
      ustawBlad(blad instanceof Error ? blad.message : komunikatNiedostepnosci);
    } finally {
      ustawWysylanie(false);
    }
  };

  return <dialog
    ref={okno}
    className="okno-logowania"
    aria-labelledby="tytul-logowania"
    onCancel={zdarzenie => { zdarzenie.preventDefault(); zamknij(); }}
    onClick={zdarzenie => { if (zdarzenie.target === zdarzenie.currentTarget) zamknij(); }}
  >
    <form className="formularz-logowania" onSubmit={obsluzWyslanie} aria-busy={wysylanie} aria-describedby={blad ? 'blad-logowania' : undefined}>
      <button className="formularz-logowania__zamknij" type="button" aria-label="Zamknij" onClick={zamknij}>×</button>
      <span className="section-kicker">STREFA UŻYTKOWNIKA</span>
      <h2 id="tytul-logowania">Zaloguj się</h2>
      <p>Podaj dane swojego konta.</p>
      <label>E-mail<input type="email" autoComplete="email" maxLength={254} value={email} onChange={zdarzenie => ustawEmail(zdarzenie.target.value)} required autoFocus/></label>
      <label>Hasło<input type="password" autoComplete="current-password" maxLength={72} value={haslo} onChange={zdarzenie => ustawHaslo(zdarzenie.target.value)} required/></label>
      {blad && <p id="blad-logowania" className="formularz-logowania__blad" role="alert">{blad}</p>}
      <Przycisk type="submit" ladowanie={wysylanie}>{wysylanie ? 'Logowanie…' : 'Zaloguj się'}</Przycisk>
    </form>
  </dialog>;
}
