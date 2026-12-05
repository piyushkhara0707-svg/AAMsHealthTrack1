
"use client";

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Microscope, Beaker, ChevronRight, ShieldCheck, Activity, SearchCheck } from 'lucide-react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

const reportSections = [
  {
    title: "Malaria Slide Registry",
    description: "Monthly blood slide collection statistics indexed by field staff and volunteers.",
    href: "/blood-slide-reports",
    icon: Microscope,
    color: "bg-slate-800",
    status: "MASTER LOG"
  },
  {
    title: "Filaria Collection Log",
    description: "Night blood slide collection activities with verified geographic documentation.",
    href: "/nvbdcp-reports/filaria-night-blood-slide-collection-photos",
    icon: Beaker,
    color: "bg-primary",
    status: "SYNC ACTIVE"
  },
];

export default function BloodSlideCollectionReportsPage() {
  const router = useRouter();

  return (
    <div className="flex-1 space-y-6 p-4 md:p-8 pt-6 bg-slate-50/30 overflow-x-hidden max-w-full min-h-screen">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-2">
        <div className="flex items-center gap-4">
          <Button variant="default" size="lg" className="h-12 w-12 p-0 shadow-lg" onClick={() => router.back()}>
            <ArrowLeft className="h-6 w-6" />
          </Button>
          <div className="flex flex-col">
            <h2 className="text-3xl font-black tracking-tighter uppercase text-slate-800 leading-none">Surveillance Hub</h2>
            <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.3em] opacity-60 mt-1 leading-none">Blood Slide Collection Command Centre</p>
          </div>
        </div>
        <Badge variant="outline" className="h-11 px-4 border-2 border-primary/20 bg-white flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-primary" />
            <span className="font-black text-[10px] uppercase tracking-widest text-slate-600">Protocol v5.0 Active</span>
        </Badge>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mt-12 max-w-5xl mx-auto">
        {reportSections.map((section) => (
          <Link href={section.href} key={section.href} className="group">
            <Card className="border-none shadow-xl rounded-[2.5rem] overflow-hidden bg-white hover:shadow-2xl hover:-translate-y-1 transition-all h-full">
                <CardHeader className={cn("p-10 pb-8 flex flex-col items-center text-center relative", section.color)}>
                    <div className="absolute top-4 right-6">
                        <Badge className="bg-white/10 text-white border-none font-black text-[8px] tracking-widest leading-none">{section.status}</Badge>
                    </div>
                    <div className={cn(
                        "h-20 w-20 rounded-[2rem] flex items-center justify-center shadow-2xl mb-6 bg-white/10 text-white",
                        section.color === 'bg-slate-100' && "bg-slate-200 text-primary shadow-none"
                    )}>
                        <section.icon className="h-10 w-10" />
                    </div>
                    <CardTitle className={cn(
                        "text-2xl font-black uppercase tracking-tight leading-none text-white",
                        section.color === 'bg-slate-100' && "text-slate-800"
                    )}>
                        {section.title}
                    </CardTitle>
                </CardHeader>
                <CardContent className="p-10 pt-8 flex flex-col items-center text-center space-y-6">
                    <p className="text-sm font-bold text-slate-500 leading-relaxed min-h-[3rem]">
                        {section.description}
                    </p>
                    <Button variant="outline" className="w-full h-12 font-black uppercase tracking-widest text-[10px] border-2 group-hover:bg-primary group-hover:text-white transition-all rounded-2xl leading-none">
                        INITIALIZE TERMINAL <ChevronRight className="ml-2 h-4 w-4"/>
                    </Button>
                </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      <div className="text-center py-20 opacity-20">
          <p className="text-[10px] font-black uppercase tracking-[0.5em] leading-none">Official Blood Surveillance Network v5.0</p>
      </div>
    </div>
  );
}
