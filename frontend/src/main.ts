import "./style.css";
import { ApiReader } from "./ApiReader";
import { MatchAnalyzer } from "./MatchAnalyzer";
import type { ResultCounts } from "./MatchAnalyzer";
import type { Match } from "./Match";
import type { MatchFilters, Reader } from "./Reader";
import type { MonthlyStats, RefereeStats, SeasonSummary, TeamAttendance } from "./Statistics";
import { drawSeasonCharts, drawTeamCharts } from "./charts";
import { updateMatchTable } from "./matchTable";
import { renderOverview } from "./overview";
import { average, formatDate, formatMonth, number, renderRows, score } from "./view";

// Määritetään palvelimen osoite. Samalla lukijalla haetaan ottelut ja koko kauden tilastot.
const apiUrl = import.meta.env.VITE_API_URL || "http://localhost:3000/api";
const api = new ApiReader(apiUrl.replace(/\/$/, ""));
const reader: Reader = api;

// Etsitään sivulta taulukot, valikot ja viestit, joita koodi päivittää.
const dashboard = document.getElementById("dashboard")!;
const loadStatus = document.getElementById("load-status")!;
const retry = document.querySelector<HTMLButtonElement>("#retry")!;
const filtersForm = document.querySelector<HTMLFormElement>("#filters")!;
const teamSelect = document.querySelector<HTMLSelectElement>("#team")!;
const clear = document.querySelector<HTMLButtonElement>("#clear")!;
const filterStatus = document.getElementById("filter-status")!;
const selection = document.getElementById("selection")!;
const selectionScope = document.getElementById("selection-scope")!;
const teamDetails = document.getElementById("team-details")!;
const resultContent = document.getElementById("result-content")!;
const resultScope = document.getElementById("result-scope")!;
const resultTotal = document.getElementById("result-total")!;
const navLinks = document.querySelectorAll<HTMLAnchorElement>(".masthead nav a");
const resultList = document.getElementById("result-counts")!;
const filterButtons = filtersForm.querySelectorAll("button");
let filtering = false;

// Sivun avaus ja Yritä uudelleen -painike hakevat tiedot samalla tavalla.
async function loadDashboard(): Promise<void> {
    retry.hidden = true;
    dashboard.hidden = true;
    loadStatus.hidden = false;
    loadStatus.classList.remove("error");
    loadStatus.textContent = "Ladataan kauden aineistoa…";

    try {
        // Pyydetään ottelut ja tilastot yhtä aikaa. Sivun täyttö alkaa, kun kaikki tiedot ovat saapuneet.
        const [matches, teams, summary, monthly, attendance, referees, top] = await Promise.all([
            reader.read(),
            api.get<string[]>("/teams"),
            api.get<SeasonSummary>("/statistics/summary"),
            api.get<MonthlyStats[]>("/statistics/monthly"),
            api.get<TeamAttendance[]>("/statistics/attendance"),
            api.get<RefereeStats[]>("/statistics/referees"),
            api.get<Match[]>("/statistics/top-attendance")
        ]);

        if (matches.length === 0) {
            throw new Error("Tietokannassa ei ole otteluita. Tuo aineisto README:n ohjeella.");
        }

        // Laitetaan joukkueet aakkosjärjestykseen ja täytetään valikko, kauden luvut ja taulukot.
        const options = teams.sort((a, b) => a.localeCompare(b, "fi")).map(team => new Option(team, team));
        teamSelect.replaceChildren(new Option("Kaikki joukkueet", ""), ...options);
        renderOverview(summary, monthly, matches);

        renderRows("monthly-rows", monthly.map(row => [
            formatMonth(row.month, "long"), row.matches, row.total_goals, average(row.average_goals),
            number(row.total_attendance), average(row.average_attendance)
        ]));
        renderRows("attendance-rows", attendance.map(row => [
            row.team, row.matches, number(row.total_attendance), average(row.average_attendance),
            number(row.min_attendance), number(row.max_attendance)
        ]));
        renderRows("referee-rows", referees.map(row => [row.referee, row.matches]));
        renderRows("top-rows", top.map(match => [
            formatDate(match.match_date), match.home_team, match.away_team, score(match), number(match.attendance)
        ]));

        // Näytetään sivu ennen kaavioiden piirtämistä, jotta kaaviot saavat oikean koon.
        dashboard.hidden = false;
        drawSeasonCharts(monthly, attendance, referees);
        renderSelection(matches, {});
        loadStatus.hidden = true;

        // Jos sivu avattiin tiettyyn osioon, siirrytään siihen, kun tiedot näkyvät.
        const anchor = document.getElementById(location.hash.slice(1));
        if (anchor instanceof HTMLDetailsElement) anchor.open = true;
        anchor?.scrollIntoView();
    } catch (error) {
        dashboard.hidden = true;
        loadStatus.classList.add("error");
        loadStatus.textContent = error instanceof Error ? error.message : "Aineiston haku epäonnistui.";
        retry.hidden = false;
    }
}

// Kirjoitetaan koti- ja vierasvoittojen sekä tasatulosten määrät rengaskaavion alle.
function renderResults(counts: ResultCounts): void {
    const results = [
        { label: "Kotivoitot", count: counts.homeWins },
        { label: "Vierasvoitot", count: counts.awayWins },
        { label: "Tasatulokset", count: counts.draws }
    ];
    resultList.replaceChildren(...results.map(({ label, count }) => {
        const item = document.createElement("li");
        const name = document.createElement("span");
        const value = document.createElement("strong");
        name.textContent = label;
        value.textContent = number(count);
        item.append(name, value);
        return item;
    }));
}

// Päivitetään ottelutaulukko ja joukkuekaaviot samoista hakutuloksista.
function renderSelection(matches: Match[], filters: MatchFilters): void {
    updateMatchTable(matches);
    selection.hidden = matches.length === 0;
    teamDetails.hidden = matches.length === 0;
    resultContent.hidden = matches.length === 0;
    if (matches.length === 0) {
        resultScope.textContent = "Tällä rajauksella ei löytynyt otteluita.";
        selectionScope.textContent = "Ottelurajauksella ei löytynyt tuloksia.";
        filterStatus.textContent = "Yhtään ottelua ei löytynyt. Muuta hakuehtoja tai tyhjennä suodattimet.";
        return;
    }

    const analyzer = new MatchAnalyzer(matches);
    const wins = analyzer.winsByTeam();
    selection.dataset.compact = String(wins.length < 8);
    const counts = analyzer.countResults();
    drawTeamCharts(wins, analyzer.goalsByTeam(), counts);
    renderResults(counts);
    renderRows("team-rows", wins.map(row => [
        row.team, row.matches, row.wins, row.goalsFor, row.goalsAgainst, average(row.goalsFor / row.matches)
    ]));
    const scope = Object.values(filters).some(Boolean) ? "Rajattu aineisto" : "Koko kauden aineisto";
    selectionScope.textContent = `${scope} · ${number(matches.length)} ottelua`;
    filterStatus.textContent = selectionScope.textContent;
    resultScope.textContent = scope;
    resultTotal.textContent = number(matches.length);
}

async function applyFilters(filters: MatchFilters): Promise<void> {
    if (filtering) return;
    filtering = true;
    // Estetään uusi haku, kun edellinen on kesken. Näppäimistön kohdistus pysyy painikkeessa.
    for (const button of filterButtons) button.setAttribute("aria-disabled", "true");
    filterStatus.classList.remove("error");
    filterStatus.textContent = "Haetaan otteluita…";

    try {
        renderSelection(await reader.read(filters), filters);
    } catch (error) {
        const message = error instanceof Error ? error.message : "Otteluiden haku epäonnistui.";
        filterStatus.classList.add("error");
        filterStatus.textContent = `${message} Näkymässä on viimeisin onnistunut haku.`;
    } finally {
        filtering = false;
        for (const button of filterButtons) button.removeAttribute("aria-disabled");
    }
}

filtersForm.addEventListener("submit", event => {
    // Luetaan lomakkeen valinnat ja haetaan tulokset lataamatta koko sivua uudelleen.
    event.preventDefault();
    const data = new FormData(filtersForm);
    void applyFilters({
        team: String(data.get("team") ?? ""),
        from: String(data.get("from") ?? ""),
        to: String(data.get("to") ?? ""),
        search: String(data.get("search") ?? "").trim()
    });
});

// Tyhjennetään lomake ja haetaan kaikki ottelut uudelleen.
clear.addEventListener("click", () => {
    if (filtering) return;
    filtersForm.reset();
    void applyFilters({});
});

// Kaavion taulukkolinkki avaa kohteen myös silloin, kun käyttäjä oli sulkenut sen.
document.querySelectorAll<HTMLAnchorElement>("[data-open-details]").forEach(link => {
    link.addEventListener("click", () => {
        const details = document.querySelector<HTMLDetailsElement>(link.hash);
        if (!details) return;
        details.open = true;
        // Siirretään näppäimistön kohdistus avatun kohdan otsikkoon, jotta siitä voi jatkaa eteenpäin.
        requestAnimationFrame(() => details.querySelector("summary")?.focus({ preventScroll: true }));
    });
});

// Merkitään sivuvalikosta se osio, johon osoite osoittaa.
function updateNavigation(): void {
    const current = location.hash || "#sisalto";
    for (const link of navLinks) {
        if (link.hash === current) {
            link.setAttribute("aria-current", "location");
        } else {
            link.removeAttribute("aria-current");
        }
    }
}

window.addEventListener("hashchange", updateNavigation);
updateNavigation();

retry.addEventListener("click", () => void loadDashboard());
void loadDashboard();
