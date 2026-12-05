
"use client";

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowLeft, FileText, Camera, ChevronRight, ShieldCheck, Activity, SearchCheck, Pill } from 'lucide-react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { MosquitoIcon } from '@/components/icons';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

const reportSections = [
  {
    title: "Notice Issued Index",
    description: "Official text-based compliance notices issued for vector control violations.",
    href: "/nvbdcp-reports/notice-issued",
    icon: FileText,
    color: "bg-slate-800",
    status: "MASTER LOG"
  },
  {
    title: "Notice Photo Evidence",
    description: "Visual documentation terminal for field-issued notices and site inspections.",
    href: "/nvbdcp-reports/notice-issued-photos",
    icon: Camera,
    color: "bg-primary",
    status: "SYNC ACTIVE"
  },
  {
    title: "DEC & Albendazole MDA",
    description: "Mass Drug Administration registry for tracking total doses and clinical photos.",
    href: "/nvbdcp-reports/mda-administration",
    icon: Pill,
    color: "bg-accent",
    status: "DRUG REGISTRY"
  },
  {
    title: "NBS Collection Log",
    description: "Filaria night blood slide collection activities with photographic verification.",
    href: "/nvbdcp-reports/filaria-night-blood-slide-collection-photos",
    icon: MosquitoIcon,
    color: "bg-slate-100",
    status: "CLINICAL"
  },
];

export default function NvbdcpReportPage() {
    const router = useRouter();

    return (
        <div className="flex-1 space-y-6 p-4 md:p-8 pt-6 bg-slate-50/30 overflow-x-hidden max-w-full min-h-screen text-left">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-2 text-left">
                <div className="flex items-center gap-4 text-left">
                    <Button variant="default" size="lg" className="h-12 w-12 p-0 shadow-lg text-left" onClick={() => router.back()}>
                        <ArrowLeft className="h-6 w-6 text-left" />
                    </Button>
                    <div className="flex flex-col text-left">
                        <h2 className="text-3xl font-black tracking-tighter uppercase text-slate-800 leading-none text-left">NVBDCP Command</h2>
                        <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.3em] opacity-60 mt-1 leading-none text-left">Vector Borne Disease Control Terminal</p>
                    </div>
                </div>
                <Badge variant="outline" className="h-11 px-4 border-2 border-primary/20 bg-white flex items-center gap-2 text-left">
                    <ShieldCheck className="h-4 w-4 text-primary text-left" />
                    <span className="font-black text-[10px] uppercase tracking-widest text-slate-600 leading-none text-left">Protocol v5.0 Active</span>
                </Badge>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-8 mt-12 text-left">
                {reportSections.map((section) => (
                    <Link href={section.href} key={section.href} className="group text-left">
                        <Card className="border-none shadow-xl rounded-[2.5rem] overflow-hidden bg-white hover:shadow-2xl hover:-translate-y-1 transition-all h-full text-left">
                            <CardHeader className={cn("p-10 pb-8 flex flex-col items-center text-center relative", section.color)}>
                                <div className="absolute top-4 right-6 text-left">
                                    <Badge className={cn(
                                        "border-none font-black text-[8px] tracking-widest leading-none h-5 px-3",
                                        section.color === 'bg-slate-100' ? "bg-primary/10 text-primary" : "bg-white/10 text-white"
                                    )}>{section.status}</Badge>
                                </div>
                                <div className={cn(
                                    "h-20 w-20 rounded-[2rem] flex items-center justify-center shadow-2xl mb-6",
                                    section.color === 'bg-slate-100' ? "bg-slate-200 text-primary" : "bg-white/10 text-white shadow-none"
                                )}>
                                    <section.icon className="h-10 w-10 text-left" />
                                </div>
                                <CardTitle className={cn(
                                    "text-2xl font-black uppercase tracking-tight text-left leading-none",
                                    section.color === 'bg-slate-100' ? "text-slate-800" : "text-white"
                                )}>
                                    {section.title}
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="p-10 pt-8 flex flex-col items-center text-center space-y-6 text-left">
                                <p className="text-sm font-bold text-slate-500 leading-relaxed min-h-[3rem] text-center">
                                    {section.description}
                                </p>
                                <Button variant="outline" className="w-full h-12 font-black uppercase tracking-widest text-[10px] border-2 group-hover:bg-primary group-hover:text-white transition-all rounded-2xl leading-none">
                                    OPEN SUB-TERMINAL <ChevronRight className="ml-2 h-4 w-4 text-left"/>
                                </Button>
                            </CardContent>
                        </Card>
                    </Link>
                ))}
            </div>

            <div className="text-center py-20 opacity-20 text-left">
                <p className="text-[10px] font-black uppercase tracking-[0.5em] leading-none text-center">NVBDCP Official Surveillance Network Protocol v5.0 Active</p>
            </div>
        </div>
    );
}
