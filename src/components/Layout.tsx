import React from 'react';
import { Plane } from 'lucide-react';

interface LayoutProps {
    children: React.ReactNode;
}

export const Layout: React.FC<LayoutProps> = ({ children }) => {
    return (
        <div className="relative w-screen h-screen bg-slate-950 overflow-hidden">
            <div className="absolute top-4 left-4 z-50 flex items-center gap-2 text-white/90 bg-black/30 backdrop-blur-md px-4 py-2 rounded-full pointer-events-none select-none">
                <Plane className="w-5 h-5 text-sky-400" />
                <span className="font-semibold tracking-wide">FlightAnimator</span>
            </div>
            {children}
        </div>
    );
};
