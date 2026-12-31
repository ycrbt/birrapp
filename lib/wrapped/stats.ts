export type DailyBeer = {
    date: string; // Madrid calendar date (YYYY-MM-DD)
    liters: number;
    count: number;
};

export const WRAPPED_YEAR = 2026;
// 31 Dec 2026, 22:00 CET (21:00 UTC), independent of the visitor's time zone.
export const INDIVIDUAL_WRAPPED_UNLOCK_AT = Date.parse('2026-12-31T22:00:00+01:00');
export const isIndividualWrappedUnlocked = (now = Date.now()) => now >= INDIVIDUAL_WRAPPED_UNLOCK_AT;
export const KM_PER_LITER = 5.5;
export const BATHTUB_LITERS = 150;
// Illustrative energy values, not measurements of the beers actually recorded.
// Mahou Cinco Estrellas nutrition (49 kcal/100 ml):
// https://www.mahou.es/cervezas/cinco-estrellas/mahou-cinco-estrellas/
// Spanish Big Mac nutrition reference (544 kcal/unit, October 2026):
// https://www.renzy.app/es/calorias-mcdonalds
export const BEER_KCAL_PER_100_ML = 49;
export const BIG_MAC_KCAL = 544;
// Illustrative Spanish December 2026 prices per 33 cl, not actual purchases.
// Bar reference: https://restaurantegabino.com/carta-bebidas.html
// and https://www.just-eat.es/restaurants-la-tasca-castellana-valladolid/menu
// Home reference: https://www.compraonline.alcampo.es/categories/bebidas/cervezas/pack-de-cervezas/pack-de-cerveza-lata/OC1107041L
export const SPEND_REFERENCE_LITERS = 0.33;
export const BAR_BEER_PRICE = 3;
export const HOME_BEER_PRICE = 0.80;
export const BAR_VOLUME_SHARE = 0.5;
export const MONTHS = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];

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
const roundCents = (n: number) => Math.round(n * 100) / 100;

export function getEstimatedBeerSpend(liters: number) {
    const equivalentServings = liters / SPEND_REFERENCE_LITERS;
    const barEuros = roundCents(equivalentServings * BAR_VOLUME_SHARE * BAR_BEER_PRICE);
    const homeEuros = roundCents(equivalentServings * (1 - BAR_VOLUME_SHARE) * HOME_BEER_PRICE);
    return { barEuros, homeEuros, totalEuros: roundCents(barEuros + homeEuros) };
}
const dayNumber = (date: string) => Date.parse(date + 'T00:00:00Z') / 86400000;

const dateFromDay = (day: number) => new Date(day * 86400000).toISOString().slice(0, 10);
export const madridDate = (now: Date = new Date()) => {
    const parts = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit',
    }).formatToParts(now);
    const get = (type: 'year' | 'month' | 'day') => parts.find(part => part.type === type)?.value;
    return `${get('year')}-${get('month')}-${get('day')}`;
};

export function getWrappedStats(rows: DailyBeer[], year: number, asOf = madridDate()) {
    // Normalize individual days so the stats are deterministic even if the input
    // contains multiple rows for one day or arrives in arbitrary order.
    const daily = new Map<string, DailyBeer>();
    for (const row of rows) {
        if (!row.date.startsWith(year + '-') || row.date > asOf || !Number.isFinite(row.liters) ||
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
    const januaryCount = january.reduce((sum, day) => sum + day.count, 0);
    const count = days.reduce((sum, day) => sum + day.count, 0);
    const liters = round(days.reduce((sum, day) => sum + day.liters, 0));

    const months = MONTHS.map((label, index) => {
        const month = String(index + 1).padStart(2, '0');
        const entries = days.filter(day => day.date.slice(5, 7) === month);
        return {
            label,
            liters: round(entries.reduce((sum, day) => sum + day.liters, 0)),
            count: entries.reduce((sum, day) => sum + day.count, 0),
        };
    });
    const peak = days.filter(day => day.date.slice(5, 7) !== '01').reduce<DailyBeer | null>((best, day) =>
        !best || day.liters > best.liters ? day : best, null);

    // For streaks, ignore January, use Madrid calendar days, and keep the
    // earliest range when two streaks have the same length.
    const emptyStreak = () => ({ days: 0, start: '', end: '' });
    let streak = emptyStreak();
    let dryStreak = emptyStreak();
    let drinking = emptyStreak();
    let dry = emptyStreak();
    const startDay = dayNumber(`${year}-02-01`);
    const today = dayNumber(asOf);
    const endDay = Math.min(dayNumber(`${year}-12-31`), today);
    for (let day = startDay; day <= endDay; day++) {
        const date = dateFromDay(day);
        if (daily.has(date)) {
            drinking = drinking.days
                ? { ...drinking, days: drinking.days + 1, end: date }
                : { days: 1, start: date, end: date };
            if (drinking.days > streak.days) streak = drinking;
            dry = emptyStreak();
        } else {
            drinking = emptyStreak();
            // The currently open day is not yet a full day without a record.
            if (day === today) continue;
            dry = dry.days
                ? { ...dry, days: dry.days + 1, end: date }
                : { days: 1, start: date, end: date };
            if (dry.days > dryStreak.days) dryStreak = dry;
        }
    }

    const km = round(liters * KM_PER_LITER);
    const calories = round(liters * 10 * BEER_KCAL_PER_100_ML);
    const bigMacs = calories / BIG_MAC_KCAL;
    const destination = [...ROAD_DESTINATIONS].reverse().find(place => place.km <= km) ?? null;

    return {
        year, januaryCount, count, annualCount: count, februaryToDecemberCount: count - januaryCount, liters,
        peak, streak, dryStreak, months, km, bathtubs: liters / BATHTUB_LITERS, destination, calories, bigMacs, spend: getEstimatedBeerSpend(liters),
    };
}
export type WrappedStats = ReturnType<typeof getWrappedStats>;



