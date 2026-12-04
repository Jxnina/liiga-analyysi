import express from "express";
import type { Express, NextFunction, Request, Response } from "express";
import cors from "cors";
import { openDatabase } from "./database";
import { MatchRepository } from "./repositories/MatchRepository";
import { Statistics } from "./Statistics";
import { createMatchRoutes } from "./routes/matchRoutes";
import { createStatisticsRoutes } from "./routes/statisticsRoutes";

// Palvelin käyttää .env-tiedoston asetuksia. Puuttuvat arvot saavat tässä oletukset.
const hostname = process.env.SERVERNAME || "localhost";
const port = Number(process.env.SERVERPORT || 3000);
const frontendUrl = process.env.FRONTEND_URL || "http://localhost:5173";

// Avataan tietokanta kerran. Sama yhteys palvelee otteluhakua ja tilastojen laskemista.
const db = openDatabase();
const checkDatabase = db.prepare("SELECT id FROM matches LIMIT 1");
const matches = new MatchRepository(db);
const statistics = new Statistics(db);
const app: Express = express();

// Kirjataan pyynnön tyyppi ja osoite päätteeseen. Sen jälkeen pyyntö jatkaa oikealle reitille.
app.use((req: Request, _res: Response, next: NextFunction) => {
    console.log(`${req.method} ${req.path}`);
    next();
});
// Palvelimen vastauksia saa lukea .env-tiedostossa määritetyltä selainosoitteelta.
app.use(cors({ origin: [frontendUrl] }));
app.use(express.json());

app.get("/", (_req: Request, res: Response) => {
    res.json({ message: "Liiga Analytics API", season: "2025-2026" });
});

// Tilatarkistus vastaa onnistuneesti, kun palvelin pystyy lukemaan ottelutaulun.
app.get("/api/health", (_req: Request, res: Response) => {
    checkDatabase.get();
    res.json({ status: "ok" });
});

app.get("/api/teams", (_req: Request, res: Response) => {
    res.json(matches.getTeams());
});

// Otteluhaut alkavat osoitteella /api/matches ja tilastohaut osoitteella /api/statistics.
app.use("/api/matches", createMatchRoutes(matches));
app.use("/api/statistics", createStatisticsRoutes(statistics));

// Tuntemattomasta osoitteesta palautetaan ilmoitus ja vastauskoodi 404.
app.use((_req: Request, res: Response) => {
    res.status(404).json({ error: "Reittiä ei löytynyt." });
});

// Virheen tarkat tiedot näkyvät päätteessä. Pyynnön lähettäjä saa lyhyen virheilmoituksen.
app.use((error: unknown, _req: Request, res: Response, next: NextFunction) => {
    console.error(error);
    if (res.headersSent) {
        next(error);
        return;
    }
    if (error instanceof URIError || error instanceof SyntaxError && "status" in error && error.status === 400) {
        res.status(400).json({ error: "Virheellinen pyyntö." });
        return;
    }
    res.status(500).json({ error: "Palvelinvirhe." });
});

app.listen(port, hostname, () => {
    console.log(`Liiga Analytics API: http://${hostname}:${port}`);
});
