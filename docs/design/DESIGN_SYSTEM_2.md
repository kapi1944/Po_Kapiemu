# Po Kapiemu — Design System 2.0

Etap 1, 2026-10-03. Fundament istniejącego interfejsu; bez rozpoczęcia Etapu 2.

## 1. Założenia

Zachowujemy React, lokalny CSS, Inter i Sora, pomarańczowy akcent oraz ciemny sidebar. System porządkuje prezentację bez zmiany routingu, modeli, uprawnień, danych i backendu. Poprawki Etapu 0.5 i wszystkie ich testy pozostają zachowane.

## 2. Design tokens

Źródło wartości: `src/index.css`. Wspólne reguły: `src/design-system.css`, importowane po istniejących stylach. Aliasami `--bg`, `--panel`, `--text`, `--line`, `--brand` posługują się obecne moduły. Aliasy wskazują tokeny semantyczne, a nie drugą paletę. `readability.css` korzysta teraz ze wspólnej skali.

## 3. Kolory

| Rola | Tokeny |
| --- | --- |
| Tła | `--tlo`, `--tlo-subtelne` |
| Powierzchnie | `--powierzchnia`, `--powierzchnia-hover`, `--powierzchnia-podniesiona` |
| Obramowanie | `--obramowanie`, `--obramowanie-mocne` |
| Tekst | `--tekst-glowny`, `--tekst-drugorzedny`, `--tekst-wyciszony`, `--tekst-odwrocony` |
| Akcent | `--akcent`, `--akcent-hover`, `--akcent-active`, `--akcent-tekst`, `--akcent-subtelny` |
| Komunikaty | `--sukces`, `--ostrzezenie`, `--blad`, `--informacja` i odpowiadające im subtelne tła |
| Focus | `--focus` |

Kategorie zachowują osobną paletę `technical/music/blocks/experimental`, odpowiadającą obecnym danym. Statusy mają niezależne tokeny `--status-{aktywny,planowany,wstrzymany,zakonczony}` oraz `-tlo`. Sidebar ma własne kolory dla stale ciemnej powierzchni.

## 4. Typografia

| Poziom | Rozmiar |
| --- | --- |
| display | płynne 30–48 px |
| h1 | płynne 28–40 px |
| h2 / h3 / h4 | 24 / 20 / 16 px |
| body-lg / body / body-sm | 18 / 16 / 14 px |
| caption / label | 12 / 14 px |

Inter: tekst i kontrolki; Sora: nagłówki. Interlinia tekstu 1.6, nagłówków 1.2. Wagi: tekst 400, etykieta 600, nagłówek 750. Długie akapity mają limit 68ch. Nie zwiększamy każdego tekstu lokalnego automatycznie: sekcje projektu zachowują istniejące korekty czytelności.

## 5. Spacing

`--odstep-xs/sm/md/lg/xl/2xl/3xl`: 4/8/12/16/24/32/48 px. Karty: 24 px na desktopie, 16 px na mobile; wnętrza kart projektu i publikacji: 16 px. Odstęp sekcji: 32 px; formularze i główne siatki: 16 px; ikona–tekst: 8 px.

## 6. Radius

`--promien-maly/sredni/duzy/pelny`: 6/10/16/999 px. Pola używają małego, przyciski średniego, karty i dialogi dużego, badge pełnego. Dekoracyjne grafiki i historyczne style lokalne nie zostały globalnie przepisane.

## 7. Elevation

`--cien-maly/sredni/duzy`: karta / karta interaktywna i popover / dialog. Jasny motyw ma delikatniejsze cienie. Zwykłe sekcje nie unoszą się przy hover; karta projektu z linkiem może wyróżnić obramowanie i cień.

## 8. Komponenty

`src/components/ui/ElementyUI.tsx` zawiera tylko używane elementy:

- `Przycisk`: logowanie i reset pustej listy projektów.
- `StatusBadge`: karta projektu i jego metadane.
- `PustyStan`: pusta lista projektów, brak szczegółów, brak frazy/wyników wyszukiwania.

Istniejące natywne pola, karty, menu, blokady gościa i dialogi korzystają ze wspólnych reguł CSS. Nie dodano nieużywanych komponentów, bibliotek, toastów ani integracji.

## 9. Warianty

`Przycisk`: primary, secondary, ghost, danger, link; rozmiary maly, zwykly, duzy. Warianty są częścią jednego istniejącego kontraktu przycisku, bez dodatkowych ekranów demonstracyjnych. Domyślny typ to button; wysyłanie formularza wymaga type=submit. Istniejące linki `.button` pozostają linkami.

## 10. Stany interakcji

Przycisk ma hover, active, focus-visible, disabled i loading. Loading blokuje ponowne kliknięcie, ustawia aria-busy i zachowuje etykietę. Disabled nie sugeruje działania poprzez animację. Pola zachowują label, required, natywną walidację, placeholder i disabled; aria-invalid oraz user-invalid mają obramowanie błędu. Nie przypisujemy błędu infrastruktury do konkretnego pola hasła.

## 11. Light/dark

Oba motywy definiują całą paletę semantyczną, statusy i cienie. `data-theme` nadal obsługuje ręczny wybór, a prefers-color-scheme wybór systemowy. Nie zmieniano odczytu/zapisu motywu ani obsługi awarii localStorage. Sidebar zachowuje ciemne tło i kontrastujący akcent również w light mode.

## 12. Accessibility

Czytelny focus 3 px, etykiety istniejących przycisków ikonowych, native button/select/input/dialog. Natywne showModal, Escape, focus trap wyszukiwania, powrót focusu i inert menu mobilnego pozostają bez zmian. Reduced motion obejmuje istniejące animacje i wskaźnik loading. Błędy mają tekst i zachowane role alert; brak danych rolę status. Nie deklarujemy pełnej zgodności WCAG ani testu czytnika ekranu.

## 13. Responsywność

Zachowane breakpointy aplikacji. Długie nazwy i badge zawijają tekst, pola mają min-width:0, toolbar może zawijać kontrolki. Mobile: główne przyciski ikonowe minimum 44 px; dialogi dopasowane do dostępnej wysokości, tekst pól 16 px. Tabele zachowują lokalne przewijanie. Bez zmiany architektury nawigacji.

## 14. Zasady statusów

StatusBadge wyświetla dokładne istniejące brzmienie. Pomysł/Planowanie → planowany; Przygotowanie/W realizacji/Testowanie/Dopracowywanie/Rozwijany dalej → aktywny; Wstrzymany/Porzucony → wstrzymany; Ukończony → zakonczony. Mapowanie służy wyłącznie prezentacji. Panel statusu ogólnego korzysta z tej samej rodziny kolorów. Nie zmieniono modelu ani filtrów.

## 15. Czego nie robić

Nie używać palety kategorii do błędów auth, czerwonego statusu jako automatycznego błędu, div jako przycisku, outline:none bez zamiennika, hover sugerującego klikalność statycznej sekcji ani fikcyjnych danych do wypełnienia pustych widoków. Nie tworzyć kolejnej palety kolorów w module.

## 16. Zmigrowane elementy

Layout: focus, przyciski ikonowe, kolorystyka sidebaru, komunikat sesji i przycisk ponowienia. Karty projektów i statusy; formularz logowania i jego submit; puste stany listy, szczegółów i wyszukiwania. CSS obejmuje obecne karty dashboardu/publikacji, formularze kontaktu/planu/komentarzy, native select, wyszukiwarkę, popovery i galerię. Migracja dotyczy prezentacji, bez przebudowy tych modułów.

## 17. Weryfikacja i odłożone prace

Szybki smoke: 1440×900 i 375×812, dark i light; Start, Projekty, Po Kapiemu, login i search. Brak poziomego overflow dokumentu; wyszukiwanie adapter daje dwa wyniki. Shift+Tab pozostaje w dialogu, Escape zamyka i przywraca focus. Dialog logowania mieści się na mobile. Jeden zapisany dowód: `smoke-mobile-dark.jpg`.

Backend lokalnie niedostępny: sprawdzono rzeczywisty komunikat awarii, nie udane logowanie z PostgreSQL. Fizyczny telefon, czytnik ekranu, pełny audyt kontrastu, zoom i pozostałe szerokości odłożono zgodnie z oszczędnym zakresem kontynuacji. Lokalne dekoracje i wszystkie historyczne style nie zostały masowo przeniesione. Nawigacja 2.0, Start 2.0, Projects 2.0, Project Details 2.0 i Search 2.0 pozostają na później. Etapu 2 nie rozpoczęto.

Końcowy przebieg: lint PASS; typecheck PASS; build PASS; test 86/86 (8 plików, w tym API/backend); check:server PASS; check:encoding PASS. Zachowano wszystkie 83 testy bazowe, dodano tylko 3 testy zachowania Przycisku. Po kontroli usunięto wyłącznie nadmiarowe puste linie na końcach plików.
