
import { MatchRepository } from "../repositories/MatchRepository.js";

import type {
    MatchSummary
} from "../repositories/MatchRepository.js";

import type { Match } from "../models/Match.js";

export class MatchService {

    private repository: MatchRepository;

    // Vastaanotetaan repository-olio
    constructor(repository: MatchRepository) {
        this.repository = repository;
    }

    // Haetaan kaikki ottelut
    getAllMatches(): Match[] {
        return this.repository.getAll();
    }

    // Tarkistetaan ottelun ID
    isValidId(id: number): boolean {
        return Number.isSafeInteger(id) && id > 0;
    }

    // Haetaan yksittäinen ottelu
    getMatchById(id: number): Match | undefined {

        if (!this.isValidId(id)) {
            throw new Error("Invalid match ID");
        }

        return this.repository.getById(id);
    }

    // Haetaan joukkueet
    getTeams(): string[] {
        return this.repository.getTeams();
    }

    // Haetaan kauden yleiset tilastot
    getSummary(): MatchSummary {
        return this.repository.getSummary();
    }
}
