'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import BeerCounter from './BeerCounter';
import BeerLeaderboard from './BeerLeaderboard';
import CalendarPage from './CalendarPage';
import BeerWrapped, { type WrappedMode } from './BeerWrapped';
import { INDIVIDUAL_WRAPPED_UNLOCK_AT, isIndividualWrappedUnlocked } from '@/lib/wrapped/stats';
import { BeerProvider } from '@/lib/context/BeerContext';

type ActivePage = 'counter' | 'leaderboard' | 'calendar';

function countdown(now: number) {
    const seconds = Math.max(0, Math.ceil((INDIVIDUAL_WRAPPED_UNLOCK_AT - now) / 1000));
    return [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
        .map(value => String(value).padStart(2, '0')).join(':');
}

export default function AuthenticatedHome({ name, initialNow }: { name: string; initialNow: number }) {
    const [activePage, setActivePage] = useState<ActivePage>('counter');
    const [wrappedMode, setWrappedMode] = useState<WrappedMode | null>(null);
    const [now, setNow] = useState(initialNow);
    const groupTrigger = useRef<HTMLButtonElement>(null);
    const individualTrigger = useRef<HTMLButtonElement>(null);
    const unlocked = isIndividualWrappedUnlocked(now);
    useEffect(() => {
        if (unlocked) return;
        const update = () => setNow(Date.now());
        update();
        const timer = window.setInterval(update, 1000);
        const onVisible = () => { if (!document.hidden) update(); };
        document.addEventListener('visibilitychange', onVisible);
        return () => {
            window.clearInterval(timer);
            document.removeEventListener('visibilitychange', onVisible);
        };
    }, [unlocked]);
    const closeWrapped = useCallback(() => {
        const trigger = wrappedMode === 'individual' ? individualTrigger : groupTrigger;
        setWrappedMode(null);
        requestAnimationFrame(() => trigger.current?.focus());
    }, [wrappedMode]);

    const renderActivePage = () => {
        switch (activePage) {
            case 'counter':
                return <BeerCounter />;
            case 'leaderboard':
                return <BeerLeaderboard />;
            case 'calendar':
                return <CalendarPage />;
            default:
                return <BeerCounter />;
        }
    };

    return (
        <BeerProvider>
            <div className="h-full flex flex-col overflow-hidden">
                <div className="flex-1 flex flex-col min-h-0 overflow-hidden" inert={wrappedMode !== null}>
                {activePage === 'counter' && <div className="shrink-0 bg-zinc-900 px-4 pt-3 pb-2">
                    <div className="grid grid-cols-2 gap-3">
                        <button
                            ref={groupTrigger}
                            onClick={() => setWrappedMode('group')}
                            className="flex flex-col items-start justify-center gap-1 bg-[#ffce37] text-[#231130] px-3 py-3 rounded-xl font-black tracking-tight shadow-[3px_3px_0_#ec4899] active:translate-y-px text-left"
                            aria-label="Abrir BIWRAPPED grupal 2026"
                        >
                            <span className="text-sm leading-tight">✳ BIWRAPPED grupal</span>
                            <span className="text-xs font-bold">Ver historias</span>
                        </button>
                        <button
                            ref={individualTrigger}
                            disabled={!unlocked}
                            onClick={() => { if (unlocked) setWrappedMode('individual'); }}
                            className="flex flex-col items-start justify-center gap-1 bg-[#a7f3e0] text-[#125447] px-3 py-3 rounded-xl font-black tracking-tight shadow-[3px_3px_0_#38a993] active:translate-y-px text-left disabled:bg-zinc-800 disabled:text-zinc-200 disabled:shadow-none disabled:cursor-not-allowed"
                            aria-label={unlocked ? 'Abrir BIWRAPPED individual 2026' : 'BIWRAPPED individual bloqueado hasta el 31 de diciembre a las 22:00, hora peninsular'}
                        >
                            <span className="text-sm leading-tight">✳ BIWRAPPED individual</span>
                            {unlocked
                                ? <span className="text-xs font-bold">Ver mi año</span>
                                : <span className="text-xs font-bold tabular-nums">🔒 22:00 · {countdown(now)}</span>}
                        </button>
                    </div>
                </div>}
                <div className="flex-1 overflow-hidden">
                    {renderActivePage()}
                </div>

                {/* Navigation Bar */}
                <nav className="bg-zinc-900 border-t border-zinc-700 px-4 pt-[8px] pb-[calc(8px+env(safe-area-inset-bottom))] flex-shrink-0">
                    <div className="flex">

                        <button
                            onClick={() => setActivePage('leaderboard')}
                            className={`flex-1 flex flex-col items-center py-2 px-4 rounded-lg transition-colors ${activePage === 'leaderboard'
                                ? 'text-yellow-300 bg-zinc-800'
                                : 'text-zinc-400 hover:text-yellow-300'
                                }`}
                        >
                            <span className="text-xl">🏆</span>
                            <span className="text-xs mt-1">Leaderboard</span>
                        </button>

                        <button
                            onClick={() => setActivePage('counter')}
                            className={`flex-1 flex flex-col items-center py-2 px-4 rounded-lg transition-colors ${activePage === 'counter'
                                ? 'text-yellow-300 bg-zinc-800'
                                : 'text-zinc-400 hover:text-yellow-300'
                                }`}
                        >
                            <span className="text-xl">🍺</span>
                            <span className="text-xs mt-1">Counter</span>
                        </button>

                        <button
                            onClick={() => setActivePage('calendar')}
                            className={`flex-1 flex flex-col items-center py-2 px-4 rounded-lg transition-colors ${activePage === 'calendar'
                                ? 'text-yellow-300 bg-zinc-800'
                                : 'text-zinc-400 hover:text-yellow-300'
                                }`}
                        >
                            <span className="text-xl">📅</span>
                            <span className="text-xs mt-1">Calendar</span>
                        </button>
                    </div>
                </nav>
                </div>
                {wrappedMode && <BeerWrapped key={wrappedMode} mode={wrappedMode} name={name.split(' ')[0]} onClose={closeWrapped} />}
            </div>
        </BeerProvider>
    );
}

