import type { Match } from "./Match";
import { number, formatDate, score, renderRows } from "./view";

type SortKey = "match_date" | "home_team" | "away_team" | "referee" | "attendance";

const headers = document.querySelectorAll<HTMLButtonElement>(".match-table [data-sort]");
const previous = document.querySelector<HTMLButtonElement>("#previous")!;
const next = document.querySelector<HTMLButtonElement>("#next")!;
const label = document.getElementById("page-label")!;
const pagination = document.getElementById("pagination")!;
const panel = document.getElementById("matches-panel")!;
const count = document.getElementById("match-count")!;
const pageSize = 15;

// Muistetaan haetut ottelut, valittu järjestys ja avoinna oleva sivu.
let matches: Match[] = [];
let sortKey: SortKey = "match_date";
let ascending = true;
let page = 1;

// Otsikon painaminen järjestää sarakkeen. Toinen painallus vaihtaa järjestyksen toisin päin.
headers.forEach(button => button.addEventListener("click", () => {
    const key = button.dataset.sort as SortKey;
    ascending = key === sortKey ? !ascending : key !== "attendance";
    sortKey = key;
    page = 1;
    render();
}));

previous.addEventListener("click", () => {
    page--;
    render();
});

next.addEventListener("click", () => {
    page++;
    render();
});

// Uusi haku palauttaa taulukon ensimmäiselle sivulle.
export function updateMatchTable(rows: Match[]): void {
    matches = rows;
    page = 1;
    render();
}

function render(): void {
    // Järjestetään ottelulistan kopio. Tasatilanteessa järjestys määräytyy ottelutunnisteen mukaan.
    const sorted = [...matches].sort((a, b) => {
        const first = a[sortKey];
        const second = b[sortKey];
        const comparison = typeof first === "number" && typeof second === "number"
            ? first - second
            : String(first).localeCompare(String(second), "fi");
        return (ascending ? comparison : -comparison) || a.id - b.id;
    });

    // Ruudunlukija saa tiedon siitä, minkä otsikon mukaan ja mihin suuntaan taulukko on järjestetty.
    headers.forEach(button => {
        const header = button.closest("th")!;
        if (button.dataset.sort === sortKey) {
            header.setAttribute("aria-sort", ascending ? "ascending" : "descending");
        } else {
            header.removeAttribute("aria-sort");
        }
    });

    // Kun kaikki tulokset on järjestetty, näytetään valitun sivun 15 ottelua.
    const pageCount = Math.ceil(sorted.length / pageSize);
    const start = (page - 1) * pageSize;
    renderRows("match-rows", sorted.slice(start, start + pageSize).map(match => [
        formatDate(match.match_date), match.home_team, match.away_team, score(match),
        match.result, match.referee, number(match.attendance)
    ]));

    panel.hidden = sorted.length === 0;
    count.textContent = sorted.length === 0 ? "Otteluita ei löytynyt tällä rajauksella." : `${number(sorted.length)} ottelua`;
    pagination.hidden = pageCount < 2;
    label.textContent = `Sivu ${page} / ${pageCount}`;
    previous.disabled = page <= 1;
    next.disabled = page >= pageCount;
}
