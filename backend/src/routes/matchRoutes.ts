import { Router } from "express";
import type { Request, Response } from "express";
import { isIsoDate } from "../matchDates";
import type { MatchRepository } from "../repositories/MatchRepository";

export function createMatchRoutes(matches: MatchRepository): Router {
    const router = Router();

    // Otteluhaku käyttää annettuja rajauksia. Tyhjät kentät jätetään pois.
    router.get("/", (req: Request, res: Response) => {
        const { team = "", from = "", to = "", search = "" } = req.query;

        // Jokaisen hakuehdon saa antaa vain kerran. Useampi arvo aiheuttaa virheen.
        if (typeof team !== "string" || typeof from !== "string" ||
            typeof to !== "string" || typeof search !== "string") {
            res.status(400).json({ error: "Anna kullekin suodattimelle yksi arvo." });
            return;
        }

        // Tarkistetaan päivämäärien muoto ja se, että alkupäivä on ennen loppupäivää tai sama päivä.
        if ((from && !isIsoDate(from)) || (to && !isIsoDate(to))) {
            res.status(400).json({ error: "Anna kelvollinen päivämäärä muodossa YYYY-MM-DD." });
            return;
        }

        if (from && to && from > to) {
            res.status(400).json({ error: "Alkupäivän on oltava viimeistään loppupäivänä." });
            return;
        }

        res.json(matches.getAll({ team: team.trim(), from, to, search: search.trim() }));
    });

    // Haetaan yksi ottelu tunnisteella. Väärä tunniste antaa koodin 400 ja puuttuva ottelu koodin 404.
    router.get("/:id", (req: Request<{ id: string }>, res: Response) => {
        const id = Number(req.params.id);
        if (!/^[1-9]\d*$/.test(req.params.id) || !Number.isSafeInteger(id)) {
            res.status(400).json({ error: "Ottelutunnisteen on oltava positiivinen kokonaisluku." });
            return;
        }

        const match = matches.getById(id);
        if (!match) {
            res.status(404).json({ error: "Ottelua ei löytynyt." });
            return;
        }

        res.json(match);
    });

    return router;
}
