import Database from "better-sqlite3";
import dotenv from "dotenv";
import path from "node:path";

// Asetustiedosto etsitään backend-kansiosta. Sama paikka toimii kehityksessä ja käännetyssä versiossa.
const backendPath = path.resolve(__dirname, "..");
dotenv.config({ path: path.join(backendPath, ".env"), quiet: true });

export const dataPath = path.resolve(backendPath, "../data");
const dbPath = path.resolve(backendPath, process.env.LIIGA_DB || "../data/liiga.db");

// Tavallinen palvelin lukee kantaa. CSV-tuonti saa lisäksi kirjoittaa kantaan tai luoda sen.
export function openDatabase(readonly = true): Database.Database {
    return new Database(dbPath, { readonly, fileMustExist: readonly });
}
