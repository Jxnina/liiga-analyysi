import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parse } from "csv-parse/sync";
import db from "./database.js";

// Selvitetään tiedoston sijainti
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Määritellään CSV-ottelun rakenne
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

// Määritellään tiedostopolut
const dataPath = path.resolve(__dirname, "../../data");
const csvPath = path.join(dataPath, "liiga25-26.csv");
const schemaPath = path.join(dataPath, "schema.sql");

// Muunnetaan merkkijono kokonaisluvuksi
function parseInteger(value: string): number {
    const number = Number(value);

    if (
        !value?.trim() ||
        !Number.isInteger(number) ||
        number < 0
    ) {
        throw new Error(`Invalid integer: ${value}`);
    }

    return number;
}

// Muunnetaan päivämäärä ISO-muotoon
function formatDate(value: string): string {
    if (!/^\d{2}\/\d{2}\/\d{4}$/.test(value)) {
        throw new Error(`Invalid date: ${value}`);
    }

    const [day, month, year] = value.split("/");
    const date = `${year}-${month}-${day}`;

    const parsedDate = new Date(`${date}T00:00:00Z`);

    if (
        Number.isNaN(parsedDate.getTime()) ||
        parsedDate.toISOString().slice(0, 10) !== date
    ) {
        throw new Error(`Invalid date: ${value}`);
    }

    return date;
}

try {
    console.log("Creating database tables...");

    // Luetaan ja suoritetaan SQL-rakenne
    const schema = fs.readFileSync(schemaPath, "utf-8");
    db.exec(schema);

    console.log("Reading CSV file...");

    // Luetaan CSV-tiedosto
    const csvData = fs.readFileSync(csvPath, "utf-8");

    // Muunnetaan CSV-rivit olioiksi
    const matches: CsvMatch[] = parse(csvData, {
        columns: true,
        skip_empty_lines: true,
        trim: true,
        bom: true
    });

    if (matches.length === 0) {
        throw new Error("CSV file contains no matches");
    }

    // Valmistellaan parametrisoitu SQL-kysely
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
    `);

    // Luodaan tietokantatransaktio
    const importMatches = db.transaction(
        (rows: CsvMatch[]) => {

            // Estetään otteluiden monistuminen
            db.exec("DELETE FROM matches");

            // Käydään kaikki ottelut läpi
            for (const match of rows) {

                // Tarkistetaan pakolliset tekstikentät
                if (
                    !match.Kotijoukkue ||
                    !match.Vierasjoukkue ||
                    !match.Tulos ||
                    !match.Tuomari
                ) {
                    throw new Error("Missing match data");
                }

                // Lisätään ottelu tietokantaan
                insert.run(
                    match.Kotijoukkue,
                    match.Vierasjoukkue,
                    parseInteger(match.MaalitKoti),
                    parseInteger(match.MaalitVieras),
                    match.Tulos,
                    match.Tuomari,
                    parseInteger(match.Katsojat),
                    formatDate(match.Date)
                );
            }
        }
    );

    console.log("Importing matches...");

    // Suoritetaan transaktio
    importMatches(matches);

    // Tarkistetaan otteluiden lukumäärä
    const count = db.prepare(
        "SELECT COUNT(*) AS count FROM matches"
    ).get() as { count: number };

    console.log("Import completed successfully!");
    console.log(`Imported matches: ${count.count}`);

} catch (error) {
    // Tulostetaan mahdollinen virhe
    console.error("Import failed:", error);
    process.exitCode = 1;

} finally {
    // Suljetaan tietokantayhteys
    db.close();
}
