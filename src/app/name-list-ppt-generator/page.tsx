
"use client";

import React, { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { 
    ArrowLeft, 
    Presentation, 
    Download, 
    Loader2, 
    ShieldCheck, 
    Users,
    ClipboardList,
    FileDown,
    Search
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useAppContext } from '@/context/app-context';
import { getYear, parseISO, isValid, format } from 'date-fns';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import PptxGenJS from 'pptxgenjs';
import { Separator } from '@/components/ui/separator';
import SetupScreen from '@/components/setup-screen';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { addFontAndSet } from '@/lib/fonts/PTSans-Regular-normal';
import { cn } from '@/lib/utils';
import { ScrollArea } from '@/components/ui/scroll-area';

const currentYear = getYear(new Date());
const years = Array.from({ length: 10 }, (_, i) => currentYear - i);

export default function NameListPptGeneratorPage() {
    const router = useRouter();
    const { settings, isInitialSetup } = useAppContext();
    const { toast } = useToast();
    const [selectedYear, setSelectedYear] = useState<string>(currentYear.toString());
    const [isGenerating, setIsGenerating] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');

    const yearNum = Number(selectedYear);

    const checkYear = (dateStr: string | undefined) => {
        if (!dateStr) return false;
        try {
            const date = parseISO(dateStr);
            return isValid(date) && getYear(date) === yearNum;
        } catch { return false; }
    };

    const masterRegistry = useMemo(() => {
        return [
            { 
                id: 'staff',
                title: 'Official Personnel Register', 
                items: [...(settings.staff || []), ...(settings.ashaWorkers || [])].map(s => [s.name, s.role, 'ACTIVE', 'OFFICIAL']),
                headers: ['NAME', 'DESIGNATION', 'STATUS', 'SOURCE'],
                color: '1E293B'
            },
            { 
                id: 'population',
                title: 'Regional Demographic Index', 
                items: (settings.faliyas || []).map(f => [f.name, String(f.malePopulation || 0), String(f.femalePopulation || 0), String((f.malePopulation || 0) + (f.femalePopulation || 0))]),
                headers: ['FALIYA NAME', 'MALE', 'FEMALE', 'TOTAL'],
                color: '3B82F6'
            },
            {
                id: 'dengue',
                title: 'Dengue Monitoring Log',
                items: (settings.denguePatients || []).filter(p => checkYear(p.dateOfResult)).map(p => [p.name, String(p.ageAtIdentification || 0), p.gender, p.faliya]),
                headers: ['PATIENT NAME', 'AGE', 'GENDER', 'FALIYA'],
                color: 'EF4444'
            },
            {
                id: 'malaria',
                title: 'Malaria Surveillance Log',
                items: (settings.malariaPatients || []).filter(p => checkYear(p.dateOfResult)).map(p => [p.name, String(p.ageAtIdentification || 0), p.gender, p.faliya]),
                headers: ['PATIENT NAME', 'AGE', 'GENDER', 'FALIYA'],
                color: '0070C0'
            },
            {
                id: 'tb',
                title: 'NTEP: TB Case Register',
                items: (settings.tbPatients || []).filter(p => checkYear(p.dateOfResult || p.dateOfDiagnosis)).map(p => [p.name, p.nikshayId || 'N/A', p.tbType || 'DSTB', p.faliya]),
                headers: ['PATIENT NAME', 'NIKSHAY ID', 'TYPE', 'FALIYA'],
                color: 'C00000'
            }
        ];
    }, [settings, selectedYear]);

    const handleGeneratePPT = () => {
        setIsGenerating(true);
        toast({ title: "Compiling Master Log", description: "Mapping entities to slides..." });

        try {
            const pres = new PptxGenJS();
            
            // 1. Title Slide
            const titleSlide = pres.addSlide();
            titleSlide.background = { color: '0F172A' }; 
            
            titleSlide.addText("AYUSHMAN AROGYA MANDIR", {
                x: 0.5, y: 1.5, w: '90%', fontSize: 32, bold: true, color: '3B82F6', align: 'center'
            });
            titleSlide.addText((settings.aamCentreName || "CENTRE").toUpperCase(), {
                x: 0.5, y: 2.3, w: '90%', fontSize: 48, bold: true, color: 'FFFFFF', align: 'center'
            });
            titleSlide.addText(`ANNUAL NAME REGISTER: ${selectedYear}`, {
                x: 0.5, y: 3.8, w: '90%', fontSize: 22, color: '94A3B8', align: 'center'
            });

            // 2. Process each section
            masterRegistry.forEach(section => {
                const totalCount = section.items.length;
                const headerText = `${section.title.toUpperCase()} (ALL TOTAL: ${totalCount})`;

                if (totalCount === 0) {
                    const slide = pres.addSlide();
                    slide.addText(headerText, { x: 0.5, y: 0.4, w: '90%', fontSize: 24, bold: true, color: section.color });
                    slide.addText(`No records committed for this period.`, { x: 0.5, y: 0.8, fontSize: 12, color: '64748B' });
                    
                    const tableRows = [
                        section.headers.map(h => ({ text: h, options: { bold: true, fill: '1E293B', color: 'FFFFFF' } })),
                        ['NOT FOUND / NIL', '00', '--', 'NO RECORDS COMMITTED']
                    ];

                    slide.addTable(tableRows, {
                        x: 0.5, y: 1.4, w: 9,
                        border: { pt: 0.5, color: 'CBD5E1' },
                        fontSize: 14,
                        align: 'center',
                        color: '94A3B8'
                    });
                    return;
                }

                const chunkSize = 10;
                for (let i = 0; i < totalCount; i += chunkSize) {
                    const chunk = section.items.slice(i, i + chunkSize);
                    const slide = pres.addSlide();
                    
                    slide.addText(headerText, { x: 0.5, y: 0.4, w: '90%', fontSize: 24, bold: true, color: section.color });
                    slide.addText(`Entries ${i + 1} to ${Math.min(i + chunkSize, totalCount)}`, { x: 0.5, y: 0.8, fontSize: 12, color: '64748B' });

                    const tableRows = [
                        section.headers.map(h => ({ text: h, options: { bold: true, fill: '1E293B', color: 'FFFFFF' } })),
                        ...chunk
                    ];

                    slide.addTable(tableRows, {
                        x: 0.5, y: 1.4, w: 9,
                        border: { pt: 0.5, color: 'CBD5E1' },
                        fontSize: 11,
                        align: 'center',
                        valign: 'middle'
                    });
                }
            });

            pres.writeFile({ fileName: `NAME_LOG_${selectedYear}.pptx` })
                .then(() => {
                    toast({ title: "Register Downloaded" });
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
                        <h2 className="text-3xl font-black tracking-tighter uppercase text-slate-800 leading-none">Name List PPT</h2>
                        <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.3em] opacity-60 mt-1 leading-none">Official Patient & Personnel Register</p>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mt-6 text-left">
                <div className="lg:col-span-4 space-y-6 text-left">
                    <Card className="border-none shadow-xl rounded-[2rem] overflow-hidden bg-slate-900 text-white p-8 relative text-left">
                        <Presentation className="absolute -right-4 -bottom-4 h-24 w-24 opacity-10" />
                        <div className="space-y-6 relative z-10 text-left">
                            <div className="space-y-1 text-left">
                                <Label className="text-[9px] font-black uppercase text-slate-400 tracking-widest ml-1 text-left">Select Year</Label>
                                <Select value={selectedYear} onValueChange={setSelectedYear}>
                                    <SelectTrigger className="h-12 bg-slate-800 border-none text-white font-black text-xl rounded-2xl">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent className="rounded-2xl border-none shadow-2xl">
                                        {years.map(y => <SelectItem key={y} value={String(y)} className="font-bold">{y}</SelectItem>)}
                                    </SelectContent>
                                </Select>
                            </div>
                            
                            <Separator className="bg-white/10" />
                            
                            <Button 
                                onClick={handleGeneratePPT} 
                                disabled={isGenerating}
                                className="w-full h-14 font-black uppercase tracking-widest shadow-xl shadow-primary/30 rounded-2xl bg-primary hover:bg-primary/90"
                            >
                                {isGenerating ? <Loader2 className="mr-2 h-5 w-5 animate-spin"/> : <FileDown className="mr-2 h-5 w-5" />}
                                {isGenerating ? 'COMPILING...' : 'GENERATE PPT'}
                            </Button>
                        </div>
                    </Card>

                    <Card className="border-none shadow-lg rounded-3xl bg-white p-6 text-left">
                        <h4 className="font-black text-xs uppercase tracking-widest text-slate-800 mb-4 flex items-center gap-2 text-left">
                            <ClipboardList className="h-4 w-4 text-primary" /> Integrated Data
                        </h4>
                        <ScrollArea className="h-60 pr-2">
                            <div className="space-y-2 text-left">
                                {masterRegistry.map(reg => (
                                    <div key={reg.id} className="flex justify-between items-center p-2 rounded-lg bg-slate-50 border border-slate-100 group">
                                        <span className="text-[9px] font-black text-slate-500 uppercase tracking-tight">{reg.title}</span>
                                        <Badge variant={reg.items.length > 0 ? "default" : "secondary"} className={cn("h-4 text-[7px] font-black border-none", reg.items.length > 0 ? "bg-slate-800" : "opacity-30")}>
                                            {reg.items.length} NAMES
                                        </Badge>
                                    </div>
                                ))}
                            </div>
                        </ScrollArea>
                    </Card>
                </div>

                <div className="lg:col-span-8 text-left">
                    <Card className="border-none shadow-xl rounded-[2.5rem] overflow-hidden bg-white text-left">
                        <CardHeader className="bg-white border-b p-8 text-left">
                            <div className="flex flex-col sm:flex-row justify-between items-center gap-4 text-left">
                                <CardTitle className="text-xl font-black uppercase tracking-tight text-left">Registry Preview</CardTitle>
                                <div className="relative w-full sm:w-64 text-left">
                                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                                    <Input 
                                        placeholder="Search by Name..." 
                                        value={searchTerm}
                                        onChange={e => setSearchTerm(e.target.value)}
                                        className="pl-10 h-10 bg-slate-50 border-none font-bold text-xs rounded-xl shadow-inner text-left"
                                    />
                                </div>
                            </div>
                        </CardHeader>
                        <CardContent className="p-0 text-left">
                            <Table className="text-left">
                                <TableHeader className="bg-slate-50 text-left">
                                    <TableRow className="h-12 text-left">
                                        <TableHead className="font-black text-[9px] uppercase border-r pl-8 text-left">ENTITY NAME</TableHead>
                                        <TableHead className="font-black text-[9px] uppercase border-r text-left">CATEGORY</TableHead>
                                        <TableHead className="text-center font-black text-[10px] uppercase bg-primary/5 text-primary text-left">STATUS</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody className="text-left">
                                    {masterRegistry.flatMap(s => s.items.map(item => ({ name: item[0], type: s.title, status: item[2] })))
                                        .filter(item => !searchTerm || item.name.toLowerCase().includes(searchTerm.toLowerCase()))
                                        .slice(0, 10).map((row, idx) => (
                                        <TableRow key={idx} className="h-14 hover:bg-slate-50 transition-colors border-slate-50 text-left">
                                            <TableCell className="border-r border-slate-50 pl-8 text-left">
                                                <span className="font-black text-xs uppercase text-slate-800 text-left">{row.name}</span>
                                            </TableCell>
                                            <TableCell className="border-r border-slate-50 text-left">
                                                <Badge variant="outline" className="text-[8px] font-black text-left">{row.type}</Badge>
                                            </TableCell>
                                            <TableCell className="text-center bg-primary/5 text-left">
                                                <Badge className="font-black text-[10px] px-4 h-6 uppercase border-none bg-green-600 text-left">
                                                    {row.status}
                                                </Badge>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </CardContent>
                        <CardFooter className="bg-slate-50 p-6 flex justify-center border-t text-left">
                            <p className="text-[10px] font-black uppercase text-slate-400 tracking-[0.5em] leading-none italic text-left">Official Register Active</p>
                        </CardFooter>
                    </Card>
                </div>
            </div>
        </div>
    );
}
