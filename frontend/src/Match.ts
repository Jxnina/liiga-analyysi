// Nämä ovat yhden ottelun tiedot siinä muodossa, jossa selain saa ne palvelimelta.
export interface Match {
    id: number;
    home_team: string;
    away_team: string;
    home_goals: number;
    away_goals: number;
    result: string;
    referee: string;
    attendance: number;
    match_date: string;
}
