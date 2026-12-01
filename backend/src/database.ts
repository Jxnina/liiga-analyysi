import Database from "better-sqlite3"; //Ottaa SQLite3-kirjaston käyttöön
import path from "node:path"; // mahdollistaa tiedostopolkujen käsittelyn
import { fileURLToPath } from "node:url"; // mahdollistaa tiedostopolkujen käsittelyn

// Selvitetään nykyisen tiedoston sijainti
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Määritellään tietokannan tiedostopolku
const dbPath = path.resolve(
    __dirname,
    "../../data/liiga.db"
);

// Avataan tai luodaan SQLite-tietokanta
const db = new Database(dbPath);

// Viedään tietokantayhteys muiden tiedostojen käyttöön
export default db;
