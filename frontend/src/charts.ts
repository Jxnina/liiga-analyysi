import Chart from "chart.js/auto";
import type { ChartConfiguration, ChartDataset } from "chart.js";
import type { ResultCounts, TeamRecord } from "./MatchAnalyzer";
import type { MonthlyStats, RefereeStats, TeamAttendance } from "./Statistics";
import { average, formatMonth } from "./view";

const violet = "#62478f";
const blue = "#1469ad";
const slate = "#596479";
const grid = "#e0e5ec";
const paper = "#fff";

// Näitä värejä, fontteja ja tietovihjeitä käytetään kaikissa kaavioissa.
Chart.defaults.color = "#344053";
Chart.defaults.borderColor = "#bac3cf";
Chart.defaults.locale = "fi-FI";
Chart.defaults.plugins.tooltip.padding = 10;
Chart.defaults.plugins.tooltip.backgroundColor = "#232d3c";
Chart.defaults.font.family = "system-ui, sans-serif";
Chart.defaults.font.size = 13;
Chart.defaults.responsive = true;
Chart.defaults.maintainAspectRatio = false;
Chart.defaults.animation = false;

type ChartType = "bar" | "doughnut";

function draw(id: string, configuration: ChartConfiguration<ChartType, number[], string>): void {
    const canvas = document.getElementById(id) as HTMLCanvasElement;
    // Poistetaan vanha kaavio ennen kuin samaan kohtaan piirretään uusi.
    Chart.getChart(canvas)?.destroy();
    new Chart(canvas, configuration);
}

// Voitot, tulosjakauma ja maalit piirretään käyttäjän valitsemista otteluista.
export function drawTeamCharts(
    wins: { team: string; wins: number }[],
    goals: TeamRecord[],
    counts: ResultCounts
): void {
    // Joukkueiden nimet ja voittomäärät otetaan samassa järjestyksessä, jotta ne osuvat kohdalleen.
    draw("wins-chart", {
        type: "bar",
        data: {
            labels: wins.map(row => row.team),
            datasets: [{ label: "Voitot", data: wins.map(row => row.wins), backgroundColor: violet,
                borderRadius: 4, maxBarThickness: 19 }]
        },
        options: {
            indexAxis: "y",
            plugins: { legend: { display: false } },
            scales: {
                x: { beginAtZero: true, ticks: { precision: 0 }, grid: { color: grid } },
                y: { grid: { display: false }, ticks: { autoSkip: false } }
            }
        }
    });

    draw("results-chart", {
        type: "doughnut",
        data: {
            labels: ["Kotivoitot", "Vierasvoitot", "Tasatulokset"],
            datasets: [{ data: [counts.homeWins, counts.awayWins, counts.draws],
                backgroundColor: [violet, blue, slate], borderWidth: 4, borderColor: paper }]
        },
        options: { cutout: "72%", plugins: { legend: { display: false } } }
    });

    draw("goals-chart", {
        type: "bar",
        data: {
            labels: goals.map(row => row.team),
            datasets: [
                { label: "Tehdyt", data: goals.map(row => row.goalsFor), backgroundColor: violet },
                { label: "Päästetyt", data: goals.map(row => row.goalsAgainst), backgroundColor: "#e1f1fc", borderColor: blue, borderWidth: 3, borderSkipped: false }
            ]
        },
        options: {
            plugins: { legend: { position: "bottom", labels: { boxWidth: 14, boxHeight: 8 } } },
            scales: {
                x: { grid: { display: false }, ticks: { maxRotation: 55 } },
                y: { beginAtZero: true, ticks: { precision: 0 }, grid: { color: grid },
                    title: { display: true, text: "Maalit" } }
            }
        }
    });
}

type MonthlyMetric = "average_attendance" | "average_goals" | "matches";

const monthlyLabels: Record<MonthlyMetric, string> = {
    average_attendance: "Katsojat / ottelu",
    average_goals: "Maalit / ottelu",
    matches: "Ottelut"
};

// Mittari määrää, mitä kaavio näyttää. Kuukauden voi valita valikosta tai suoraan kaaviosta.
function drawMonthlyChart(monthly: MonthlyStats[]): void {
    const canvas = document.querySelector<HTMLCanvasElement>("#monthly-chart")!;
    const metric = document.querySelector<HTMLSelectElement>("#monthly-metric")!;
    const month = document.querySelector<HTMLSelectElement>("#monthly-period")!;
    const readout = document.querySelector<HTMLOutputElement>("#monthly-value")!;

    // Täytetään kuukausivalikko ja valitaan aluksi kauden viimeinen kuukausi.
    month.replaceChildren(...monthly.map(row => new Option(formatMonth(row.month, "long"), row.month)));
    month.selectedIndex = monthly.length - 1;
    const series: ChartDataset<"line", number[]> = {
        label: "",
        data: [],
        borderColor: blue,
        backgroundColor: "#dceefd",
        borderWidth: 3,
        fill: true,
        pointBackgroundColor: paper,
        pointBorderWidth: 2,
        pointHoverRadius: 6
    };

    Chart.getChart(canvas)?.destroy();
    const chart = new Chart<"line", number[], string>(canvas, {
        type: "line",
        data: {
            labels: monthly.map(row => formatMonth(row.month, "short")),
            datasets: [series]
        },
        options: {
            interaction: { mode: "index", intersect: false },
            plugins: { legend: { display: false } },
            scales: {
                x: { grid: { display: false }, ticks: { maxRotation: 0 } },
                y: { grace: "12%", grid: { color: grid }, ticks: { maxTicksLimit: 5 } }
            },
            // Pisteen napsauttaminen vaihtaa kuukauden myös valikossa.
            onClick(_event, elements) {
                const point = elements[0];
                if (!point) return;
                month.selectedIndex = point.index;
                updateChart();
            }
        }
    });

    // Valinnan muuttuessa päivitetään kaavion luvut ja valitun kuukauden teksti.
    function updateChart(): void {
        const field = metric.value as MonthlyMetric;
        const selectedIndex = month.selectedIndex;

        series.label = monthlyLabels[field];
        series.data = monthly.map(row => row[field]);

        // Valitun kuukauden piste piirretään muita isompana.
        series.pointRadius = monthly.map((_row, index) => index === selectedIndex ? 7 : 4);
        series.pointBorderColor = monthly.map((_row, index) => index === selectedIndex ? violet : blue);
        canvas.setAttribute("aria-label", `${series.label} kuukausittain. Tarkat arvot löytyvät kuukausitaulukosta.`);

        const row = monthly[selectedIndex];
        if (row) {
            readout.value = `${formatMonth(row.month, "long")} · ${series.label}: ${average(row[field])}`;
        }
        chart.update();
    }

    metric.onchange = updateChart;
    month.onchange = updateChart;
    updateChart();
}

// Kuukausi-, yleisö- ja tuomarikaaviot saavat koko kauden luvut palvelimelta.
export function drawSeasonCharts(monthly: MonthlyStats[], attendance: TeamAttendance[], referees: RefereeStats[]): void {
    drawMonthlyChart(monthly);

    draw("attendance-chart", {
        type: "bar",
        data: {
            labels: attendance.map(row => row.team),
            datasets: [{ label: "Katsojat / kotiottelu", data: attendance.map(row => row.average_attendance),
                backgroundColor: blue, borderRadius: 4, maxBarThickness: 19 }]
        },
        options: {
            indexAxis: "y",
            plugins: { legend: { display: false } },
            scales: {
                x: { beginAtZero: true, grid: { color: grid }, title: { display: true, text: "Katsojat / kotiottelu" } },
                y: { grid: { display: false }, ticks: { autoSkip: false } }
            }
        }
    });

    draw("referees-chart", {
        type: "bar",
        data: {
            labels: referees.map(row => row.referee),
            datasets: [{ label: "Ottelut", data: referees.map(row => row.matches), backgroundColor: violet, borderRadius: 4, maxBarThickness: 23 }]
        },
        options: {
            indexAxis: "y",
            plugins: { legend: { display: false } },
            scales: {
                x: { beginAtZero: true, ticks: { precision: 0 }, grid: { color: grid },
                    title: { display: true, text: "Ottelut" } },
                y: { grid: { display: false } }
            }
        }
    });
}
