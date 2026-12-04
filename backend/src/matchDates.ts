// Tarkistaa, että päivämäärä on muodossa vuosi-kuukausi-päivä ja löytyy kalenterista.
export function isIsoDate(value: string): boolean {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        return false;
    }

    // JavaScript voi siirtää väärän päivän seuraavaan kuukauteen. Siksi tulosta verrataan alkuperäiseen päivään.
    const date = new Date(value + "T00:00:00Z");
    return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}
