
"use client";

import React, { useState, useMemo, useEffect, Suspense } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import type { TbSuspect, Gender } from '@/lib/types';
import { format, getYear, getMonth, parseISO, startOfMonth, endOfMonth, isWithinInterval } from 'date-fns';
import { ArrowLeft, PlusCircle, Trash2, Edit, Save, FileDown, FileText, FileSpreadsheet, Eye, Search, User, Activity, CheckCheck, X, ClipboardList, Info, ChevronDown, Shuffle } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { useAppContext } from '@/context/app-context';
import { Loader } from '@/components/loader';
import { addFontAndSet } from '@/lib/fonts/PTSans-Regular-normal';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import * as XLSX from 'xlsx';
import { cn } from '@/lib/utils';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

const monthsList = Array.from({ length: 12 }, (_, i) => format(new Date(2000, i), 'MMMM'));
const currentYear = getYear(new Date());
const years = Array.from({ length: 10 }, (_, i) => currentYear - i);

const symptomOptions = ["Persistent Cough", "Chest Pain", "Weight Loss", "Night Sweats", "Fever", "Fatigue", "Hemoptysis (Blood in cough)"];

export default function TbSuspectListPage() {
    const router = useRouter();
    const { settings, updateTbSuspects } = useAppContext();
    const { toast } = useToast();

    const [searchTerm, setSearchTerm] = useState('');
    const [selectedMonth, setSelectedMonth] = useState(getMonth(new Date()));
    const [selectedYear, setSelectedYear] = useState(currentYear);
    const [showForm, setShowForm] = useState(false);
    const [editingSuspect, setEditingSuspect] = useState<TbSuspect | null>(null);
    const [viewingSuspect, setViewingSuspect] = useState<TbSuspect | null>(null);

    const suspects = useMemo(() => settings.tbSuspects || [], [settings.tbSuspects]);

    const filteredSuspects = useMemo(() => {
        let list = [...suspects].sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime());
        if (searchTerm) {
            const term = searchTerm.toLowerCase();
            list = list.filter(s => s.name.toLowerCase().includes(term) || s.faliya.toLowerCase().includes(term));
        }
        return list;
    }, [suspects, searchTerm]);

    const activeMonthSuspects = useMemo(() => {
        return filteredSuspects.filter(s => {
            const d = parseISO(s.date);
            return getYear(d) === selectedYear && getMonth(d) === selectedMonth;
        });
    }, [filteredSuspects, selectedMonth, selectedYear]);

    const stats = useMemo(() => {
        return activeMonthSuspects.reduce((acc, curr) => {
            acc.total++;
            if (curr.gender === 'Male') acc.male++;
            else if (curr.gender === 'Female') acc.female++;
            else acc.other++;
            if (curr.result === 'Positive') acc.positives++;
            return acc;
        }, { total: 0, male: 0, female: 0, other: 0, positives: 0 });
    }, [activeMonthSuspects]);

    const handleSave = (data: Partial<TbSuspect>) => {
        if (!data.date || !data.name) return;

        const date = parseISO(data.date);
        const year = getYear(date);
        const month = getMonth(date);

        const financialYear = month >= 3 ? year : year - 1;

        const sameMonthCount = suspects.filter(s => {
            const d = parseISO(s.date);
            return getYear(d) === year && getMonth(d) === month;
        }).length;

        const sameYearCount = suspects.filter(s => getYear(parseISO(s.date)) === year).length;

        const sameFinYearCount = suspects.filter(s => {
            const d = parseISO(s.date);
            const m = getMonth(d);
            const y = getYear(d);
            const fy = m >= 3 ? y : y - 1;
            return fy === financialYear;
        }).length;

        if (editingSuspect) {
            updateTbSuspects(prev => prev.map(s => s.id === editingSuspect.id ? { ...editingSuspect, ...data } as TbSuspect : s));
            toast({ title: "Record Updated" });
        } else {
            const newSuspect: TbSuspect = {
                ...data,
                id: `tbs-${Date.now()}`,
                srNoMonthly: sameMonthCount + 1,
                srNoYearly: sameYearCount + 1,
                srNoFinancial: sameFinYearCount + 1,
                aamCentreId: settings.aamCentreId!,
                createdAt: new Date().toISOString(),
            } as TbSuspect;
            updateTbSuspects(prev => [newSuspect, ...(prev || [])]);
            toast({ title: "Suspect Recorded" });
        }
        setShowForm(false);
        setEditingSuspect(null);
    };

    const handleDelete = (id: string) => {
        updateTbSuspects(prev => prev.filter(s => s.id !== id));
        toast({ title: "Record Removed", variant: 'destructive' });
    };

    const handleExport = (formatType: 'pdf' | 'excel') => {
        if (activeMonthSuspects.length === 0) {
            toast({ variant: 'destructive', title: 'No Data' });
            return;
        }

        const title = `TB Suspect List - ${monthsList[selectedMonth]} ${selectedYear}`;
        const filename = `TB_Suspects_${selectedYear}_${selectedMonth + 1}`;
        const headers = ["Sr. (M)", "Sr. (Y)", "Date", "Name", "Age/Gender", "Faliya", "Specimen", "Result"];
        const rows = activeMonthSuspects.map(s => [
            s.srNoMonthly, s.srNoYearly,
            format(parseISO(s.date), 'dd-MM-yy'),
            s.name, `${s.age}/${s.gender.charAt(0)}`,
            s.faliya, s.specimenName, s.result
        ]);

        if (formatType === 'pdf') {
            const doc = new jsPDF({ orientation: 'landscape' });
            addFontAndSet(doc);
            doc.setFontSize(18).setFont('helvetica', 'bold');
            doc.text(settings.aamCentreName.toUpperCase(), doc.internal.pageSize.getWidth() / 2, 15, { align: 'center' });
            doc.setFontSize(12).setFont('helvetica', 'normal');
            doc.text(title, doc.internal.pageSize.getWidth() / 2, 22, { align: 'center' });

            (doc as any).autoTable({
                head: [headers],
                body: rows,
                startY: 30,
                theme: 'grid',
                headStyles: { fillColor: [30, 41, 59] },
                styles: { fontSize: 8 }
            });
            doc.save(`${filename}.pdf`);
        } else {
            const worksheet = XLSX.utils.json_to_sheet(activeMonthSuspects);
            const workbook = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(workbook, worksheet, "Suspects");
            XLSX.writeFile(workbook, `${filename}.xlsx`);
        }
    };

    return (
        <div className="flex-1 space-y-6 p-4 md:p-8 pt-6 bg-slate-50/30 overflow-x-hidden max-w-full">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                    <Button variant="default" size="lg" className="h-12 w-12 p-0 shadow-lg" onClick={() => router.back()}>
                        <ArrowLeft className="h-6 w-6" />
                    </Button>
                    <div>
                        <h2 className="text-3xl font-black tracking-tighter uppercase text-slate-800">TB Suspect Register</h2>
                        <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.3em] opacity-60">National Tuberculosis Elimination Programme</p>
                    </div>
                </div>
                <div className="flex gap-2">
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button variant="outline" className="font-bold border-2 h-11"><FileDown className="mr-2 h-4 w-4"/>EXPORT</Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => handleExport('pdf')} className="font-bold">Download PDF Report</DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleExport('excel')} className="font-bold">Download Excel Sheet</DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                    <Button onClick={() => { setEditingSuspect(null); setShowForm(true); }} className="font-black uppercase tracking-widest shadow-xl shadow-primary/30 h-11 px-8 rounded-2xl">
                        <PlusCircle className="mr-2 h-4 w-4"/>ADD SUSPECT
                    </Button>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <Card className="border-none shadow-md rounded-2xl bg-white"><CardContent className="p-4 flex flex-col items-center justify-center text-center"><p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Active Month Suspects</p><p className="text-3xl font-black text-slate-800">{stats.total}</p></CardContent></Card>
                <Card className="border-none shadow-md rounded-2xl bg-white"><CardContent className="p-4 flex flex-col items-center justify-center text-center"><p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Male / Female</p><p className="text-3xl font-black text-primary">{stats.male} / {stats.female}</p></CardContent></Card>
                <Card className="border-none shadow-md rounded-2xl bg-white"><CardContent className="p-4 flex flex-col items-center justify-center text-center"><p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Other/Transgender</p><p className="text-3xl font-black text-slate-800">{stats.other}</p></CardContent></Card>
                <Card className="border-none shadow-md rounded-2xl bg-destructive/10 border border-destructive/20"><CardContent className="p-4 flex flex-col items-center justify-center text-center"><p className="text-[9px] font-black text-destructive uppercase tracking-widest">Positive Results</p><p className="text-3xl font-black text-destructive">{stats.positives}</p></CardContent></Card>
            </div>

            <Card className="border-none shadow-xl rounded-[2rem] overflow-hidden bg-white">
                <CardHeader className="bg-slate-800 text-white p-6">
                    <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
                        <CardTitle className="text-sm font-black uppercase tracking-widest flex items-center gap-2"><ClipboardList className="h-4 w-4 text-primary"/> Registry Snapshot</CardTitle>
                        <div className="flex flex-wrap gap-2 w-full md:w-auto">
                            <div className="relative flex-1 md:w-64">
                                <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
                                <Input placeholder="Search name..." className="pl-9 h-9 bg-slate-700 border-none text-white font-bold text-xs rounded-xl" value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />
                            </div>
                            <Select value={String(selectedMonth)} onValueChange={v => setSelectedMonth(Number(v))}>
                                <SelectTrigger className="w-[140px] bg-slate-700 border-none text-white font-bold h-9"><SelectValue /></SelectTrigger>
                                <SelectContent className="rounded-xl">{monthsList.map((m, i) => <SelectItem key={i} value={String(i)}>{m.toUpperCase()}</SelectItem>)}</SelectContent>
                            </Select>
                            <Select value={String(selectedYear)} onValueChange={v => setSelectedYear(Number(v))}>
                                <SelectTrigger className="w-[100px] bg-slate-700 border-none text-white font-bold h-9"><SelectValue /></SelectTrigger>
                                <SelectContent className="rounded-xl">{years.map(y => <SelectItem key={y} value={String(y)}>{y}</SelectItem>)}</SelectContent>
                            </Select>
                        </div>
                    </div>
                </CardHeader>
                <CardContent className="p-0">
                    <div className="overflow-x-auto scrollbar-hide">
                        <Table>
                            <TableHeader className="bg-slate-50">
                                <TableRow className="h-12">
                                    <TableHead className="w-12 text-center font-black text-[9px] uppercase border-r">SR (M/Y)</TableHead>
                                    <TableHead className="w-24 text-center font-black text-[9px] uppercase border-r">DATE</TableHead>
                                    <TableHead className="font-black text-[9px] uppercase border-r min-w-[150px]">PATIENT ENTITY</TableHead>
                                    <TableHead className="font-black text-[9px] uppercase border-r min-w-[120px]">FALIYA (AREA)</TableHead>
                                    <TableHead className="font-black text-[9px] uppercase border-r min-w-[100px]">SPECIMEN</TableHead>
                                    <TableHead className="font-black text-[9px] uppercase border-r min-w-[200px]">SYMPTOMS (DAYS)</TableHead>
                                    <TableHead className="text-center font-black text-[9px] uppercase border-r min-w-[100px]">RESULT</TableHead>
                                    <TableHead className="text-right font-black text-[9px] uppercase min-w-[120px]">ACTIONS</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {activeMonthSuspects.map((suspect) => (
                                    <TableRow key={suspect.id} className="h-14 hover:bg-slate-50 border-slate-100 group">
                                        <TableCell className="text-center border-r">
                                            <div className="flex flex-col gap-0.5">
                                                <span className="font-black text-[10px] text-slate-800">{suspect.srNoMonthly}</span>
                                                <Separator className="w-full" />
                                                <span className="font-bold text-[8px] text-slate-400">{suspect.srNoYearly}</span>
                                            </div>
                                        </TableCell>
                                        <TableCell className="text-center font-mono text-[10px] font-black text-slate-500 border-r">{format(parseISO(suspect.date), 'dd/MM/yy')}</TableCell>
                                        <TableCell className="border-r">
                                            <div className="flex flex-col">
                                                <span className="font-black text-xs uppercase text-slate-800">{suspect.name}</span>
                                                <span className="text-[9px] font-bold text-slate-400 uppercase tracking-tighter">{suspect.age} Yrs | {suspect.gender}</span>
                                            </div>
                                        </TableCell>
                                        <TableCell className="font-bold text-[10px] uppercase text-slate-600 border-r">{suspect.faliya}</TableCell>
                                        <TableCell className="font-black text-[10px] uppercase text-primary border-r">{suspect.specimenName}</TableCell>
                                        <TableCell className="border-r">
                                            <div className="flex flex-col gap-1">
                                                <p className="text-[9px] font-bold text-slate-600 line-clamp-1">{(suspect.symptoms || []).join(', ')}</p>
                                                {suspect.coughDays && <Badge variant="secondary" className="w-fit text-[8px] h-4 font-black">COUGH: {suspect.coughDays} DAYS</Badge>}
                                            </div>
                                        </TableCell>
                                        <TableCell className="text-center border-r">
                                            <Badge className={cn(
                                                "font-black text-[10px] uppercase px-3 border-none",
                                                suspect.result === 'Positive' ? "bg-red-600 text-white shadow-lg shadow-red-200" : 
                                                (suspect.result === 'Negative' ? "bg-green-600 text-white shadow-lg shadow-green-100" : 
                                                "bg-amber-500 text-white shadow-lg shadow-amber-100")
                                            )}>
                                                {suspect.result}
                                            </Badge>
                                        </TableCell>
                                        <TableCell className="text-right">
                                            <div className="flex justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                                <Button variant="ghost" size="icon" className="h-8 w-8 text-primary" onClick={() => setViewingSuspect(suspect)}><Eye className="h-4 w-4"/></Button>
                                                <Button variant="ghost" size="icon" className="h-8 w-8 text-blue-600" onClick={() => { setEditingSuspect(suspect); setShowForm(true); }}><Edit className="h-4 w-4"/></Button>
                                                <AlertDialog>
                                                    <AlertDialogTrigger asChild>
                                                        <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive"><Trash2 className="h-4 w-4"/></Button>
                                                    </AlertDialogTrigger>
                                                    <AlertDialogContent className="rounded-2xl border-none shadow-2xl">
                                                        <AlertDialogHeader>
                                                            <AlertDialogTitle className="font-black uppercase text-destructive tracking-tighter text-xl">Remove Record?</AlertDialogTitle>
                                                            <AlertDialogDescription className="font-bold text-slate-600 pt-2">Delete entry for <span className="text-slate-900">{suspect.name}</span> permanently?</AlertDialogDescription>
                                                        </AlertDialogHeader>
                                                        <AlertDialogFooter>
                                                            <AlertDialogCancel className="font-bold rounded-xl">Cancel</AlertDialogCancel>
                                                            <AlertDialogAction onClick={() => handleDelete(suspect.id)} className="bg-destructive font-black rounded-xl">DELETE</AlertDialogAction>
                                                        </AlertDialogFooter>
                                                    </AlertDialogContent>
                                                </AlertDialog>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ))}
                                {activeMonthSuspects.length === 0 && (
                                    <TableRow><TableCell colSpan={8} className="text-center py-24 italic opacity-20 uppercase font-black tracking-[0.2em]">No suspect records for this period</TableCell></TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </div>
                </CardContent>
                <CardFooter className="bg-slate-50 border-t p-4 flex justify-center">
                    <p className="text-[9px] font-black uppercase text-slate-400 tracking-[0.5em]">Official Suspect Monitoring Terminal | Cloud Protocol Active</p>
                </CardFooter>
            </Card>

            <Dialog open={showForm} onOpenChange={setShowForm}>
                <DialogContent className="max-w-3xl w-[95vw] rounded-[2rem] border-none shadow-2xl overflow-hidden p-0">
                    <DialogHeader className="bg-slate-800 text-white p-8">
                        <DialogTitle className="text-2xl font-black uppercase tracking-tighter flex items-center gap-3">
                            <Activity className="text-primary h-6 w-6"/>
                            {editingSuspect ? 'Update Suspect Record' : 'New TB Suspect Entry'}
                        </DialogTitle>
                        <DialogDescription className="text-slate-400 font-bold uppercase text-[10px] tracking-widest mt-1">specimen collection & symptom logging protocol</DialogDescription>
                    </DialogHeader>
                    <ScrollArea className="h-full max-h-[70vh]">
                        <SuspectRegisterForm 
                            faliyas={settings.faliyas} 
                            initialData={editingSuspect} 
                            onSave={handleSave} 
                            onCancel={() => setShowForm(false)} 
                        />
                        <ScrollBar orientation="horizontal" />
                    </ScrollArea>
                </DialogContent>
            </Dialog>

            <Dialog open={!!viewingSuspect} onOpenChange={() => setViewingSuspect(null)}>
                <DialogContent className="max-w-lg rounded-3xl border-none shadow-2xl p-0 overflow-hidden">
                    <DialogHeader className="bg-slate-800 text-white p-6">
                        <div className="flex justify-between items-center">
                            <DialogTitle className="text-xl font-black uppercase tracking-tighter">Suspect Audit</DialogTitle>
                            <Badge className="bg-primary text-white border-none font-black text-[9px]">{viewingSuspect?.id.slice(-6)}</Badge>
                        </div>
                    </DialogHeader>
                    {viewingSuspect && (
                        <div className="p-6 space-y-6">
                            <div className="flex items-center gap-4">
                                <div className="h-16 w-16 rounded-2xl bg-primary/10 flex items-center justify-center text-primary border-2 border-primary/10">
                                    <User className="h-8 w-8" />
                                </div>
                                <div>
                                    <h3 className="text-2xl font-black text-slate-800 uppercase tracking-tighter leading-none">{viewingSuspect.name}</h3>
                                    <p className="text-xs font-bold text-muted-foreground mt-1 uppercase tracking-widest">{viewingSuspect.gender} | {viewingSuspect.age} Years Old</p>
                                </div>
                            </div>
                            <Separator />
                            <div className="grid grid-cols-2 gap-6">
                                <div className="space-y-1">
                                    <p className="text-[9px] font-black text-slate-400 uppercase tracking-[0.2em]">Sample Date</p>
                                    <p className="font-black text-slate-800 uppercase">{format(parseISO(viewingSuspect.date), 'dd MMMM yyyy')}</p>
                                </div>
                                <div className="space-y-1">
                                    <p className="text-[9px] font-black text-slate-400 uppercase tracking-[0.2em]">Specimen Name</p>
                                    <p className="font-black text-primary uppercase">{viewingSuspect.specimenName}</p>
                                </div>
                            </div>
                            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                                <p className="text-[9px] font-black text-slate-400 uppercase tracking-[0.2em] mb-2">Location & Area</p>
                                <p className="text-xs font-bold text-slate-700 leading-relaxed uppercase">{viewingSuspect.address}</p>
                                <Badge variant="outline" className="mt-2 text-[8px] font-black border-slate-200">{viewingSuspect.faliya}</Badge>
                            </div>
                            <div className="space-y-2">
                                <p className="text-[9px] font-black text-slate-400 uppercase tracking-[0.2em]">Clinical Symptoms</p>
                                <div className="flex flex-wrap gap-1.5">
                                    {viewingSuspect.symptoms.map(s => <Badge key={s} className="bg-slate-800 text-white font-black text-[8px] uppercase">{s}</Badge>)}
                                    {viewingSuspect.coughDays && <Badge className="bg-primary text-white font-black text-[8px] uppercase">{viewingSuspect.coughDays} DAYS COUGH</Badge>}
                                </div>
                            </div>
                            <div className="flex justify-between items-center pt-4 border-t">
                                <div className="text-center bg-slate-50 px-4 py-2 rounded-xl border border-slate-100">
                                    <p className="text-[8px] font-black text-slate-400 uppercase">Monthly SR</p>
                                    <p className="text-lg font-black text-slate-800">{viewingSuspect.srNoMonthly}</p>
                                </div>
                                <div className="text-center bg-slate-50 px-4 py-2 rounded-xl border border-slate-100">
                                    <p className="text-[8px] font-black text-slate-400 uppercase">Yearly SR</p>
                                    <p className="text-lg font-black text-slate-800">{viewingSuspect.srNoYearly}</p>
                                </div>
                                <div className="text-center bg-primary/5 px-6 py-2 rounded-xl border-2 border-primary/10">
                                    <p className="text-[8px] font-black text-primary uppercase">Lab Result</p>
                                    <p className={cn(
                                        "text-xl font-black uppercase leading-tight",
                                        viewingSuspect.result === 'Positive' ? "text-red-600" : (viewingSuspect.result === 'Negative' ? "text-green-600" : "text-amber-500")
                                    )}>
                                        {viewingSuspect.result}
                                    </p>
                                </div>
                            </div>
                        </div>
                    )}
                    <DialogFooter className="bg-slate-50 p-4 border-t">
                        <Button className="w-full font-black uppercase h-11 rounded-xl" onClick={() => setViewingSuspect(null)}>CLOSE AUDIT</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}

const SuspectRegisterForm = ({ faliyas, initialData, onSave, onCancel }: { faliyas: any[], initialData?: TbSuspect | null, onSave: (d: any) => void, onCancel: () => void }) => {
    const [formData, setFormData] = useState<any>(initialData || {
        date: format(new Date(), 'yyyy-MM-dd'),
        name: '',
        age: '',
        gender: 'Male',
        faliya: faliyas[0]?.name || '',
        address: '',
        specimenName: 'Sputum',
        symptoms: [],
        coughDays: 0,
        result: 'Pending',
        remarks: ''
    });

    const handleSymptomToggle = (symptom: string) => {
        const current = formData.symptoms || [];
        if (current.includes(symptom)) {
            setFormData({ ...formData, symptoms: current.filter((s: string) => s !== symptom) });
        } else {
            setFormData({ ...formData, symptoms: [...current, symptom] });
        }
    };

    return (
        <div className="p-8 space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-1.5">
                    <Label className="text-[10px] font-black uppercase text-slate-500">Date of Suspect Found / Collection *</Label>
                    <Input type="date" value={formData.date ? format(parseISO(formData.date), 'yyyy-MM-dd') : ''} onChange={e => setFormData({ ...formData, date: e.target.value })} className="h-11 font-bold" />
                </div>
                <div className="space-y-1.5">
                    <Label className="text-[10px] font-black uppercase text-slate-500">Suspect Full Name *</Label>
                    <Input value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} placeholder="Enter name..." className="h-11 font-bold uppercase" />
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="space-y-1.5">
                    <Label className="text-[10px] font-black uppercase text-slate-500">Age</Label>
                    <Input type="number" value={formData.age} onChange={e => setFormData({ ...formData, age: Number(e.target.value) })} className="h-11 font-bold" />
                </div>
                <div className="space-y-1.5">
                    <Label className="text-[10px] font-black uppercase text-slate-500">Gender</Label>
                    <Select value={formData.gender} onValueChange={v => setFormData({ ...formData, gender: v })}>
                        <SelectTrigger className="h-11 font-bold border-slate-200"><SelectValue /></SelectTrigger>
                        <SelectContent className="rounded-xl">
                            <SelectItem value="Male">MALE</SelectItem>
                            <SelectItem value="Female">FEMALE</SelectItem>
                            <SelectItem value="Other">OTHER / TRANSGENDER</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
                <div className="space-y-1.5">
                    <Label className="text-[10px] font-black uppercase text-slate-500">Specimen Name</Label>
                    <Select value={formData.specimenName} onValueChange={v => setFormData({ ...formData, specimenName: v })}>
                        <SelectTrigger className="h-11 font-bold border-slate-200"><SelectValue /></SelectTrigger>
                        <SelectContent className="rounded-xl">
                            <SelectItem value="Sputum">SPUTUM</SelectItem>
                            <SelectItem value="Pus">PUS</SelectItem>
                            <SelectItem value="Urine">URINE</SelectItem>
                            <SelectItem value="CSF">CSF</SelectItem>
                            <SelectItem value="Other">OTHER</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-1.5">
                    <Label className="text-[10px] font-black uppercase text-slate-500">Faliya (Area)</Label>
                    <Select value={formData.faliya} onValueChange={v => setFormData({ ...formData, faliya: v })}>
                        <SelectTrigger className="h-11 font-bold border-slate-200"><SelectValue /></SelectTrigger>
                        <SelectContent className="rounded-xl">
                            {faliyas.map(f => <SelectItem key={f.id} value={f.name}>{f.name.toUpperCase()}</SelectItem>)}
                        </SelectContent>
                    </Select>
                </div>
                <div className="space-y-1.5">
                    <Label className="text-[10px] font-black uppercase text-slate-500">Specific Address / Landmark</Label>
                    <Input value={formData.address} onChange={e => setFormData({ ...formData, address: e.target.value })} placeholder="House/Room No..." className="h-11 font-bold" />
                </div>
            </div>

            <div className="space-y-4">
                <Label className="text-[10px] font-black uppercase text-slate-500 tracking-[0.2em]">Symptoms Logging</Label>
                <div className="p-4 bg-slate-50 rounded-2xl border-2 border-slate-100 grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {symptomOptions.map(opt => {
                        const isSelected = (formData.symptoms || []).includes(opt);
                        return (
                            <Button
                                key={opt}
                                type="button"
                                variant={isSelected ? "default" : "outline"}
                                className={cn(
                                    "h-9 text-[9px] font-black uppercase rounded-xl transition-all",
                                    isSelected ? "shadow-md scale-105" : "bg-white opacity-60"
                                )}
                                onClick={() => handleSymptomToggle(opt)}
                            >
                                {opt}
                            </Button>
                        );
                    })}
                </div>
                <div className="flex items-center gap-4 pt-2">
                    <div className="space-y-1.5 flex-1">
                        <Label className="text-[10px] font-black uppercase text-slate-500">How many days of cough?</Label>
                        <Input type="number" value={formData.coughDays} onChange={e => setFormData({ ...formData, coughDays: Number(e.target.value) })} className="h-11 font-black text-lg text-primary bg-primary/5 border-primary/20" />
                    </div>
                    <div className="space-y-1.5 flex-1">
                        <Label className="text-[10px] font-black uppercase text-slate-500">Diagnostic Result</Label>
                        <Select value={formData.result} onValueChange={v => setFormData({ ...formData, result: v })}>
                            <SelectTrigger className={cn(
                                "h-11 font-black border-2 transition-all",
                                formData.result === 'Positive' ? "bg-red-600 text-white border-red-700" : 
                                (formData.result === 'Negative' ? "bg-green-600 text-white border-green-700" : 
                                "bg-amber-500 text-white border-amber-600")
                            )}>
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent className="rounded-xl">
                                <SelectItem value="Pending" className="font-bold">PENDING (STAY ON AMBER)</SelectItem>
                                <SelectItem value="Negative" className="font-bold text-green-600">NEGATIVE (SET TO GREEN)</SelectItem>
                                <SelectItem value="Positive" className="font-bold text-red-600">POSITIVE (SET TO RED)</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                </div>
            </div>

            <DialogFooter className="pt-6 border-t bg-slate-50 -mx-8 px-8 -mb-8 pb-8">
                <Button variant="ghost" onClick={onCancel} className="font-black text-xs uppercase">Discard</Button>
                <Button onClick={() => onSave(formData)} className="font-black uppercase tracking-widest shadow-xl shadow-primary/30 h-12 px-12 rounded-2xl">COMMIT RECORD</Button>
            </DialogFooter>
        </div>
    );
};
