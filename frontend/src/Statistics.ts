// Näistä näkee, mitä lukuja palvelin palauttaa kullekin tilastolle.
export interface SeasonSummary {
    total_matches: number;
    total_teams: number;
    total_goals: number;
    average_goals: number;
    total_attendance: number;
    average_attendance: number;
}

export interface TeamAttendance {
    team: string;
    matches: number;
    total_attendance: number;
    average_attendance: number;
    min_attendance: number;
    max_attendance: number;
}

export interface MonthlyStats {
    month: string;
    matches: number;
    total_goals: number;
    average_goals: number;
    total_attendance: number;
    average_attendance: number;
}

export interface RefereeStats {
    referee: string;
    matches: number;
}
