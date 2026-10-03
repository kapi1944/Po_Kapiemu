import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import App from './App';
import { AdapterComparisonPage } from './pages/AdapterComparisonPage';
import { porownanieAdapterowUsbCJack } from './moduly/porownania/daneAdapterowUsbCJack';

function ustawSesje(zalogowany = false) {
  vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ uzytkownik:zalogowany ? { id:'konto', email:'osoba@example.com', nazwaWyswietlana:'Osoba', role:['uzytkownik'] } : null }), { status:200 })));
}

describe('regresje widoków', () => {
  it('karta LAB daje link zalogowanemu', async () => {
    ustawSesje(true);
    window.history.replaceState({}, '', '/projekty');
    render(<App/>);
    expect(await screen.findByRole('link', { name:'Projekt LAB' })).toHaveAttribute('href', '/projekty/projekt-lab');
  });
  it('karta LAB nadal nie daje linku gościowi', async () => {
    ustawSesje();
    window.history.replaceState({}, '', '/projekty');
    render(<App/>);
    await screen.findAllByText('Gość');
    expect(screen.queryByRole('link', { name:'Projekt LAB' })).not.toBeInTheDocument();
  });
  it.each(['/projekty/videdit-studio', '/projekty/echo'])('jawnie obsługuje brak szczegółów %s', async sciezka => {
    ustawSesje();
    window.history.replaceState({}, '', sciezka);
    render(<App/>);
    expect(await screen.findByText('Szczegółowa dokumentacja tego projektu nie została jeszcze dodana.')).toBeInTheDocument();
    expect(screen.queryByRole('navigation', { name:'Sekcje projektu' })).not.toBeInTheDocument();
  });
  it('pusta lista projektów oferuje przywrócenie pełnej listy', async () => {
    ustawSesje();
    window.history.replaceState({}, '', '/projekty');
    render(<App/>);
    fireEvent.click(screen.getByRole('button', { name:'Zakończone' }));
    expect(screen.getByText('Brak projektów w wybranym filtrze.')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name:'Pokaż wszystkie projekty' }));
    expect(screen.getByRole('link', { name:'ECHO' })).toBeInTheDocument();
  });
  it('Start nie zasłania publicznych projektów ani recenzji i oznacza dane demo', async () => {
    ustawSesje();
    render(<App/>);
    await screen.findAllByText('Gość');
    expect(screen.getByRole('link', { name:'ECHO' })).toBeInTheDocument();
    expect(screen.getByText('DaVinci Resolve')).toBeInTheDocument();
    expect(screen.queryByText('Więcej treści po zalogowaniu')).not.toBeInTheDocument();
    expect(screen.getByText('Dane demonstracyjne · bez synchronizacji')).toBeInTheDocument();
    expect(screen.getByText('Witaj w Po Kapiemu.')).toBeInTheDocument();
    const metryka = screen.getByText('Do publikacji').closest('article');
    expect(metryka?.querySelector('b')).toHaveTextContent('1');
  });
  it('niedostępny magazyn nie blokuje Start i pokazuje ograniczenie zapisu motywu', async () => {
    ustawSesje();
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('odmowa'); });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('odmowa'); });
    render(<App/>);
    expect(await screen.findByText(/Zapis ustawienia jest niedostępny/)).toBeInTheDocument();
    expect(screen.getByRole('heading', { level:1 })).toBeInTheDocument();
  });
  it('bookmark przy odmowie zapisu pokazuje ograniczenie i zachowuje zmianę w pamięci', async () => {
    ustawSesje();
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('pełny'); });
    render(<App/>);
    fireEvent.click(screen.getByRole('button', { name:'Zapisz ECHO' }));
    expect(screen.getByRole('button', { name:'Usuń ECHO z zapisanych' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText(/Bookmark zmieniono tylko na tej stronie/)).toBeInTheDocument();
    await screen.findAllByText('Gość');
  });
  it('odmowa zapisu układu i wyróżnienia nie blokuje edycji', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ uzytkownik:{ id:'autor', email:'autor@example.com', nazwaWyswietlana:'Autor', role:['wlasciciel'] } }))));
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('pełny'); });
    window.history.replaceState({}, '', '/projekty/po-kapiemu');
    render(<App/>);
    fireEvent.click(await screen.findByRole('button', { name:'Edytuj układ sekcji' }));
    fireEvent.click(screen.getByRole('button', { name:'Przesuń sekcję Najważniejsze w dół' }));
    expect(screen.getByText(/Układ zmieniono tylko na tej stronie/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('region', { name:'Najważniejsze' }).querySelector('button[aria-pressed]')!);
    expect(screen.getByText(/Wyróżnienie zmieniono tylko na tej stronie/)).toBeInTheDocument();
  });
  it.each([0, 1])('porównanie z %s produktami nie udaje wyboru wielu', liczba => {
    const produkty = porownanieAdapterowUsbCJack.produkty;
    if (!liczba) vi.spyOn(porownanieAdapterowUsbCJack, 'produkty', 'get').mockReturnValue([]);
    render(<AdapterComparisonPage/>);
    expect(screen.getByRole('status')).toHaveTextContent('Porównanie wymaga co najmniej dwóch produktów');
    expect(screen.queryByRole('heading', { name:'Porównaj wybrane' })).not.toBeInTheDocument();
    expect(produkty).toHaveLength(1);
  });
});

describe('klawiatura wyszukiwania i menu', () => {
  it('umieszcza focus w polu, zawija Tab i Shift+Tab oraz przywraca element otwierający', async () => {
    ustawSesje();
    render(<App/>);
    const przycisk = screen.getByRole('button', { name:/Szukaj projektów/ });
    przycisk.focus();
    fireEvent.click(przycisk);
    const pole = screen.getByRole('textbox', { name:'Szukaj' });
    expect(pole).toHaveFocus();
    fireEvent.keyDown(pole, { key:'Tab', shiftKey:true });
    const ostatni = screen.getByRole('button', { name:'Otwórz wszystkie wyniki' });
    expect(ostatni).toHaveFocus();
    fireEvent.keyDown(ostatni, { key:'Tab' });
    expect(pole).toHaveFocus();
    fireEvent(pole.closest('dialog')!, new Event('cancel', { bubbles:true, cancelable:true }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(przycisk).toHaveFocus();
    fireEvent.keyDown(document, { key:'k', ctrlKey:true });
    expect(screen.getByRole('textbox', { name:'Szukaj' })).toHaveFocus();
    await waitFor(() => expect(screen.getByRole('dialog')).toHaveAttribute('open'));
  });
  it('na mobile udostępnia wyszukiwanie i zamyka menu Escape z powrotem focusu', async () => {
    ustawSesje();
    vi.stubGlobal('matchMedia', vi.fn(() => ({ matches:true, addEventListener:vi.fn(), removeEventListener:vi.fn() })));
    render(<App/>);
    const menu = document.getElementById('menu-glowne');
    expect(menu).toHaveAttribute('inert');
    const przycisk = screen.getByLabelText('Otwórz menu');
    fireEvent.click(przycisk);
    expect(menu).not.toHaveAttribute('inert');
    fireEvent.keyDown(document.activeElement!, { key:'Escape' });
    expect(menu).toHaveAttribute('inert');
    expect(przycisk).toHaveFocus();
    fireEvent.click(screen.getByLabelText('Otwórz wyszukiwanie'));
    expect(screen.getByRole('textbox', { name:'Szukaj' })).toHaveFocus();
  });
});
