import type { Match } from "./Match";
import type { MonthlyStats, SeasonSummary } from "./Statistics";
import { average, formatMonth, number, setText } from "./view";

const percent = new Intl.NumberFormat("fi-FI", {
    style: "percent",
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
    signDisplay: "exceptZero"
});

// Päivitetään kauden avainluvut ja niiden alla näkyvät muutosprosentit.
export function renderOverview(summary: SeasonSummary, monthly: MonthlyStats[], matches: Match[]): void {
    setText("total-matches", number(summary.total_matches));
    setText("total-teams", number(summary.total_teams));
    setText("total-goals", number(summary.total_goals));
    setText("average-goals", average(summary.average_goals));
    setText("average-attendance", number(summary.average_attendance));
    setText("total-attendance", number(summary.total_attendance));

    // Verrataan viimeisen kuukauden lukuja sitä edeltävään kuukauteen.
    const recent = monthly.at(-1);
    const previous = monthly.at(-2);
    const period = document.getElementById("comparison-period")!;
    period.hidden = !recent || !previous;
    if (recent && previous) {
        period.textContent = `Kuukausimuutos · ${formatMonth(recent.month, "long")} / ${formatMonth(previous.month, "long")}`;
    }

    renderChange("change-matches", recent?.matches, previous?.matches);
    renderChange("change-teams", teamCount(matches, recent?.month), teamCount(matches, previous?.month));
    renderChange("change-goals", recent?.total_goals, previous?.total_goals);
    renderChange("change-average-goals", recent?.average_goals, previous?.average_goals);
    renderChange("change-attendance", recent?.average_attendance, previous?.average_attendance);
}

// Lasketaan kuukauden joukkueet. Kukin joukkue lasketaan vain kerran.
function teamCount(matches: Match[], month: string | undefined): number {
    const teams = new Set<string>();
    for (const match of matches) {
        if (match.match_date.slice(0, 7) === month) {
            teams.add(match.home_team);
            teams.add(match.away_team);
        }
    }
    return teams.size;
}

function renderChange(id: string, recent: number | undefined, previous: number | undefined): void {
    const element = document.getElementById(id)!;
    element.hidden = recent === undefined || !previous;
    if (recent === undefined || !previous) return;

    // Kahden kuukauden lukujen erotus jaetaan edellisen kuukauden luvulla.
    const change = (recent - previous) / previous;
    const displayed = percent.format(change);
    const trend = displayed === percent.format(0) ? "same" : change > 0 ? "up" : "down";
    const direction = { same: "ennallaan", up: "nousua", down: "laskua" };
    element.dataset.trend = trend;
    element.textContent = `${displayed} · ${direction[trend]}`;
}
