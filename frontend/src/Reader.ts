import type { Match } from "./Match";

export interface MatchFilters {
    team?: string;
    from?: string;
    to?: string;
    search?: string;
}

// Tämä kertoo, miten sivu pyytää ottelut. Lukija päättää, mistä tiedot haetaan.
export interface Reader {
    read(filters?: MatchFilters): Promise<Match[]>;
}
