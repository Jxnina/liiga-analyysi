import type Database from "better-sqlite3";
import type { Match } from "../models/Match";

export interface MatchFilters {
    team: string;
    from: string;
    to: string;
    search: string;
}

export class MatchRepository {
    constructor(private db: Database.Database) {}

    // Haetaan ottelut valitulta aikaväliltä, myös sen ensimmäiseltä ja viimeiseltä päivältä.
    // Valittu joukkue voi olla koti- tai vierasjoukkue.
    getAll(filters: MatchFilters = { team: "", from: "", to: "", search: "" }): Match[] {
        const conditions: string[] = [];
        const values: string[] = [];

        if (filters.team) {
            conditions.push("(home_team = ? OR away_team = ?)");
            values.push(filters.team, filters.team);
        }
        if (filters.from) {
            conditions.push("match_date >= ?");
            values.push(filters.from);
        }
        if (filters.to) {
            conditions.push("match_date <= ?");
            values.push(filters.to);
        }
        // Yhdistetään valitut hakuehdot. Hakuarvot annetaan tietokannalle kysymysmerkkien kohdalle.
        const where = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
        const matches = this.db.prepare(`SELECT * FROM matches ${where} ORDER BY match_date, id`)
            .all(...values) as Match[];

        if (!filters.search) return matches;

        // Hakusanaa etsitään molempien joukkueiden ja tuomarin nimestä.
        // Nimet muutetaan pieniksi kirjaimiksi, jotta haku toimii myös ääkkösillä.
        const search = filters.search.toLocaleLowerCase("fi-FI");
        return matches.filter(match => {
            const names = [match.home_team, match.away_team, match.referee];
            return names.some(name => name.toLocaleLowerCase("fi-FI").includes(search));
        });
    }

    getById(id: number): Match | undefined {
        return this.db.prepare("SELECT * FROM matches WHERE id = ?").get(id) as Match | undefined;
    }

    // Kerätään kaikki joukkueet samaan listaan. Kukin nimi näkyy vain kerran.
    getTeams(): string[] {
        const rows = this.db.prepare(`
            SELECT home_team AS team FROM matches
            UNION
            SELECT away_team AS team FROM matches
            ORDER BY team
        `).all() as { team: string }[];

        return rows.map(row => row.team);
    }
}
