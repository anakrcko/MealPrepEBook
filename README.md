# Meal prep kuvarica

Lična kuvarica za meal prep: recepti, „šta imam u frižideru“, nedeljni plan, spisak za kupovinu i plan kuvanja.
Radi u pregledaču, na telefonu može da se instalira kao aplikacija i radi i bez interneta.

## Pokretanje

Potreban je [Node.js](https://nodejs.org) 18 ili noviji.

```bash
npm install        # samo prvi put
npm run dev        # razvojni server na http://localhost:5173
npm test           # testovi (Vitest)
```

### Otvaranje na telefonu (ista Wi-Fi mreža)

```bash
npm run build
npx vite preview --host
```

U terminalu piše adresa tipa `Network: http://192.168.1.20:4173/`. Otvori je na telefonu.
Instalacija na početni ekran i offline rad zahtevaju **https**, pa za pravu instalaciju objavi aplikaciju (vidi dole).

## Build

```bash
npm run build
```

Gotov sajt je u folderu `dist/`. Putanje su relativne (`base: './'`), a rute koriste `#` (npr. `#/recept/musaka`),
pa sajt radi sa bilo kog foldera i bilo kog statičkog hostinga.

## Objavljivanje na GitHub Pages

1. Napravi repozitorijum na GitHub-u i pošalji kod (`git push`).
2. Najlakše je preko paketa `gh-pages`:
   ```bash
   npm install --save-dev gh-pages
   npm run build
   npx gh-pages -d dist
   ```
3. Na GitHub-u: **Settings → Pages → Branch: `gh-pages` / root**.
4. Posle minut-dva sajt je na `https://<korisnik>.github.io/<repozitorijum>/`.

**Netlify:** prevuci folder `dist/` na <https://app.netlify.com/drop>.

### Instalacija na telefon

Otvori objavljeni sajt, pa:
- **Android (Chrome):** meni ⋮ → *Instaliraj aplikaciju* / *Dodaj na početni ekran*.
- **iPhone (Safari):** dugme za deljenje → *Dodaj na početni ekran*.

Posle prvog otvaranja aplikacija radi i bez interneta, na primer u prodavnici.

## Gde se čuvaju podaci

Sve se čuva **samo u pregledaču na tom uređaju** (`localStorage`, ključ `mealprep-kuvarica-v1`):
recepti, napomene, nedeljni plan, podešavanja, frižider, kupljene, sakrivene i ručno dodate stavke.
Nema servera i naloga. Telefon i računar **ne dele** podatke automatski.

Podaci se brišu ako obrišeš podatke sajta u pregledaču ili koristiš privatni režim.

Pri prvom pokretanju učitavaju se početni recepti iz `seed/recepti.json`.

## Rezervna kopija

Na stranici **Dodaj recept**, u delu *Rezervna kopija recepata*:

- **Izvezi sve recepte (JSON):** preuzima fajl `kuvarica-recepti-GGGG-MM-DD.json`. Čuvaj ga na Drive-u, mejlu i slično.
- **Uvezi iz fajla:** spaja recepte po `id`. Isti `id` se zamenjuje, a novi se dodaju. Ako fajl nije ispravan, piše tačno šta ne valja.
- **Vrati početne recepte:** vraća recepte iz `seed/recepti.json`. Pre toga napravi rezervnu kopiju.

Za prenos recepata na drugi telefon izvezi ih na jednom, pa uvezi na drugom.

## Struktura

```
seed/recepti.json      početni recepti
src/lib/               čista logika + testovi (skaliranje, množine, spisak, frižider, plan, uvoz/izvoz, čuvanje)
src/store/             stanje aplikacije i čuvanje u localStorage
src/components/        kartice, modal, ilustracije, ikonice
src/pages/             stranice
```
