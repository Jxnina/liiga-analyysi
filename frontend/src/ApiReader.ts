import type { Match } from "./Match";
import type { MatchFilters, Reader } from "./Reader";

// Tämä lukija hakee ottelut palvelimelta. Muu sivu saa ne valmiina listana.
export class ApiReader implements Reader {
    private baseUrl: string;

    constructor(baseUrl: string) {
        this.baseUrl = baseUrl;
    }

    async read(filters: MatchFilters = {}): Promise<Match[]> {
        // Lisätään osoitteeseen vain ne hakuehdot, jotka käyttäjä on antanut.
        const query = new URLSearchParams();
        for (const [key, value] of Object.entries(filters)) {
            if (value) {
                query.set(key, value);
            }
        }

        return this.get<Match[]>(query.size ? `/matches?${query}` : "/matches");
    }

    async get<T>(path: string): Promise<T> {
        let response: Response;
        try {
            response = await fetch(this.baseUrl + path);
        } catch {
            throw new Error("Palvelimeen ei saatu yhteyttä. Tarkista, että backend on käynnissä.");
        }

        // Palvelin voi vastata virheellä, vaikka yhteys toimii. Näytetään silloin palvelimen oma virheilmoitus.
        if (!response.ok) {
            const body = await response.json().catch(() => null) as { error?: string } | null;
            throw new Error(body?.error || `Tietojen haku epäonnistui (HTTP ${response.status}).`);
        }

        return response.json() as Promise<T>;
    }
}
