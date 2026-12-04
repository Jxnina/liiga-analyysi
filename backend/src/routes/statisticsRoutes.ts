import { Router } from "express";
import type { Request, Response } from "express";
import type { Statistics } from "../Statistics";

// Jokainen osoite palauttaa yhden tilaston. Luvut lasketaan Statistics.ts-tiedostossa.
export function createStatisticsRoutes(statistics: Statistics): Router {
    const router = Router();

    router.get("/summary", (_req: Request, res: Response) => {
        res.json(statistics.getSummary());
    });

    router.get("/wins", (_req: Request, res: Response) => {
        res.json(statistics.getWins());
    });

    router.get("/results", (_req: Request, res: Response) => {
        res.json(statistics.getResults());
    });

    router.get("/goals", (_req: Request, res: Response) => {
        res.json(statistics.getGoals());
    });

    router.get("/attendance", (_req: Request, res: Response) => {
        res.json(statistics.getAttendance());
    });

    router.get("/top-attendance", (_req: Request, res: Response) => {
        res.json(statistics.getTopAttendance());
    });

    router.get("/referees", (_req: Request, res: Response) => {
        res.json(statistics.getReferees());
    });

    router.get("/monthly", (_req: Request, res: Response) => {
        res.json(statistics.getMonthly());
    });

    return router;
}
