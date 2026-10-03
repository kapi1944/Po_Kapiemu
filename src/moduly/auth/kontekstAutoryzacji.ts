import { createContext } from 'react';
import type { Uzytkownik } from './portAutoryzacji';

export type KontekstAutoryzacji = {
  uzytkownik: Uzytkownik | null;
  ladowanie: boolean;
  bladSesji: string;
  bladWylogowania: string;
  wylogowywanie: boolean;
  ponowSesje: () => Promise<void>;
  zaloguj: (email: string, haslo: string) => Promise<boolean>;
  wyloguj: () => Promise<void>;
};

export const kontekstAutoryzacji = createContext<KontekstAutoryzacji | null>(null);
