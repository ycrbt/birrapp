"use server";

import { neon } from '@neondatabase/serverless';
import { auth } from '@/lib/auth/auth';
import { headers } from 'next/headers';
import { getWrappedStats, WRAPPED_YEAR, type WrappedStats } from '@/lib/wrapped/stats';

export async function fetchWrapped(): Promise<WrappedStats> {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session) throw new Error('Unauthorized');

    // The existing leaderboard is shared among signed-in users; this is the same
    // collective scope. Return only aggregate stats, never individual identities.
    const sql = neon(`${process.env.DATABASE_URL}`);
    const rows = await sql.query(
        `SELECT TO_CHAR(date_drinked AT TIME ZONE 'Europe/Madrid', 'YYYY-MM-DD') AS date,
                SUM(beer_quantity) AS liters, COUNT(*) AS count
         FROM beers
         WHERE date_drinked >= ($1::date::timestamp AT TIME ZONE 'Europe/Madrid')
           AND date_drinked < ($2::date::timestamp AT TIME ZONE 'Europe/Madrid')
           AND date_drinked <= NOW()
           AND beer_quantity > 0
         GROUP BY 1
         ORDER BY 1`,
        [`${WRAPPED_YEAR}-01-01`, `${WRAPPED_YEAR + 1}-01-01`]
    );
    return getWrappedStats(rows.map(row => ({
        date: String(row.date), liters: Number(row.liters), count: Number(row.count),
    })), WRAPPED_YEAR);
}
