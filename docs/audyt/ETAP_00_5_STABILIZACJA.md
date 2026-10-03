# Po Kapiemu — Etap 0.5: stabilizacja po audycie

Data: **2026-10-03**. Zakres: lokalne naprawy potwierdzonych błędów obecnego demonstratora. Nie rozpoczęto Etapu 1, nie wdrażano Design Systemu 2.0 ani nowych integracji.

## Stan repozytorium i źródła

- Na początku: `main`, HEAD `d644040`, jedynie nieśledzona dokumentacja `docs/audyt/` z Etapu 0. Nie było zmian użytkownika w kodzie.
- Zgodnie z poleceniem zachowano raport i wszystkie dowody, zapisując je w lokalnym commicie **`8cf9373` — `docs: zapisz audyt etapu 0 i dowody`**.
- Naprawy: gałąź **`codex/etap-00-5-stabilizacja`**, zmiany pozostawiono do przeglądu w working tree. Bez push, wdrożenia i commitu napraw.
- Przeczytano [audyt Etapu 0](ETAP_00_AUDYT.md), zapis kontroli, przegląd widoków i obejrzano 13 wskazanych zrzutów. Implementacje i istniejące testy porównano z ustaleniami audytu.
- Stan „przed” pochodzi z odtworzeń Etapu 0 oraz ponownej analizy aktualnych ścieżek kodu. Nowe regresje i smoke test potwierdzają stan „po”; nie deklarujemy uruchomienia nowych testów na historycznym checkoutcie.

## Problemy P01–P14

Legenda: 🟢 naprawione w obecnym zakresie; 🟠 częściowo rozwiązane; 🔴 aktywne; 🔵 świadomie odłożone. Zielony status błędu nie oznacza kompletnego portalu produkcyjnego.

| ID / problem | Status przed i przyczyna | Zastosowana poprawka | Test zabezpieczający / dowód | Status po |
| --- | --- | --- | --- | --- |
| P01 — Do publikacji | 🔴 `contentItems.length` liczył cztery opublikowane materiały | Funkcja `policzMaterialyDoPublikacji` oblicza kolejkę ze źródłowych statusów treści publicznych i redakcyjnych oraz statusów platform. Kolejka obejmuje szkice, zaplanowane i gotowe; nie obejmuje pomysłów i już opublikowanych. Obecnie: **1 istniejący szkic redakcyjny**, bez wymyślania danych | `workflowPublikacji.test.ts`: wszystkie statusy, publikacje platformowe i bieżące zbiory; `Stabilizacja.test.tsx`: metryka Start | 🟢 |
| P02 — błędne Ty | 🔴 Porównanie dwóch `undefined` dawało true | Wymagany niepusty identyfikator aktualnego konta i zgodny `autorId`. Ta sama korekta zabezpiecza widoczność oczekujących komentarzy bez identyfikatora przed gościem | `komponentyProjektu.test.tsx`: gość, rzeczywisty autor, obcy autor, oczekujący wpis bez ID; smoke: Kapi bez Ty | 🟢 |
| P03 — focus wyszukiwania | 🔴 Pozorny modal bez izolacji tła i powrotu focusu | Natywny `dialog.showModal()` i portal poza ukrytym topbarem. Focus w polu, zawijanie Tab/Shift+Tab, Escape, zamknięcie poza paletą i powrót do otwierającego. Zachowano indeks i istniejące wyniki | `Stabilizacja.test.tsx`; przeglądarka: oba kierunki Tab zostają w dialogu, Escape i powrót, Ctrl+K; zrzuty 01/04 | 🟢 |
| P04 — link LAB | 🔴 Karta sprawdzała tylko `locked`, niezależnie od sesji | Karta uwzględnia rzeczywiste konto. Gość nadal nie ma linku LAB; potwierdzona sesja otrzymuje link, zgodnie z widokiem szczegółów | `Stabilizacja.test.tsx`: sesja i gość; zachowane istniejące testy bezpośredniego dostępu | 🟢 |
| P05 — wyszukiwanie mobile | 🔴 Jedyny przycisk znajdował się w ukrytym topbarze | Przycisk z lupą w istniejącym mobile header, otwierający ten sam dialog co desktop. Jeden stan i jeden modal | Test mobile w `Stabilizacja.test.tsx`; smoke 390×844: otwarcie, wyniki, zamknięcie i powrót focusu; 04/05 | 🟢 |
| P06 — awarie auth / logout | 🔴 Błąd sesji udawał gościa, błędy login udawały złe hasło, logout zawsze usuwał konto; backend tłumił błąd DELETE | Jawny loading, stan sesji niezweryfikowanej, komunikat i ponowienie. Login: 401 = dane, 429 = limit, sieć/5xx/nieprawidłowa odpowiedź = niedostępność. Limit czasu 10 s. Ochrona przed nadpisaniem nowszej sesji przez starszy odczyt. Logout zachowuje konto do odpowiedzi 204; przy awarii informuje, że nie może potwierdzić wylogowania. Backend przy błędzie DELETE zwraca ogólny 500 i nie potwierdza logout ani nie kasuje cookie | `Autoryzacja.test.tsx`: sesja, retry, 401/429/502, sieć/format, nieudany logout i udane ponowienie; API: błąd DELETE; smoke rzeczywistego 502, retry i login; 02 | 🟢 — implementacja; prawdziwa DB nadal do próby |
| P07 — niespójne blokady Start | 🔴 Blokada zależała od indeksu karty, choć te same treści były publiczne w listach i wyszukiwaniu | Start uwzględnia rzeczywiste `locked` projektu oraz `access` publikacji; aktualne publiczne recenzje są dostępne jak w hubie. Zachowano blokadę LAB i demonstrację planu dla konta. Nie tworzono nowego systemu dostępu | Test Start: ECHO, DaVinci i publiczne publikacje nie są zasłonięte; testy blokady LAB | 🟢 dla bieżących danych. Serwerowa ochrona przyszłych prywatnych danych: 🔵 |
| P08 — wyjątki storage | 🔴 Odczyt układu i motywu oraz zapisy propagowały odmowę/limit; UI sugerował trwałość | Odczyty układu i dojrzałości obejmują także pobranie magazynu. Domyślne wartości przy błędzie. Zapisy motywu, bookmarków, układu, wyróżnień, komentarzy, głosów i dojrzałości zachowują lokalny stan i pokazują ograniczenie trwałości. Nieudany zapis migracji nie usuwa odczytanych komentarzy/dojrzałości | Testy: odmowa odczytu, pełny magazyn dla każdego wymienionego rodzaju zapisu; dotychczasowe migracje i izolacja pozostają testowane | 🟢 odporność na awarie; persystencja serwerowa: 🔵 |
| P09 — duże body | 🔴 Parser 10 kb zgłaszał `entity.too.large`, ogólny handler dawał 500 | Jawna odpowiedź **413** z publicznym komunikatem, bez stack trace | API: 11 kb, 413, treść odpowiedzi i brak zapytań DB | 🟢 |
| P10 — brakujące pliki | 🔴 Fallback HTML dla wszystkich GET akceptujących HTML, także PDF i assets | Po `express.static` żądania z rozszerzeniem oraz `/assets` otrzymują 404, API nadal ma własne 404. Trasy SPA pozostają obsługiwane przez index; nie zmieniano routera | API z izolowanym katalogiem HTML: PDF/JS/asset bez rozszerzenia/API → JSON 404; trzy deep-linki → HTML 200; POST → 404. Fixture nie wymaga wcześniejszego builda | 🟢 |
| P11 — pusta lista | 🟠 Poprawny filtr dawał tylko licznik 0 | Komunikat braku projektów i przycisk przywracający wszystkie | `Stabilizacja.test.tsx`; smoke filtra i resetu | 🟢 |
| P12 — menu mobile / focus | 🔴 Przesunięty sidebar pozostawał aktywny, Escape nie zamykał | Zamknięty sidebar jest `inert` na mobile. Otwarte menu wyłącza tło, ustawia focus, zawija klawiaturę, blokuje scroll, ma przycisk zamknięcia i Escape. Przy zamknięciu wraca focus; zmiana breakpointu zamyka menu | Test stanu inert/Escape; smoke: focus przy zamknięciu, inert tła i sidebaru, nawigacja Projekty zamyka menu | 🟢 |
| P13 — tekst na tablecie | 🟠 Zawijanie kilku linii w przycisku 35 px | Lokalny `min-width`, jedna linia i ellipsis etykiety; bez zmiany nawigacji lub design systemu | Przeglądarka 768×1024: `white-space: nowrap`, wysokość 35 px, brak poziomego przepełnienia dokumentu; zrzut 06. Nie tworzono pozornego testu layoutu w jsdom | 🟢 |
| P14 — mylące copy | 🔴 Stałe powitanie Kapi, synchronizacja teraz, od ostatniej wizyty, NA ŻYWO i przyszłe logowanie | Powitanie z rzeczywistej sesji lub neutralne. Dane/aktywności/feed/głosowanie/harmonogram oznaczone jako przykładowe, bez obietnicy synchronizacji. Społeczność rozróżnia istniejące logowanie i przyszły profil. Formularz współpracy ma informację przed wysłaniem; plan podaje faktyczny czas życia zmian | Test Start i przegląd copy w kodzie; smoke Start; 05/06 | 🟢 copy. Rzeczywista synchronizacja/feed: 🔵 |

## Brak danych i elementy demonstracyjne

| Obszar | Stan przed | Zmiana i zabezpieczenie | Stan po |
| --- | --- | --- | --- |
| Szczegóły 3/5 projektów | 🟠 Nagłówek/opis, brak szczegółów, bez awarii | Jawny komunikat braku dokumentacji. Nie dodano fikcyjnych sekcji. Test VidEdit/ECHO, zachowane testy LAB; smoke ECHO | 🟢 bezpieczna obsługa braku; uzupełnienie treści 🔵 |
| Porównanie 0/1 produktu | 🟠 Mechanika selekcji 2–5 sugerowała osiągalne porównanie | Komunikat minimum dwóch produktów; selekcja wielu pokazywana dopiero przy ≥2. Tabela/filtry pozostają, 0 ma pusty wynik. Oceny/werdykty oznaczone demo. Testy 0/1 bez dopisywania produktów; smoke 1 | 🟢 obsługa braku; pełne porównanie 🔵 |
| Komentarze, reakcje, zgłoszenia | 🟠 Lokalna demonstracja i nieprawdziwe potwierdzenie zapisu zgłoszenia | Jawny zakres w przeglądarce; zgłoszenie nie twierdzi, że jest zapisane/wysłane. Potwierdzenie komentarza dotyczy lokalnego dodania | 🟠 mechanika demo; serwer i moderacja 🔵 |
| Bookmarki, głosy, dojrzałość, układ | 🟠 LocalStorage | Zachowane, z komunikatami awarii. Bez migracji do backendu | 🟠 dane jednej przeglądarki |
| Formularze / plan publikacji | 🟠 Pamięć React | Zachowane. Wyjaśniono brak wysyłki, brak wpływu na listę publikacji i utratę po wyjściu | 🟠 demonstratory |
| Pełne recenzje/PDF/media, konto osobiste, profile, rejestracja/reset, powiadomienia, administracja, wsparcie/płatności | 🔵 Brak treści/API lub jawne placeholdery | Nie dodawano treści ani integracji, zgodnie z granicą etapu | 🔵 odłożone do zaplanowanych etapów tych modułów |

## Smoke test przeglądarkowy

Testowano aktualny Vite na `127.0.0.1:5173`, bez mockowania sieci w przeglądarce. Backend nadal nie ma `DATABASE_URL`; rzeczywiste 502 wykorzystano do sprawdzenia stanu niedostępności. Udane auth i błędy DB zweryfikowano automatycznie na kontrolowanym API, nie na rzeczywistym PostgreSQL.

| Próba | Wynik |
| --- | --- |
| Desktop 1440×900 — Start | Neutralne powitanie, dane demo, licznik 1, publiczne projekty |
| Desktop — wyszukiwanie | `adapter` daje dwa istniejące wyniki; focus w polu, Shift+Tab → ostatni, Tab → pole; oba wewnątrz dialogu |
| Keyboard | Ctrl+K otwiera; Escape zamyka; focus wraca do przycisku |
| Desktop — auth/error/retry | Awaria sesji jawna, ponowienie dostępne; submit fikcyjnych danych testowych pokazuje niedostępność usługi, nie złe hasło |
| Desktop — komentarze | Gość widzi `Kapi · Autor projektu`, bez Ty; informacja o demonstracji |
| Desktop — Projekty | Zakończone: komunikat + reset; ECHO: komunikat braku szczegółów |
| Porównanie | Jeden rzeczywisty wpis w zbiorze, jawny brak pary, bez udawania selekcji wielu |
| Mobile 390×844 | Lupa dostępna, ten sam dialog i wyniki; Escape i powrót focusu do lupy |
| Mobile — menu | Po otwarciu focus na zamknięciu, main inert; Escape zamyka i przywraca focus; zamknięty sidebar inert; wejście do Projektów zamyka menu |
| Tablet 768×1024 | Przycisk 35 px, etykieta w jednej linii, dokument bez przepełnienia poziomego |
| Konsola | Odczyty warn/error: pusta lista. Proxy zgłasza znane ECONNREFUSED/502 z braku backendu; nie jest to nowa regresja JS ani potwierdzenie działającego backendu |

Dowody: [desktop search](dowody-00-5/01-wyszukiwanie-desktop.jpg), [auth](dowody-00-5/02-auth-niedostepny.jpg), [porównanie](dowody-00-5/03-porownanie-jeden-produkt.jpg), [mobile search](dowody-00-5/04-wyszukiwanie-mobile.jpg), [mobile Start](dowody-00-5/05-start-mobile.jpg), [tablet](dowody-00-5/06-tablet.jpg). Zrzuty obejrzano; viewport i rozmiar JPEG mogą się różnić.

## Testy regresji i QA

Dodano **42 przypadki**: 10 API, 9 auth UI, 3 kolejki publikacji, 7 komentarzy/storage, 13 widoków/klawiatury. Łącznie **83 testy w 7 plikach**, w tym **22 backend/API**. Zachowano dotychczasowe 41 testów; nie zmieniano ich oczekiwań dla uzyskania zielonego wyniku. Nowe testy UI korzystają z jsdom; faktyczne CSS, natywną modalność i klawiaturę sprawdzono dodatkowo w przeglądarce.

Końcowe wyniki i pełny log: [QA](dowody-00-5/qa.txt). Wszystkie kontrole zakończyły się kodem 0; lint bez ostrzeżeń.

| Kontrola | Wynik końcowy |
| --- | --- |
| lint | PASS |
| test (UI + backend/API) | PASS: 83/83 w 7 plikach |
| typecheck (`npm exec tsc -- -b`) | PASS |
| build | PASS |
| check:server | PASS |
| check:encoding | PASS |
| git diff --check + nowe pliki | PASS |
| E2E | Brak zestawu; nie instalowano frameworka. Wykonano opisany smoke |

## Zmienione pliki

- API i regresje: `server/aplikacja.mjs`, `server/aplikacja.test.mjs`.
- Layout i dashboard: `src/App.css`, `src/components/Layout.tsx`, `src/components/DashboardPanels.tsx`, `src/components/ProjectCard.tsx`.
- Projekt: `src/components/project/KomentarzeProjektu.tsx`, `GlosowanieProjektu.tsx`, `StatusProjektu.tsx`, `logikaSekcji.ts`, `logikaDojrzalosci.ts`, `komponentyProjektu.test.tsx` (wszystkie w tym katalogu).
- Auth: `src/moduly/auth/Autoryzacja.tsx`, `kontekstAutoryzacji.ts`, nowy `Autoryzacja.test.tsx`.
- Wyszukiwanie: `src/moduly/wyszukiwanie/SzybkieWyszukiwanie.tsx`.
- Publikacja: `src/moduly/tresci/workflowPublikacji.ts`, `PanelPlanowaniaTresci.tsx`, nowy `workflowPublikacji.test.ts`.
- Widoki: `src/pages/HomePage.tsx`, `ProjectsPage.tsx`, `ProjectDetailPage.tsx`, `AdapterComparisonPage.tsx`, `OtherPages.tsx`.
- Nowe regresje przekrojowe: `src/Stabilizacja.test.tsx`.
- Ten raport i `docs/audyt/dowody-00-5/`. Raport/dowody Etapu 0 zachowane bez zmian po commicie.

Nie zmieniano modeli projektów, danych biznesowych, schematu DB, zależności, lockfile, Docker/Caddy ani pipeline.

## Ograniczenia, odłożone prace i gotowość

Nie pozostawiono znanego czerwonego błędu P01–P14 w obecnym zakresie. Pozostają jawne ograniczenia demonstratora, niezamieniane w fikcyjne dane lub API:

- **Prawdziwa baza i stos wdrożeniowy:** potrzebne środowisko i konto testowe, próby PostgreSQL, Node 22, Docker/Caddy, HTTPS, cookie i odzyskiwania po awarii. Obecny wynik Windows/Node 24 i fake pool tego nie dowodzi.
- **Przyszłe prywatne/płatne dane:** polityka widoczności oraz egzekucja po stronie serwera wymagają etapu backendu; statyczny bundle i blokady UI nie zapewniają poufności. Nie dodawano takich danych.
- **Persystencja biznesowa:** komentarze/reakcje/głosy/bookmarki i demo planu wymagają późniejszego etapu danych oraz uprawnień. Izolacja kont/bookmarków i synchronizacja kart nie zostały rozbudowane.
- **Treści/porównania:** brakujące szczegóły i kolejne produkty wymagają dostarczenia rzeczywistych danych w etapach tych modułów. Obsługa pustych danych jest zabezpieczona.
- **Ryzyka techniczne z audytu:** strict TypeScript, duże pliki/CSS, współdzielony limiter procesu, walidacja e-maila skryptu kont, backup/migracje, konfiguracja obrazu i audyt zależności pozostają do odpowiednich etapów technicznych/produkcyjnych. Nie są powodem do refaktoru w stabilizacji UI.
- **Manualnie nadal:** fizyczny telefon/dotyk/klawiatura ekranowa, czytnik ekranu i pełny kontrast, realne galerie wideo/fullscreen, wszystkie role na prawdziwej sesji, wielourządzeniowa persystencja oraz produkcyjne odtwarzanie po awarii.

**Repozytorium jest gotowe do rozpoczęcia Etapu 1.** To ocena gotowości do **Etapu 1**, nie deklaracja gotowości portalu do produkcji. Etapu 1 nie rozpoczęto.
