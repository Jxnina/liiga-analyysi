import db from "../database.js";
import type { Match } from "../models/Match.js";

// Tilastojen tietorakenne
export interface MatchSummary {
    total_matches: number;
    total_goals: number;
    average_goals: number;
    total_attendance: number;
    average_attendance: number;
}

export class MatchRepository {

    // Haetaan kaikki ottelut
    getAll(): Match[] {
        const statement = db.prepare(`
            SELECT *
            FROM matches
            ORDER BY match_date, id
        `);

        return statement.all() as Match[];
    }

    // Haetaan yksittäinen ottelu ID:n perusteella
    getById(id: number): Match | undefined {
        const statement = db.prepare(`
            SELECT *
            FROM matches
            WHERE id = ?
        `);

        return statement.get(id) as Match | undefined;
    }

    // Haetaan kaikki joukkueet
    getTeams(): string[] {
        const statement = db.prepare(`
            SELECT home_team AS team
            FROM matches

            UNION

            SELECT away_team AS team
            FROM matches

            ORDER BY team
        `);

        const rows = statement.all() as {
            team: string
        }[];

        return rows.map(row => row.team);
    }

    // Haetaan kauden yleiset tilastot
    getSummary(): MatchSummary {
        const statement = db.prepare(`
            SELECT
                COUNT(*) AS total_matches,

                COALESCE(
                    SUM(home_goals + away_goals), 0
                ) AS total_goals,

                COALESCE(
                    ROUND(
                        AVG(home_goals + away_goals), 2
                    ), 0
                ) AS average_goals,

                COALESCE(
                    SUM(attendance), 0
                ) AS total_attendance,

                COALESCE(
                    ROUND(AVG(attendance), 2), 0
                ) AS average_attendance

            FROM matches
        `);

        return statement.get() as MatchSummary;
    }
}
