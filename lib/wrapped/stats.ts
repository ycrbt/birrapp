export type DailyBeer = {
    date: string; // Madrid calendar date (YYYY-MM-DD)
    liters: number;
    count: number;
};

export const WRAPPED_YEAR = 2026;
export const KM_PER_LITER = 5.5;
export const BATHTUB_LITERS = 150;
export const MONTHS = ['Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];

// Illustrative road distances from Valladolid, rounded to the nearest km.
// Sources: tordesillas.net/como-llegar/; Rome2Rio (Madrid, Vigo, Lisboa, Barcelona, Bruselas);
// distanciasentreciudades.com (París, Ámsterdam, Roma, Berlín); calcularruta.com (Copenhague, Estambul).
export const ROAD_DESTINATIONS = [
    { city: 'Tordesillas', km: 31 },
    { city: 'Madrid', km: 190 },
    { city: 'Vigo', km: 405 },
    { city: 'Lisboa', km: 586 },
    { city: 'Barcelona', km: 657 },
    { city: 'París', km: 1153 },
    { city: 'Bruselas', km: 1426 },
    { city: 'Ámsterdam', km: 1656 },
    { city: 'Roma', km: 1928 },
    { city: 'Berlín', km: 2202 },
    { city: 'Copenhague', km: 2381 },
    { city: 'Estambul', km: 3509 },
];

const round = (n: number) => Math.round(n * 1000) / 1000;
const dayNumber = (date: string) => Date.parse(date + 'T00:00:00Z') / 86400000;

export function getWrappedStats(rows: DailyBeer[], year: number) {
    // Normalize individual days so the stats are deterministic even if the input
    // contains multiple rows for one day or arrives in arbitrary order.
    const daily = new Map<string, DailyBeer>();
    for (const row of rows) {
        if (!row.date.startsWith(year + '-') || !Number.isFinite(row.liters) ||
            !Number.isFinite(row.count) || row.liters <= 0 || row.count <= 0) continue;
        const previous = daily.get(row.date);
        daily.set(row.date, {
            date: row.date,
            liters: round((previous?.liters ?? 0) + row.liters),
            count: (previous?.count ?? 0) + row.count,
        });
    }

    const days = [...daily.values()].sort((a, b) => a.date.localeCompare(b.date));
    const january = days.filter(day => day.date.slice(5, 7) === '01');
    const included = days.filter(day => day.date.slice(5, 7) !== '01');
    const januaryCount = january.reduce((sum, day) => sum + day.count, 0);
    const count = included.reduce((sum, day) => sum + day.count, 0);
    const liters = round(included.reduce((sum, day) => sum + day.liters, 0));

    const months = MONTHS.map((label, index) => {
        const month = String(index + 2).padStart(2, '0');
        const entries = included.filter(day => day.date.slice(5, 7) === month);
        return {
            label,
            liters: round(entries.reduce((sum, day) => sum + day.liters, 0)),
            count: entries.reduce((sum, day) => sum + day.count, 0),
        };
    });
    const peak = included.reduce<DailyBeer | null>((best, day) =>
        !best || day.liters > best.liters ? day : best, null);

    let streak = { days: 0, start: '', end: '' };
    let current = { days: 0, start: '', end: '' };
    for (const day of included) {
        current = current.days > 0 && dayNumber(day.date) === dayNumber(current.end) + 1
            ? { ...current, days: current.days + 1, end: day.date }
            : { days: 1, start: day.date, end: day.date };
        if (current.days > streak.days) streak = { ...current };
    }

    const km = round(liters * KM_PER_LITER);
    const destination = [...ROAD_DESTINATIONS].reverse().find(place => place.km <= km) ?? null;

    return {
        year, januaryCount, count, annualCount: januaryCount + count, liters,
        peak, streak, months, km, bathtubs: liters / BATHTUB_LITERS, destination,
    };
}
export type WrappedStats = ReturnType<typeof getWrappedStats>;
