"use server";

import { neon } from '@neondatabase/serverless';
import { auth } from '@/lib/auth/auth';
import { headers } from 'next/headers';
import {
    getWrappedStats, isIndividualWrappedUnlocked, madridDate, WRAPPED_YEAR, type WrappedStats,
} from '@/lib/wrapped/stats';

async function queryWrapped(userId: string | null, now: Date): Promise<WrappedStats> {
    const sql = neon(`${process.env.DATABASE_URL}`);
    const rows = await sql.query(
        `SELECT TO_CHAR(date_drinked AT TIME ZONE 'Europe/Madrid', 'YYYY-MM-DD') AS date,
                SUM(beer_quantity) AS liters, COUNT(*) AS count
         FROM beers
         WHERE date_drinked >= ($1::date::timestamp AT TIME ZONE 'Europe/Madrid')
           AND date_drinked < ($2::date::timestamp AT TIME ZONE 'Europe/Madrid')
           AND date_drinked <= $4::timestamptz
           AND ($3::text IS NULL OR user_id = $3::text)
           AND beer_quantity > 0
         GROUP BY 1
         ORDER BY 1`,
        [`${WRAPPED_YEAR}-01-01`, `${WRAPPED_YEAR + 1}-01-01`, userId, now.toISOString()]
    );
    return getWrappedStats(rows.map(row => ({
        date: String(row.date), liters: Number(row.liters), count: Number(row.count),
    })), WRAPPED_YEAR, madridDate(now));
}

export async function fetchWrapped(): Promise<WrappedStats> {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session) throw new Error('Unauthorized');
    return queryWrapped(null, new Date());
}

export async function fetchIndividualWrapped(): Promise<WrappedStats> {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session?.user.id) throw new Error('Unauthorized');
    const now = new Date();
    // Never trust the client clock or accept a user id from the client.
    if (!isIndividualWrappedUnlocked(now.getTime())) throw new Error('BIWRAPPED individual no disponible todavía');
    return queryWrapped(session.user.id, now);
}
