import type { ButtonHTMLAttributes, ReactNode } from 'react';
import type { ProjectStatus } from '../../data/siteData';

type WlasciwosciPrzycisku = ButtonHTMLAttributes<HTMLButtonElement> & {
  wariant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'link';
  rozmiar?: 'maly' | 'zwykly' | 'duzy';
  ladowanie?: boolean;
};

export function Przycisk({ wariant = 'primary', rozmiar = 'zwykly', ladowanie = false, disabled, className = '', children, type = 'button', ...wlasciwosci }: WlasciwosciPrzycisku) {
  return <button {...wlasciwosci} type={type} className={`button ${wariant} przycisk--${rozmiar} ${className}`} disabled={disabled || ladowanie} aria-busy={ladowanie || undefined}>
    {ladowanie && <span className="przycisk__ladowanie" aria-hidden="true"/>}{children}
  </button>;
}

const grupyStatusow: Record<ProjectStatus, string> = {
  'Pomysł': 'planowany', 'Planowanie': 'planowany',
  'Przygotowanie': 'aktywny', 'W realizacji': 'aktywny', 'Testowanie': 'aktywny',
  'Dopracowywanie': 'aktywny', 'Rozwijany dalej': 'aktywny',
  'Wstrzymany': 'wstrzymany', 'Porzucony': 'wstrzymany', 'Ukończony': 'zakonczony',
};

export function StatusBadge({ status }: { status: ProjectStatus }) {
  return <span className={`status-projektu status-projektu--${grupyStatusow[status] ?? 'wstrzymany'}`}>{status}</span>;
}

export function PustyStan({ tytul, opis, children }: { tytul: string; opis?: string; children?: ReactNode }) {
  return <section className="pusty-stan" role="status"><h2>{tytul}</h2>{opis && <p>{opis}</p>}{children}</section>;
}
