import fs from "node:fs"; // node.js moduuli tiedostojen käsittelyyn
import path from "node:path"; // node.js moduuli tiedostopolkujen käsittelyyn
import { parse } from "csv-parse/sync"; // muuntaa CSV-tiedoston JavaScript-olioiksi
import db from "./database.js"; // tuo tietokannan käyttöön

const __filename = new URL(import.meta.url).pathname; // määrittää nykyisen tiedoston polun
const __dirname = path.dirname(__filename); // määrittää nykyisen kansion polun

// Interfacen määrittely CSV-tiedoston sarakkeille
interface CsvMatch {
    Date: string;
    Kotijoukkue: string;
    Vierasjoukkue: string;
    MaalitKoti: string;
    MaalitVieras: string;
    Tulos: string;
    Tuomari: string;
    Katsojat: string;
}

// Tiedostojen polkujen määrittely, jotta ei tarvitse kirjoittaa henkilökohtaista tiedostopolkua
const dataPath = path.resolve(__dirname, "../../data"); //resolve muodostaa absoluuttisen polun data-kansioon
const csvPath = path.join(dataPath, "liiga25-26.csv"); //join yhdistää kansion polun ja tiedostonimen
const schemaPath = path.join(dataPath, "schema.sql"); 

try { //virheiden käsittely, jotta ohjelma ei kaadu, jos jokin menee pieleen
    console.log("Creating database tables..."); //tulostetaan viesti, jotta käyttäjä tietää missä mennään

    // Luetaan tietokannan rakenne
    const schema = fs.readFileSync(schemaPath, "utf-8");
    db.exec(schema); //suorittaa SQL-kyselyt tietokantaan

    console.log("Reading CSV file...");

    // Luetaan alkuperäinen CSV-tiedosto
    const csvData = fs.readFileSync(csvPath, "utf-8"); // Sync tarkoittaa synkronista toimintaa, eli ohjelma odottaa, että tiedoston lukeminen on valmis ennen kuin jatkaa eteenpäin

    const matches: CsvMatch[] = parse(csvData, { //parse käsittelee CSV-tiedoston ja muuntaa sen JavaScript-olioiksi
        columns: true, //käyttää ensimmäistä riviä sarakkeiden niminä
        skip_empty_lines: true, //ohittaa tyhjät rivit
        trim: true, //poistaa ylimääräiset välilyönnit sarakkeiden alusta ja lopusta
        bom: true, // poistaa mahdollisen BOM-merkin tiedoston alussa

    });

    // Valmistellaan SQL INSERT -kysely, jolla uusia otteluita lisätään tietokantaan
    //prepare-metodi valmistaa SQL-kyselyn, mutta ei lisää sitä vielä tietokantaan. Se palauttaa olion, jolla voidaan suorittaa kysely useita kertoja eri arvoilla.
    const insert = db.prepare(`
        INSERT INTO matches (
            home_team,
            away_team,
            home_goals,
            away_goals,
            result,
            referee,
            attendance,
            match_date
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `); // ? = paikkamerkki, johon myöhemmin asetetaan arvot

    // Tuodaan ottelut yhden transaktion sisällä
    const importMatches = db.transaction(
        (rows: CsvMatch[]) => {

            // poistaa aikaisemmat ottelut matches-taulusta, jotta ei tule päällekkäisiä tietoja
            db.exec("DELETE FROM matches");

            for (const match of rows) { // käydään läpi jokainen ottelu CSV-tiedostosta ja lisätään se tietokantaan

                // Muunnetaan päivämäärä ISO-muotoon, koska SQLite tallentaa päivämäärät tekstinä ja ISO-muoto on helpoin käsitellä
                const [day, month, year] =
                    match.Date.split("/");

                const date = `${year}-${month}-${day}`;

                insert.run( // suoritetaan SQL INSERT -kysely, jossa asetetaan ?-paikkamerkkien arvot
                    match.Kotijoukkue,
                    match.Vierasjoukkue,
                    Number(match.MaalitKoti),
                    Number(match.MaalitVieras),
                    match.Tulos,
                    match.Tuomari,
                    Number(match.Katsojat),
                    date
                );
            }
        }
    );

    console.log("Importing matches...");

    importMatches(matches); // tässä kohtaa suoritetaan transaktio, eli kaikki ottelut lisätään tietokantaan kerralla

    const count = db.prepare(
        "SELECT COUNT(*) AS count FROM matches"
    ).get() as { count: number }; // tässä kohtaa lasketaan, kuinka monta ottelua tietokantaan on lisätty ja tallennetaan se count-muuttujaan
    // Onnistumisviestin tulostus
    console.log("Import completed successfully!");
    console.log(`Imported matches: ${count.count}`);
// jos virhe tapahtuu, se tulostetaan konsoliin ja ohjelma lopetetaan virhekoodilla 1
} catch (error) {
    console.error("Import failed:", error);
    process.exitCode = 1;
// finally -lohko suoritetaan kun try/catch -lohko on suoritettu, riippumatta siitä onnistuiko tuonti. 
} finally {
    db.close(); // tietokantayhteys suljetaan
}
