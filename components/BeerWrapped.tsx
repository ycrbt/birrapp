'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchWrapped } from '@/lib/persistence/wrapped';
import { BATHTUB_LITERS, KM_PER_LITER, WRAPPED_YEAR, type WrappedStats } from '@/lib/wrapped/stats';
import styles from './BeerWrapped.module.css';

const STORY_NAMES = ['Portada', 'Recuento', 'Día de mayor consumo', 'Racha', 'Mes a mes', 'Volumen', 'Viaje', 'Resumen'];
const DURATIONS = [7000, 9000, 9000, 9000, 13000, 10000, 10000, 0];
const number = (value: number, decimals = 0) => new Intl.NumberFormat('es-ES', {
    maximumFractionDigits: decimals,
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

function Story({ index, stats }: { index: number; stats: WrappedStats }) {
    const maxMonth = Math.max(1, ...stats.months.map(month => month.liters));
    const topMonth = stats.months.reduce((a, b) => b.liters > a.liters ? b : a);
    switch (index) {
        case 0:
            return <div className={styles.hero}>
                <span className={styles.eyebrow}>BIRRAPP PRESENTA</span>
                <div className={styles.coverTitle}>BIRRA<br /><em>WRAPPED</em></div>
                <div className={styles.coverYear}>{stats.year}</div>
                <BeerGlass />
                <p>Un año. Toda la pandilla.<br />Las cifras que dejó el calendario.</p>
            </div>;
        case 1:
            return <div className={styles.storyContent}>
                <span className={styles.eyebrow}>EL RECUENTO DEL AÑO</span>
                <p className={styles.headline}>Esto es lo que anotamos.</p>
                <div className={styles.stat}><AnimatedNumber value={stats.annualCount} /></div>
                <h2>cervezas registradas</h2>
                <div className={styles.countGrid}>
                    <div><span className={styles.smallLabel}>ENERO</span><strong>{number(stats.januaryCount)}</strong></div>
                    <div><span className={styles.smallLabel}>FEB–DIC</span><strong>{number(stats.count)}</strong></div>
                </div>
                <p className={styles.note}>Cada registro cuenta como una cerveza, independientemente de su tamaño. Enero solo aparece en este recuento.</p>
                <div className={styles.fizz} aria-hidden="true">✷</div>
            </div>;
        case 2:
            return <div className={styles.storyContent}>
                <span className={styles.eyebrow}>EL DÍA DE MAYOR CONSUMO</span>
                {stats.peak ? <>
                    <div className={styles.dateTag}>{dateLabel(stats.peak.date)}</div>
                    <div className={styles.stat}><AnimatedNumber value={stats.peak.liters} decimals={2} /><small>L</small></div>
                    <h2>en un solo día.</h2>
                    <p className={styles.pill}>{number(stats.peak.count)} registros entre todos</p>
                </> : <h2>No hay registros de febrero a diciembre.</h2>}
                <div className={styles.orbit} aria-hidden="true"><BeerGlass /></div>
            </div>;
        case 3:
            return <div className={styles.storyContent}>
                <span className={styles.eyebrow}>DÍAS SEGUIDOS</span>
                <div className={styles.stat}><AnimatedNumber value={stats.streak.days} /></div>
                <h2>días consecutivos con registros</h2>
                {stats.streak.days > 0 && <p className={styles.pill}>{dateLabel(stats.streak.start)} – {dateLabel(stats.streak.end)}</p>}
                <div className={styles.calendarArt} aria-hidden="true">
                    {Array.from({ length: Math.min(28, Math.max(7, stats.streak.days)) }, (_, i) =>
                        <div key={i} className={i < stats.streak.days ? styles.dayActive : ''} style={{ animationDelay: `${i * 45}ms` }}>{i < stats.streak.days ? '✓' : '·'}</div>
                    )}
                </div>
                <p className={styles.note}>Racha colectiva: al menos un registro al día. Solo febrero–diciembre.</p>
            </div>;
        case 4:
            return <div className={styles.storyContent}>
                <span className={styles.eyebrow}>MES A MES · LITROS</span>
                <h2>Así fue nuestro año.</h2>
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
                <p className={styles.note}>Enero no forma parte de esta comparativa.</p>
            </div>;
        case 5:
            return <div className={styles.storyContent}>
                <span className={styles.eyebrow}>LA CERVEZA EN PERSPECTIVA</span>
                <div className={styles.stat}><AnimatedNumber value={stats.liters} decimals={2} /><small>L</small></div>
                <h2>{number(stats.bathtubs, 2)} bañeras de cerveza.</h2>
                <div className={styles.bathScene} aria-hidden="true">
                    <div className={styles.bath}><div className={styles.bathLiquid} style={{ height: `${Math.min(1, stats.bathtubs) * 100}%` }} /></div>
                    <div className={styles.bathLegs}><i /><i /></div>
                    <span>× {number(stats.bathtubs, 2)}</span>
                </div>
                <p className={styles.note}>Comparación ilustrativa con una bañera de {BATHTUB_LITERS} L. Volumen de febrero a diciembre.</p>
            </div>;
        case 6:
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
                {stats.destination && <p className={styles.note}>Alcanzaríamos {stats.destination.city} (≈ {number(stats.destination.km)} km por carretera){stats.km >= stats.destination.km * 2 ? ' y podríamos hacer el trayecto de vuelta.' : ` y nos sobrarían ≈ ${number(stats.km - stats.destination.km)} km.`}</p>}
                {!stats.destination && <p className={styles.note}>{stats.km > 0 ? 'No llegaríamos a Tordesillas (≈31 km).' : 'Sin litros registrados en el periodo.'}</p>}
                <p className={styles.note}>Cálculo hipotético con {number(KM_PER_LITER, 1)} km/L. No es una ruta real.</p>
            </div>;
        default:
            return <div className={styles.storyContent}>
                <span className={styles.eyebrow}>BIRRAPP · {stats.year}</span>
                <h2>Nuestro año,<br />en números.</h2>
                <div className={styles.summary}>
                    <div><strong>{number(stats.annualCount)}</strong><span>cervezas registradas en el año</span></div>
                    <div><strong>{number(stats.liters, 2)} L</strong><span>volumen feb–dic</span></div>
                    <div><strong>{stats.streak.days}</strong><span>días de racha</span></div>
                    <div><strong>{number(stats.km, 1)} km</strong><span>viaje hipotético</span></div>
                </div>
                <p className={styles.note}>Gracias por compartir otro año en Birrapp.</p>
            </div>;
    }
}

export default function BeerWrapped({ onClose }: { onClose: () => void }) {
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
        fetchWrapped().then(data => { if (active) setStats(data); }).catch(() => { if (active) setError(true); });
        return () => { active = false; };
    }, [attempt]);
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

    return <div className={styles.overlay} role="dialog" aria-modal="true" aria-label="Birrapp Wrapped 2026">
        <div className={`${styles.frame} ${styles['theme' + index]}`}>
            <header className={styles.header}>
                <div className={styles.progress} aria-label="Historias">
                    {STORY_NAMES.map((name, i) => <button key={name} disabled={!stats} aria-label={name}
                        aria-current={index === i ? 'step' : undefined} onClick={() => go(i)}>
                        <span style={{ width: i < index || (i === index && !DURATIONS[i]) ? '100%' : i === index ? `${progress}%` : '0%' }} />
                    </button>)}
                </div>
                <div className={styles.toolbar}>
                    <span className={styles.wordmark}>birrapp<span> ✳︎ </span>{WRAPPED_YEAR}</span>
                    <div className={styles.controls}>
                        <button disabled={!stats || index === STORY_NAMES.length - 1} aria-label={paused ? 'Reproducir' : 'Pausar'} onClick={() => setPaused(v => !v)}>{paused ? '▶︎' : 'Ⅱ'}</button>
                        <button ref={closeRef} aria-label="Cerrar Wrapped" onClick={onClose}>×</button>
                    </div>
                </div>
            </header>
            {!stats ? <div className={styles.loading}>
                <BeerGlass />
                <h2>{error ? 'No pudimos cargar el Wrapped' : 'Preparando vuestro año…'}</h2>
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
                    <Story index={index} stats={stats} />
                </main>
                <footer className={styles.footer}>
                    <button aria-label="Historia anterior" disabled={index === 0} onClick={() => go(index - 1)}>‹</button>
                    {index === STORY_NAMES.length - 1 ? <button className={styles.action} onClick={() => go(0)}>Ver de nuevo</button>
                        : <span>{index + 1} / {STORY_NAMES.length}</span>}
                    <button aria-label={index === STORY_NAMES.length - 1 ? 'Cerrar Wrapped' : 'Historia siguiente'}
                        onClick={() => index === STORY_NAMES.length - 1 ? onClose() : go(index + 1)}>{index === STORY_NAMES.length - 1 ? '✓' : '›'}</button>
                </footer>
            </>}
        </div>
    </div>;
}
