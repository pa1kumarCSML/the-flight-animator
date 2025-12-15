import React, { useState } from 'react';
import { Search, MapPin, Calendar } from 'lucide-react';
import { AIRPORTS, MOCK_FLIGHTS } from '../data/airports';
import type { Airport } from '../types';

interface FlightInputProps {
    onRouteSelect: (origin: Airport, dest: Airport) => void;
    onSpeedChange: (speed: number) => void;
    currentSpeed: number;
}

export const FlightInput: React.FC<FlightInputProps> = ({ onRouteSelect, onSpeedChange, currentSpeed }) => {
    const [mode, setMode] = useState<'flightNum' | 'route'>('flightNum');
    const [flightNumInput, setFlightNumInput] = useState('');
    const [originCode, setOriginCode] = useState('');
    const [destCode, setDestCode] = useState('');

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        if (mode === 'flightNum') {
            const flight = MOCK_FLIGHTS.find(f => f.flightNumber === flightNumInput.toUpperCase());
            if (flight) {
                const origin = AIRPORTS.find(a => a.code === flight.origin);
                const dest = AIRPORTS.find(a => a.code === flight.dest);
                if (origin && dest) onRouteSelect(origin, dest);
            } else {
                alert('Flight not found in mock database (Try BA112, JL005)');
            }
        } else {
            const origin = AIRPORTS.find(a => a.code === originCode);
            const dest = AIRPORTS.find(a => a.code === destCode);
            if (origin && dest) {
                onRouteSelect(origin, dest);
            } else {
                alert('Please select valid airports');
            }
        }
    };

    return (
        <div className="absolute top-20 left-4 z-40 w-80 bg-white/10 backdrop-blur-xl border border-white/20 p-6 rounded-2xl shadow-xl text-white">
            <div className="flex gap-4 mb-6 border-b border-white/10 pb-4">
                <button
                    onClick={() => setMode('flightNum')}
                    className={`flex-1 text-sm font-medium pb-1 transition-colors ${mode === 'flightNum' ? 'text-sky-400' : 'text-white/60 hover:text-white'}`}
                >
                    Flight No.
                </button>
                <button
                    onClick={() => setMode('route')}
                    className={`flex-1 text-sm font-medium pb-1 transition-colors ${mode === 'route' ? 'text-sky-400' : 'text-white/60 hover:text-white'}`}
                >
                    Route
                </button>
            </div>

            <form onSubmit={handleSearch} className="space-y-4">
                {mode === 'flightNum' ? (
                    <div className="space-y-2">
                        <label className="text-xs text-white/50 uppercase tracking-wider font-semibold">Flight Number</label>
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/50" />
                            <input
                                type="text"
                                placeholder="e.g. BA112"
                                value={flightNumInput}
                                onChange={(e) => setFlightNumInput(e.target.value)}
                                className="w-full bg-black/40 border border-white/10 rounded-lg py-2 pl-9 pr-4 text-sm focus:outline-none focus:border-sky-500/50 transition-colors placeholder:text-white/20"
                            />
                        </div>
                        <div className="relative mt-2">
                            <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/50" />
                            <input
                                type="date"
                                className="w-full bg-black/40 border border-white/10 rounded-lg py-2 pl-9 pr-4 text-sm focus:outline-none focus:border-sky-500/50 transition-colors text-white/80"
                            />
                        </div>
                    </div>
                ) : (
                    <div className="space-y-4">
                        <div className="space-y-2">
                            <label className="text-xs text-white/50 uppercase tracking-wider font-semibold">Origin</label>
                            <div className="relative">
                                <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-sky-400" />
                                <select
                                    value={originCode}
                                    onChange={(e) => setOriginCode(e.target.value)}
                                    className="w-full bg-black/40 border border-white/10 rounded-lg py-2 pl-9 pr-4 text-sm focus:outline-none focus:border-sky-500/50 transition-colors appearance-none cursor-pointer"
                                >
                                    <option value="">Select Airport</option>
                                    {AIRPORTS.map(a => <option key={a.code} value={a.code}>{a.code} - {a.city}</option>)}
                                </select>
                            </div>
                        </div>
                        <div className="space-y-2">
                            <label className="text-xs text-white/50 uppercase tracking-wider font-semibold">Destination</label>
                            <div className="relative">
                                <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-emerald-400" />
                                <select
                                    value={destCode}
                                    onChange={(e) => setDestCode(e.target.value)}
                                    className="w-full bg-black/40 border border-white/10 rounded-lg py-2 pl-9 pr-4 text-sm focus:outline-none focus:border-sky-500/50 transition-colors appearance-none cursor-pointer"
                                >
                                    <option value="">Select Airport</option>
                                    {AIRPORTS.map(a => <option key={a.code} value={a.code}>{a.code} - {a.city}</option>)}
                                </select>
                            </div>
                        </div>
                    </div>
                )}

                <div className="space-y-2 pt-2 border-t border-white/10">
                    <label className="text-xs text-white/50 uppercase tracking-wider font-semibold">Animation Speed</label>
                    <div className="flex gap-2">
                        {[1, 1.25, 1.5, 2].map(s => (
                            <button
                                key={s}
                                type="button"
                                onClick={() => onSpeedChange(s)}
                                className={`flex-1 text-xs py-1.5 rounded-md border transition-colors ${currentSpeed === s ? 'bg-sky-500/20 border-sky-500 text-sky-400' : 'bg-black/20 border-white/10 text-white/60 hover:border-white/30'}`}
                            >
                                {s}x
                            </button>
                        ))}
                    </div>
                </div>

                <button
                    type="submit"
                    className="w-full bg-sky-500 hover:bg-sky-400 text-white font-medium py-2 rounded-lg transition-colors mt-2 shadow-[0_0_20px_-5px_rgba(14,165,233,0.5)]"
                >
                    Visualize Flight
                </button>
            </form>
        </div>
    );
};
