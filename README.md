# liiga-analyysi

Palvelintekniikat- ja Selainalusta-kurssien työ kauden 2025–2026 kuvitteellisista liigaotteluista. Sivulla on taulukoita ja kaavioita voitoista, maaleista, yleisömääristä ja tuomareista. Otteluita voi rajata joukkueen tai päivän mukaan ja hakea nimellä.

## Käynnistys

Tarvitset Node.js:n (vähintään 22.12) ja npm:n. Avaa kaksi päätettä projektin kansiossa. Aja `npm ci` ensimmäisellä kerralla.

**Pääte 1 – palvelin**

```sh
cd backend
npm ci
npm run dev
```

**Pääte 2 – selainpuoli**

```sh
cd frontend
npm ci
npm run dev
```

Avaa [liiga-analyysi selaimessa](http://localhost:5173/).

Jos `data/liiga.db` puuttuu, aja `npm run db:import` `backend`-kansiossa `npm ci` -komennon jälkeen ja ennen palvelimen käynnistystä. Komento luo tietokannan CSV-tiedostosta.

Tarvittaessa voit kääntää projektin komennolla `npm run build` projektin kansiossa. Käännetty palvelin käynnistyy `backend`-kansiossa komennolla `npm start`.

## Rakenne

- `backend/src/App.ts` käynnistää TypeScriptillä ja Expressillä tehdyn palvelimen. Palvelin hakee tilastot SQLite-tietokannasta.
- `frontend/src/main.ts` käynnistää TypeScriptillä, HTML:llä ja CSS:llä tehdyn selainpuolen. Vite avaa sivun ja Chart.js piirtää kaaviot. Tiedon hakeminen (`ApiReader`) ja laskeminen (`MatchAnalyzer`) ovat omissa luokissaan.
- `data` sisältää CSV-aineiston ja `schema.sql`-tiedoston. Tietokannan `matches`-taulussa on ottelun päivä, joukkueet, maalit, tuloskoodi, tuomari ja katsojamäärä.

[Kuvakaappaukset](screenshots/)

## API:n kokeilu

Kaikki pyynnöt ovat tiedostossa [backend/test.http](backend/test.http). REST Client tarvitsee `backend`-kansioon `.env`-tiedoston. Jos se puuttuu, tee kopio tiedostosta `.env.example` nimellä `.env`. Avaa `test.http` ja paina **Send Request**.

Oletusasetuksilla palvelin vastaa osoitteessa [localhost:3000/api/health](http://localhost:3000/api/health). Osoitteiden ja tietokannan asetukset löytyvät kansioiden `.env.example`-tiedostoista.

## Arviointi

Tavoitteena oli arvosana 5.

Useita analyysejä: Sovellus laskee voitot, tehdyt ja päästetyt maalit, tulosjakauman,
yleisömäärät, tuomarien ottelumäärät ja kuukausitilastot.

Monipuoliset visualisoinnit: Sivulla on viiva-, pylväs- ja rengaskaavioita. Tarkat luvut näkyvät
myös taulukoissa.

Hyvä ohjelmistoarkkitehtuuri: Selainpuoli, palvelin ja tietokanta ovat omissa osissaan.
Tiedon haku, laskenta ja näyttäminen on jaettu eri tiedostoihin.

Laadukas dokumentaatio: Lähdekoodi on kommentoitua. README kertoo, mitä sovellus tekee, miten se on rakennettu ja
miten se käynnistetään. Mukana on myös kuvakaappauksia.

Omat lisäominaisuudet. Otteluita voi hakea ja rajata, taulukon voi lajitella ja
kuukausikaaviosta voi valita sekä mittarin että kuukauden.

