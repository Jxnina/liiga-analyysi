import fs from "node:fs";
import path from "node:path";
import { parse } from "csv-parse/sync";
import { dataPath, openDatabase } from "./database";
import { isIsoDate } from "./matchDates";
import type { Match } from "./models/Match";

// CSV-tiedoston tiedot tulevat aluksi tekstinä. Maalit ja katsojamäärät muutetaan luvuiksi.
interface CsvMatch {
    Date: string;
    Kotijoukue?: string;
    Kotijoukkue?: string;
    Vierasjoukkue: string;
    MaalitKoti: string;
    MaalitVieras: string;
    Tulos: string;
    Tuomari: string;
    Katsojat: string;
}

type MatchData = Omit<Match, "id">;

const columns = `home_team, away_team, home_goals, away_goals,
                 result, referee, attendance, match_date`;

// Maaleille ja katsojamäärälle hyväksytään nolla tai positiivinen kokonaisluku.
function parseInteger(value: string): number {
    const number = Number(value);
    if (!/^\d+$/.test(value) || !Number.isSafeInteger(number)) {
        throw new Error(`Virheellinen kokonaisluku "${value}".`);
    }
    return number;
}

function readMatch(row: CsvMatch): MatchData {
    // Kotijoukkueen sarake voidaan löytää kummallakin otsikolla.
    const home = row.Kotijoukkue ?? row.Kotijoukue;
    if (!home || !row.Vierasjoukkue || !row.Tulos || !row.Tuomari || home === row.Vierasjoukkue) {
        throw new Error("Ottelun joukkue, tuloskoodi tai tuomari puuttuu tai on virheellinen.");
    }

    // Päivämäärässä siirretään vuosi alkuun, jotta päivät järjestyvät oikein tietokannassa.
    const [day, month, year] = row.Date.split("/");
    const date = `${year}-${month}-${day}`;
    if (!/^\d{2}\/\d{2}\/\d{4}$/.test(row.Date) || !isIsoDate(date)) {
        throw new Error(`Virheellinen ottelupäivä "${row.Date}".`);
    }

    return {
        home_team: home,
        away_team: row.Vierasjoukkue,
        home_goals: parseInteger(row.MaalitKoti),
        away_goals: parseInteger(row.MaalitVieras),
        result: row.Tulos,
        referee: row.Tuomari,
        attendance: parseInteger(row.Katsojat),
        match_date: date
    };
}

function readCsv(): MatchData[] {
    // CSV:n ensimmäinen rivi kertoo, missä sarakkeessa kukin tieto on. Tyhjät rivit jätetään väliin.
    const csv = fs.readFileSync(path.join(dataPath, "liiga25-26.csv"), "utf8");
    const rows: CsvMatch[] = parse(csv, { columns: true, skip_empty_lines: true, trim: true, bom: true });

    if (rows.length === 0) {
        throw new Error("CSV-tiedostossa ei ole otteluita.");
    }

    // Jos sama koti- ja vierasjoukkueen pari löytyy kahdesti samalta päivältä, tuonti keskeytetään.
    const matchKeys = new Set<string>();
    return rows.map((row, index) => {
        try {
            const match = readMatch(row);
            const key = JSON.stringify([match.match_date, match.home_team, match.away_team]);
            if (matchKeys.has(key)) {
                throw new Error("Sama koti- ja vierasjoukkueen ottelu on jo tällä päivällä.");
            }
            matchKeys.add(key);
            return match;
        } catch (error) {
            const message = error instanceof Error ? error.message : String(error);
            throw new Error(`CSV:n ottelu ${index + 1}: ${message}`);
        }
    });
}

try {
    // Koko tiedosto tarkistetaan ennen tietokannan avaamista kirjoitusta varten.
    const matches = readCsv();
    const schema = fs.readFileSync(path.join(dataPath, "schema.sql"), "utf8");
    const db = openDatabase(false);

    try {
        // Tarkistus ja tallennus tehdään yhdessä. Virhe peruu koko tuonnin.
        const importMatches = db.transaction(() => {
            db.exec(schema);
            const existing = db.prepare(`SELECT ${columns} FROM matches`).all() as MatchData[];

            if (existing.length > 0) {
                // Molemmat listat järjestetään, jotta rivien järjestys tiedostossa ei vaikuta vertailuun.
                // Jos tiedot ovat samat, otteluita ei lisätä uudelleen.
                const existingRows = existing.map(row => JSON.stringify(row)).sort();
                const csvRows = matches.map(row => JSON.stringify(row)).sort();
                if (existingRows.length !== csvRows.length || existingRows.some((row, i) => row !== csvRows[i])) {
                    throw new Error("Kannassa on eri aineisto. Aseta LIIGA_DB osoittamaan uuteen tiedostoon.");
                }
                console.log(`Tietokannassa on jo samat ${matches.length} ottelua.`);
                return;
            }

            // Sama tallennuskysely palvelee kaikkia rivejä. Kysymysmerkkien tilalle annetaan ottelun tiedot.
            const insert = db.prepare(`INSERT INTO matches (${columns}) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`);
            for (const match of matches) {
                insert.run(match.home_team, match.away_team, match.home_goals, match.away_goals,
                    match.result, match.referee, match.attendance, match.match_date);
            }
            console.log(`Tuotiin ${matches.length} ottelua.`);
        });

        // Tietokannan kirjoitusvuoro varataan heti, jotta kaksi tuontia eivät lisää samoja otteluita.
        importMatches.immediate();
    } finally {
        db.close();
    }
} catch (error) {
    console.error("CSV-tuonti epäonnistui:", error);
    process.exitCode = 1;
}
