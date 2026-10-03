import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { DostawcaAutoryzacji, FormularzLogowania } from './Autoryzacja';
import { useAutoryzacja } from './useAutoryzacja';

const osoba = { id:'konto', email:'osoba@example.com', nazwaWyswietlana:'Osoba', role:['uzytkownik'] };
const odpowiedz = (dane: unknown, status = 200) => new Response(JSON.stringify(dane), { status, headers:{ 'Content-Type':'application/json' } });

function ProbaKonta() {
  const { uzytkownik, ladowanie, bladSesji, bladWylogowania, ponowSesje, wyloguj } = useAutoryzacja();
  return <><p>{ladowanie ? 'Ładowanie' : bladSesji || uzytkownik?.nazwaWyswietlana || 'Gość'}</p><p>{bladWylogowania}</p><button onClick={() => void ponowSesje()}>Ponów</button><button onClick={() => void wyloguj()}>Wyloguj</button></>;
}

describe('awarie autoryzacji', () => {
  it('rozróżnia awarię sesji od gościa i pozwala ponowić odczyt', async () => {
    const pobierz = vi.fn().mockResolvedValueOnce(odpowiedz({}, 503)).mockResolvedValueOnce(odpowiedz({ uzytkownik:null }));
    vi.stubGlobal('fetch', pobierz);
    render(<DostawcaAutoryzacji><ProbaKonta/></DostawcaAutoryzacji>);
    expect(screen.getByText('Ładowanie')).toBeInTheDocument();
    expect(await screen.findByText(/Nie można sprawdzić sesji/)).toBeInTheDocument();
    expect(screen.queryByText('Gość')).not.toBeInTheDocument();
    fireEvent.click(screen.getByText('Ponów'));
    expect(await screen.findByText('Gość')).toBeInTheDocument();
  });

  it.each(['sieć', 'HTTP'])('nie usuwa konta po nieudanym wylogowaniu: %s', async rodzaj => {
    const pobierz = vi.fn().mockResolvedValueOnce(odpowiedz({ uzytkownik:osoba }));
    if (rodzaj === 'sieć') pobierz.mockRejectedValueOnce(new Error('offline'));
    else pobierz.mockResolvedValueOnce(odpowiedz({}, 500));
    pobierz.mockResolvedValueOnce(new Response(null, { status:204 }));
    vi.stubGlobal('fetch', pobierz);
    render(<DostawcaAutoryzacji><ProbaKonta/></DostawcaAutoryzacji>);
    await screen.findByText('Osoba');
    fireEvent.click(screen.getByText('Wyloguj'));
    await screen.findByText(/Nie udało się potwierdzić wylogowania/);
    expect(screen.getByText('Osoba')).toBeInTheDocument();
    fireEvent.click(screen.getByText('Wyloguj'));
    await screen.findByText('Gość');
  });

  it.each([401, 429, 502])('pokazuje właściwy błąd logowania HTTP %s', async status => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce(odpowiedz({ uzytkownik:null })).mockResolvedValueOnce(odpowiedz({}, status)));
    render(<DostawcaAutoryzacji><FormularzLogowania zamknij={vi.fn()}/></DostawcaAutoryzacji>);
    fireEvent.change(screen.getByLabelText('E-mail'), { target:{ value:'osoba@example.com' } });
    fireEvent.change(screen.getByLabelText('Hasło'), { target:{ value:'haslo-testowe' } });
    fireEvent.submit(screen.getByRole('button', { name:'Zaloguj się' }).closest('form')!);
    const komunikat = await screen.findByRole('alert');
    expect(komunikat).toHaveTextContent(status === 401 ? 'Nieprawidłowy' : status === 429 ? 'Zbyt wiele prób' : 'niedostępna');
    await waitFor(() => expect(screen.getByRole('button', { name:'Zaloguj się' })).toBeEnabled());
  });

  it('obsługuje odrzucenie sieci i niepoprawną odpowiedź sesji', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce(odpowiedz({ uzytkownik:{} })));
    render(<DostawcaAutoryzacji><ProbaKonta/></DostawcaAutoryzacji>);
    await screen.findByText(/Nie można sprawdzić sesji/);
    fireEvent.click(screen.getByText('Ponów'));
    await screen.findByText(/Nie można sprawdzić sesji/);
    expect(screen.queryByText('Gość')).not.toBeInTheDocument();
  });
  it.each(['sieć', 'format'])('logowanie obsługuje błąd %s i odblokowuje formularz', async rodzaj => {
    const pobierz = vi.fn().mockResolvedValueOnce(odpowiedz({ uzytkownik:null }));
    if (rodzaj === 'sieć') pobierz.mockRejectedValueOnce(new Error('offline'));
    else pobierz.mockResolvedValueOnce(odpowiedz({ uzytkownik:{} }));
    vi.stubGlobal('fetch', pobierz);
    render(<DostawcaAutoryzacji><FormularzLogowania zamknij={vi.fn()}/></DostawcaAutoryzacji>);
    fireEvent.change(screen.getByLabelText('E-mail'), { target:{ value:'osoba@example.com' } });
    fireEvent.change(screen.getByLabelText('Hasło'), { target:{ value:'haslo-testowe' } });
    fireEvent.submit(screen.getByRole('button', { name:'Zaloguj się' }).closest('form')!);
    expect(await screen.findByRole('alert')).toHaveTextContent('niedostępna');
    expect(screen.getByRole('button', { name:'Zaloguj się' })).toBeEnabled();
  });
});
