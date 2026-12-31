import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
    getWrappedStats, getEstimatedBeerSpend, madridDate, isIndividualWrappedUnlocked, INDIVIDUAL_WRAPPED_UNLOCK_AT,
} from '../lib/wrapped/stats.ts';

const row = (date, liters, count = 1) => ({ date, liters, count });
const completeYear = '2027-01-01';

test('January contributes to all statistics except either streak and the peak', () => {
    const s = getWrappedStats([
        row('2026-01-30', 90, 50), row('2026-01-31', 90, 40),
        row('2026-02-01', 1, 3), row('2026-02-02', 2, 4),
        row('2026-02-04', 1, 2), row('2025-12-31', 100),
    ], 2026, '2026-02-08');
    assert.equal(s.januaryCount, 90);
    assert.equal(s.februaryToDecemberCount, 9);
    assert.equal(s.count, 99);
    assert.equal(s.annualCount, 99);
    assert.equal(s.liters, 184);
    assert.equal(s.peak.date, '2026-02-02');
    assert.deepEqual(s.streak, { days: 2, start: '2026-02-01', end: '2026-02-02' });
    assert.deepEqual(s.dryStreak, { days: 3, start: '2026-02-05', end: '2026-02-07' });
    assert.equal(s.months.length, 12);
    assert.deepEqual(s.months[0], { label: 'Ene', liters: 180, count: 90 });
    assert.equal(s.months[1].liters, 4);
    assert.equal(s.months[11].liters, 0);
    assert.equal(s.km, 1012);
    assert.equal(s.destination.city, 'Barcelona');
    assert.equal(s.bathtubs, 184 / 150);
    assert.equal(s.calories, 90160);
    assert.equal(s.bigMacs, 90160 / 544);
});

test('streak spans February to March, duplicates aggregate, ties select earliest', () => {
    const s = getWrappedStats([
        row('2026-03-02', 0.5), row('2026-02-28', 1), row('2026-03-01', 1),
        row('2026-03-02', 0.5), row('2026-03-04', 0, 0),
    ], 2026, '2026-03-05');
    assert.equal(s.peak.date, '2026-02-28');
    assert.deepEqual(s.streak, { days: 3, start: '2026-02-28', end: '2026-03-02' });
    assert.deepEqual(s.dryStreak, { days: 27, start: '2026-02-01', end: '2026-02-27' });
    assert.equal(s.liters, 3);
    assert.equal(s.months[2].liters, 2);
    assert.equal(s.count, 4);
});

test('January-only records still contribute to the annual stats and leave February onward dry', () => {
    const s = getWrappedStats([row('2026-01-01', 100, 5)], 2026, completeYear);
    assert.equal(s.annualCount, 5);
    assert.equal(s.februaryToDecemberCount, 0);
    assert.equal(s.peak, null);
    assert.equal(s.streak.days, 0);
    assert.deepEqual(s.dryStreak, { days: 334, start: '2026-02-01', end: '2026-12-31' });
    assert.equal(s.km, 550);
    assert.equal(s.bathtubs, 100 / 150);
    assert.equal(s.calories, 49000);
    assert.equal(s.bigMacs, 49000 / 544);
});

test('no recorded days, before February, and an unfinished day do not invent streaks', () => {
    const s = getWrappedStats([], 2026, '2026-12-31');
    assert.deepEqual(s.dryStreak, { days: 333, start: '2026-02-01', end: '2026-12-30' });
    assert.equal(s.peak, null);
    assert.equal(s.liters, 0);
    assert.equal(s.streak.days, 0);
    assert.equal(getWrappedStats([], 2026, '2026-01-31').dryStreak.days, 0);
    assert.equal(getWrappedStats([], 2026, '2026-02-01').dryStreak.days, 0);
});

test('dry streaks span months, include leading and trailing days, and use earliest tie', () => {
    const s = getWrappedStats([
        row('2026-02-03', 1), row('2026-02-06', 1),
        row('2026-02-09', 1), row('2026-02-11', 1), // future, ignored
    ], 2026, '2026-02-10');
    assert.deepEqual(s.dryStreak, { days: 2, start: '2026-02-01', end: '2026-02-02' });
    assert.equal(s.count, 3);
    const acrossMonth = getWrappedStats([
        row('2026-02-01', 1), row('2026-02-03', 1), row('2026-02-26', 1),
    ], 2026, '2026-03-23');
    assert.deepEqual(acrossMonth.dryStreak, { days: 24, start: '2026-02-27', end: '2026-03-22' });
});

test('a positive record today counts toward the drinking streak', () => {
    const s = getWrappedStats([
        row('2026-12-30', 1), row('2026-12-31', 1),
    ], 2026, '2026-12-31');
    assert.deepEqual(s.streak, { days: 2, start: '2026-12-30', end: '2026-12-31' });
});

test('distance uses exactly 5.5 km per liter and picks reachable reference', () => {
    const s = getWrappedStats([row('2026-05-01', 150, 450)], 2026, completeYear);
    assert.equal(s.bathtubs, 1);
    assert.equal(s.km, 825);
    assert.equal(s.destination.city, 'Barcelona');
    assert.equal(getWrappedStats([row('2026-05-01', 600, 1800)], 2026, completeYear).destination.city, 'Copenhague');
});

test('individual version unlocks exactly at 22:00 Madrid time on December 31', () => {
    assert.equal(INDIVIDUAL_WRAPPED_UNLOCK_AT, Date.parse('2026-12-31T21:00:00Z'));
    assert.equal(isIndividualWrappedUnlocked(Date.parse('2026-12-31T20:59:59.999Z')), false);
    assert.equal(isIndividualWrappedUnlocked(Date.parse('2026-12-31T21:00:00Z')), true);
    assert.equal(isIndividualWrappedUnlocked(Date.parse('2027-01-01T00:00:00Z')), true);
    assert.equal(madridDate(new Date('2026-12-31T23:00:00Z')), '2027-01-01');
});


test('calories and Big Macs use total volume including January, not the number of entries', () => {
    const s = getWrappedStats([row('2026-01-01', 0.33, 1), row('2026-05-01', 0.5, 2)], 2026, completeYear);
    assert.equal(s.calories, 406.7);
    assert.equal(s.bigMacs, 406.7 / 544);
    assert.equal(s.peak.date, '2026-05-01');
    const empty = getWrappedStats([], 2026, completeYear);
    assert.equal(empty.calories, 0);
    assert.equal(empty.bigMacs, 0);
});


test('beer spending uses volume, a 50/50 bar-home split, and preserves January', () => {
    assert.deepEqual(getEstimatedBeerSpend(0.33), { barEuros: 1.5, homeEuros: 0.4, totalEuros: 1.9 });
    assert.deepEqual(getEstimatedBeerSpend(0), { barEuros: 0, homeEuros: 0, totalEuros: 0 });
    const stats = getWrappedStats([row('2026-01-01', 0.33, 1), row('2026-05-01', 0.66, 4)], 2026, completeYear);
    assert.deepEqual(stats.spend, { barEuros: 4.5, homeEuros: 1.2, totalEuros: 5.7 });
    assert.deepEqual(getEstimatedBeerSpend(333.56), { barEuros: 1516.18, homeEuros: 404.32, totalEuros: 1920.5 });
});
