import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Przycisk } from './ElementyUI';

describe('Przycisk — zachowanie', () => {
  it('domyślnie nie wysyła formularza i przekazuje kliknięcie', () => {
    const klikniecie = vi.fn();
    render(<Przycisk onClick={klikniecie}>Zapisz</Przycisk>);
    const przycisk = screen.getByRole('button', { name: 'Zapisz' });
    expect(przycisk).toHaveAttribute('type', 'button');
    fireEvent.click(przycisk);
    expect(klikniecie).toHaveBeenCalledOnce();
  });

  it('disabled blokuje kliknięcie', () => {
    const klikniecie = vi.fn();
    render(<Przycisk disabled onClick={klikniecie}>Zapisz</Przycisk>);
    fireEvent.click(screen.getByRole('button', { name: 'Zapisz' }));
    expect(klikniecie).not.toHaveBeenCalled();
  });

  it('ładowanie blokuje kolejne wysłanie, zachowuje etykietę i kończy blokadę', () => {
    const klikniecie = vi.fn();
    const { rerender } = render(<Przycisk type="submit" ladowanie onClick={klikniecie}>Logowanie…</Przycisk>);
    const przycisk = screen.getByRole('button', { name: 'Logowanie…' });
    expect(przycisk).toBeDisabled();
    expect(przycisk).toHaveAttribute('aria-busy', 'true');
    expect(przycisk).toHaveAttribute('type', 'submit');
    fireEvent.click(przycisk);
    expect(klikniecie).not.toHaveBeenCalled();
    rerender(<Przycisk type="submit" onClick={klikniecie}>Zaloguj się</Przycisk>);
    expect(przycisk).toBeEnabled();
    expect(przycisk).not.toHaveAttribute('aria-busy');
  });
});
