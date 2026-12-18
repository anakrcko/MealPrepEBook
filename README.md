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

## Uređivanje recepata preko Pages CMS-a

Recepti koje vide svi su u folderu `recepti/`, jedan JSON fajl po receptu. Ime fajla je id recepta, a fotografije su u `public/slike/`.

1. Otvori <https://app.pagescms.org> i prijavi se preko GitHub-a.
2. Izaberi repozitorijum. Forma je opisana u fajlu `.pages.yml`.
3. Dodaj ili izmeni recept, ubaci fotografiju i klikni **Save**. Pages CMS pravi commit na GitHub-u, a Cloudflare za minut-dva objavljuje novu verziju.
4. Na telefonu zatvori i ponovo otvori aplikaciju (sa internetom). Novi recepti se pojave sami.

Svaki recept ima polje **Obrok** (doručak, ručak, večera, može više). Recept bez tog polja važi za ručak i večeru.
U nedeljnom planu se doručak uključuje prekidačem „Planiraj i doručak“.

**Kategorije i oznake** se takođe uređuju u Pages CMS-u, u sekcijama *Kategorije* i *Oznake* (fajlovi u `kategorije/` i `oznake/`).
Kategorija ima naziv, boju, sličicu (kad recept nema fotografiju) i redosled. Nova kategorija ili oznaka se odmah nudi u receptima.
Oznake „Za poneti u staklenoj činiji“, „Čuva se 3+ dana“ i „Može da se zamrzne“ ne preimenuj, jer od njih zavise saveti u aplikaciji.
Jedinice mere i odeljci prodavnice ostaju u kodu, jer od njih zavise sabiranje količina i oblici reči („1 kašika“, „2 kašike“).

Kako aplikacija usklađuje recepte sa onima iz CMS-a:
- **nov recept** se dodaje;
- **izmenjen recept** se ažurira, ali samo ako ga na telefonu nisi menjala preko „Izmeni“. Lična napomena uvek ostaje;
- **recept obrisan u CMS-u** nestaje, osim ako si ga na telefonu menjala;
- **recept koji si obrisala na telefonu** se ne vraća. Vraća ga samo dugme „Vrati početne recepte“.

Ako fajl recepta nije ispravan (npr. nema sastojaka ni porcija), aplikacija ga preskoči i nastavi da radi. Greška se vidi u `npm test` i u konzoli pregledača.

## Gde se čuvaju podaci

Sve se čuva **samo u pregledaču na tom uređaju** (`localStorage`, ključ `mealprep-kuvarica-v1`):
recepti, napomene, nedeljni plan, podešavanja, frižider, kupljene, sakrivene i ručno dodate stavke.
Nema servera i naloga. Telefon i računar **ne dele** podatke automatski.

Podaci se brišu ako obrišeš podatke sajta u pregledaču ili koristiš privatni režim.

Pri prvom pokretanju učitavaju se početni recepti iz foldera `recepti/`, a posle se usklađuju kao što je gore opisano.

## Rezervna kopija

Na stranici **Dodaj recept**, u delu *Rezervna kopija recepata*:

- **Izvezi sve recepte (JSON):** preuzima fajl `kuvarica-recepti-GGGG-MM-DD.json`. Čuvaj ga na Drive-u, mejlu i slično.
- **Uvezi iz fajla:** spaja recepte po `id`. Isti `id` se zamenjuje, a novi se dodaju. Ako fajl nije ispravan, piše tačno šta ne valja.
- **Vrati početne recepte:** vraća recepte iz foldera `recepti/`. Pre toga napravi rezervnu kopiju.

Za prenos recepata na drugi telefon izvezi ih na jednom, pa uvezi na drugom.

## Struktura

```
recepti/*.json         početni recepti (jedan fajl po receptu, uređuju se i preko Pages CMS-a)
kategorije/*.json      kategorije (naziv, boja, sličica, redosled)
oznake/*.json          oznake za recepte
public/slike/          fotografije recepata
.pages.yml             forma za Pages CMS
wrangler.jsonc         objava na Cloudflare
src/lib/               čista logika + testovi (skaliranje, množine, spisak, frižider, plan, uvoz/izvoz, čuvanje)
src/store/             stanje aplikacije i čuvanje u localStorage
src/components/        kartice, modal, ilustracije, ikonice
src/pages/             stranice
```
