
"use client";

import { Loader2, ShieldCheck } from "lucide-react";
import { cn } from "@/lib/utils";

interface LoaderProps {
  className?: string;
}

export function Loader({ className }: LoaderProps) {
    return (
        <div className={cn("flex flex-col items-center justify-center w-full h-full p-12 bg-white rounded-[2.5rem] border-none", className)}>
            <div className="relative h-20 w-20 mb-8">
                <div className="absolute inset-0 border-4 border-slate-100 rounded-full" />
                <div className="absolute inset-0 border-4 border-blue-600 border-t-transparent rounded-full animate-[spin_2s_linear_infinite]" />
                <div className="absolute -inset-2 border border-indigo-500/10 rounded-full animate-ping opacity-20" />
                
                <div className="absolute inset-0 flex items-center justify-center">
                    <ShieldCheck className="h-8 w-8 text-blue-600/20" />
                </div>
            </div>
            
            <div className="flex flex-col items-center space-y-3">
                <div className="flex items-center gap-2 bg-slate-900 text-white px-5 py-2 rounded-2xl shadow-xl">
                    <span className="text-[10px] font-black uppercase tracking-widest text-blue-50">Synchronizing Data...</span>
                </div>
                <p className="text-[8px] font-black text-slate-400 uppercase tracking-[0.3em] pl-1 leading-none">Execution Layer Active</p>
            </div>
        </div>
    );
}
