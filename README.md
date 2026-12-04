# Liiga Analyysi

Liiga Analyysi on Palvelintekniikat- ja Selainalusta-kurssien yhteinen lopputyö. Sivulla voi tutkia joukkueiden voittoja, maaleja ja katsojamääriä. Kurssin CSV-tiedostossa on 480 kuvitteellista ottelua kaudelta 2025–2026.

Palvelintekniikkojen osuus on backend eli palvelin. Se hakee ottelut ja tilastot SQLite-tietokannasta. Selainalustan osuus on frontend eli selaimessa näkyvä sivu. Se hakee tiedot palvelimelta ja näyttää ne taulukoissa ja kaavioissa.

## Näin käynnistät projektin

Tarvitset Node.js:n (22.12 tai uudemman) ja npm:n. Avaa projektin kansio VS Codessa ja avaa kaksi päätettä. Aloita molemmissa projektin juurikansiosta.

**Pääte 1 – backend**

Jos sinulla on jo `.env`-tiedosto, jätä kopiointikomento väliin. Jos `data/liiga.db` puuttuu, aja `npm run db:import` ennen komentoa `npm run dev`.

```sh
cd backend
npm ci
cp .env.example .env
npm run dev
```

Palvelimen toiminnan voi tarkistaa selaimessa. [Palvelimen tilatarkistus](http://localhost:3000/api/health)

**Pääte 2 – frontend**

```sh
cd frontend
npm ci
npm run dev -- --strictPort
```

Avaa tämän jälkeen sivu selaimessa. [Liiga Analyysi](http://localhost:5173/)

### Käännetyn version ajaminen

Aja `npm run build` projektin juurikansiossa. Pysäytä kehityspalvelimet näppäimillä Ctrl+C, jotta portit vapautuvat. Käynnistä sitten nämä komennot omissa päätteissään projektin juurikansiosta.

```sh
npm --prefix backend start
```

```sh
npm --prefix frontend run preview -- --port 5173 --strictPort
```

### Osoitteet ja muut asetukset

Oletusasetuksilla backend toimii portissa 3000 ja frontend portissa 5173. Jos käytät muita osoitteita, voit vaihtaa ne `.env`-tiedostoissa.

| Missä | Asetus | Oletus |
| --- | --- | --- |
| `backend/.env` | `SERVERNAME`, backendin osoite | `localhost` |
| `backend/.env` | `SERVERPORT`, backendin portti | `3000` |
| `backend/.env` | `LIIGA_DB`, tietokannan polku backend-kansiosta | `../data/liiga.db` |
| `backend/.env` | `FRONTEND_URL`, osoite josta selain saa hakea tietoja | `http://localhost:5173` |
| `frontend/.env` | `VITE_API_URL`, osoite josta frontend hakee tiedot | `http://localhost:3000/api` |

Jos muutat frontendin porttia, päivitä myös backendin `FRONTEND_URL`. Frontendin `.env`-tiedostoa tarvitaan, jos vaihdat backendin osoitetta. Käynnistä palvelimet uudelleen asetusten muuttamisen jälkeen.

## Mitä sivulla voi tehdä?

- **Kauden avainluvut.** Katso montako ottelua, joukkuetta ja maalia aineistossa on. Prosentit kertovat muutoksen kahden viimeisen aineistokuukauden välillä.
- **Kuukausikaavio.** Vaihda mittariksi katsojakeskiarvo, maalikeskiarvo tai ottelumäärä. Valitse kuukausi valikosta tai klikkaa kaavion pistettä. Valitun kuukauden piste on isompi. Tarkka luku näkyy kaavion yläpuolella.
- **Ottelurajaus.** Avaa **Rajaa otteluita**. Voit rajata joukkueen ja päivien mukaan tai hakea joukkueen tai tuomarin nimellä. Rajaus päivittää tulosjakauman, joukkuetilastot ja ottelutaulukon. Kauden avainluvut ja kuukausikaavio kuvaavat koko aineistoa.
- **Muut tilastot.** Sivulla näkyvät myös kotipelien katsojaluvut, kymmenen suurimman yleisömäärän ottelua ja tuomarien ottelumäärät. Kaavioiden tarkat luvut löytyvät taulukoista. Ottelutaulukkoa voi järjestää sen otsikoista.

Voittaja päätellään maaliluvuista. Taulukon tuloskoodeissa `K` ja `V` tarkoittavat koti- ja vierasvoittoa, `KJ` ja `VJ` jatkoaikavoittoa sekä `RLK` ja `RLV` rangaistuslaukauskilpailun voittoa.

## Miten projekti toimii?

| Kansio | Mitä siellä on? |
| --- | --- |
| `backend/` | TypeScriptillä ja Expressillä tehty palvelin. `App.ts` käynnistää sen. `MatchRepository.ts` hakee ottelut SQLite-kannasta ja `Statistics.ts` laskee tilastot SQL:llä. |
| `frontend/` | TypeScriptillä, HTML:llä ja CSS:llä tehty sivu. Vite käynnistää sen ja Chart.js piirtää kaaviot. |
| `data/` | Kurssin `liiga25-26.csv`, tietokannan rakenne tiedostossa `schema.sql` ja palautuspaketin valmis `liiga.db`. |
| `screenshots/` | Kuvakaappaukset sovelluksesta. |

### Yhteys kurssin esimerkkeihin

Luento 6:n esimerkissä `CsvReader` lukee ottelut tiedostosta. Tässä projektissa `ApiReader` hakee ottelut palvelimelta ja odottaa vastausta `await`-komennolla. Lukija ja analyysi ovat omissa osissaan kuten luennolla. `MatchAnalyzer` käy ottelut läpi ja laskee voitot sekä tehdyt ja päästetyt maalit.

Palvelimen reitit tehdään Expressillä samaan tapaan kuin MySQL-esimerkissä. SQLite-kyselyissä käytetään luentoesimerkin `prepare`-, `all`- ja `get`-komentoja. Esimerkiksi ottelun tunniste annetaan kyselylle erikseen `?`-merkin kohdalle.

`main.ts` lukee hakuehdot lomakkeelta. `ApiReader` lähettää ne palvelimelle, ja `MatchRepository` hakee ottelut. Sivu päivittää joukkuekaaviot ja ottelutaulukon hakutuloksilla.

### Tietokannan luominen CSV:stä

Aja tuonti tarvittaessa backend-kansiossa.

```sh
npm run db:import
```

Tuonti luo `matches`-taulun tiedoston `data/schema.sql` avulla. Jokaisessa rivissä on ottelun tunniste, päivä, joukkueet, maalit, tuloskoodi, tuomari ja katsojamäärä. Tuonti tarkistaa CSV:n rivit ja muuttaa päivät muotoon `YYYY-MM-DD`. Jos kannassa on jo sama aineisto, tuonti jättää rivit paikoilleen. Jos sisältö on eri, tuonti keskeytyy. Uuden kannan voi silloin luoda asettamalla `LIIGA_DB`-muuttujaan uuden tiedoston nimen.

## API ja sen kokeilu

Kaikki reitit käyttävät `GET`-pyyntöä. Vastaukset tulevat JSON-muodossa.

| Reitti | Mitä se palauttaa? |
| --- | --- |
| `/` | Palvelun nimi ja kausi. |
| `/api/health` | Tieto siitä, että palvelin saa yhteyden ottelutauluun. |
| `/api/matches` | Ottelut. Hakuehtoja ovat `team`, `from`, `to` ja `search`. |
| `/api/matches/:id` | Yksi ottelu sen tunnisteella. |
| `/api/teams` | Kaikki joukkueet. |
| `/api/statistics/summary` | Kauden yhteenveto. |
| `/api/statistics/wins` | Pelatut ja voitetut ottelut joukkueittain. |
| `/api/statistics/results` | Koti- ja vierasvoitot sekä tasatulokset. |
| `/api/statistics/goals` | Tehdyt ja päästetyt maalit joukkueittain. |
| `/api/statistics/attendance` | Kotipelien katsojaluvut joukkueittain. |
| `/api/statistics/top-attendance` | Kymmenen ottelua, joissa oli eniten katsojia. |
| `/api/statistics/referees` | Tuomarien ottelumäärät. |
| `/api/statistics/monthly` | Ottelu-, maali- ja katsojaluvut kuukausittain. |

Esimerkiksi `/api/matches?team=Ilves&from=2025-09-01&to=2025-09-30` palauttaa Ilveksen yhdeksän syyskuun ottelua.

Pyyntöjä voi kokeilla VS Coden REST Client -laajennuksella. Avaa `backend/test.http` ja paina pyynnön yläpuolelta **Send Request**. Aja **Kaikki ottelut** ennen yksittäisen ottelun hakua, sillä se käyttää listan ensimmäistä tunnistetta.

API-reitit testattiin curlilla. Tilastot verrattiin tietokannan lukuihin, ja kaikki 480 ottelua täsmäsivät CSV-tiedostoon. Selaimessa kokeiltiin muun muassa rajausta, lajittelua ja kuukausikaavion valintoja myös puhelimen levyisessä näkymässä.

## Kuvakaappaukset

- [Kauden yleiskuva ja kuukausikaavio](screenshots/01-kausiyhteenveto.jpg)
- [Ilveksen syyskuun joukkuetilastot](screenshots/02-suodatetut-tilastot.jpg)
- [Rajattu ottelutaulukko](screenshots/03-ottelutaulukko.jpg)
- [Yleisötilastot](screenshots/04-yleisotilastot.jpg)
- [Näkymä puhelimella](screenshots/05-mobiilinakyma.jpg)
- [Esimerkki API-vastauksesta](screenshots/06-rest-yhteenveto.jpg)
