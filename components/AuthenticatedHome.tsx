'use client';

import { useCallback, useRef, useState } from 'react';
import BeerCounter from './BeerCounter';
import BeerLeaderboard from './BeerLeaderboard';
import CalendarPage from './CalendarPage';
import BeerWrapped from './BeerWrapped';
import { BeerProvider } from '@/lib/context/BeerContext';

type ActivePage = 'counter' | 'leaderboard' | 'calendar';

export default function AuthenticatedHome() {
    const [activePage, setActivePage] = useState<ActivePage>('counter');
    const [showWrapped, setShowWrapped] = useState(false);
    const wrappedTrigger = useRef<HTMLButtonElement>(null);
    const closeWrapped = useCallback(() => {
        setShowWrapped(false);
        requestAnimationFrame(() => wrappedTrigger.current?.focus());
    }, []);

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
                <div className="flex-1 flex flex-col min-h-0 overflow-hidden" inert={showWrapped}>
                {activePage === 'counter' && <div className="shrink-0 bg-zinc-900 px-4 pt-3 pb-2">
                    <button
                        ref={wrappedTrigger}
                        onClick={() => setShowWrapped(true)}
                        className="w-full flex items-center justify-between gap-3 bg-[#ffce37] text-[#231130] px-4 py-3 rounded-xl font-black tracking-tight shadow-[3px_3px_0_#ec4899] active:translate-y-px"
                        aria-label="Abrir Birrapp Wrapped 2026"
                    >
                        <span>✳ BIRRAPP WRAPPED 2026</span>
                        <span>Ver historias →</span>
                    </button>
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
                {showWrapped && <BeerWrapped onClose={closeWrapped} />}
            </div>
        </BeerProvider>
    );
}
