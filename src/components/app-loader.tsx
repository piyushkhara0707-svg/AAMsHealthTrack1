
'use client';

import { ShieldPlus } from 'lucide-react';
import { useEffect, useState } from 'react';

/**
 * @fileOverview High-Performance App Loader v22.0 (Verified Protocol)
 * Features alternating "Black & Blue" Zig-zag pattern.
 * Thickness: h-3 (12px), Width: max-w-4xl.
 */

export function AppLoader() {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const duration = 3500; // 3.5 Seconds total loading time
    const intervalTime = 20; 
    const increment = 100 / (duration / intervalTime);

    const timer = setInterval(() => {
      setProgress((prev) => {
        const next = prev + increment;
        return next >= 100 ? 100 : next;
      });
    }, intervalTime);

    return () => clearInterval(timer);
  }, []);

  return (
    <div className="flex h-screen w-full flex-col items-center justify-center bg-white text-slate-900 overflow-hidden relative">
      <div className="absolute inset-0 opacity-[0.03] pointer-events-none" 
           style={{ backgroundImage: 'radial-gradient(circle, #000 1px, transparent 1px)', backgroundSize: '30px 30px' }} />
      
      <div className="relative z-10 flex flex-col items-center w-full px-10">
        <div className="relative flex h-32 w-32 items-center justify-center mb-10">
          <div className="absolute h-full w-full animate-[spin_3s_linear_infinite] rounded-full border-4 border-dashed border-slate-200"></div>
          <div className="absolute h-[85%] w-[85%] animate-[spin_2s_linear_infinite_reverse] rounded-full border-t-2 border-l-2 border-primary"></div>
          
          <div className="h-16 w-16 bg-white rounded-2xl flex items-center justify-center shadow-xl border border-slate-100">
            <ShieldPlus className="h-10 w-10 text-primary animate-pulse" />
          </div>
        </div>

        <div className="w-full max-w-4xl space-y-5">
          <div className="flex justify-between items-end px-1">
            <div className="flex flex-col text-left">
              <h1 className="text-xl font-black tracking-tighter uppercase leading-none text-slate-900">Health Track Pro</h1>
              <p className="text-[8px] font-black text-primary uppercase tracking-[0.4em] leading-none mt-1 text-left">Registry Terminal v5.8</p>
            </div>
            <div className="flex items-center gap-2">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest animate-pulse">Syncing Hub...</span>
                <span className="text-sm font-mono font-black text-slate-900">{Math.round(progress)}%</span>
            </div>
          </div>

          <div className="relative h-3 w-full bg-slate-100 rounded-full overflow-hidden shadow-inner border-none">
            <div 
              className="absolute top-0 left-0 h-full transition-all duration-100 ease-linear rounded-full"
              style={{ 
                width: `${progress}%`,
                backgroundColor: 'transparent', 
                backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='40' height='12' viewBox='0 0 40 12'%3E%3Cpath d='M0 12 L10 0 L20 12' fill='none' stroke='%233b82f6' stroke-width='5' stroke-linecap='round' stroke-linejoin='round'/%3E%3Cpath d='M20 12 L30 0 L40 12' fill='none' stroke='black' stroke-width='5' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E")`,
                backgroundSize: '40px 100%',
                backgroundRepeat: 'repeat-x',
                animation: 'snake-slither 0.6s linear infinite',
                boxShadow: '0 0 15px rgba(59, 130, 246, 0.2)'
              }}
            />
          </div>

          <div className="bg-slate-900 rounded-xl p-3 shadow-2xl border border-slate-800 h-10 flex items-center justify-center">
            <p className="text-[9px] font-mono text-blue-400 font-black uppercase tracking-tighter animate-pulse text-center">
              ESTABLISHING SECURE CONNECTION TO MASTER REGISTRY...
            </p>
          </div>
        </div>
      </div>

      <div className="absolute bottom-6 text-center flex flex-col items-center gap-2 w-full px-4">
        <p className="text-[9px] font-black text-slate-300 uppercase tracking-[0.8em] leading-none mb-1 text-center">Secure Operational Environment</p>
        <p className="text-[11px] font-black tracking-tight text-slate-800 text-center">
            Designed By - <span className="text-primary italic border-b-2 border-primary/30 pb-0.5 px-1 bg-primary/5 rounded-t-md">Piyush Khara</span>
        </p>
      </div>
    </div>
  );
}
