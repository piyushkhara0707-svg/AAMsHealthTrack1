
'use client';

import React, { useMemo, useState } from 'react';
import { useAppContext } from '@/context/app-context';
import { AskGeminiSearch } from '@/components/header';
import { AppLoader } from '@/components/app-loader';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Bug, Users, FileHeart, Activity, Sparkles, NotebookPen, ClipboardList, Briefcase, FileText, ChevronRight, UserCog, CalendarDays, PlusCircle, ShieldPlus, Eye, ShieldPlus as ShieldIcon, CalendarClock, TrendingUp, TrendingDown, Info, CheckCircle2 } from 'lucide-react';
import { MosquitoIcon } from '@/components/icons';
import { isPast, format, parseISO, isWithinInterval, startOfDay, isAfter, getYear, isValid } from 'date-fns';
import { Button } from '@/components/ui/button';
import { useRouter } from 'next/navigation';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from "@/components/ui/carousel";
import Image from 'next/image';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';
import { ChartContainer, type ChartConfig } from '@/components/ui/chart';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';

const StatCard = ({ title, value, href, icon: Icon }: { title: string, value: string | number, href: string, icon: React.ElementType }) => (
    <Link href={href} className="group block w-full">
      <Card className="p-4 flex flex-col items-center justify-center text-center transition-all duration-300 ease-in-out hover:shadow-xl hover:-translate-y-1.5 bg-card rounded-2xl border-border shadow-md h-full">
        <div className="p-3 bg-primary/10 rounded-full mb-3">
            <Icon className="h-5 w-5 text-primary" />
        </div>
        <p className="text-3xl font-black text-foreground tracking-tighter leading-none">{value}</p>
        <CardDescription className="text-[10px] font-bold uppercase tracking-wider line-clamp-2 mt-1 leading-tight">{title}</CardDescription>
      </Card>
    </Link>
  );

export default function HomePage() {
  const { settings, isLoading } = useAppContext();
  const router = useRouter();
  const [viewingProgram, setViewingProgram] = useState<any | null>(null);

  const { stats, currentPrograms, upcomingPrograms, recentNotes, demographics } = useMemo(() => {
    const totalMale = (settings.faliyas || []).reduce((acc, f) => acc + (f.malePopulation || 0), 0);
    const totalFemale = (settings.faliyas || []).reduce((acc, f) => acc + (f.femalePopulation || 0), 0);
    const totalPopulation = totalMale + totalFemale;
    
    const sexRatio = totalMale > 0 ? Math.round((totalFemale / totalMale) * 1000) : 0;

    const screeningCount = (settings.opdSummaries || []).reduce((acc, summary) => {
        if (!summary.diseaseSummaries) return acc;
        const htn = summary.diseaseSummaries["HTN"];
        const dm = summary.diseaseSummaries["DM"];
        const others = summary.diseaseSummaries["Other NCD (OC, BC, CC, CVD, COPD, Stroke, CKD, Etc.)"];
        let count = 0;
        if(htn) count += (htn.newCases?.male || 0) + (htn.newCases?.female || 0);
        if(dm) count += (dm.newCases?.male || 0) + (dm.newCases?.female || 0);
        if(others) count += (others.newCases?.male || 0) + (others.newCases?.female || 0);
        return acc + count;
    }, 0);

    const stats = {
      totalPopulation,
      dengue: (settings.denguePatients || []).length,
      malaria: (settings.malariaPatients || []).length,
      filaria: (settings.filariaPatients || []).length,
      leprosy: (settings.leprosyPatients || []).length,
      tb: (settings.tbPatients || []).length,
      cataract: (settings.cataractPatients || []).length,
      opdSummaries: (settings.opdSummaries || []).length,
      screeningCount,
    };
    
    const today = startOfDay(new Date());
    const allPrograms = (settings.upcomingPrograms || [])
      .filter(p => !p.endDate || !isPast(parseISO(p.endDate)))
      .sort((a,b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime());
      
    const currentPrograms = allPrograms.filter(program => {
        const startDate = parseISO(program.startDate);
        const endDate = program.endDate ? parseISO(program.endDate) : new Date(8640000000000000); 
        return isWithinInterval(today, { start: startDate, end: endDate });
    });

    const upcomingPrograms = allPrograms.filter(program => {
        const startDate = parseISO(program.startDate);
        return isAfter(startDate, today);
    });

    const recentNotes = [...(settings.notes || [])]
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .slice(0, 3);
      
    return { stats, currentPrograms, upcomingPrograms, recentNotes, demographics: { totalMale, totalFemale, sexRatio } };
  }, [settings]);

    const leprosyPrevalenceData = useMemo(() => {
        const totalPopulation = stats.totalPopulation || 1;
        const newLeprosyCases = (settings.leprosyPatients || []).filter(p => p.patientType === 'New' && p.disease === 'Leprosy');
        const casesByYear: { [year: number]: number } = {};
        newLeprosyCases.forEach(patient => {
            if (patient.dateOfResult && isValid(parseISO(patient.dateOfResult))) {
                const year = getYear(parseISO(patient.dateOfResult));
                if (!casesByYear[year]) casesByYear[year] = 0;
                casesByYear[year]++;
            }
        });
        const chartData = Object.entries(casesByYear)
            .map(([year, count]) => ({
                year: year,
                'New Cases': count,
                'Prevalence Rate': parseFloat(((count / totalPopulation) * 10000).toFixed(2)),
            }))
            .sort((a, b) => Number(a.year) - Number(b.year));
        return { chartData, totalPopulation };
    }, [stats.totalPopulation, settings.leprosyPatients]);

    const chartConfig = {
        'Prevalence Rate': { label: 'Prevalence Rate', color: 'hsl(var(--primary))' },
        'New Cases': { label: 'New Cases', color: 'hsl(var(--accent))' }
    } satisfies ChartConfig;
  
  const statCards = [
    { title: "Population", value: stats.totalPopulation.toLocaleString(), href: "/population-details", icon: Users },
    { title: "OPD Summary", value: stats.opdSummaries, href: "/monthly-opd-summary", icon: ClipboardList },
    { title: "NCD Screening", value: stats.screeningCount, href: "/screening-at-aam", icon: Activity },
    { title: "Dengue", value: stats.dengue, href: "/dengue-register", icon: Bug },
    { title: "Malaria", value: stats.malaria, href: "/malaria-register", icon: MosquitoIcon },
    { title: "Filaria", value: stats.filaria, href: "/filaria-register", icon: Users },
    { title: "Leprosy", value: stats.leprosy, href: "/leprosy-register", icon: FileHeart },
    { title: "TB", value: stats.tb, href: "/tb-register", icon: FileHeart },
    { title: "Cataract", value: stats.cataract, href: "/ncd/cataract", icon: Eye},
  ];

  return (
    <div className="flex flex-col min-h-full space-y-8 p-4 md:p-8 pt-6 page-home bg-background">
       <div className="space-y-3 text-center py-4">
          <h1 className="text-5xl md:text-6xl font-black font-headline tracking-tighter text-primary animate-in fade-in slide-in-from-bottom-2 duration-500">
            Welcome
          </h1>
          <div className="space-y-1">
            <p className="text-lg font-bold text-muted-foreground uppercase tracking-widest opacity-60 leading-none">
                Ayushman Arogya Mandir
            </p>
            <p className="text-3xl font-black text-foreground uppercase tracking-tighter leading-none mt-1">
                {settings.aamCentreName || "Health Track Pro"}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap justify-center gap-2 animate-in fade-in slide-in-from-top-4 duration-700 delay-200">
            <div className="bg-card px-3 py-2 rounded-xl shadow-sm border border-border flex items-center gap-2.5">
                <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
                    <Users className="h-4 w-4" />
                </div>
                <div>
                    <p className="text-[8px] font-black text-muted-foreground uppercase tracking-widest leading-none">Total Pop.</p>
                    <p className="text-sm font-black text-foreground leading-tight mt-0.5">{stats.totalPopulation.toLocaleString()}</p>
                </div>
            </div>
            <div className="bg-card px-3 py-2 rounded-xl shadow-sm border border-border flex items-center gap-2.5">
                <div className="h-8 w-8 rounded-lg bg-blue-500/10 flex items-center justify-center text-blue-600">
                    <TrendingUp className="h-4 w-4" />
                </div>
                <div>
                    <p className="text-[8px] font-black text-muted-foreground uppercase tracking-widest leading-none">Male</p>
                    <p className="text-sm font-black text-foreground leading-tight mt-0.5">{demographics.totalMale.toLocaleString()}</p>
                </div>
            </div>
            <div className="bg-card px-3 py-2 rounded-xl shadow-sm border border-border flex items-center gap-2.5">
                <div className="h-8 w-8 rounded-lg bg-rose-500/10 flex items-center justify-center text-rose-600">
                    <TrendingDown className="h-4 w-4" />
                </div>
                <div>
                    <p className="text-[8px] font-black text-muted-foreground uppercase tracking-widest leading-none">Female</p>
                    <p className="text-sm font-black text-foreground leading-tight mt-0.5">{demographics.totalFemale.toLocaleString()}</p>
                </div>
            </div>
            <div className="bg-slate-800 dark:bg-slate-900 px-3 py-2 rounded-xl shadow-lg border-none flex items-center gap-2.5 group hover:scale-105 transition-transform">
                <div className="h-8 w-8 rounded-lg bg-white/10 flex items-center justify-center text-primary">
                    <Activity className="h-4 w-4" />
                </div>
                <div>
                    <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest leading-none">Sex Ratio</p>
                    <p className="text-sm font-black text-primary leading-tight mt-0.5">{demographics.sexRatio} <span className="text-[8px] text-white/40 ml-0.5">/ 1000</span></p>
                </div>
            </div>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
            <Card className="xl:col-span-2 shadow-xl border-none bg-gradient-to-br from-primary/10 to-transparent p-8 rounded-[2.5rem]">
                 <CardTitle className="text-base flex items-center gap-2 font-black uppercase tracking-tight text-primary"><Sparkles className="h-5 w-5"/> ASK GEMINI INTELLIGENCE</CardTitle>
                 <CardDescription className="text-xs font-bold mt-1 text-muted-foreground">Instantly navigate or query your database using AI.</CardDescription>
                 <div className="mt-6">
                    <AskGeminiSearch isHomePage={true} />
                 </div>
            </Card>
             <Card className="shadow-xl rounded-[2.5rem] border-none flex flex-col bg-card">
                <CardHeader className="pb-4">
                    <CardTitle className="text-base flex items-center gap-2 font-black uppercase tracking-tight text-foreground"><NotebookPen className="text-primary h-5 w-5"/> Recent Notes</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 flex-grow overflow-y-auto max-h-[180px] scrollbar-hide">
                    {recentNotes.length > 0 ? recentNotes.map(n => (
                        <Link href="/notes" key={n.id} className="block group">
                            <div className="p-3 border border-border rounded-2xl hover:bg-primary/5 transition-colors">
                                <p className="text-xs font-black text-foreground truncate group-hover:text-primary">{n.title}</p>
                                <p className="text-[10px] text-muted-foreground font-bold line-clamp-1 mt-0.5 leading-none">{n.content}</p>
                            </div>
                        </Link>
                    )) : <p className="text-xs text-muted-foreground italic text-center py-4 font-bold uppercase opacity-30 leading-none">No recent notes.</p>}
                </CardContent>
                <CardFooter className="pt-2">
                    <Button asChild className="w-full font-black uppercase tracking-widest h-11 rounded-2xl shadow-lg shadow-primary/20">
                        <Link href="/notes"><PlusCircle className="mr-2 h-4 w-4" /> Add Note</Link>
                    </Button>
                </CardFooter>
            </Card>
        </div>
        
        <div className="space-y-6">
          <h2 className="text-xs font-black tracking-[0.3em] text-muted-foreground uppercase text-center md:text-left ml-2 leading-none">Statistics Dashboard</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-9 gap-4">
              {statCards.map(card => <StatCard key={card.title} {...card} />)}
          </div>
        </div>
        
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
             <div className="lg:col-span-3">
                 <Link href="/leprosy-register" className="group block h-full">
                    <Card className="hover:shadow-2xl transition-all cursor-pointer shadow-xl border-none overflow-hidden rounded-[2.5rem] h-full bg-card">
                        <CardHeader className="bg-muted/30 border-b border-border p-8">
                            <CardTitle className="text-lg font-black uppercase tracking-tight text-foreground">Leprosy Analysis</CardTitle>
                            <CardDescription className="text-xs font-bold uppercase tracking-widest text-primary mt-1 leading-none">Cloud Synced Real-time Data Visualization</CardDescription>
                        </CardHeader>
                        <CardContent className="p-8">
                           <div className="h-[280px] w-full">
                                <ChartContainer config={chartConfig} className="h-full w-full">
                                    <BarChart data={leprosyPrevalenceData.chartData} margin={{ top: 10, right: 10, bottom: 0, left: -20 }}>
                                        <CartesianGrid vertical={false} strokeDasharray="3 3" opacity={0.1} />
                                        <XAxis dataKey="year" tickLine={false} tickMargin={10} axisLine={false} fontSize={10} fontVariant="900" tick={{fill: 'currentColor'}}/>
                                        <YAxis yAxisId="left" orientation="left" stroke="hsl(var(--primary))" fontSize={10} width={30} tickLine={false} axisLine={false} />
                                        <YAxis yAxisId="right" orientation="right" stroke="hsl(var(--accent))" fontSize={10} width={30} tickLine={false} axisLine={false} />
                                        <Tooltip cursor={{fill: 'hsl(var(--muted)/0.2)'}} />
                                        <Bar dataKey="Prevalence Rate" yAxisId="left" fill="var(--color-Prevalence Rate)" radius={[6, 6, 0, 0]} barSize={24} />
                                        <Bar dataKey="New Cases" yAxisId="right" fill="var(--color-New Cases)" radius={[6, 6, 0, 0]} barSize={24} />
                                    </BarChart>
                                </ChartContainer>
                            </div>
                        </CardContent>
                    </Card>
                </Link>
             </div>
             <div className="lg:col-span-2 space-y-6">
                 <Card className="shadow-xl border-none rounded-[2.5rem] bg-card h-full">
                    <CardHeader className="p-8 pb-4">
                        <CardTitle className="text-lg flex items-center gap-2 font-black uppercase tracking-tight text-foreground"><CalendarClock className="h-6 w-6 text-primary"/> Schedule Log</CardTitle>
                    </CardHeader>
                    <CardContent className="p-8 pt-0 space-y-6">
                        <div className="space-y-3">
                             <h4 className="text-[9px] font-black uppercase text-primary tracking-[0.2em] border-b border-primary/10 pb-1 leading-none">Active Tasks</h4>
                             {currentPrograms.length > 0 ? currentPrograms.slice(0,3).map(program => (
                                <div key={program.id} className="p-4 border border-border rounded-[1.5rem] bg-secondary/20 cursor-pointer hover:bg-primary/5 transition-colors" onClick={() => setViewingProgram(program)}>
                                    <p className="text-xs font-black text-foreground uppercase leading-none">{program.name}</p>
                                    <p className="text-[9px] text-muted-foreground font-black mt-1.5 uppercase tracking-tighter leading-none">
                                    {format(parseISO(program.startDate), 'dd MMM')} {program.endDate ? `- ${format(parseISO(program.endDate), 'dd MMM')}` : ''}
                                    </p>
                                </div>
                            )) : <p className="text-[10px] text-muted-foreground italic py-4 font-bold text-center uppercase opacity-30 leading-none">No Active Tasks</p>}
                        </div>
                         <div className="space-y-3">
                             <h4 className="text-[9px] font-black uppercase text-accent tracking-[0.2em] border-b border-accent/10 pb-1 leading-none">Upcoming Queue</h4>
                             {upcomingPrograms.length > 0 ? upcomingPrograms.slice(0,2).map(program => (
                                <div key={program.id} className="p-4 border border-border rounded-[1.5rem] bg-secondary/20 cursor-pointer hover:bg-primary/5 transition-colors" onClick={() => setViewingProgram(program)}>
                                    <p className="text-xs font-black text-foreground uppercase leading-none">{program.name}</p>
                                    <p className="text-[9px] text-muted-foreground font-black mt-1.5 uppercase tracking-tighter leading-none">
                                    Commencing: {format(parseISO(program.startDate), 'dd MMM, yyyy')}
                                    </p>
                                </div>
                            )) : <p className="text-[10px] text-muted-foreground italic py-4 font-bold text-center uppercase opacity-30 leading-none">Schedule Queue Empty</p>}
                        </div>
                         <Button variant="outline" className="w-full font-black text-[10px] uppercase tracking-widest h-11 rounded-2xl border-2 hover:bg-secondary transition-all leading-none" onClick={() => router.push('/upcoming-events')}>
                            FULL HUB <ChevronRight className="h-3 w-3 ml-1"/>
                        </Button>
                    </CardContent>
                </Card>
             </div>
        </div>

        <Dialog open={!!viewingProgram} onOpenChange={() => setViewingProgram(null)}>
              <DialogContent className="max-w-lg w-[95vw] rounded-[2rem] border-none shadow-2xl p-0 overflow-hidden">
                  <DialogHeader className="bg-slate-800 dark:bg-slate-950 text-white p-8">
                      <DialogTitle className="text-2xl font-black tracking-tighter uppercase leading-none">{viewingProgram?.name}</DialogTitle>
                      <DialogDescription className="text-[10px] font-black text-primary uppercase tracking-[0.2em] pt-2 leading-none">
                          Record Timeline: {viewingProgram?.startDate && format(parseISO(viewingProgram.startDate), 'PPP')}
                      </DialogDescription>
                  </DialogHeader>
                  <div className="p-8 bg-card">
                    {viewingProgram?.media && viewingProgram.media.length > 0 ? (
                        <Carousel className="w-full">
                            <CarouselContent>
                                {viewingProgram.media.map((photo: any) => (
                                    <CarouselItem key={photo.id}>
                                        <div className="aspect-video relative rounded-2xl overflow-hidden shadow-inner border border-border bg-muted">
                                            <Image src={photo.dataUrl} alt="Program Evidence" fill className="object-cover" />
                                        </div>
                                    </CarouselItem>
                                ))}
                            </CarouselContent>
                            <CarouselPrevious className="left-4 bg-white/90 dark:bg-slate-800/90" />
                            <CarouselNext className="right-4 bg-white/90 dark:bg-slate-800/90" />
                        </Carousel>
                    ) : (
                        <div className="text-center text-[10px] text-muted-foreground py-20 bg-muted/30 rounded-2xl font-black uppercase tracking-widest border-2 border-dashed border-border leading-none">
                            No Visual Evidence Logged
                        </div>
                    )}
                  </div>
                  <CardFooter className="bg-muted/50 p-4 border-t flex justify-end">
                      <Button variant="ghost" onClick={() => setViewingProgram(null)} className="font-black text-[10px] uppercase leading-none">Close Hub</Button>
                  </CardFooter>
              </DialogContent>
          </Dialog>
          
          <div className="text-center py-10 opacity-20">
            <p className="text-[10px] font-black uppercase tracking-[0.5em] leading-none text-muted-foreground">Official Hub Active</p>
          </div>
    </div>
  );
}
