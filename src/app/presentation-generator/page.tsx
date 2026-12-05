
"use client";

import React, { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { 
    ArrowLeft, 
    Presentation, 
    Download, 
    Loader2, 
    FileText, 
    FileSpreadsheet,
    ClipboardList,
    ShieldCheck,
    CalendarDays,
    Activity,
    Users,
    Bug,
    Map
} from 'lucide-react';
import { Label } from '@/components/ui/label';
import { useRouter } from 'next/navigation';
import { useAppContext } from '@/context/app-context';
import { getYear, parseISO, isValid, getMonth } from 'date-fns';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import PptxGenJS from 'pptxgenjs';
import { Separator } from '@/components/ui/separator';
import SetupScreen from '@/components/setup-screen';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableFooter } from '@/components/ui/table';
import { addFontAndSet } from '@/lib/fonts/PTSans-Regular-normal';
import { Loader } from '@/components/loader';
import { cn } from '@/lib/utils';

const currentYear = getYear(new Date());
const years = Array.from({ length: 10 }, (_, i) => currentYear - i);

const monthsList = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
];

export default function PresentationGeneratorPage() {
    const router = useRouter();
    const { settings, isInitialSetup } = useAppContext();
    const { toast } = useToast();
    const [selectedYear, setSelectedYear] = useState<string>(currentYear.toString());
    const [periodMode, setPeriodMode] = useState<'calendar' | 'financial'>('calendar');
    const [isGenerating, setIsGenerating] = useState(false);

    const yearNum = Number(selectedYear);

    const checkPeriod = (dateStr: string | undefined) => {
        if (!dateStr) return false;
        try {
            const date = parseISO(dateStr);
            if (!isValid(date)) return false;
            const y = getYear(date);
            const m = getMonth(date);

            if (periodMode === 'calendar') {
                return y === yearNum;
            } else {
                if (y === yearNum && m >= 3) return true;
                if (y === yearNum + 1 && m <= 2) return true;
                return false;
            }
        } catch { return false; }
    };

    const periodLabel = useMemo(() => {
        return periodMode === 'calendar' ? String(yearNum) : `${yearNum}-${yearNum + 1}`;
    }, [yearNum, periodMode]);

    const handleGeneratePPT = () => {
        setIsGenerating(true);
        toast({ title: "Compiling Hub Record", description: "Calculating master totals..." });

        try {
            const pres = new PptxGenJS();
            
            // 1. Title Slide
            const titleSlide = pres.addSlide();
            titleSlide.background = { color: '1E293B' }; 
            titleSlide.addText("AYUSHMAN AROGYA MANDIR", {
                x: 0.5, y: 1.2, w: '90%', fontSize: 36, bold: true, color: '3B82F6', align: 'center'
            });
            titleSlide.addText((settings.aamCentreName || "CENTRE").toUpperCase(), {
                x: 0.5, y: 2.2, w: '90%', fontSize: 44, bold: true, color: 'FFFFFF', align: 'center'
            });
            titleSlide.addText(`ANNUAL PROGRESS REPORT: ${periodLabel}`, {
                x: 0.5, y: 3.8, w: '90%', fontSize: 24, color: '94A3B8', align: 'center'
            });

            // 2. Population Ledger
            const popSlide = pres.addSlide();
            popSlide.addText("FALIYA WISE POPULATION LEDGER", { x: 0.5, y: 0.4, fontSize: 24, bold: true, color: '1E293B' });
            const faliyas = settings.faliyas || [];
            const popTotals = faliyas.reduce((a,c) => ({
                m: a.m + (c.malePopulation || 0),
                f: a.f + (c.femalePopulation || 0),
                t: a.t + (c.malePopulation || 0) + (c.femalePopulation || 0)
            }), { m: 0, f: 0, t: 0 });

            const popRows = [
                [{ text: 'FALIYA NAME', options: { bold: true, fill: '334155', color: 'FFFFFF' } }, { text: 'MALE', options: { bold: true, fill: '334155', color: 'FFFFFF' } }, { text: 'FEMALE', options: { bold: true, fill: '334155', color: 'FFFFFF' } }, { text: 'TOTAL', options: { bold: true, fill: '334155', color: 'FFFFFF' } }],
                ...faliyas.map(f => [f.name.toUpperCase(), (f.malePopulation || 0).toString(), (f.femalePopulation || 0).toString(), ((f.malePopulation || 0) + (f.femalePopulation || 0)).toString()]),
                [{ text: 'GRAND TOTAL', options: { bold: true, fill: '1E293B', color: 'FFFFFF' } }, { text: popTotals.m.toString(), options: { bold: true, fill: '1E293B', color: 'FFFFFF' } }, { text: popTotals.f.toString(), options: { bold: true, fill: '1E293B', color: 'FFFFFF' } }, { text: popTotals.t.toString(), options: { bold: true, fill: '1E293B', color: 'FFFFFF' } }]
            ];
            popSlide.addTable(popRows, { x: 0.5, y: 1.0, w: 9, fontSize: 10, align: 'center', border: { pt: 0.5, color: 'CBD5E1' } });

            // 3. Infrastructure Assets
            const infraSlide = pres.addSlide();
            infraSlide.addText("INSTITUTIONAL INFRASTRUCTURE LOG", { x: 0.5, y: 0.4, fontSize: 24, bold: true, color: '1E293B' });
            const totalAssets = (settings.schools?.length || 0) + (settings.anganwadis?.length || 0) + (settings.industries?.length || 0) + (settings.chawls?.length || 0) + (settings.shops?.length || 0);
            const infraData = [
                [{ text: 'ASSET TYPE', options: { bold: true, fill: '1E293B', color: 'FFFFFF' } }, { text: 'UNITS INDEXED', options: { bold: true, fill: '1E293B', color: 'FFFFFF' } }],
                ['SCHOOLS', (settings.schools || []).length.toString()],
                ['ANGANWADIS', (settings.anganwadis || []).length.toString()],
                ['INDUSTRIES', (settings.industries || []).length.toString()],
                ['CHAWLS', (settings.chawls || []).length.toString()],
                ['SHOPS', (settings.shops || []).length.toString()],
                [{ text: 'ALL TOTAL ASSETS', options: { bold: true, fill: '3B82F6', color: 'FFFFFF' } }, { text: totalAssets.toString(), options: { bold: true, fill: '3B82F6', color: 'FFFFFF' } }]
            ];
            infraSlide.addTable(infraData, { x: 1.5, y: 1.2, w: 7, fontSize: 14, align: 'center', border: { pt: 1, color: '1E293B' } });

            // 4. Malaria Worker-wise Report
            const malSlide = pres.addSlide();
            malSlide.addText("MALARIA SLIDE SURVEILLANCE (WORKER-WISE)", { x: 0.5, y: 0.4, fontSize: 24, bold: true, color: '0070C0' });
            const mSlides = settings.malariaSlides || [];
            const workerStats = mSlides.reduce((acc: any, curr) => {
                if (!acc[curr.staffName]) acc[curr.staffName] = { name: curr.staffName, role: curr.staffRole, a: 0, p: 0 };
                acc[curr.staffName].a += curr.activeSlides || 0;
                acc[curr.staffName].p += curr.passiveSlides || 0;
                return acc;
            }, {});
            const malRows = [
                [{ text: 'STAFF NAME', options: { bold: true, fill: '0070C0', color: 'FFFFFF' } }, { text: 'ROLE', options: { bold: true, fill: '0070C0', color: 'FFFFFF' } }, { text: 'ACTIVE', options: { bold: true, fill: '0070C0', color: 'FFFFFF' } }, { text: 'PASSIVE', options: { bold: true, fill: '0070C0', color: 'FFFFFF' } }, { text: 'TOTAL', options: { bold: true, fill: '0070C0', color: 'FFFFFF' } }],
                ...Object.values(workerStats).map((s: any) => [s.name, s.role, s.a.toString(), s.p.toString(), (s.a + s.p).toString()])
            ];
            malSlide.addTable(malRows, { x: 0.5, y: 1.0, w: 9, fontSize: 10, align: 'center', border: { pt: 0.5, color: 'CBD5E1' } });

            // 5. TPT & Contact Surveillance
            const tptSlide = pres.addSlide();
            tptSlide.addText("NTEP: TPT & CONTACT SURVEILLANCE", { x: 0.5, y: 0.4, fontSize: 24, bold: true, color: 'C00000' });
            const tbPatients = settings.tbPatients || [];
            const tptStats = tbPatients.reduce((acc, curr) => {
                acc.contacts += (curr.tptFamilyMembers?.length || 0);
                acc.under5 += (curr.childrenUnder5 || 0);
                acc.medicated += (curr.childrenUnder5Medicated || 0);
                return acc;
            }, { contacts: 0, under5: 0, medicated: 0 });
            tptSlide.addTable([
                [{ text: 'SURVEILLANCE ATTRIBUTE', options: { bold: true, fill: 'C00000', color: 'FFFFFF' } }, { text: 'TOTAL COUNT', options: { bold: true, fill: 'C00000', color: 'FFFFFF' } }],
                ['TOTAL CONTACTS IN TPT REGISTER', tptStats.contacts.toString()],
                ['CHILDREN UNDER 5 YEARS (TOTAL)', tptStats.under5.toString()],
                ['CHILDREN UNDER 5 GIVEN TPT', tptStats.medicated.toString()],
            ], { x: 1.5, y: 1.5, w: 7, fontSize: 14, align: 'center', border: { pt: 1, color: 'C00000' } });

            pres.writeFile({ fileName: `MASTER_AUDIT_${periodLabel}.pptx` })
                .then(() => {
                    toast({ title: "Audit Downloaded" });
                    setIsGenerating(false);
                })
                .catch(() => setIsGenerating(false));

        } catch (error) {
            console.error(error);
            toast({ variant: 'destructive', title: 'Compile Error' });
            setIsGenerating(false);
        }
    };

    if (isInitialSetup) return <SetupScreen />;

    return (
        <div className="flex-1 space-y-6 p-4 md:p-8 pt-6 bg-slate-50/30 overflow-x-hidden max-w-full min-h-screen text-left">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-2 text-left">
                <div className="flex items-center gap-4 text-left">
                    <Button variant="default" size="lg" className="h-12 w-12 p-0 shadow-lg" onClick={() => router.back()}>
                        <ArrowLeft className="h-6 w-6" />
                    </Button>
                    <div className="flex flex-col text-left">
                        <h2 className="text-3xl font-black tracking-tighter uppercase text-slate-800 leading-none">Stats PPT</h2>
                        <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.3em] opacity-60 mt-1 leading-none">Comprehensive Institutional Log</p>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mt-6 text-left">
                <div className="lg:col-span-4 space-y-6 text-left">
                    <Card className="border-none shadow-xl rounded-[2rem] overflow-hidden bg-slate-800 text-white p-8 relative text-left">
                        <Presentation className="absolute -right-4 -bottom-4 h-24 w-24 opacity-10" />
                        <div className="space-y-6 relative z-10 text-left">
                            <div className="space-y-4 text-left">
                                <div className="space-y-1 text-left">
                                    <Label className="text-[9px] font-black uppercase text-slate-400 tracking-widest leading-none ml-1 text-left">Period Selection</Label>
                                    <Select value={periodMode} onValueChange={(v: any) => setPeriodMode(v)}>
                                        <SelectTrigger className="h-11 bg-slate-700 border-none text-white font-bold uppercase text-[10px] rounded-xl"><SelectValue /></SelectTrigger>
                                        <SelectContent className="rounded-xl">
                                            <SelectItem value="calendar" className="font-bold text-[10px]">CALENDAR YEAR (JAN-DEC)</SelectItem>
                                            <SelectItem value="financial" className="font-bold text-[10px]">FINANCIAL YEAR (APR-MAR)</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="space-y-1 text-left">
                                    <Label className="text-[9px] font-black uppercase text-slate-400 tracking-widest leading-none ml-1 text-left">Starting Year</Label>
                                    <Select value={selectedYear} onValueChange={setSelectedYear}>
                                        <SelectTrigger className="h-12 bg-slate-700 border-none text-white font-black text-xl rounded-2xl">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent className="rounded-2xl border-none shadow-2xl">
                                            {years.map(y => <SelectItem key={y} value={String(y)} className="font-bold">{y}</SelectItem>)}
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>
                            
                            <Separator className="bg-white/10" />
                            
                            <Button 
                                onClick={handleGeneratePPT} 
                                disabled={isGenerating}
                                className="w-full h-14 font-black uppercase tracking-widest shadow-xl shadow-primary/30 rounded-2xl bg-primary hover:bg-primary/90"
                            >
                                {isGenerating ? <Loader2 className="mr-2 h-5 w-5 animate-spin"/> : <FileDown className="mr-2 h-5 w-5" />}
                                {isGenerating ? 'ANALYZING...' : 'GENERATE STATS PPT'}
                            </Button>
                        </div>
                    </Card>
                </div>

                <div className="lg:col-span-8 text-left">
                    <Card className="border-none shadow-xl rounded-[2.5rem] overflow-hidden bg-white text-left">
                        <CardHeader className="bg-white border-b p-8 text-left">
                            <div className="flex items-center gap-4 text-left">
                                <div className="h-12 w-12 rounded-xl bg-primary/10 flex items-center justify-center text-primary shadow-inner">
                                    <Activity className="h-6 w-6" />
                                </div>
                                <div className="text-left">
                                    <CardTitle className="text-xl font-black uppercase tracking-tight text-left">Audit Totals Preview: {periodLabel}</CardTitle>
                                    <CardDescription className="text-[10px] font-bold uppercase tracking-widest text-left">Official aggregate data points</CardDescription>
                                </div>
                            </div>
                        </CardHeader>
                        <CardContent className="p-0 text-left">
                            <Table className="text-left">
                                <TableHeader className="bg-slate-50 text-left">
                                    <TableRow className="h-12 text-left">
                                        <TableHead className="font-black text-[9px] uppercase border-r pl-8 text-left">REGISTER CATEGORY</TableHead>
                                        <TableHead className="text-center font-black text-[10px] uppercase bg-primary/5 text-primary text-left">ALL TOTAL</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody className="text-left">
                                    {[
                                        { n: 'Total Population Registry', c: settings.faliyas?.reduce((a:any,c:any)=>a+(c.malePopulation||0)+(c.femalePopulation||0),0) || 0 },
                                        { n: 'Diagnosed Clinical Cases', c: (settings.denguePatients?.length||0) + (settings.malariaPatients?.length||0) + (settings.tbPatients?.length||0) + (settings.leprosyPatients?.length||0) },
                                        { n: 'Industrial & Chawl Units', c: (settings.industries?.length||0) + (settings.chawls?.length||0) },
                                        { n: 'Educational Units', c: (settings.schools?.length||0) + (settings.anganwadis?.length||0) }
                                    ].map((stat) => (
                                        <TableRow key={stat.n} className="h-14 hover:bg-slate-50 transition-colors border-slate-50 text-left">
                                            <TableCell className="border-r border-slate-50 pl-8 text-left">
                                                <span className="font-black text-xs uppercase text-slate-800 text-left">{stat.n}</span>
                                            </TableCell>
                                            <TableCell className="text-center bg-primary/5 text-left">
                                                <Badge className="font-black text-[10px] px-4 h-6 uppercase border-none text-left">
                                                    {stat.c.toLocaleString()}
                                                </Badge>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </CardContent>
                        <CardFooter className="bg-slate-50 p-6 flex justify-center border-t text-left">
                            <p className="text-[10px] font-black uppercase text-slate-400 tracking-[0.5em] leading-none italic text-left">Official Record Logic v5.0 Active</p>
                        </CardFooter>
                    </Card>
                </div>
            </div>
        </div>
    );
}
