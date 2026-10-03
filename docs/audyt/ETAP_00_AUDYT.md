# Po Kapiemu — Etap 0: audyt obecnego stanu aplikacji

Data: **2026-10-03**. Źródło prawdy: bieżąca implementacja repozytorium.

## 1. Executive summary — podsumowanie zarządcze

Po Kapiemu jest działającym **demonstratorem portalu z serwerową autoryzacją**, a nie kompletnym portalem produkcyjnym. React obsługuje routing, listy, filtry, wyszukiwanie, galerie i lokalne interakcje projektów. Express i PostgreSQL obsługują konta oraz sesje. Projekty, publikacje, recenzje i wyniki głosowań pochodzą z plików TypeScript, a nie z API lub bazy.

Istniejące kontrole przechodzą: **41 testów w 4 plikach**, lint, TypeScript, build, kontrola składni serwera i kodowania. To potwierdza zakres testowany lokalnie, ale nie poprawność wszystkich przepływów ani gotowość wdrożenia. Testy API korzystają z fałszywej puli bazy, a testy UI z jsdom. Brakuje testów E2E i integracji z rzeczywistym PostgreSQL.

Najważniejsze potwierdzone problemy to błędne oznaczenie komentarza jako „Ty” dla gościa, brak utrzymania focusu w wyszukiwaniu, niedostępny przycisk wyszukiwania na telefonie, licznik kolejki publikacji liczący już opublikowane treści oraz link projektu LAB blokowany również dla zalogowanych przez implementację karty. W warstwie API nadmierny rozmiar żądania jest błędnie mapowany na 500, a brakujący plik może zwracać HTML z kodem 200.

Nie wdrażano poprawek funkcjonalnych ani wizualnych. Dodano wyłącznie raport i dowody audytu. **Etap 1 nie został rozpoczęty.**

### Zakres i wiarygodność dowodów

- Początkowy working tree: **czysty**. Gałąź: `main`, śledzi `origin/main`. Nie wykonano fetch, więc zgodność z aktualnym zdalnym HEAD nie została sprawdzona.
- Audytowany HEAD: `d64404044b151a284ec45ef329748e003e09fb05`.
- Ostatnie commity: `d644040` — kontrole jakości; `2578821` — „przed polandrockiem”; `e5f535c` — sekcje projektów; `5e625a1` — interakcje kart; `6a68e54` — logowanie i role.
- Środowisko lokalne: Windows, PowerShell, Node **24.16.0**, npm **11.13.0**. CI i Docker deklarują Node 22; lokalny wynik nie dowodzi przebiegu na Node 22.
- Czytano implementację widoków, modułów, komponentów projektu, auth, API, schematu SQL, konfiguracji, stylów i wszystkich istniejących testów. README porównano z kodem. Archiwalny prompt z lipca nie był traktowany jako aktualna specyfikacja.
- UI oglądano w bieżącym in-app browser: desktop **1440×900**, tablet **768×1024**, mobile **390×844**, mały ekran **320×640**. Wymiary oznaczają ustawiony viewport; JPEG może mieć mniejszą rozdzielczość niż viewport.
- Sprawdzono rzeczywiste renderowanie tras i wybrane interakcje. Zawartość 22 dodatkowych widoków zapisano w [przeglad-widokow.json](dowody/przeglad-widokow.json). Jest to smoke test widoków, nie pełny test wszystkich ich stanów.
- Brak `.env` i `DATABASE_URL`, brak poleceń `docker` oraz `psql` w PATH. Uruchomienie backendu kończy się kontrolowanym błędem konfiguracji. Nie tworzono bazy ani kont użytkowników.
- W Vite żądanie `/api/auth/session` zwracało **502**, ponieważ proxy nie miało dostępnego backendu. Ten stan jest ograniczeniem środowiska, nie dowodem uszkodzenia API.
- Zrzuty zapisano z bieżącej sesji, obejrzano i powiązano z ustaleniami. Raport nie deklaruje pełnej zgodności WCAG ani pełnego audytu podatności.

## 2. Aktualna architektura

### Frontend

`src/main.tsx` montuje React w `StrictMode`, importuje lokalnie dostarczane fonty Inter/Sora i style bazowe. `src/App.tsx` obejmuje aplikację dostawcą autoryzacji, `BrowserRouter` i wspólnym `Layout`. Trasy są importowane statycznie; nie ma podziału tras przez `lazy`.

`Layout` odpowiada za sidebar, nagłówek, menu mobilne, motyw, logowanie, wyszukiwanie i komunikat o powiadomieniach. Jest jedyny wspólny context: autoryzacja. Hooki domenowe to `useAutoryzacja` i `useRolaWidza`; pozostały stan jest lokalny w komponentach. Nie ma globalnego magazynu danych biznesowych.

Szczegóły projektu korzystają z rejestru sekcji. `pobierzDostepneSekcje` tworzy tylko sekcje mające dane lub celowo dostępne, np. komentarze. `RenderowaneSekcjeProjektu` i `SekcjaProjektu` obsługują renderowanie, wyróżnienia i lokalną edycję kolejności. Własne funkcje logiki rozdzielają status, media, komentarze, głosy, dojrzałość i relacje społecznościowe.

Style to tokeny w `index.css`, rozbudowany `App.css`, korekty `readability.css` i `routes.css` oraz pliki modułów. Ikony korzystają ze wspólnego `Icons.tsx` i sprite `public/icons.svg`. Pięć grafik projektów jest lokalnymi SVG. W repo nie ma rzeczywistych filmów ani plików PDF wskazywanych przez demonstracyjne opisy.

### Dane, typy i storage

| Obszar | Rzeczywiste źródło i trwałość |
| --- | --- |
| Lista projektów | `src/data/siteData.ts`: 5 projektów, 4 aktywne, 1 `locked` |
| Szczegóły projektów | `src/data/projectDetails.ts`: 2 wpisy — Po Kapiemu i Asystent BUR |
| Publikacje | 4 wpisy `contentItems`, wszystkie `published` i `public`; dodatkowy szkic `redakcyjneTresci` |
| Recenzje/testy/porównania | 3 krótkie rekordy `reviews`; osobny zbiór adapterów z 1 produktem |
| Feed i wyniki dashboardu | Stałe dane w `siteData.ts`; brak synchronizacji lub historii wizyt |
| Konto i sesja | API Express + PostgreSQL, cookie `pk_sesja` |
| Motyw | `pk-theme`, localStorage, wspólny dla przeglądarki |
| Bookmarki | `pk-saved-projects`, localStorage, wspólne dla kont; początkowo zapisany VidEdit |
| Komentarze | `pk-project-comments-v2:{projekt}:project` lub `:step:{krok}`; wspólne w tej przeglądarce |
| Migracja komentarzy | `pk-comments-v1` → wpis Po Kapiemu; marker `pk-project-comments-v2:migrated:po-kapiemu` |
| Głosy projektów | `pk-project-polls-v2:{projekt}:{użytkownik}`; wersja deweloperska używa `dev-user` |
| Dojrzałość | `pk-project-maturity-v2:{projekt}`; odczyt starego `pk-dojrzalosc-{projekt}` |
| Kolejność/wyróżnienia | `pk-section-order-{projekt}`, `pk-section-featured-{projekt}`, localStorage |
| Głosowanie globalne, pomysł, kontakt, plan publikacji | Stan React; znika po opuszczeniu widoku lub ponownym montowaniu |

Nie znaleziono użycia sessionStorage ani IndexedDB. Sesja auth nie jest zapisywana w localStorage. Model `Project` jest oddzielony od `SzczegolyProjektu`. `Tresc`, recenzje i produkty porównania mają odrębne kontrakty; ocena i werdykt FiiO są powielone w dwóch zbiorach.

### Backend, API, baza i auth

`server/serwer.mjs` wczytuje konfigurację, tworzy `pg.Pool`, uruchamia fabrykę Express i obsługuje zamykanie po SIGINT/SIGTERM. W produkcji Express udostępnia również `dist` i fallback SPA.

| Endpoint | Implementacja |
| --- | --- |
| `GET /api/health` | `SELECT 1`, 200 przy dostępnej bazie, 503 przy błędzie |
| `POST /api/auth/login` | Walidacja, normalizacja e-maila, bcrypt, utworzenie sesji, limit 10 prób / 15 min |
| `GET /api/auth/session` | Odczyt użytkownika przez hash tokenu i datę ważności; usunięcie cookie nieprawidłowej sesji |
| `POST /api/auth/logout` | Próba usunięcia bieżącej sesji, wyczyszczenie cookie, 204 |
| Pozostałe `/api/*` | JSON 404 |

SQL tworzy wyłącznie tabele `uzytkownicy` oraz `sesje`, klucz obcy z kaskadowym usunięciem sesji, unikalny e-mail i hash tokenu oraz indeks wygaśnięcia. Brak tabel projektów, komentarzy, reakcji, głosowań, publikacji, bookmarków i powiadomień. Brak narzędzia wersjonowanych migracji.

Hasła tworzy administracyjny skrypt terminalowy z ukrytym odczytem i powtórzeniem hasła. Wymaga TTY, minimum 12 znaków i maksimum 72 bajtów UTF-8. Backend używa parametryzowanych zapytań SQL, losowego tokenu i przechowuje jego SHA-256. Cookie: `HttpOnly`, `SameSite=Strict`, `Secure` w produkcji, ścieżka `/api`. Helmet i `no-store` dla auth są wdrożone. Produkcyjne modyfikacje auth wymagają zgodnego hosta w `Origin`.

Role backendowe: `widz`, `uzytkownik`, `wspierajacy`, `moderator`, `redaktor`, `administrator`, `wlasciciel`. Frontend łączy uprawnienia kilku ról. `widz` nie komentuje i nie głosuje; moderator moderuje; redaktor edytuje bez automatycznej moderacji. Widoczność mapuje się na `guest/registered/supporter/author`. Parametr `?rola=` i selektor demonstracyjny działają wyłącznie w development. Potwierdzono w produkcyjnym preview: `?rola=author` nie odblokowuje LAB i selektor nie jest renderowany.

### Konfiguracja, CI/CD, Docker i Caddy

- Vite przekazuje `/api` do `localhost:3000`; frontend stosuje względne adresy API i `credentials: same-origin`.
- `tsconfig` obejmuje frontend i konfigurację Vite, włącza kontrole nieużywanych lokalnych symboli, ale **nie włącza `strict`**. JavaScript backendu nie jest objęty tym typecheckiem.
- `.env.przyklad`: `DATABASE_URL`, `PORT`, `NODE_ENV`, `BCRYPT_KOSZT`, `CZAS_SESJI_DNI`, `DOMENA` i zmienne PostgreSQL. Walidacja obejmuje wymagany adres bazy, tryb i zakresy liczb. Nie ujawniano lokalnych sekretów.
- `.github/workflows/quality.yml`: checkout, Node 22, `npm ci`, encoding, lint, test, build, składnia serwera dla push/PR. Nie ma wdrażania, E2E ani usługi PostgreSQL w CI. Bieżącego przebiegu zdalnego CI nie sprawdzano.
- Dockerfile ma dwa etapy, Node 22 Alpine i build frontendu. Do obrazu runtime kopiuje całe `node_modules`, również devDependencies; brak deklaracji nieuprzywilejowanego `USER`.
- Compose uruchamia PostgreSQL 16, aplikację i Caddy 2, z healthcheckami i named volumes. Baza i aplikacja nie mają publicznych portów; Caddy wystawia 80/443. SQL jest skryptem inicjalizującym nowy wolumen, nie migracją istniejącej bazy.
- Caddy kompresuje odpowiedzi i przekazuje ruch do aplikacji. Certyfikaty, DNS, HTTPS, proxy headers, backup/restore i zachowanie wolumenów nie były testowane w rzeczywistym stosie.
- `.gitignore` i `.dockerignore` wykluczają `.env`, zależności, build i certyfikaty. Obrazy używają ruchomych tagów, bez pinowania digestów.

## 3. Drzewo modułów

```text
src/
├── main.tsx / App.tsx              wejście i routing
├── components/
│   ├── Layout / Icons              szkielet i ikony
│   ├── ProjectCard                 lista, bookmarki
│   ├── DashboardPanels             podsumowanie, feed, publikacje
│   ├── GuestLock / FeatureNotice   blokady i komunikaty
│   └── project/
│       ├── rejestrSekcjiProjektu → RenderowaneSekcjeProjektu → SekcjaProjektu
│       ├── StatusProjektu / logikaStatusu / logikaDojrzalosci
│       ├── AktualizacjeProjektu / MediaProjektu / logikaMediow
│       ├── GaleriaProjektu
│       ├── KomentarzeProjektu / logikaKomentarzy
│       ├── GlosowanieProjektu / logikaGlosowan
│       ├── ZasobyProjektu / SekcjeDodatkoweProjektu / WersjeSpolecznosc
│       └── RolaWidza / logikaRoliWidza / logikaSekcji / logikaSpolecznosci
├── moduly/
│   ├── auth/                       provider, context, hook, typy, uprawnienia
│   ├── wyszukiwanie/               indeks i paleta wyszukiwania
│   ├── porownania/                 typy i dane adapterów
│   └── tresci/                     demonstrator planu i logika publikacji
├── pages/                          widoki tras
├── data/                           siteData i projectDetails
└── test/ + pliki *.test.*           konfiguracja i testy
server/
├── serwer.mjs / konfiguracja.mjs    proces i konfiguracja
├── aplikacja.mjs                    API i statyczny frontend
├── baza.sql                        użytkownicy i sesje
├── utworzUzytkownika.mjs            terminalowe zakładanie kont
└── aplikacja.test.mjs               testy API bez PostgreSQL
public/                             sprite ikon i grafiki SVG
scripts/check-encoding.mjs          kontrola kodowania
.github/workflows/quality.yml       CI jakości
Dockerfile / docker-compose.yml / Caddyfile
```

Brak osobnych katalogów hooków/contextów/utils: funkcje są w modułach oraz `components/project`. Brak osobnego CMS, administracji lub usługi biznesowej API.

## 4. Drzewo widoków

```text
Layout
├── /                               HomePage — dashboard publiczny
├── /projekty                       ProjectsPage
│   └── /projekty/:slug              ProjectDetailPage
├── /recenzje                       ReviewsHubPage: Recenzje / Testy / Porównania
│   └── /recenzje/:slug              ReviewDetailPage
├── /porownania/adaptery-usb-c-jack   AdapterComparisonPage
├── /tresci                         ContentPage + PanelPlanowaniaTresci
│   └── /tresci/:slug                ContentDetailPage
├── /szukaj?q=...                   SearchResultsPage
├── /glosowania                     PollsPage
├── /kategorie                      CategoriesPage
├── /faq                            FaqPage
├── /sprzet-i-polecane               EquipmentPage
├── /spolecznosc                     CommunityPage
├── /wsparcie                       SupportPage
├── /wspolpraca                     CooperationPage + DemoForm
├── /kontakt                        ContactPage + DemoForm
├── /dodaj-pomysl                    AddIdeaPage
├── /o-kapim                        AboutPage
├── /moje-projekty                  AccountPlaceholderPage
├── /obserwowane                    AccountPlaceholderPage
├── /zapisane                       AccountPlaceholderPage
├── /moja-aktywnosc                 AccountPlaceholderPage
└── *                               NotFoundPage
```

Logowanie jest modalem w `Layout`, nie osobną trasą. Profil, rejestracja, reset hasła, ustawienia i panel administracyjny nie mają widoków. Powiadomienia mają wyłącznie popover informacyjny. Testy są zakładką recenzji; dashboard jest stroną główną.

## 5. Główne przepływy użytkownika

1. **Start → lista → projekt.** Filtry działają na stałych danych. Po Kapiemu ma rozbudowane sekcje, Asystent BUR podstawowe szczegóły, VidEdit i ECHO wyłącznie nagłówek/opis. LAB blokuje gościa; karta nie oferuje linku niezależnie od sesji.
2. **Logowanie → sesja → role.** Modal wysyła dane do API; backend sprawdza bcrypt i wystawia cookie. Provider odczytuje sesję na starcie, a role sterują UI. API przetestowane na fałszywej puli. Prawdziwe zalogowanie w przeglądarce nie zostało wykonane z braku środowiska/konta.
3. **Projekt → komentarz/odpowiedź/moderacja.** Uprawnienia kontrolują komponowanie; komentarze zapisują się lokalnie per projekt/krok. Odpowiedzi mają limit poziomu 3. Reakcje są licznikami bez identyfikacji użytkownika. Zgłoszenie ustawia komunikat, bez kolejki zgłoszeń.
4. **Projekt → głos.** Lokalny wybór per projekt/konto, wyniki po głosie, brak zmiany głosu. Globalne `/glosowania` używa odrębnego stanu React i nie aktualizuje dashboardu.
5. **Projekt → galeria.** Wybór punktu i medium, podgląd i dialog. Działanie obrazu, Escape i powrót focusu potwierdzone. Film, swipe i natywny fullscreen mają implementację, lecz brak realnego filmu w danych.
6. **Wyszukiwanie → wynik.** Paleta i strona pełnych wyników korzystają z tego samego indeksu. Domyślny indeks odrzuca szkice i `locked` projekty. Zapytanie `adapter` daje materiał i porównanie. Brak frazy/brak wyników ma komunikat. Na telefonie brak widocznego wejścia do wyszukiwania.
7. **Recenzje → format → publikacja / tabela.** Zakładki i linki działają. Szczegóły recenzji są skrótem; szczegóły publikacji to placeholder. Tabela adapterów działa, ale obecny zbiór nie pozwala porównać minimum 2 produktów.
8. **Pomysł/kontakt/współpraca → formularz.** Walidacja HTML i lokalne potwierdzenie, bez wysyłki. Załączniki pomysłu są listą obiektów File w pamięci, bez uploadu.
9. **Bookmark → Zapisane.** Bookmark działa w localStorage, ale docelowy widok Zapisane jest placeholderem, bez odczytu tej listy.

## 6. Tabela statusów modułów i widoków

Legenda: 🟢 działa i jest zasadniczo kompletny w podanym zakresie; 🟠 częściowy; 🔴 potwierdzony aktywny problem; 🔵 placeholder/mock/brak implementacji. Status opisuje moduł, nie gotowość całego portalu do produkcji. Nieobecność funkcji nie jest automatycznie regresją.

| Moduł / widok | Status | Ustalenie i dowód |
| --- | --- | --- |
| Strona główna | 🔴 | Renderuje i filtruje karty; licznik „Do publikacji” błędny; ograniczenia gościa niespójne z listami — P01/P07 |
| Dashboard | 🔴 | Ten sam widok co Start; feed i synchronizacja są stałe; licznik publikacji to aktywny błąd |
| Projekty — moduł | 🟠 | Działają listy i sekcje; dane szczegółowe tylko dla 2/5 projektów |
| Lista projektów | 🔴 | Filtry działają; LAB nie jest linkiem nawet dla konta — P04; brak komunikatu pustego stanu |
| Szczegóły Po Kapiemu | 🟠 | 11 sekcji w aktualnych danych; lokalna społeczność, bez serwerowych zapisów |
| Szczegóły Asystent BUR | 🟠 | Status, postęp, etapy, najważniejsze i komentarze; brak rozbudowanej historii |
| Szczegóły VidEdit/ECHO | 🟠 | Poprawnie otwierają nagłówek/opis; brak wpisów `SzczegolyProjektu`, bez oceny jako awaria |
| Szczegóły LAB | 🟠 | Blokada gościa; odblokowanie przy sesji jest testowane w jsdom, brak szczegółowych danych |
| Tworzenie projektu | 🔵 | Brak formularza i API; Dodaj pomysł nie tworzy projektu |
| Edycja projektu | 🟠 | Uprawnieni edytują tylko lokalny układ i dojrzałość; brak edycji treści/CRUD |
| Recenzje | 🟠 | Hub i routowane skróty działają; nie ma pełnych tekstów recenzji |
| Testy — treści | 🟠 | Zakładka i skrót SNOWSKY; brak procedury i wyników pełnego testu |
| Porównania | 🟠 | Tabela, kolumny, sortowanie i wybór działają; 1 produkt, brak parametrów, DaVinci bez tabeli |
| Głosowania globalne | 🟠 | Wybór w pamięci, zmienialny; brak trwałości i wspólnego wyniku |
| Głosowania projektowe | 🟠 | Logika potwierdzona testami; głos lokalny per konto/projekt; jeden pokazywany poll |
| Komentarze | 🔴 | Lokalny wątek i moderacja działają w testach; „Ty” dla gościa jest błędne — P02 |
| Reakcje | 🟠 | Lokalnie zwiększają liczniki również dla gościa; bez limitu jednej reakcji i zapisu serwerowego |
| Wyszukiwanie | 🔴 | Wyniki, brak wyników i routing działają; focus poza modalem i brak wejścia na mobile — P03/P05 |
| Profil | 🔵 | Jest wizytówka konta w layout, brak strony profilu/edycji |
| Logowanie | 🟠 | API i formularz istnieją; testy jednostkowe/integracyjne bez DB; błędy infrastruktury udają złe hasło — P06 |
| Wylogowanie | 🔴 | Frontend zawsze ustawia gościa, nawet gdy żądanie nie powiodło się — P06 |
| Rejestracja | 🔵 | Brak publicznej rejestracji; konto zakłada administrator w terminalu |
| Reset hasła | 🔵 | Brak widoku, tokenów i wysyłki wiadomości |
| Moje projekty | 🔵 | Jawny placeholder dla gościa i zalogowanego |
| Obserwowane | 🔵 | Placeholder, brak mechanizmu obserwowania |
| Zapisane | 🔵 | Placeholder mimo lokalnych bookmarków na kartach |
| Moja aktywność | 🔵 | Placeholder, brak agregacji lokalnych interakcji |
| Powiadomienia | 🔵 | Wyłącznie komunikat „w przygotowaniu” |
| Ustawienia | 🔵 | Brak widoku; działa osobny przełącznik motywu |
| Wsparcie | 🔵 | Opis planu i disabled „Wkrótce”; bez płatności |
| Współpraca | 🟠 | Widok i lokalny DemoForm; brak wysyłki |
| O Kapim | 🟢 | Działająca statyczna strona; portret to placeholder „KA” |
| FAQ | 🟢 | 4 pytania, natywne rozwijanie odpowiedzi potwierdzone |
| Panel administracyjny | 🔵 | Brak; role i demonstrator edycji nie tworzą panelu admina |
| Kategorie | 🟢 | 4 statyczne opisy i identyfikatory kotwic; brak katalogu filtrowanego kategorią |
| Sprzęt i polecane | 🔵 | 3 opisowe karty, brak listy produktów/linków |
| Społeczność | 🔵 | Zapowiedź modułu; copy o przyszłym logowaniu jest przestarzałe |
| Dodaj pomysł | 🟠 | Formularz, lokalne potwierdzenie i wybór plików; bez utrwalenia |
| Kontakt | 🟠 | Działa interfejs/HTML validation; brak wysyłki |
| Aktualności / treści | 🟠 | Lista, linki i demonstracyjny plan; szczegóły publikacji placeholder |
| Plan publikacji | 🟠 | Lokalny edytor w pamięci dostępny także gościowi, bez systemu publikacji |
| Galerie | 🟠 | Obrazy i modal sprawdzone; realny film/swipe/fullscreen wymagają testów |
| Pliki projektu / pobrania | 🔵 | Metadane pliku bez `downloadUrl`; „Plik nie został jeszcze dodany” |
| API auth | 🟠 | 12 istniejących testów i dodatkowe próby; błędy HTTP P09/P10; brak prawdziwej DB |
| Baza danych | 🟠 | Schemat kont/sesji istnieje; wykonanie SQL i persystencja niezweryfikowane |
| Docker / Caddy | 🟠 | Konfiguracja istnieje; nie uruchomiono stosu ani HTTPS |
| CI | 🟠 | Workflow jakości istnieje; zdalnego przebiegu niezweryfikowano, brak CD/E2E |
| Nieznana trasa | 🟢 | Widok 404 i link powrotu sprawdzone |

## 7. Lista rzeczy działających

- Router i wspólny layout obsługują istniejące trasy; nieznane projekty/publikacje mają własne komunikaty, a nieznana trasa stronę 404.
- Filtry aktywnych/zakończonych projektów, kategorii Start oraz zakładki recenzji wykonują rzeczywiste filtrowanie.
- Rejestr sekcji nie wyświetla pustych opcjonalnych kart; etapy używają jawnego identyfikatora aktualnego kamienia, postęp szczegółów jest ograniczany do 0–100.
- Łączenie uprawnień ról, ograniczenia `widz`, widoczność etapów, izolacja komentarzy projekt/krok i głosów projekt/konto mają testy.
- Galeria obrazu otwiera natywny dialog, zamyka się Escape i przywraca focus. Testy renderują także `video` i pusty punkt galerii.
- Wyszukiwarka pokazuje bieżące wyniki i brak wyników; publiczny indeks filtruje szkice oraz `locked` projekty. Nie jest usługą sieciową.
- Przełącznik dark/system/light zmienia tokeny; mobile menu otwiera się i zamyka przyciskiem/overlayem. Tablet automatycznie pokazuje sidebar z ikonami.
- FAQ wykorzystuje natywne `details`. Komunikat powiadomień jest popoverem zamykanym Escape.
- Formularze mają etykiety, pola wymagane i lokalne potwierdzenie. Modal logowania ma natywny dialog, disabled podczas wysyłania i komunikat błędu.
- Auth stosuje bcrypt, hash tokenu, cookie HttpOnly, bezpieczne flagi produkcyjne, `no-store`, limity prób oraz parametryzowane SQL.
- Dodatkowo sprawdzono: obcy/brakujący Origin → 403 w produkcji, 11. próba logowania → 429, nieznane API → 404, fallback istniejącej trasy SPA → HTML 200.

## 8. Lista problemów

Priorytety: **P1** — przed użyciem funkcji jako produkcyjnej; **P2** — funkcjonalność/dostępność; **P3** — czytelność i jakość. „Kod” oznacza potwierdzoną ścieżkę implementacji, „UI” próbę w przeglądarce, „próba” dodatkowe wykonanie kontrolowane. Nie wprowadzono poprawek.

| ID / priorytet | Problem, warunek i skutek | Dowód |
| --- | --- | --- |
| P01 / P2 | „Do publikacji: 4” liczy `contentItems.length`, choć wszystkie 4 wpisy mają `published`. Nie jest to liczba kolejki. | `DashboardPanels.tsx:20,27`, `siteData.ts`; UI Start, zrzuty 01/03/10/11 |
| P02 / P2 | Gość widzi przy startowym komentarzu „Kapi · Autor projektu · Ty”. Oba identyfikatory są `undefined`, więc porównanie zwraca true. | `KomentarzeProjektu.tsx:71`; UI i snapshot szczegółów Po Kapiemu |
| P03 / P2 | Paleta deklaruje `aria-modal`, lecz Tab z „Otwórz wszystkie wyniki” przechodzi do „Dodaj pomysł” za modalem. Brak focus trap, inert tła i przywrócenia focusu. | `SzybkieWyszukiwanie.tsx:40,53–54`; UI: `wDialogu=false`, zrzut 08 |
| P04 / P2 | Karta LAB nie renderuje linku, gdy `project.locked`, bez uwzględnienia sesji. Zalogowany może otworzyć projekt bezpośrednim URL, ale nie przez kartę. | `ProjectCard.tsx:47`; istniejący test `App.test.tsx` potwierdza bezpośredni dostęp z sesją; UI listy potwierdza brak linku dla gościa |
| P05 / P2 | Przy ≤700 px cały topbar, wraz z jedynym przyciskiem wyszukiwania, jest ukryty. Brak linku Szukaj w sidebar/mobile header. Dotykowy użytkownik nie ma wejścia; Ctrl+K nie zastępuje przycisku. | `App.css:307–310`, `Layout.tsx`; UI 390 px: `szukajWidoczne=false`, zrzut 11 |
| P06 / P1 | Provider traktuje błąd sesji jak gościa i każdy błąd login jak złe hasło. Przy 502 modal faktycznie pokazuje „Nieprawidłowy e-mail lub hasło”. `wyloguj` ignoruje błąd sieci/status HTTP i zawsze usuwa użytkownika z UI — cookie/sesja mogą pozostać. | `Autoryzacja.tsx:6–14,30–47,85–92`; UI błędu logowania; stan nieudanej sesji potwierdzony HTTP 502 |
| P07 / P2 | Ograniczenia gościa na Start są zależne od indeksu i dają się ominąć przez listę/wyszukiwanie. ECHO jest zasłonięte na Start, ale publiczne `/projekty/echo`; wszystkie publikacje są publiczne. Brak spójnej reguły produktu. | `HomePage.tsx`, `DashboardPanels.tsx`, `ProjectsPage.tsx`, indeks; UI i przegląd widoków |
| P08 / P2 | Odczyt motywu i układu oraz część zapisów localStorage nie ma obsługi odmowy/limitu. Błąd odczytu układu może przerwać renderowanie; zapis może zostawić UI sugerujące trwałość bez trwałego zapisu. | `Layout.tsx:29,38`, `logikaSekcji.ts:1–3`, zapisy projektu/komentarzy/głosów/dojrzałości; próba magazynu rzucającego wyjątek odtwarza propagację |
| P09 / P2 | Body >10 kb trafia do ogólnego handlera i dostaje 500 zamiast odpowiedzi dla zbyt dużego żądania. Limit jest, lecz semantyka błędu jest błędna. | `aplikacja.mjs:70,199–205`; próba Supertest z 11 kb → 500 |
| P10 / P2 | Nieistniejący `/brak-pliku.pdf` z `Accept: */*` dostaje HTML SPA 200. Fallback nie odróżnia tras od zasobów, utrudnia wykrycie brakujących pobrań. | `aplikacja.mjs:192–193`; próba produkcyjnej fabryki Express → `text/html`, 200 |
| P11 / P3 | Lista zakończonych projektów pokazuje tylko „0 projektów” i puste miejsce, bez wskazówki/resetu. Filtr działa poprawnie, ale pusty stan jest niepełny. | `ProjectsPage.tsx`; UI i zrzut 05 |
| P12 / P2 | Menu mobilne nie zamyka się Escape i nie zarządza focusem. Zamknięty sidebar jest jedynie przesunięty CSS, bez inert/hidden — pozostaje w drzewie i kolejności klawiatury. | `Layout.tsx`, `App.css:308`; Escape pozostawia `sidebar is-open`; domSnapshot zawiera pozycje zamkniętego menu |
| P13 / P3 | Na tablecie tekst przycisku wyszukiwania łamie się na kilka wierszy w kontrolce o stałej wysokości 35 px; topbar jest ciasny. Wymaga lokalnego dopracowania. | UI 768 px, zrzut 10; CSS `.topbar-search` |
| P14 / P3 | Copy podaje „Ostatnia synchronizacja: teraz”, „Od ostatniej wizyty”, „NA ŻYWO” i powitanie Kapi niezależnie od sesji/czasu; nie istnieją odpowiadające mechanizmy. Społeczność nadal zapowiada przyszłe logowanie. | `HomePage.tsx:26`, `DashboardPanels.tsx`, `OtherPages.tsx`; UI Start/Społeczność |

Ograniczenia demonstratora wymagające decyzji przed produkcją: reakcje można zwiększać wielokrotnie; zgłoszenie komentarza nie jest utrwalane; globalne głosowanie jest odrębne od projektowego; publiczny panel publikacji zmienia tylko lokalny stan. Nie klasyfikowano tych ograniczeń jako awarii backendu, którego dla tych funkcji nie ma.

## 9. Lista placeholderów i mocków

- Wszystkie dane biznesowe są statyczne. Daty „Dzisiaj/Wczoraj”, feed, procenty, liczby komentarzy, obserwujących i głosów nie wynikają z bieżącej aktywności użytkowników.
- Cztery podstrony konta, profil, reset, rejestracja, ustawienia, administracja i centrum powiadomień nie są wdrożone.
- `ContentDetailPage` wyświetla wprost zapowiedź przyszłej pełnej treści. Nie ma odtwarzacza publikacji wideo ani rzeczywistego PDF z listą adapterów.
- `ReviewDetailPage` wyświetla tytuł, metadane, ocenę i jednozdaniowy werdykt. To skrót publikacji, nie pełna recenzja/test/porównanie.
- Porównanie adapterów: tylko FiiO KA11, relacja autora `do-weryfikacji`, brak ceny/miniatury/parametrów/rekomendacji/profilu odbiorcy; ocena 8.8 i werdykt są demonstracyjne. Nie sprawdzano prawdziwości sprzętowych ocen i parametrów.
- Osobne szczegóły produktu porównania i tabela DaVinci są zapowiedziane przez popover/disabled.
- Plik projektu Po Kapiemu ma metadane 120 KB, ale brak URL. Galeria używa tej samej ilustracji SVG w dwóch etapach.
- `Zbuduj sam` Po Kapiemu zawiera jeden demonstracyjny krok. Dodatkowe sekcje FAQ/ograniczeń/lekcji/decyzji/eksperymentów/relacji mają implementację, lecz obecne dane nie zasilają ich wszystkimi przykładami.
- Wsparcie/płatności, sprzęt/polecane, społeczność i portret autora są zapowiedziami lub statycznymi atrapami.
- Kontakt/współpraca/pomysł nie wysyłają ani nie zapisują danych na serwerze. Plan publikacji nie publikuje na zewnętrznych platformach.

## 10. Dług techniczny

1. **Storage i stan.** Odczyty/zapisy mają różną odporność na błędy. Bookmarki, dojrzałość i układ nie są izolowane kontem; brak synchronizacji między kartami/kartami przeglądarki. Stany formularzy/planu znikają po ponownym montowaniu, mimo sformułowania „w tej sesji przeglądarki”.
2. **Powielone kontrakty.** Role dozwolone występują w API, skrypcie kont i typach frontendu. Kategorie powtarzają się w filtrach/opisach. FiiO ma dwa rekordy z oceną/werdyktem. Plan publikacji dopisuje demonstracyjne statusy/datowania inne niż lista publiczna. `access` treści nie jest egzekwowany przez strony szczegółów/indeks; aktualne wpisy są publiczne.
3. **Duże i gęste pliki.** `App.css`: 56 748 bajtów / 366 linii; `AdapterComparisonPage.tsx`: 16 433 / 151; `ProjectDetailPage.css`: 12 157 / 36; `DashboardPanels.tsx`: 11 170 / 148; `KomentarzeProjektu.tsx`: 9 318 / 154; `PanelPlanowaniaTresci.tsx`: 8 499 / 30. Liczba linii ukrywa wielkość JSX/CSS upakowanego w długie linie. Layout łączy wiele odpowiedzialności, a porównanie filtry, formatowanie, selekcję i render tabeli. To kandydaci do lokalnych zmian przy konkretnych zadaniach, bez potrzeby globalnego refaktoru.
4. **Kaskada CSS.** Pierwsza linia `App.css` zawiera stare style auth; późniejszy `Autoryzacja.css` je nadpisuje. Są selektory historycznych komponentów, np. `sidebar-profile` i elementów starego dialogu. Nie usuwano ich i nie ogłaszano całych plików martwymi. `readability.css` kolejno nadpisuje rozmiary w wielu modułach.
5. **Typowanie.** TypeScript nie ma `strict`; odpowiedzi `fetch` są rzutowane bez walidacji runtime. Backend `.mjs` nie ma typechecku. `PortAutoryzacji` i `StanAutoryzacji` są eksportowane, ale bez odbiorców wykonawczych poza tym plikiem — nieużywany kontrakt, nie powód do usunięcia auth.
6. **TODO/FIXME i ślady historyczne.** W `src`, `server`, `scripts` nie znaleziono TODO/FIXME. To nie oznacza kompletności. `HomePage.tsx` ma przestarzały komentarz o braku auth i redundantny alias `CZY_UZYTKOWNIK_ZALOGOWANY`. Archiwalny prompt opisuje stan bez backendu; aktualny kod backend ma.
7. **Loading/błędy.** Konto i szczegóły projektu mają loading sesji; formularz auth ma stan wysyłania. Dane statyczne nie wymagają loading sieci. Brak odrębnego stanu awarii API, Error Boundary oraz komunikatu błędu zapisu storage. Media nie mają własnego fallbacku błędu pobrania. Formularze demonstracyjne nie potrzebują spinnera żądania, którego nie wykonują.
8. **Testy i operacje.** Brak E2E, testów live DB, migracji i backup/restore; brak testów większości tras, wyszukiwania, planu publikacji, porównania, bookmarków, sieciowego auth UI i awarii storage. Pipeline nie sprawdza obrazu Docker/Caddy ani wdrożenia.

## 11. Ryzyka

| Ryzyko | Znaczenie / ograniczenie |
| --- | --- |
| Poufność treści chronionych | Całe statyczne dane trafiają do frontendu; blokady UI nie są kontrolą dostępu do danych. Przed dodaniem poufnej/płatnej zawartości potrzebna jest egzekucja serwerowa. Obecny audyt nie wykazał ujawnienia rzeczywistych sekretów. |
| Wiarygodność auth przy awarii | Wylogowanie UI może nie odpowiadać stanowi cookie. Backend tłumi błąd usunięcia sesji i nadal zwraca 204; skopiowany wcześniej token może nie zostać unieważniony w DB. Wymaga świadomej obsługi awarii i weryfikacji — P06. |
| Lokalna persystencja | Komentarze/reacje/głosy/ustawienia są utracalnym stanem jednej przeglądarki. Nie stanowią danych społeczności, wielourządzeniowej synchronizacji ani bezpiecznej moderacji. |
| Ochrona modyfikacji | Sprawdzenie Origin porównuje host, nie protokół; poprawność wdrożenia zależy od HTTPS/Caddy i zaufania do jednego proxy. Limit prób jest domyślnie w pamięci procesu, nie współdzielony przez repliki. |
| Dane i uprawnienia przyszłych treści | Flagi `access`/statusy/role mogą zostać mylnie uznane za gotowy kontrakt API. Publiczny edytor publikacji jest obecnie lokalnym demo, a nie serwerową eskalacją uprawnień. |
| Zależności | `npm audit --omit=dev --json` nie dał wyniku — niedostępny endpoint advisory npm. Nie można deklarować braku podatności. Nie zmieniano lockfile ani wersji. |
| Konfiguracja produkcji | Compose/HTTPS nie uruchomiono, przykład zawiera hasła zastępcze; wymagane rzeczywiste sekrety, DNS i próba instalacyjna. SQL inicjalizuje tylko nową bazę. |
| Obraz runtime | DevDependencies w obrazie, domyślny użytkownik obrazu i ruchome tagi zwiększają koszt utrzymania/powierzchnię runtime; brak testu uruchomionego obrazu. |
| Dostępność | Focus i menu mogą blokować klawiaturę/czytniki; same etykiety i poprawny wygląd nie wystarczą do deklaracji WCAG. |
| Wydajność | Jeden statyczny bundle obejmuje wszystkie trasy; wynik builda JS 364.31 kB (gzip 109.98), CSS 86.07 kB (gzip 16.78), 84 moduły. Nie przeprowadzono pomiaru Core Web Vitals ani na urządzeniu. |
| Walidacja kont | Skrypt tworzenia kont kontroluje długość e-maila, ale nie ten sam format co login. Możliwe utworzenie konta z e-mailem, którego login nie zaakceptuje; brak wykonania tego przypadku na DB. |

## 12. UI/UX oraz elementy wymagające testów manualnych

### Wyniki bieżącej weryfikacji

| Zakres | Sprawdzone teraz | Granica dowodu / dalsza weryfikacja |
| --- | --- | --- |
| Desktop / dark / light | Start, projekty, szczegóły, paleta, galeria, login; motyw zmienia się | Pełna kombinatoryka wszystkich tras i kontrastu nieprzetestowana |
| Tablet / zwinięte menu | 768×1024: sidebar z ikonami, układ jednokolumnowy dashboardu | Ciasny topbar P13; konto zalogowane i tooltipy hover do ręcznej próby |
| Mobile / rozwinięte i zamknięte menu | 390×844: otwarcie, overlay, Escape pozostawia menu otwarte | Brak wyszukiwania P05; keyboard/focus/sidebar P12; realny dotyk i blokada scrolla tła |
| Bardzo mały ekran | 320×640: formularz i porównanie, odczyt DOM nie wykazał przepełnienia dokumentu | Wszystkie trasy przy 320 px, zoom 200–400%, klawiatura ekranowa wymagają dalszej próby |
| Tabele | 17 kolumn, ukrycie DAC/chip, wybór 1 produktu; przewijany kontener (286 px / scroll 2192 px na 320 px) | Sticky kolumna na touch, ≥2 i limit 5 produktów nieosiągalne na obecnym zbiorze |
| Puste stany | Projekty zakończone, brak wyników, placeholder konta, brak parametrów | Lista projektów bez komunikatu P11; błędy odczytu storage nie mają poprawnego fallbacku |
| Loading / błędy | Implementacja loading sesji i wysyłania; błąd login po 502 | Prawdziwie wolna DB/API, timeout, 429 i 500 w UI nieprzetestowane |
| Formularze | Pomysł i kontakt: wpisanie danych testowych, submit, lokalne potwierdzenie; etykiety i select | Upload nie istnieje; realne konta/hasła nie były używane; limit/liczba plików i długie nazwy manualnie |
| Focus / modale | Login i galeria: Escape/powrót focusu; wyszukiwanie: potwierdzona ucieczka focusu | Czytnik ekranu, pełna kolejność Tab, klawiatura zakładek, nested modal |
| Dropdowny | Native select filtrów, roli, kategorii; FAQ `details` | Menu konta wymaga prawdziwej sesji; zamykanie poza nim i Escape niezweryfikowane |
| Tooltips / hover | `title` linków, tooltip braku parametru i style hover obecne; popover powiadomień sprawdzony | Nie wykonano pełnego hover/focus/touch dla wszystkich kontrolek; tooltip `title` nie gwarantuje dostępności |
| Disabled | Głosy gościa, strzałki galerii z 1 medium, porównaj <2, wsparcie i tabela DaVinci | Wygląd niektórych disabled podobny do aktywnych; kontrast i czytelność manualnie |
| Długie teksty | W kodzie clamp kart, ellipsis wyszukiwarki/załączników, `overflow-wrap` sekcji | Nie zmieniano produkcyjnych danych dla skrajnych tekstów; test 2000 znaków komentarza i długich URL/nazw manualnie |
| Konsola | Odczyty `tab.dev.logs` warn/error zwracały pustą listę podczas lokalnego przeglądu | Nie jest to gwarancja braku błędów sieci. Proxy `/api/auth/session` zwracało 502; backend nie działał |

„Kompaktowy” ogranicza szerokość strony do 1320 px; **nie jest przełącznikiem zwinięcia menu**. Menu z ikonami wynika z breakpointu 701–1100 px. Na desktopie 1440 px różnica pełny/kompaktowy może być niewidoczna, bo dostępna szerokość już jest mniejsza niż limit.

### Lista obowiązkowych prób poza tym audytem

1. PostgreSQL: wykonanie schematu, tworzenie kont w TTY, unikalność e-maila, login/logout, wygaśnięcie sesji i restart aplikacji.
2. Prawdziwe konta: każda rola i ich połączenia; LAB przez kartę i URL; komentarze/moderacja/edycja; profil i dropdown dla długich nazw.
3. Auth przy offline, timeout, 403, 429, 500, odzyskaniu sieci i wygaśnięciu sesji w otwartej aplikacji; logout z nieusuniętą sesją.
4. Desktop/tablet/mobile w obu motywach i systemowym, zoom, czytnik ekranu, pełna klawiatura, focus/hover/disabled, kontrast i wielkość celów dotykowych.
5. Galeria z realnym filmem, wieloma mediami, swipe, natywnym fullscreen, uszkodzonym URL i zamknięciem podczas odtwarzania. Galerie mają `tabIndex=-1` dla nieaktywnych etapów, lecz brak pełnej klawiaturowej nawigacji etapów — sprawdzić dostępność wszystkich zakładek.
6. Storage niedostępny/pełny/uszkodzony, dwa konta na jednej przeglądarce, dwie karty, ponowne montowanie i migracje historycznych wpisów.
7. Formularze: długie teksty i nazwy plików, brakujące pola, duże załączniki, powtórny submit, utrata wpisu po nawigacji.
8. Porównanie po dostarczeniu rzeczywistych ≥2 produktów: filtry liczbowe/logiczne, sortowanie null/zakresów, limit 5, puste wyniki, rekomendacje i rozbieżne źródła.
9. Docker/Caddy: `compose config/build/up`, fresh/existing volume, health, proxy, HTTPS, cookie Secure, graceful shutdown i odtwarzanie backupu. Zweryfikować kompatybilność na Node 22.

### Bieżące zrzuty i kroki audytu

| Krok | Obraz | Stan / obserwacja |
| --- | --- | --- |
| 01 | [Start desktop ciemny](dowody/01-start-desktop-ciemny.jpg) | 🟠 Renderowanie poprawne; metryki/copy demonstracyjne |
| 02 | [Start kompaktowy](dowody/02-start-kompaktowy.jpg) | 🟢 Przełączenie trybu; nie zwija menu |
| 03 | [Start jasny](dowody/03-start-jasny.jpg) | 🟢 Zmiana motywu; sidebar celowo pozostaje ciemny |
| 04 | [Logowanie](dowody/04-logowanie.jpg) | 🟠 Modal działa, pełne logowanie wymaga backendu |
| 05 | [Pusta lista projektów](dowody/05-projekty-pusty-stan.jpg) | 🟠 Filtr działa, brak wskazówki pustego stanu |
| 06 | [Szczegóły projektu](dowody/06-projekt-szczegoly.jpg) | 🟠 Sekcje i statusy działają, dane lokalne |
| 07 | [Galeria modal](dowody/07-galeria-modal.jpg) | 🟢 Obraz, Escape i powrót focusu sprawdzone |
| 08 | [Wyszukiwanie](dowody/08-wyszukiwanie.jpg) | 🔴 Wyniki działają; focus opuszcza modal |
| 09 | [Porównanie](dowody/09-porownanie.jpg) | 🟠 1 produkt, brak możliwości porównania pary |
| 10 | [Tablet](dowody/10-tablet.jpg) | 🟠 Sidebar zwinięty, ciasny tekst wyszukiwania |
| 11 | [Mobile menu zamknięte](dowody/11-mobile-menu-zamkniete.jpg) | 🟠 Layout działa, brak wejścia do wyszukiwania |
| 12 | [Mobile menu otwarte](dowody/12-mobile-menu-otwarte.jpg) | 🟠 Działa przycisk/overlay, brak Escape |
| 13 | [Formularz 320 px](dowody/13-formularz-320.jpg) | 🟠 Formularz działa demonstracyjnie; realne urządzenie do weryfikacji |

![Wyszukiwanie — wyniki działają, ale Tab opuszcza modal](dowody/08-wyszukiwanie.jpg)

![Menu mobilne otwarte — stan po otwarciu](dowody/12-mobile-menu-otwarte.jpg)

## 13. Najważniejsze zależności pomiędzy modułami

- `siteData` zasila Start, listy, karty, dashboard, publikacje, hub recenzji, indeks wyszukiwania i plan publikacji. Zmiana statusu/slug musi być zgodna we wszystkich odbiorcach.
- `projectDetails` jest indeksowane slugiem `Project`; brak wpisu daje skrócony widok, nie błąd routingu. Rejestr sekcji zależy od tego wpisu oraz uprawnień.
- Auth → użytkownik/role → `wyznaczUprawnienia` → szczegóły, przyszłe etapy, głosy, komentarze, moderacja i lokalna edycja. Sam auth nie utrwala danych biznesowych.
- `logikaRoliWidza` nadpisuje tylko demonstrator projektu w development. Nie podmienia prawdziwej sesji w całej aplikacji.
- Indeks wyszukiwania wiąże projekty, publikacje, recenzje i kategorię porównania z konkretnymi trasami. Publiczne listy i szczegóły muszą mieć spójną politykę widoczności.
- Układ i dojrzałość zależą od localStorage; klucze są per projekt. Bookmarki są współdzielone i nie połączone z placeholderem Zapisane.
- Aktualizacje/instrukcje używają wspólnego renderera mediów i walidatora adresów; galeria ma własną ścieżkę renderowania bez tej samej walidacji URL. Obecne adresy galerii są lokalne, brak aktywnego incydentu.
- Express auth → pula PostgreSQL → schemat sesji/użytkowników; healthcheck aplikacji zależy od dostępności DB, Caddy czeka na aplikację.
- CSS bazowy, CSS modułów i końcowe korekty czytelności nakładają się; lokalna poprawka może mieć nadpisanie w innym pliku.

## 14. Rekomendowana kolejność dalszych prac

1. **Ustalić granicę demonstratora i produkcji.** Uzgodnić widoczność treści/gości, docelową persystencję i zakres portalu; poprawić opisy symulowanych danych. Nie wymaga to przebudowy architektury.
2. **Usunąć potwierdzone błędy lokalnie.** Najpierw P06 (stan auth), następnie P02/P04/P08, focus i wejście do wyszukiwania P03/P05/P12, błędy HTTP P09/P10 i metryka P01. Każda poprawka z celowanym testem regresji.
3. **Zweryfikować istniejący stos.** Prawdziwy PostgreSQL, Node 22, Docker/Caddy, sesje, HTTPS, backup. Uzupełnić testy integracyjne/E2E dla rzeczywistych przepływów, zanim auth będzie podstawą nowych danych.
4. **Uzupełnić rzeczywistą zawartość.** Szczegóły pozostałych projektów, teksty recenzji/testów, pliki/media i zweryfikowane dane porównania. Braki treści nie wymagają globalnej warstwy.
5. **Uzgodnione dane biznesowe przenieść na serwer etapami.** Jeden moduł naraz: źródło projektów/publikacji i kontrola dostępu, następnie komentarze/głosy/reakcje z autoryzacją i walidacją. To rekomendacja, nie wdrożenie w Etapie 0.
6. **Domknąć osobiste moduły oraz formularze.** Zapisane/obserwowane/aktywność po określeniu kontraktów. Rejestracja/reset, powiadomienia i wysyłka dopiero na odrębne polecenie; nie dodawano integracji.
7. **Dopracować UI i konsolidować wyłącznie przy potrzebie.** Puste stany, tablet, media, klawiatura, długie teksty, lokalne porządkowanie CSS i gęstego JSX podczas pracy w danym module. Płatności i zewnętrzne publikowanie pozostają osobnymi przyszłymi zakresami.

## 15. Kontrole wykonane na początku i na końcu

Nie istnieje skrypt `typecheck`; użyto lokalnego `npm exec tsc -- -b`. `test:watch` jest trybem obserwacji tego samego zestawu, nie odrębnym testem do końcowego uruchomienia. Backend jest częścią `npm test`.

| Kontrola | Wynik początkowy | Wynik końcowy |
| --- | --- | --- |
| `npm run lint` | PASS | PASS |
| `npm test` | PASS: 4 pliki / 41 testów | PASS: 4 pliki / 41 testów |
| `npm exec tsc -- -b` | PASS | PASS |
| `npm run build` | PASS | PASS |
| `npm run check:server` | PASS | PASS |
| `npm run check:encoding` | PASS | PASS |
| `git diff --check` i kontrola nowych plików | Nie było zmian | PASS |
| Testy E2E | Brak zestawu/config/dependency | Nie istnieją |
| Live backend / PostgreSQL | Brak DATABASE_URL; proces zatrzymał się z błędem konfiguracji | Niezweryfikowane |
| Docker/Caddy | Brak narzędzi lokalnych | Niezweryfikowane |
| `npm audit --omit=dev --json` | Endpoint npm niedostępny; exit 1 | Brak wyniku podatności |

Pełny zapis końcowego przebiegu: [kontrole.txt](dowody/kontrole.txt).

Istniejący zestaw: **2 testy dostępu do LAB**, **15 testów logiki projektów/uprawnień**, **12 testów komponentów projektu**, **12 testów API auth/health**. Dialog i media w jsdom mają stuby, więc zielony test nie zastępuje natywnego odtwarzania ani realnego fullscreen.

Dodatkowe próby wykonano bez zmiany kodu aplikacji: produkcyjna fabryka Express z kontrolowaną pulą, odrzucenie Origin, limit prób, fallback SPA, brakujący plik, zbyt duży JSON i magazyn rzucający wyjątek. Ich wyniki opisano powyżej; nie powstał nowy stały zestaw testów.

Końcowa granica: audyt nie obejmuje wdrożenia, zmian kont/sekretów, commitu, push ani implementacji Etapu 1.
