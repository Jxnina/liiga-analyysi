
import express from "express";
import cors from "cors";

import type {
    Request,
    Response,
    NextFunction
} from "express";

import { MatchRepository }
    from "./repositories/MatchRepository.js";

import { MatchService }
    from "./services/MatchService.js";

import { createMatchRoutes }
    from "./routes/matchRoutes.js";

import { createStatisticsRoutes }
    from "./routes/statisticsRoutes.js";

// Luodaan Express-sovellus
const app = express();

// Määritellään palvelimen portti
const PORT = 3000;

// Otetaan käyttöön CORS
app.use(cors());

// Otetaan käyttöön JSON-pyyntöjen käsittely
app.use(express.json());

// Luodaan repository-olio
const repository = new MatchRepository();

// Luodaan service-olio
const service = new MatchService(repository);

// Palvelimen etusivu
app.get("/", (_req, res) => {
    res.json({
        message: "Liiga Analytics API",
        season: "2025-2026"
    });
});

// Palvelimen toimintatesti
app.get("/api/health", (_req, res) => {
    res.status(200).json({
        status: "ok"
    });
});

// Otteluiden reitit
app.use(
    "/api/matches",
    createMatchRoutes(service)
);

// Tilastojen reitit
app.use(
    "/api/statistics",
    createStatisticsRoutes(service)
);

// Joukkueiden reitti
app.get("/api/teams", (_req, res) => {
    const teams = service.getTeams();

    res.status(200).json(teams);
});

// Tuntemattomien reittien käsittely
app.use((_req, res) => {
    res.status(404).json({
        error: "Route not found"
    });
});

// Yleinen virheenkäsittely
app.use((
    error: unknown,
    _req: Request,
    res: Response,
    next: NextFunction
) => {
    console.error(error);

    if (res.headersSent) {
        next(error);
        return;
    }

    res.status(500).json({
        error: "Internal server error"
    });
});

// Käynnistetään palvelin
app.listen(PORT, () => {
    console.log("Liiga Analytics API is running");
    console.log(`http://localhost:${PORT}`);
});
