'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchIndividualWrapped, fetchWrapped } from '@/lib/persistence/wrapped';
import { BAR_BEER_PRICE, BAR_VOLUME_SHARE, BATHTUB_LITERS, BEER_KCAL_PER_100_ML, BIG_MAC_KCAL, HOME_BEER_PRICE, KM_PER_LITER, SPEND_REFERENCE_LITERS, WRAPPED_YEAR, type WrappedStats } from '@/lib/wrapped/stats';
import styles from './BeerWrapped.module.css';

const STORY_NAMES = ['Portada', 'Recuento', 'Día de mayor consumo', 'Racha bebiendo', 'Racha sin beber', 'Mes a mes', 'Volumen', 'Calorías y Big Macs', 'Gasto estimado', 'Viaje', 'Resumen'];
const DURATIONS = [7000, 9000, 9000, 9000, 9000, 13000, 10000, 11000, 11000, 10000, 0];
const THEMES = [0, 1, 2, 3, 8, 4, 5, 9, 10, 6, 7];
export type WrappedMode = 'group' | 'individual';
const number = (value: number, decimals = 0) => new Intl.NumberFormat('es-ES', {
    maximumFractionDigits: decimals,
}).format(value);
const price = (value: number) => new Intl.NumberFormat('es-ES', {
    style: 'currency', currency: 'EUR', minimumFractionDigits: 2, maximumFractionDigits: 2,
}).format(value);
const dateLabel = (date: string) => new Date(date + 'T12:00:00Z').toLocaleDateString('es-ES', {
    day: 'numeric', month: 'long', timeZone: 'Europe/Madrid',
});

function AnimatedNumber({ value, decimals = 0 }: { value: number; decimals?: number }) {
    const [display, setDisplay] = useState(value);
    useEffect(() => {
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        const start = performance.now();
        let frame = 0;
        const animate = (now: number) => {
            const progress = Math.min(1, (now - start) / 850);
            setDisplay(value * (1 - Math.pow(1 - progress, 3)));
            if (progress < 1) frame = requestAnimationFrame(animate);
        };
        frame = requestAnimationFrame(animate);
        return () => cancelAnimationFrame(frame);
    }, [value]);
    return <span aria-label={number(value, decimals)}>{number(display, decimals)}</span>;
}

function BeerGlass() {
    return <div className={styles.glass} aria-hidden="true">
        <div className={styles.foam} /><div className={styles.glassBody}><i /><i /><i /></div>
        <div className={styles.handle} />
    </div>;
}

function Story({ index, stats, mode, name }: { index: number; stats: WrappedStats; mode: WrappedMode; name?: string }) {
    const individual = mode === 'individual';
    const maxMonth = Math.max(1, ...stats.months.map(month => month.liters));
    const topMonth = stats.months.reduce((a, b) => b.liters > a.liters ? b : a);
    switch (index) {
        case 0:
            return <div className={styles.hero}>
                <span className={styles.eyebrow}>BIRRAPP PRESENTA</span>
                <div className={styles.coverTitle}>BI<em>WRAPPED</em></div>
                <div className={styles.coverYear}>{stats.year}</div>
                <BeerGlass />
                {individual
                    ? <p>{name ? `${name}, este es tu año.` : 'Este es tu año.'}<br />Tus cifras, tu calendario.</p>
                    : <p>Un año. Toda la pandilla.<br />Las cifras que dejó el calendario.</p>}
            </div>;
        case 1:
            return <div className={styles.storyContent}>
                <span className={styles.eyebrow}>EL RECUENTO DEL AÑO</span>
                <p className={styles.headline}>{individual ? 'Esto es lo que anotaste.' : 'Esto es lo que anotamos.'}</p>
                <div className={styles.stat}><AnimatedNumber value={stats.annualCount} /></div>
                <h2>cervezas registradas</h2>
                <div className={styles.countGrid}>
                    <div><span className={styles.smallLabel}>ENERO</span><strong>{number(stats.januaryCount)}</strong></div>
                    <div><span className={styles.smallLabel}>FEB–DIC</span><strong>{number(stats.februaryToDecemberCount)}</strong></div>
                </div>
                <p className={styles.note}>Cada registro cuenta como una cerveza, independientemente de su tamaño. Incluye los doce meses del año.</p>
                <div className={styles.fizz} aria-hidden="true">✷</div>
            </div>;
        case 2:
            return <div className={styles.storyContent}>
                <span className={styles.eyebrow}>EL DÍA DE MAYOR CONSUMO</span>
                {stats.peak ? <>
                    <div className={styles.dateTag}>{dateLabel(stats.peak.date)}</div>
                    <div className={styles.stat}><AnimatedNumber value={stats.peak.liters} decimals={2} /><small>L</small></div>
                    <h2>en un solo día.</h2>
                    <p className={styles.pill}>{number(stats.peak.count)} registros{individual ? ' tuyos' : ' entre todos'}</p>
                </> : <h2>No hay registros de febrero a diciembre.</h2>}
                <div className={styles.orbit} aria-hidden="true"><BeerGlass /></div>
                <p className={styles.note}>Solo febrero–diciembre. Enero no entra en este récord.</p>
            </div>;
        case 3:
            return <div className={styles.storyContent}>
                <span className={styles.eyebrow}>RACHA MÁS LARGA CON CERVEZA</span>
                <div className={styles.stat}><AnimatedNumber value={stats.streak.days} /></div>
                <h2>días consecutivos con registros</h2>
                {stats.streak.days > 0 && <p className={styles.pill}>{dateLabel(stats.streak.start)} – {dateLabel(stats.streak.end)}</p>}
                <div className={styles.calendarArt} aria-hidden="true">
                    {Array.from({ length: Math.min(28, Math.max(7, stats.streak.days)) }, (_, i) =>
                        <div key={i} className={i < stats.streak.days ? styles.dayActive : ''} style={{ animationDelay: `${i * 45}ms` }}>{i < stats.streak.days ? '✓' : '·'}</div>
                    )}
                </div>
                <p className={styles.note}>{individual ? 'Al menos un registro tuyo cada día.' : 'Al menos un registro de alguien del grupo cada día.'} Solo febrero–diciembre.</p>
            </div>;
        case 4:
            return <div className={styles.storyContent}>
                <span className={styles.eyebrow}>RACHA MÁS LARGA SIN CERVEZA</span>
                <div className={styles.stat}><AnimatedNumber value={stats.dryStreak.days} /></div>
                <h2>días consecutivos sin beber</h2>
                {stats.dryStreak.days > 0 && <p className={styles.pill}>{dateLabel(stats.dryStreak.start)} – {dateLabel(stats.dryStreak.end)}</p>}
                <div className={styles.calendarArt} aria-hidden="true">
                    {Array.from({ length: Math.min(28, Math.max(7, stats.dryStreak.days)) }, (_, i) =>
                        <div key={i} className={i < stats.dryStreak.days ? styles.dayActive : ''} style={{ animationDelay: `${i * 45}ms` }}>{i < stats.dryStreak.days ? '✓' : '·'}</div>
                    )}
                </div>
                <p className={styles.note}>{individual ? 'Días completos sin registros tuyos.' : 'Días completos sin registros de nadie del grupo.'} Solo febrero–diciembre.</p>
            </div>;
        case 5:
            return <div className={styles.storyContent}>
                <span className={styles.eyebrow}>MES A MES · LITROS</span>
                <h2>{individual ? 'Así fue tu año.' : 'Así fue nuestro año.'}</h2>
                {topMonth.liters > 0 && <p className={styles.pill}>Mayor volumen: {topMonth.label} · {number(topMonth.liters, 2)} L</p>}
                <div className={styles.barChart} role="img" aria-label={stats.months.map(m => `${m.label}: ${number(m.liters, 2)} litros`).join(', ')}>
                    {stats.months.map((month, i) => <div key={month.label} className={styles.barColumn}>
                        <span className={styles.barLabel}>{number(month.liters, 2)}</span>
                        <div className={styles.barTrack}>
                            <div className={`${styles.bar} ${month.liters > 0 && month.liters === topMonth.liters ? styles.barTop : ''}`}
                                style={{ height: `${month.liters / maxMonth * 100}%`, animationDelay: `${i * 65}ms` }} />
                        </div>
                        <span className={styles.monthLabel}>{month.label}</span>
                    </div>)}
                </div>
                <p className={styles.note}>Todos los meses, de enero a diciembre.</p>
            </div>;
        case 6:
            return <div className={styles.storyContent}>
                <span className={styles.eyebrow}>LA CERVEZA EN PERSPECTIVA</span>
                <div className={styles.stat}><AnimatedNumber value={stats.liters} decimals={2} /><small>L</small></div>
                <h2>{number(stats.bathtubs, 2)} bañeras de cerveza.</h2>
                <div className={styles.bathScene} aria-hidden="true">
                    <div className={styles.bath}><div className={styles.bathLiquid} style={{ height: `${Math.min(1, stats.bathtubs) * 100}%` }} /></div>
                    <div className={styles.bathLegs}><i /><i /></div>
                    <span>× {number(stats.bathtubs, 2)}</span>
                </div>
                <p className={styles.note}>Comparación ilustrativa con una bañera de {BATHTUB_LITERS} L. Volumen de todo el año.</p>
            </div>;
        case 7:
            return <div className={styles.storyContent}>
                <span className={styles.eyebrow}>LA CERVEZA EN CALORÍAS</span>
                <div className={styles.stat}><AnimatedNumber value={stats.calories} /><small>kcal</small></div>
                <p className={styles.headline}>Energía estimada en la cerveza {individual ? 'que registraste' : 'que registramos'}.</p>
                <div className={styles.burgerComparison}>
                    <div className={styles.burger} aria-hidden="true">
                        <div className={styles.bunTop}><i /><i /><i /><i /><i /></div>
                        <div className={styles.lettuce} />
                        <div className={styles.patty} />
                        <div className={styles.bunMiddle} />
                        <div className={styles.lettuce} />
                        <div className={styles.cheese} />
                        <div className={styles.patty} />
                        <div className={styles.bunBottom} />
                    </div>
                    <div><div className={styles.burgerNumber}>≈ <AnimatedNumber value={stats.bigMacs} decimals={1} /></div><h2>Big Macs</h2></div>
                </div>
                <p className={styles.note}>Equivalencia energética aproximada: {BEER_KCAL_PER_100_ML} kcal/100 ml de cerveza (referencia Mahou Cinco Estrellas) y {BIG_MAC_KCAL} kcal por Big Mac. Incluye enero; no es una equivalencia nutricional.</p>
            </div>;
        case 8:
            return <div className={styles.storyContent}>
                <span className={styles.eyebrow}>LA CUENTA DEL AÑO</span>
                <div className={styles.stat}>≈ <AnimatedNumber value={stats.spend.totalEuros} /><small>€</small></div>
                <h2>{individual ? 'Tu gasto estimado' : 'Nuestro gasto estimado'} en cerveza.</h2>
                <div className={styles.receipt}>
                    <div className={styles.receiptRow}>
                        <div><strong>En el bar</strong><span>{number(BAR_VOLUME_SHARE * 100)} % · {price(BAR_BEER_PRICE)} / {number(SPEND_REFERENCE_LITERS * 100)} cl</span></div>
                        <b>≈ {number(stats.spend.barEuros)} €</b>
                    </div>
                    <div className={styles.receiptRow}>
                        <div><strong>En casa</strong><span>{number((1 - BAR_VOLUME_SHARE) * 100)} % · {price(HOME_BEER_PRICE)} / {number(SPEND_REFERENCE_LITERS * 100)} cl</span></div>
                        <b>≈ {number(stats.spend.homeEuros)} €</b>
                    </div>
                </div>
                <p className={styles.note}>Estimamos la mitad de los litros en bares y la otra mitad en casa, incluido enero. Birrapp no registra dónde ni cuánto costó cada cerveza.</p>
            </div>;
        case 9:
            return <div className={styles.storyContent}>
                <span className={styles.eyebrow}>EL VIAJE IMPOSIBLE</span>
                <div className={styles.stat}><AnimatedNumber value={stats.km} decimals={1} /><small>km</small></div>
                <h2>si esos litros fueran gasolina.</h2>
                <div className={styles.roadArt} aria-hidden="true">
                    <div className={styles.roadDots} /><div className={styles.car}><i /><b /><b /></div>
                    <span className={styles.roadFlag}>⚑</span>
                </div>
                <div className={styles.route}>
                    <span>VALLADOLID</span><b>→</b><span>{stats.destination?.city.toUpperCase() ?? 'UN PASEO LOCAL'}</span>
                </div>
                {stats.destination && <p className={styles.note}>{individual ? 'Alcanzarías' : 'Alcanzaríamos'} {stats.destination.city} (≈ {number(stats.destination.km)} km por carretera){stats.km >= stats.destination.km * 2 ? (individual ? ' y podrías hacer el trayecto de vuelta.' : ' y podríamos hacer el trayecto de vuelta.') : ` y ${individual ? 'te' : 'nos'} sobrarían ≈ ${number(stats.km - stats.destination.km)} km.`}</p>}
                {!stats.destination && <p className={styles.note}>{stats.km > 0 ? (individual ? 'No llegarías a Tordesillas (≈31 km).' : 'No llegaríamos a Tordesillas (≈31 km).') : 'Sin litros registrados en el periodo.'}</p>}
                <p className={styles.note}>Cálculo hipotético con {number(KM_PER_LITER, 1)} km/L. No es una ruta real.</p>
            </div>;
        default:
            return <div className={styles.storyContent}>
                <span className={styles.eyebrow}>BIWRAPPED · {stats.year}</span>
                <h2>{individual ? 'Tu año,' : 'Nuestro año,'}<br />en números.</h2>
                <div className={styles.summary}>
                    <div><strong>{number(stats.annualCount)}</strong><span>cervezas registradas en el año</span></div>
                    <div><strong>{number(stats.liters, 2)} L</strong><span>volumen anual</span></div>
                    <div><strong>{stats.streak.days}</strong><span>racha con cerveza (días)</span></div>
                    <div><strong>{stats.dryStreak.days}</strong><span>racha sin cerveza (días)</span></div>
                    <div><strong>{number(stats.km, 1)} km</strong><span>viaje hipotético</span></div>
                    <div><strong>{number(stats.calories)} kcal</strong><span>≈ {number(stats.bigMacs, 1)} Big Macs</span></div>
                    <div><strong>≈ {number(stats.spend.totalEuros)} €</strong><span>gasto estimado en cerveza</span></div>
                </div>
                <p className={styles.note}>{individual ? 'Gracias por registrar tu año en Birrapp.' : 'Gracias por compartir otro año en Birrapp.'}</p>
            </div>;
    }
}

export default function BeerWrapped({ onClose, mode, name }: { onClose: () => void; mode: WrappedMode; name?: string }) {
    const [stats, setStats] = useState<WrappedStats | null>(null);
    const [error, setError] = useState(false);
    const [attempt, setAttempt] = useState(0);
    const [index, setIndex] = useState(0);
    const [progress, setProgress] = useState(0);
    const [paused, setPaused] = useState(false);
    const [hidden, setHidden] = useState(false);
    const pointer = useRef<{ x: number; width: number; id: number } | null>(null);
    const closeRef = useRef<HTMLButtonElement>(null);

    const go = useCallback((target: number) => {
        setIndex(Math.max(0, Math.min(STORY_NAMES.length - 1, target)));
        setProgress(0);
    }, []);
    useEffect(() => {
        let active = true;
        (mode === 'individual' ? fetchIndividualWrapped() : fetchWrapped()).then(data => { if (active) setStats(data); }).catch(() => { if (active) setError(true); });
        return () => { active = false; };
    }, [attempt, mode]);
    useEffect(() => {
        closeRef.current?.focus();
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) setPaused(true);
        const onVisibility = () => setHidden(document.hidden);
        document.addEventListener('visibilitychange', onVisibility);
        return () => document.removeEventListener('visibilitychange', onVisibility);
    }, []);
    useEffect(() => {
        if (!stats || paused || hidden || !DURATIONS[index]) return;
        const timer = window.setInterval(() => setProgress(p => Math.min(100, p + 10000 / DURATIONS[index])), 100);
        return () => window.clearInterval(timer);
    }, [stats, index, paused, hidden]);
    useEffect(() => {
        if (progress >= 100 && !paused && !hidden && index < STORY_NAMES.length - 1) go(index + 1);
    }, [progress, paused, hidden, index, go]);
    useEffect(() => {
        const onKey = (event: KeyboardEvent) => {
            if (event.key === 'Escape') onClose();
            else if (stats && event.key === 'ArrowRight') go(index + 1);
            else if (stats && event.key === 'ArrowLeft') go(index - 1);
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [index, stats, go, onClose]);

    return <div className={styles.overlay} role="dialog" aria-modal="true" aria-label={mode === 'individual' ? "BIWRAPPED individual 2026" : "BIWRAPPED grupal 2026"}>
        <div className={`${styles.frame} ${styles['theme' + THEMES[index]]}`}>
            <header className={styles.header}>
                <div className={styles.progress} aria-label="Historias">
                    {STORY_NAMES.map((name, i) => <button key={name} disabled={!stats} aria-label={name}
                        aria-current={index === i ? 'step' : undefined} onClick={() => go(i)}>
                        <span style={{ width: i < index || (i === index && !DURATIONS[i]) ? '100%' : i === index ? `${progress}%` : '0%' }} />
                    </button>)}
                </div>
                <div className={styles.toolbar}>
                    <span className={styles.wordmark}>BIWRAPPED<span> ✳︎ </span>{WRAPPED_YEAR} · {mode === 'individual' ? 'TU AÑO' : 'GRUPAL'}</span>
                    <div className={styles.controls}>
                        <button disabled={!stats || index === STORY_NAMES.length - 1} aria-label={paused ? 'Reproducir' : 'Pausar'} onClick={() => setPaused(v => !v)}>{paused ? '▶︎' : 'Ⅱ'}</button>
                        <button ref={closeRef} aria-label="Cerrar BIWRAPPED" onClick={onClose}>×</button>
                    </div>
                </div>
            </header>
            {!stats ? <div className={styles.loading}>
                <BeerGlass />
                <h2>{error ? 'No pudimos cargar el BIWRAPPED' : (mode === 'individual' ? 'Preparando tu año…' : 'Preparando vuestro año…')}</h2>
                {error && <button className={styles.action} onClick={() => { setError(false); setAttempt(v => v + 1); }}>Reintentar</button>}
            </div> : <>
                <main key={index} className={styles.stage} aria-label={STORY_NAMES[index]}
                    onPointerDown={e => {
                        const rect = e.currentTarget.getBoundingClientRect();
                        pointer.current = { x: e.clientX - rect.left, width: rect.width, id: e.pointerId };
                        e.currentTarget.setPointerCapture(e.pointerId);
                    }}
                    onPointerCancel={() => { pointer.current = null; }}
                    onPointerUp={e => {
                        const start = pointer.current;
                        pointer.current = null;
                        if (!start || start.id !== e.pointerId) return;
                        const x = e.clientX - e.currentTarget.getBoundingClientRect().left;
                        const delta = x - start.x;
                        if (Math.abs(delta) > 40) go(index + (delta < 0 ? 1 : -1));
                        else go(index + (x < start.width * .35 ? -1 : 1));
                    }}>
                    <Story index={index} stats={stats} mode={mode} name={name} />
                </main>
                <footer className={styles.footer}>
                    <button aria-label="Historia anterior" disabled={index === 0} onClick={() => go(index - 1)}>‹</button>
                    {index === STORY_NAMES.length - 1 ? <button className={styles.action} onClick={() => go(0)}>Ver de nuevo</button>
                        : <span>{index + 1} / {STORY_NAMES.length}</span>}
                    <button aria-label={index === STORY_NAMES.length - 1 ? 'Cerrar BIWRAPPED' : 'Historia siguiente'}
                        onClick={() => index === STORY_NAMES.length - 1 ? onClose() : go(index + 1)}>{index === STORY_NAMES.length - 1 ? '✓' : '›'}</button>
                </footer>
            </>}
        </div>
    </div>;
}



