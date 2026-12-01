import Database from "better-sqlite3"; //Ottaa SQLite3-kirjaston käyttöön
import path from "node:path"; // mahdollistaa tiedostopolkujen käsittelyn
import { fileURLToPath } from "node:url"; // mahdollistaa tiedostopolkujen käsittelyn

const __filename = fileURLToPath(import.meta.url); // määrittää nykyisen tiedoston polun
const __dirname = path.dirname(__filename); // määrittää nykyisen kansion polun

const dbPath = path.resolve( //Määrittää tietokannan polun
    __dirname,
    "../../data/liiga.db"
);

const db = new Database(dbPath); //Avaa tai luo tietokannan

export default db; // mahdollistaa tietokannan käytön muissa tiedostoissa