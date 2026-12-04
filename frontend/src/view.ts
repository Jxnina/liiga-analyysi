import type { Match } from "./Match";

// Päivät ja luvut muotoillaan suomalaisittain vasta, kun ne näytetään sivulla.
const integer = new Intl.NumberFormat("fi-FI", { maximumFractionDigits: 0 });
const decimal = new Intl.NumberFormat("fi-FI", { maximumFractionDigits: 2 });
const date = new Intl.DateTimeFormat("fi-FI", { timeZone: "UTC" });

export function number(value: number): string {
    return integer.format(value);
}

export function average(value: number): string {
    return decimal.format(value);
}

export function formatDate(value: string): string {
    return date.format(new Date(value + "T00:00:00Z"));
}

export function score(match: Match): string {
    return `${match.home_goals}–${match.away_goals}`;
}

export function setText(id: string, value: string): void {
    document.getElementById(id)!.textContent = value;
}

// Vaihdetaan taulukon vanhat rivit uusiin hakutuloksiin.
export function renderRows(id: string, rows: (string | number)[][]): void {
    const body = document.getElementById(id)!;
    const elements = rows.map(row => {
        const tr = document.createElement("tr");
        for (const value of row) {
            const td = document.createElement("td");
            // Solun sisältö kirjoitetaan tavallisena tekstinä.
            td.textContent = String(value);
            tr.append(td);
        }
        return tr;
    });
    body.replaceChildren(...elements);
}

export function formatMonth(value: string, month: "short" | "long"): string {
    return new Date(value + "-01T00:00:00Z").toLocaleDateString("fi-FI", { month, year: "numeric", timeZone: "UTC" });
}
