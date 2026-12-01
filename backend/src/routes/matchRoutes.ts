
import { Router } from "express";

import type {
    Request,
    Response
} from "express";

import type {
    MatchService
} from "../services/MatchService.js";

// Luodaan otteluiden reitit
export function createMatchRoutes(
    service: MatchService
): Router {

    const router = Router();

    // GET /api/matches
    router.get(
        "/",
        (_req: Request, res: Response) => {

            const matches = service.getAllMatches();

            res.status(200).json(matches);
        }
    );

    // GET /api/matches/:id
    router.get(
        "/:id",
        (req: Request, res: Response) => {

            const id = Number(req.params.id);

            // Tarkistetaan ID
            if (!service.isValidId(id)) {
                res.status(400).json({
                    error: "Invalid match ID"
                });

                return;
            }

            // Haetaan ottelu
            const match = service.getMatchById(id);

            // Tarkistetaan löytyikö ottelu
            if (!match) {
                res.status(404).json({
                    error: "Match not found"
                });

                return;
            }

            // Palautetaan ottelu JSON-muodossa
            res.status(200).json(match);
        }
    );

    return router;
}
