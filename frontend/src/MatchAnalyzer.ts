import type { Match } from "./Match";

export interface ResultCounts {
    homeWins: number;
    awayWins: number;
    draws: number;
}

export interface TeamRecord {
    team: string;
    matches: number;
    wins: number;
    goalsFor: number;
    goalsAgainst: number;
}

export class MatchAnalyzer {
    private matches: Match[];
    private teams: TeamRecord[];

    constructor(matches: Match[]) {
        this.matches = matches;
        // Joukkueiden luvut lasketaan kerran aina, kun otteluhaku palauttaa uuden listan.
        this.teams = this.collectTeamStats();
    }

    // Verrataan maaleja ja lasketaan koti- ja vierasvoitot sekä tasatulokset.
    countResults(): ResultCounts {
        const results = { homeWins: 0, awayWins: 0, draws: 0 };
        for (const match of this.matches) {
            if (match.home_goals > match.away_goals) {
                results.homeWins++;
            } else if (match.home_goals < match.away_goals) {
                results.awayWins++;
            } else {
                results.draws++;
            }
        }
        return results;
    }

    // Sama ottelu lisätään molempien joukkueiden lukuihin. Voitto menee enemmän maaleja tehneelle.
    private collectTeamStats(): TeamRecord[] {
        // Joukkueen nimi kertoo, mihin sen maalit ja voitot lisätään.
        const teams = new Map<string, TeamRecord>();

        function addGame(name: string, scored: number, conceded: number): void {
            const record = teams.get(name) ?? { team: name, matches: 0, wins: 0, goalsFor: 0, goalsAgainst: 0 };
            record.matches++;
            record.goalsFor += scored;
            record.goalsAgainst += conceded;
            if (scored > conceded) {
                record.wins++;
            }
            teams.set(name, record);
        }

        for (const match of this.matches) {
            addGame(match.home_team, match.home_goals, match.away_goals);
            addGame(match.away_team, match.away_goals, match.home_goals);
        }

        return Array.from(teams.values());
    }

    // Voittokaavio näyttää eniten voittaneet joukkueet ensin.
    winsByTeam(): TeamRecord[] {
        return [...this.teams].sort((a, b) => b.wins - a.wins || a.team.localeCompare(b.team, "fi"));
    }

    // Maalikaaviossa järjestys perustuu tehtyjen maalien määrään.
    goalsByTeam(): TeamRecord[] {
        return [...this.teams].sort((a, b) => b.goalsFor - a.goalsFor || a.team.localeCompare(b.team, "fi"));
    }
}
