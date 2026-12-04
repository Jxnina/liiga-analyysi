import type Database from "better-sqlite3";
import type { Match } from "./models/Match";

interface MatchSummary {
    total_matches: number;
    total_teams: number;
    total_goals: number;
    average_goals: number;
    total_attendance: number;
    average_attendance: number;
}

interface TeamWins {
    team: string;
    matches: number;
    wins: number;
}

interface MatchResults {
    home_wins: number;
    away_wins: number;
    draws: number;
}

interface TeamGoals {
    team: string;
    matches: number;
    goals_for: number;
    goals_against: number;
    average_goals: number;
}

interface AudienceStats {
    matches: number;
    total_attendance: number;
    average_attendance: number;
}

interface TeamAttendance extends AudienceStats {
    team: string;
    min_attendance: number;
    max_attendance: number;
}

interface MonthlyStats extends AudienceStats {
    month: string;
    total_goals: number;
    average_goals: number;
}

interface RefereeStats {
    referee: string;
    matches: number;
}

// Samasta ottelusta tehdään yksi rivi kummallekin joukkueelle.
// Kotijoukkueen tekemät maalit ovat vierasjoukkueen päästettyjä maaleja ja päinvastoin.
const teamGames = `
    SELECT home_team AS team, home_goals AS goals_for, away_goals AS goals_against FROM matches
    UNION ALL
    SELECT away_team AS team, away_goals AS goals_for, home_goals AS goals_against FROM matches
`;

export class Statistics {
    constructor(private db: Database.Database) {}

    // Lasketaan koko kauden yhteenveto. Tyhjän aineiston luvut näytetään nollina.
    getSummary(): MatchSummary {
        return this.db.prepare(`
            SELECT COUNT(*) AS total_matches,
                   (SELECT COUNT(DISTINCT team) FROM (${teamGames})) AS total_teams,
                   COALESCE(SUM(home_goals + away_goals), 0) AS total_goals,
                   COALESCE(ROUND(AVG(home_goals + away_goals), 2), 0) AS average_goals,
                   COALESCE(SUM(attendance), 0) AS total_attendance,
                   COALESCE(ROUND(AVG(attendance), 2), 0) AS average_attendance
            FROM matches
        `).get() as MatchSummary;
    }

    // Joukkue saa ottelusta yhden voiton, jos se teki vastustajaa enemmän maaleja.
    getWins(): TeamWins[] {
        return this.db.prepare(`
            SELECT team, COUNT(*) AS matches,
                   SUM(CASE WHEN goals_for > goals_against THEN 1 ELSE 0 END) AS wins
            FROM (${teamGames})
            GROUP BY team
            ORDER BY wins DESC, team
        `).all() as TeamWins[];
    }

    getResults(): MatchResults {
        // Jokainen ottelu lasketaan kerran. Maalit määräävät, tuliko koti- vai vierasvoitto tai tasatulos.
        return this.db.prepare(`
            SELECT COUNT(CASE WHEN home_goals > away_goals THEN 1 END) AS home_wins,
                   COUNT(CASE WHEN home_goals < away_goals THEN 1 END) AS away_wins,
                   COUNT(CASE WHEN home_goals = away_goals THEN 1 END) AS draws
            FROM matches
        `).get() as MatchResults;
    }

    // Lasketaan tehdyt ja päästetyt maalit sekä tehtyjen maalien keskiarvo joukkueittain.
    getGoals(): TeamGoals[] {
        return this.db.prepare(`
            SELECT team, COUNT(*) AS matches, SUM(goals_for) AS goals_for,
                   SUM(goals_against) AS goals_against, ROUND(AVG(goals_for), 2) AS average_goals
            FROM (${teamGames})
            GROUP BY team
            ORDER BY goals_for DESC, team
        `).all() as TeamGoals[];
    }

    // Katsojaluvut lasketaan joukkueen omista kotiotteluista.
    getAttendance(): TeamAttendance[] {
        return this.db.prepare(`
            SELECT home_team AS team, COUNT(*) AS matches, SUM(attendance) AS total_attendance,
                   ROUND(AVG(attendance), 2) AS average_attendance,
                   MIN(attendance) AS min_attendance, MAX(attendance) AS max_attendance
            FROM matches
            GROUP BY home_team
            ORDER BY average_attendance DESC, team
        `).all() as TeamAttendance[];
    }

    // Järjestetään ottelut katsojamäärän mukaan ja otetaan listalta kymmenen ensimmäistä.
    getTopAttendance(): Match[] {
        return this.db.prepare(`
            SELECT * FROM matches
            ORDER BY attendance DESC, match_date, id
            LIMIT 10
        `).all() as Match[];
    }

    // Lasketaan, kuinka monen ottelun kohdalla kukin tuomari mainitaan.
    getReferees(): RefereeStats[] {
        return this.db.prepare(`
            SELECT referee, COUNT(*) AS matches
            FROM matches
            GROUP BY referee
            ORDER BY matches DESC, referee
        `).all() as RefereeStats[];
    }

    getMonthly(): MonthlyStats[] {
        // Päivämäärästä otetaan vuosi ja kuukausi. Niiden mukaan lasketaan kunkin kuukauden tilastot.
        return this.db.prepare(`
            SELECT SUBSTR(match_date, 1, 7) AS month, COUNT(*) AS matches,
                   SUM(home_goals + away_goals) AS total_goals,
                   ROUND(AVG(home_goals + away_goals), 2) AS average_goals,
                   SUM(attendance) AS total_attendance, ROUND(AVG(attendance), 2) AS average_attendance
            FROM matches
            GROUP BY month
            ORDER BY month
        `).all() as MonthlyStats[];
    }
}
