import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getWrappedStats } from '../lib/wrapped/stats.ts';

const row = (date, liters, count = 1) => ({ date, liters, count });

test('January only contributes to the count; streak cannot cross January', () => {
    const s = getWrappedStats([
        row('2026-01-30', 90, 50), row('2026-01-31', 90, 40),
        row('2026-02-01', 1, 3), row('2026-02-02', 2, 4),
        row('2026-02-04', 1, 2), row('2025-12-31', 100),
    ], 2026);
    assert.equal(s.januaryCount, 90);
    assert.equal(s.count, 9);
    assert.equal(s.annualCount, 99);
    assert.equal(s.liters, 4);
    assert.equal(s.peak.date, '2026-02-02');
    assert.deepEqual(s.streak, { days: 2, start: '2026-02-01', end: '2026-02-02' });
    assert.equal(s.months.length, 11);
    assert.equal(s.months[0].liters, 4);
    assert.equal(s.months[10].liters, 0);
    assert.equal(s.km, 22);
    assert.equal(s.destination, null);
});

test('streak spans February to March, duplicates aggregate, ties select earliest', () => {
    const s = getWrappedStats([
        row('2026-03-02', 0.5), row('2026-02-28', 1), row('2026-03-01', 1),
        row('2026-03-02', 0.5), row('2026-03-04', 0, 0),
    ], 2026);
    assert.equal(s.peak.date, '2026-02-28');
    assert.deepEqual(s.streak, { days: 3, start: '2026-02-28', end: '2026-03-02' });
    assert.equal(s.liters, 3);
    assert.equal(s.months[1].liters, 2);
    assert.equal(s.count, 4);
});

test('zero or January-only data produces safe stats', () => {
    const s = getWrappedStats([row('2026-01-01', 100, 5)], 2026);
    assert.equal(s.annualCount, 5);
    assert.equal(s.count, 0);
    assert.equal(s.peak, null);
    assert.equal(s.streak.days, 0);
    assert.equal(s.km, 0);
    assert.equal(s.bathtubs, 0);
});

test('distance uses exactly 5.5 km per liter and picks reachable reference', () => {
    const s = getWrappedStats([row('2026-05-01', 150, 450)], 2026);
    assert.equal(s.bathtubs, 1);
    assert.equal(s.km, 825);
    assert.equal(s.destination.city, 'Barcelona');
    assert.equal(getWrappedStats([row('2026-05-01', 600, 1800)], 2026).destination.city, 'Copenhague');
});
