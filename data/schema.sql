
-- Jokaisesta ottelusta tallennetaan yksi rivi. Tunniste kasvaa automaattisesti.
CREATE TABLE IF NOT EXISTS matches (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    home_team TEXT NOT NULL,
    away_team TEXT NOT NULL,
    home_goals INTEGER NOT NULL CHECK(home_goals >= 0),
    away_goals INTEGER NOT NULL CHECK(away_goals >= 0),
    result TEXT NOT NULL,
    referee TEXT NOT NULL,
    attendance INTEGER NOT NULL CHECK(attendance >= 0),
    match_date TEXT NOT NULL
);

-- Nämä auttavat hakemaan ottelut nopeammin joukkueen tai päivän mukaan.
CREATE INDEX IF NOT EXISTS idx_home_team
ON matches(home_team);

CREATE INDEX IF NOT EXISTS idx_away_team
ON matches(away_team);

CREATE INDEX IF NOT EXISTS idx_match_date
ON matches(match_date);
