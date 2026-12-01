
import { Router } from "express";

import type {
    Request,
    Response
} from "express";

import type {
    MatchService
} from "../services/MatchService.js";

// Luodaan tilastojen reitit
export function createStatisticsRoutes(
    service: MatchService
): Router {

    const router = Router();

    // GET /api/statistics/summary
    router.get(
        "/summary",
        (_req: Request, res: Response) => {

            const summary = service.getSummary();

            res.status(200).json(summary);
        }
    );

    return router;
}
