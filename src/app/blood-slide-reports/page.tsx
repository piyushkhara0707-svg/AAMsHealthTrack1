
"use client";

import React, { useState, useMemo, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowLeft, PlusCircle, Edit, Award, Calendar, FileDown, FileText, FileSpreadsheet, MoreHorizontal, Eye, Trash2, ShieldCheck, ClipboardList, Activity, TrendingUp, Microscope, ListChecks, X, ChevronDown, CheckCircle2, UserCheck, CalendarSearch } from 'lucide-react';
import { useRouter } from 'next/navigation';
import type { MalariaSlideReport, StaffMember, AshaWorker } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { format, getYear, getMonth, parseISO, isValid } from 'date-fns';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle as DialogTitleModal, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { useAppContext } from '@/context/app-context';
import SetupScreen from '@/components/setup-screen';
import { Skeleton } from '@/components/ui/skeleton';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import { addFontAndSet } from '@/lib/fonts/PTSans-Regular-normal';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Checkbox } from '@/components/ui/checkbox';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter as AlertDialogFooterComponent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Loader } from '@/components/loader';
import { cn } from '@/lib/utils';

const months = Array.from({ length: 12 }, (_, i) => format(new Date(2000, i, 1), 'MMMM'));
const currentYear = getYear(new Date());
const years = Array.from({ length: 10 }, (_, i) => currentYear - i);

export default function BloodSlideReportPage() {
    const router = useRouter();
    const { settings, isInitialSetup, updateMalariaSlides } = useAppContext();
    const { toast } = useToast();
    const [hasMounted, setHasMounted] = useState(false);
    
    const malariaSlides = useMemo(() => settings.malariaSlides || [], [settings.malariaSlides]);
    const staffList = useMemo(() => settings.staff || [], [settings.staff]);
    const ashaWorkers = useMemo(() => settings.ashaWorkers || [], [settings.ashaWorkers]);
    
    const allStaff = React.useMemo(() => {
      const combined = [...staffList, ...ashaWorkers];
      return Array.from(new Map(combined.map(s => [s.id, s])).values())
        .filter(s => s.role !== 'MTS');
    }, [staffList, ashaWorkers]);
    
    const [year, setYear] = useState(currentYear);
    const [viewMode, setViewMode] = useState<'calendar' | 'financial'>('calendar');
    const [exportStaffId, setExportStaffId] = useState<string>('all');
    const [selectedMonthKeys, setSelectedMonthKeys] = useState<Set<string>>(new Set());
    
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [editingTarget, setEditingTarget] = useState<{ month: number, year: number, staffId: string} | null>(null);
    const [viewingTarget, setViewingTarget] = useState<any | null>(null);

    const [formState, setFormState] = useState({
      active1: 0, passive1: 0, active2: 0, passive2: 0
    });

    useEffect(() => {
        setHasMounted(true);
    }, []);

    const handleOpenForm = (month: number, year: number, staffId: string) => {
        setEditingTarget({ month, year, staffId });
        
        const entry1 = malariaSlides.find(s => s.year === year && s.month === month && s.staffId === staffId && s.fortnight === 1);
        const entry2 = malariaSlides.find(s => s.year === year && s.month === month && s.staffId === staffId && s.fortnight === 2);

        setFormState({
            active1: entry1?.activeSlides || 0,
            passive1: entry1?.passiveSlides || 0,
            active2: entry2?.activeSlides || 0,
            passive2: entry2?.passiveSlides || 0,
        });

        setIsFormOpen(true);
    };

    const handleAddOrUpdate = () => {
        if (!editingTarget) return;

        const { month, year, staffId } = editingTarget;
        const staffName = allStaff.find(s => s.id === staffId)?.name || 'Unknown';
        
        const newEntries: MalariaSlideReport[] = [];

        if (formState.active1 >= 0 || formState.passive1 >= 0) {
            newEntries.push({
                id: `msr-${year}-${month}-1-${staffId}`,
                year, month, fortnight: 1, staffId, staffName,
                activeSlides: formState.active1, passiveSlides: formState.passive1,
                aamCentreId: settings.aamCentreId!, aamCentreName: settings.aamCentreName,
            });
        }
        if (formState.active2 >= 0 || formState.passive2 >= 0) {
             newEntries.push({
                id: `msr-${year}-${month}-2-${staffId}`,
                year, month, fortnight: 2, staffId, staffName,
                activeSlides: formState.active2, passiveSlides: formState.passive2,
                aamCentreId: settings.aamCentreId!, aamCentreName: settings.aamCentreName,
            });
        }

        updateMalariaSlides(prevSlides => {
            const otherSlides = prevSlides.filter(s => !(s.year === year && s.month === month && s.staffId === staffId));
            return [...otherSlides, ...newEntries];
        });
        
        toast({ title: 'Register Updated Successfully' });
        setIsFormOpen(false);
        setEditingTarget(null);
    };

    const handleDeleteEntry = (month: number, year: number, staffId: string) => {
        updateMalariaSlides(prev => prev.filter(s => !(s.year === year && s.month === month && s.staffId === staffId)));
        toast({ title: 'Entry Deleted', variant: 'destructive' });
    };

    const handleToggleMonth = (key: string) => {
        const newSet = new Set(selectedMonthKeys);
        if (newSet.has(key)) newSet.delete(key);
        else newSet.add(key);
        setSelectedMonthKeys(newSet);
    };

    const handleSelectAllMonths = (checked: boolean) => {
        if (checked) {
            setSelectedMonthKeys(new Set(reportMonths.map(rm => `${rm.year}-${rm.month}`)));
        } else {
            setSelectedMonthKeys(new Set());
        }
    };
    
    const reportMonths = useMemo(() => {
        const startMonth = viewMode === 'calendar' ? 0 : 3;
        return Array.from({ length: 12 }, (_, i) => {
            const currentMonthIndex = (startMonth + i) % 12;
            const currentYearValue = viewMode === 'financial' && currentMonthIndex < 3 ? year + 1 : year;
            return { month: currentMonthIndex, year: currentYearValue };
        });
    }, [viewMode, year]);

    
    const { yearlyTotal, staffTotals, topPerformer, topMonth } = useMemo(() => {
        if (!hasMounted) return { yearlyTotal: { active: 0, passive: 0, total: 0}, staffTotals: [], topPerformer: null, topMonth: null };
        
        const relevantSlides = malariaSlides.filter(s => {
            return reportMonths.some(rm => rm.year === s.year && rm.month === s.month);
        });

        const monthlyTotals: Record<string, { month: number, year: number, monthName: string, active: number, passive: number, total: number }> = {};
        reportMonths.forEach(({month, year}) => {
             const key = `${year}-${month}`;
             monthlyTotals[key] = { month, year, monthName: months[month], active: 0, passive: 0, total: 0};
        });
        
        relevantSlides.forEach(slide => {
             const key = `${slide.year}-${slide.month}`;
             if(monthlyTotals[key]) {
                 monthlyTotals[key].active += slide.activeSlides;
                 monthlyTotals[key].passive += slide.passiveSlides;
                 monthlyTotals[key].total += slide.activeSlides + slide.passiveSlides;
             }
        });
        
        const yearlyTotal = Object.values(monthlyTotals).reduce((acc, curr) => ({
            active: acc.active + curr.active,
            passive: acc.passive + curr.passive,
            total: acc.total + curr.total,
        }), { active: 0, passive: 0, total: 0 });

        const staffTotals = allStaff.map(staff => {
            const staffSlides = relevantSlides.filter(s => s.staffId === staff.id);
            const totalActive = staffSlides.reduce((acc, s) => acc + s.activeSlides, 0);
            const totalPassive = staffSlides.reduce((acc, s) => acc + s.passiveSlides, 0);
            return { staffId: staff.id, staffName: staff.name, totalActive, totalPassive, total: totalActive + totalPassive };
        });
        
        const topPerformer = staffTotals.length > 0 ? staffTotals.reduce((max, staff) => staff.total > max.total ? staff : max) : null;
        const topMonth = Object.values(monthlyTotals).length > 0 ? Object.values(monthlyTotals).reduce((max, month) => month.total > max.total ? month : max) : null;

        return { yearlyTotal, staffTotals, topPerformer, topMonth };
    }, [malariaSlides, reportMonths, allStaff, hasMounted]);


    const monthlyAverage = yearlyTotal.total > 0 ? (yearlyTotal.total / 12).toFixed(2) : '0.00';


    const handleExport = (formatType: 'pdf' | 'excel', exportType: 'monthly' | 'bulk' | 'annual-calendar' | 'annual-financial', data?: any) => {
        let listToExport: { month: number, year: number }[] = [];
        let title = "";
        let filename = "";
        let staffFilterSuffix = "";

        const selectedStaff = exportStaffId !== 'all' ? allStaff.find(s => s.id === exportStaffId) : null;
        if (selectedStaff) staffFilterSuffix = ` | Staff: ${selectedStaff.name} (${selectedStaff.role})`;

        if (exportType === 'monthly' && data) {
            listToExport = [data];
            title = `Blood Slide Collection - ${months[data.month]} ${data.year}${staffFilterSuffix}`;
            filename = `NBS_Month_${data.year}_${data.month + 1}`;
        } else if (exportType === 'bulk') {
            listToExport = reportMonths.filter(rm => selectedMonthKeys.has(`${rm.year}-${rm.month}`));
            title = `Consolidated Blood Slide Collection (${listToExport.length} Periods)${staffFilterSuffix}`;
            filename = `NBS_Consolidated_${format(new Date(), 'yyyyMMdd')}`;
        } else if (exportType === 'annual-calendar') {
            const yearNum = Number(selectedHistoryYear);
            listToExport = Array.from({ length: 12 }, (_, i) => ({ month: i, year: yearNum }));
            title = `Annual Blood Slide Register (Calendar) - ${yearNum}${staffFilterSuffix}`;
            filename = `NBS_Annual_${yearNum}`;
        } else if (exportType === 'annual-financial') {
            const startYear = Number(selectedHistoryYear);
            listToExport = Array.from({ length: 12 }, (_, i) => {
                const m = (3 + i) % 12;
                const y = m < 3 ? startYear + 1 : startYear;
                return { month: m, year: y };
            });
            title = `Annual Blood Slide Register (Financial) - ${startYear}-${startYear + 1}${staffFilterSuffix}`;
            filename = `NBS_Financial_${startYear}_${startYear + 1}`;
        }

        if (listToExport.length === 0) {
            toast({ variant: 'destructive', title: 'No Periods Selected' });
            return;
        }

        const compiledData: any[] = [];
        listToExport.forEach(period => {
            const staffToReport = selectedStaff ? [selectedStaff] : allStaff;
            
            staffToReport.forEach(staff => {
                const f1 = malariaSlides.find(s => s.year === period.year && s.month === period.month && s.staffId === staff.id && s.fortnight === 1);
                const f2 = malariaSlides.find(s => s.year === period.year && s.month === period.month && s.staffId === staff.id && s.fortnight === 2);
                const total = (f1?.activeSlides || 0) + (f1?.passiveSlides || 0) + (f2?.activeSlides || 0) + (f2?.passiveSlides || 0);

                if (total >= 0 || !selectedStaff) {
                    compiledData.push({
                        'PERIOD': `${months[period.month]} ${period.year}`,
                        'STAFF MEMBER': staff.name.toUpperCase(),
                        '1st FORTNIGHT (A)': f1?.activeSlides || 0,
                        '1st FORTNIGHT (P)': f1?.passiveSlides || 0,
                        '2nd FORTNIGHT (A)': f2?.activeSlides || 0,
                        '2nd FORTNIGHT (P)': f2?.passiveSlides || 0,
                        'TOTAL SLIDES': total
                    });
                }
            });
        });

        if (compiledData.length === 0) {
            toast({ variant: 'destructive', title: 'Compile Failed', description: 'No valid data points found for this range.' });
            return;
        }

        if (formatType === 'pdf') {
            const doc = new jsPDF({ orientation: 'landscape' });
            addFontAndSet(doc);
            const pageWidth = doc.internal.pageSize.getWidth();
            const pageHeight = doc.internal.pageSize.getHeight();

            doc.setDrawColor(30, 41, 59);
            doc.setLineWidth(0.5);
            doc.rect(5, 5, pageWidth - 10, pageHeight - 10);
            doc.setLineWidth(0.1);
            doc.rect(6, 6, pageWidth - 12, pageHeight - 12);

            doc.setFontSize(18).setFont('helvetica', 'bold').setTextColor(30, 41, 59);
            doc.text(settings.aamCentreName.toUpperCase(), pageWidth / 2, 15, { align: 'center' });
            doc.setFontSize(12).setFont('helvetica', 'normal').setTextColor(100);
            doc.text(`Official Protocol | ${title}`, pageWidth / 2, 22, { align: 'center' });

            (doc as any).autoTable({
                head: [Object.keys(compiledData[0])],
                body: compiledData.map(Object.values),
                startY: 30,
                theme: 'grid',
                headStyles: { fillColor: [30, 41, 59], fontSize: 9, halign: 'center' },
                styles: { fontSize: 8, halign: 'center' },
                margin: { left: 10, right: 10 }
            });
            doc.save(`${filename}.pdf`);
        } else {
            const ws = XLSX.utils.json_to_sheet(compiledData);
            const wb = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(wb, ws, "Report");
            XLSX.writeFile(wb, `${filename}.xlsx`);
        }
        toast({ title: 'Exported Successfully' });
    }

    const [selectedHistoryYear, setSelectedHistoryYear] = useState<string>(currentYear.toString());

    if (isInitialSetup) return <SetupScreen />;
    
    if (!hasMounted) return <Loader />;

    return (
        <div className="flex-1 space-y-6 p-4 md:p-8 pt-6 bg-slate-50/30 overflow-x-hidden max-w-full min-h-screen">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-2">
                <div className="flex items-center gap-4">
                    <Button variant="default" size="lg" className="h-12 w-12 p-0 shadow-lg" onClick={() => router.back()}>
                        <ArrowLeft className="h-6 w-6" />
                    </Button>
                    <div className="flex flex-col">
                        <h2 className="text-3xl font-black tracking-tighter uppercase text-slate-800 leading-none">Slide Monitor</h2>
                        <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.3em] opacity-60 mt-1 leading-none">Blood Collection Register Monitor</p>
                    </div>
                </div>
                <Badge variant="outline" className="h-11 px-4 border-2 border-primary/20 bg-white flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4 text-primary" />
                    <span className="font-black text-[10px] uppercase tracking-widest text-slate-600 leading-none">Sync Active</span>
                </Badge>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                <Card className="border-none shadow-xl rounded-3xl bg-slate-800 text-white p-8 relative overflow-hidden h-full">
                    <Microscope className="absolute -right-4 -bottom-4 h-24 w-24 opacity-10" />
                    <p className="text-[9px] font-black uppercase tracking-widest opacity-60 leading-none">Total Register Volume</p>
                    <p className="text-5xl font-black tracking-tighter mt-2 leading-none">{yearlyTotal.total}</p>
                    <div className="flex gap-4 mt-6 pt-6 border-t border-white/10">
                        <div className="flex flex-col"><span className="text-[8px] font-black text-slate-400 uppercase">ACTIVE</span><span className="text-sm font-black text-primary">{yearlyTotal.active}</span></div>
                        <div className="w-px h-8 bg-white/10" />
                        <div className="flex flex-col"><span className="text-[8px] font-black text-slate-400 uppercase">PASSIVE</span><span className="text-sm font-black text-slate-200">{yearlyTotal.passive}</span></div>
                    </div>
                </Card>

                <div className="md:col-span-3 grid grid-cols-1 sm:grid-cols-3 gap-6">
                    <Card className="border-none shadow-xl rounded-3xl bg-white p-6 flex flex-col justify-center text-center group hover:bg-primary/5 transition-colors">
                        <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest leading-none">Monthly Average</p>
                        <p className="text-4xl font-black text-slate-800 tracking-tighter mt-2 leading-none">{monthlyAverage}</p>
                        <span className="text-[8px] font-bold text-slate-400 mt-2 uppercase">UNIT SLIDES / MO</span>
                    </Card>
                    <Card className="border-none shadow-xl rounded-3xl bg-white p-6 flex flex-col justify-center text-center group hover:bg-primary/5 transition-colors">
                        <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest leading-none">Top Field Performer</p>
                        {topPerformer && topPerformer.total > 0 ? (
                            <div className="mt-2">
                                <p className="text-xl font-black text-primary uppercase leading-none truncate">{topPerformer.staffName}</p>
                                <p className="text-[8px] font-bold text-slate-400 mt-2 uppercase tracking-widest">{topPerformer.total} LOGGED</p>
                            </div>
                        ) : <p className="text-xl font-bold mt-2 opacity-20">PENDING DATA</p>}
                    </Card>
                    <Card className="border-none shadow-xl rounded-3xl bg-white p-6 flex flex-col justify-center text-center group hover:bg-primary/5 transition-colors">
                        <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest leading-none">Peak Collection Period</p>
                        {topMonth && topMonth.total > 0 ? (
                            <div className="mt-2">
                                <p className="text-xl font-black text-slate-800 uppercase leading-none">{topMonth.monthName}</p>
                                <p className="text-[8px] font-bold text-slate-400 mt-2 uppercase tracking-widest">{topMonth.total} SLIDES</p>
                            </div>
                        ) : <p className="text-xl font-bold mt-2 opacity-20">PENDING DATA</p>}
                    </Card>
                </div>
            </div>

            {selectedMonthKeys.size > 0 && (
                <Card className="border-none shadow-2xl rounded-3xl bg-primary text-white overflow-hidden animate-in slide-in-from-top-4">
                    <CardContent className="p-6 flex wrap items-center justify-between gap-6">
                        <div className="flex items-center gap-4">
                            <div className="h-12 w-12 rounded-2xl bg-white/20 flex items-center justify-center">
                                <ListChecks className="h-6 w-6"/>
                            </div>
                            <div className="flex flex-col">
                                <p className="text-[9px] font-black uppercase tracking-widest opacity-70 leading-none">{selectedMonthKeys.size} MONTHS SELECTED</p>
                                <h4 className="text-xl font-black uppercase tracking-tight leading-none mt-1">Consolidated Bulk Export</h4>
                            </div>
                        </div>
                        <div className="flex gap-2">
                            <Button variant="outline" className="bg-white/10 border-white/20 text-white font-black text-[10px] h-10 px-6 uppercase" onClick={() => handleExport('pdf', 'bulk')}>PDF BUNDLE</Button>
                            <Button variant="outline" className="bg-white/10 border-white/20 text-white font-black text-[10px] h-10 px-6 uppercase" onClick={() => handleExport('excel', 'bulk')}>EXCEL SHEET</Button>
                            <Button variant="ghost" size="icon" className="h-10 w-10 text-white hover:bg-white/10" onClick={() => setSelectedMonthKeys(new Set())}><X/></Button>
                        </div>
                    </CardContent>
                </Card>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                <Card className="lg:col-span-8 border-none shadow-xl rounded-[2.5rem] overflow-hidden bg-white">
                    <CardHeader className="bg-slate-800 text-white p-8">
                        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-6">
                            <div className="flex items-center gap-4">
                                <div className="h-14 w-14 rounded-2xl bg-primary/10 flex items-center justify-center text-primary border border-primary/20 shadow-inner">
                                    <ClipboardList className="h-8 w-8" />
                                </div>
                                <div className="flex flex-col text-left">
                                    <CardTitle className="text-2xl font-black uppercase tracking-tight leading-none">Monthly Index</CardTitle>
                                    <CardDescription className="text-slate-400 font-bold uppercase text-[9px] tracking-widest mt-2 leading-none">Official surveillance documentation</CardDescription>
                                </div>
                            </div>
                            <div className="flex items-center gap-2">
                                <Checkbox 
                                    id="select-all-reports" 
                                    checked={selectedMonthKeys.size === 12} 
                                    onCheckedChange={handleSelectAllMonths}
                                    className="h-5 w-5 rounded border-2"
                                />
                                <Label htmlFor="select-all-reports" className="text-[10px] font-black uppercase text-slate-400 cursor-pointer">SELECT ALL</Label>
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent className="p-0">
                        <Accordion type="multiple" className="w-full">
                            {reportMonths.map(({month, year}) => {
                                const key = `${year}-${month}`;
                                const monthSlides = malariaSlides.filter(s => s.year === year && s.month === month);
                                const monthTotals = monthSlides.reduce((acc, s) => {
                                    acc.active += s.activeSlides;
                                    acc.passive += s.passiveSlides;
                                    return acc;
                                }, {active: 0, passive: 0});
                                const isSelected = selectedMonthKeys.has(key);

                                return (
                                <AccordionItem value={key} key={key} className={cn("border-b last:border-0 hover:bg-slate-50 transition-colors px-8", isSelected && "bg-primary/5")}>
                                    <div className="flex items-center">
                                        <div className="pr-4" onClick={e => e.stopPropagation()}>
                                            <Checkbox 
                                                checked={isSelected} 
                                                onCheckedChange={() => handleToggleMonth(key)}
                                                className="h-5 w-5 rounded-md border-2"
                                            />
                                        </div>
                                        <AccordionTrigger className="text-lg flex-1 py-6 hover:no-underline group">
                                            <div className="flex justify-between w-full pr-4 items-center">
                                                <span className="font-black text-slate-800 uppercase tracking-tighter group-hover:text-primary transition-colors">{months[month]} {year}</span>
                                                <Badge variant="outline" className="font-black text-[9px] border-primary/20 text-primary uppercase h-5 leading-none">
                                                    TOTAL: {monthTotals.active + monthTotals.passive}
                                                </Badge>
                                            </div>
                                        </AccordionTrigger>
                                        <div className="px-4 flex items-center gap-2" onClick={e=>e.stopPropagation()}>
                                            <DropdownMenu>
                                                <DropdownMenuTrigger asChild>
                                                    <Button variant="ghost" size="sm" className="h-9 font-black uppercase text-[10px] text-slate-400 hover:text-slate-900 leading-none">
                                                        <FileDown className="mr-2 h-4 w-4"/> EXPORT
                                                    </Button>
                                                </DropdownMenuTrigger>
                                                <DropdownMenuContent align="end" className="rounded-xl border-none shadow-2xl">
                                                    <DropdownMenuItem onClick={() => handleExport('pdf', 'monthly', {month, year})} className="font-bold text-xs uppercase tracking-tight text-primary"><FileText className="mr-2 h-4 w-4 text-primary"/>PDF Copy</DropdownMenuItem>
                                                    <DropdownMenuItem onClick={() => handleExport('excel', 'monthly', {month, year})} className="font-bold text-xs uppercase tracking-tight text-green-600"><FileSpreadsheet className="mr-2 h-4 w-4"/>Excel Sheet</DropdownMenuItem>
                                                </DropdownMenuContent>
                                            </DropdownMenu>
                                        </div>
                                    </div>
                                    <AccordionContent className="pb-8 pt-2">
                                        <div className="rounded-[1.5rem] border border-slate-100 overflow-hidden shadow-inner bg-white">
                                            <Table>
                                                <TableHeader className="bg-slate-800">
                                                    <TableRow className="h-10 hover:bg-transparent">
                                                        <TableHead className="font-black text-white text-[9px] uppercase border-r border-white/5">STAFF MEMBER</TableHead>
                                                        <TableHead className="text-center font-black text-white text-[9px] uppercase border-r border-white/5">1st FORTNIGHT (A/P)</TableHead>
                                                        <TableHead className="text-center font-black text-white text-[9px] uppercase border-r border-white/5">2nd FORTNIGHT (A/P)</TableHead>
                                                        <TableHead className="text-center font-black text-primary text-[10px] uppercase border-r border-white/5 bg-white/5">MONTH TOTAL</TableHead>
                                                        <TableHead className="text-right font-black text-white text-[9px] uppercase pr-8">MANAGE</TableHead>
                                                    </TableRow>
                                                </TableHeader>
                                                <TableBody>
                                                {allStaff.map(staffMember => {
                                                    const f1 = malariaSlides.find(s => s.year === year && s.month === month && s.staffId === staffMember.id && s.fortnight === 1);
                                                    const f2 = malariaSlides.find(s => s.year === year && s.month === month && s.staffId === staffMember.id && s.fortnight === 2);
                                                    const total = (f1?.activeSlides || 0) + (f1?.passiveSlides || 0) + (f2?.activeSlides || 0) + (f2?.passiveSlides || 0);

                                                    return (
                                                    <TableRow key={staffMember.id} className="h-14 hover:bg-primary/5 transition-colors border-slate-50">
                                                        <TableCell className="font-black text-xs uppercase text-slate-800 border-r border-slate-50">{staffMember.name}</TableCell>
                                                        <TableCell className="text-center font-bold text-[10px] border-r border-slate-50 text-slate-600">{f1 ? `${f1.activeSlides} / ${f1.passiveSlides}` : '0 / 0'}</TableCell>
                                                        <TableCell className="text-center font-bold text-[10px] border-r border-slate-50 text-slate-600">{f2 ? `${f2.activeSlides} / ${f2.passiveSlides}` : '0 / 0'}</TableCell>
                                                        <TableCell className="text-center border-r border-slate-50 bg-primary/5">
                                                            <Badge variant="outline" className="font-black text-[10px] border-primary/20 text-primary h-5 px-3 leading-none">{total}</Badge>
                                                        </TableCell>
                                                        <TableCell className="text-right pr-6">
                                                            <div className="flex justify-end gap-1">
                                                                <Button variant="ghost" size="icon" className="h-8 w-8 text-primary hover:bg-primary/10 rounded-full" onClick={() => setViewingTarget({ month, year, staffId: staffMember.id, staffName: staffMember.name, f1, f2 })}><Eye className="h-4 w-4"/></Button>
                                                                <Button variant="ghost" size="icon" className="h-8 w-8 text-blue-600 hover:bg-blue-50 rounded-full" onClick={() => handleOpenForm(month, year, staffMember.id)}><Edit className="h-4 w-4"/></Button>
                                                                <AlertDialog>
                                                                    <AlertDialogTrigger asChild>
                                                                        <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:bg-destructive/10 rounded-full"><Trash2 className="h-4 w-4"/></Button>
                                                                    </AlertDialogTrigger>
                                                                    <AlertDialogContent className="rounded-[2.5rem] border-none shadow-2xl">
                                                                        <AlertDialogHeader>
                                                                            <AlertDialogTitle className="font-black uppercase tracking-tighter text-destructive">Remove Entry?</AlertDialogTitle>
                                                                            <AlertDialogDescription className="font-bold text-slate-600">Delete slide data for "{staffMember.name}" in {months[month]} {year}?</AlertDialogDescription>
                                                                        </AlertDialogHeader>
                                                                        <AlertDialogFooterComponent><AlertDialogCancel className="font-bold rounded-xl">Cancel</AlertDialogCancel><AlertDialogAction onClick={() => handleDeleteEntry(month, year, staffMember.id)} className="bg-destructive font-black rounded-xl uppercase text-[10px]">PURGE</AlertDialogAction></AlertDialogFooterComponent>
                                                                    </AlertDialogContent>
                                                                </AlertDialog>
                                                            </div>
                                                        </TableCell>
                                                    </TableRow>
                                                    )
                                                })}
                                                </TableBody>
                                            </Table>
                                        </div>
                                    </AccordionContent>
                                </AccordionItem>
                            )})}
                        </Accordion>
                    </CardContent>
                </Card>

                <div className="lg:col-span-4 space-y-6">
                    <Card className="border-none shadow-xl rounded-3xl overflow-hidden bg-white h-fit">
                        <CardHeader className="bg-slate-800 text-white p-6 pb-4">
                            <CardTitle className="text-sm font-black uppercase tracking-widest flex items-center gap-2 leading-none"><CalendarSearch className="h-4 w-4 text-primary" /> Annual Progress Report</CardTitle>
                        </CardHeader>
                        <CardContent className="p-6 space-y-6">
                            <div className="space-y-4">
                                <div className="space-y-1.5">
                                    <Label className="text-[9px] font-black uppercase text-slate-400 ml-1">1. Target Assessment Year</Label>
                                    <Select value={selectedHistoryYear} onValueChange={setSelectedHistoryYear}>
                                        <SelectTrigger className="w-full bg-slate-50 font-black h-11 border-2 border-slate-100 rounded-xl"><SelectValue /></SelectTrigger>
                                        <SelectContent className="rounded-xl">{years.map(y => <SelectItem key={y} value={y} className="font-bold">{y}</SelectItem>)}</SelectContent>
                                    </Select>
                                </div>
                                
                                <div className="space-y-1.5">
                                    <Label className="text-[9px] font-black uppercase text-slate-400 ml-1">2. Staff Focal Point (Aggregate)</Label>
                                    <Select value={exportStaffId} onValueChange={setExportStaffId}>
                                        <SelectTrigger className="w-full bg-slate-50 font-black h-11 border-2 border-slate-100 rounded-xl"><SelectValue /></SelectTrigger>
                                        <SelectContent className="rounded-xl">
                                            <SelectItem value="all" className="font-black text-[10px] uppercase">CONSOLIDATED (ALL STAFF)</SelectItem>
                                            {allStaff.map(s => <SelectItem key={s.id} value={s.id} className="font-bold text-[10px] uppercase">{s.name} ({s.role})</SelectItem>)}
                                        </SelectContent>
                                    </Select>
                                </div>

                                <Separator className="opacity-50" />
                                
                                <div className="space-y-2">
                                    <Label className="text-[9px] font-black uppercase text-slate-400 ml-1">3. Export Selection Portfolio</Label>
                                    <div className="grid grid-cols-1 gap-2">
                                        <Button variant="outline" className="justify-between h-11 font-black text-[10px] uppercase border-2 border-slate-100 hover:bg-primary/5 hover:text-primary transition-all rounded-xl leading-none" onClick={() => handleExport('pdf', 'annual-calendar')}>
                                            <span>CALENDAR YEAR (JAN-DEC)</span>
                                            <FileText className="h-4 w-4" />
                                        </Button>
                                        <Button variant="outline" className="justify-between h-11 font-black text-[10px] uppercase border-2 border-slate-100 hover:bg-blue-50 hover:text-blue-600 transition-all rounded-xl leading-none" onClick={() => handleExport('pdf', 'annual-financial')}>
                                            <span>FINANCIAL YEAR (APR-MAR)</span>
                                            <Activity className="h-4 w-4" />
                                        </Button>
                                        <Button variant="outline" className="justify-between h-11 font-black text-[10px] uppercase border-2 border-slate-100 hover:bg-green-50 hover:text-green-600 transition-all rounded-xl leading-none" onClick={() => handleExport('excel', 'annual-calendar')}>
                                            <span>MASTER EXCEL ARCHIVE</span>
                                            <FileSpreadsheet className="h-4 w-4" />
                                        </Button>
                                    </div>
                                </div>
                            </div>
                        </CardContent>
                        <CardFooter className="bg-slate-50 p-4 border-t text-center">
                            <p className="text-[8px] font-bold text-slate-400 uppercase tracking-widest leading-none w-full">Individual Performance Analytics Sync Enabled</p>
                        </CardFooter>
                    </Card>
                </div>
            </div>

            <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
                <DialogContent className="max-w-xl rounded-[2.5rem] border-none shadow-2xl overflow-hidden p-0">
                    <DialogHeader className="bg-slate-800 text-white p-8">
                        <DialogTitleModal className="text-3xl font-black uppercase tracking-tighter leading-none">Slide Entry Terminal</DialogTitleModal>
                        <DialogDescription className="text-slate-400 font-bold uppercase text-[9px] tracking-widest mt-2 leading-none">
                            {editingTarget ? `${months[editingTarget.month]} ${editingTarget.year}` : ''} | {editingTarget ? allStaff.find(s => s.id === editingTarget.staffId)?.name : ''}
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-8 p-8 bg-white max-h-[70vh] overflow-y-auto scrollbar-hide">
                        <div className="p-6 bg-slate-50 rounded-[2rem] border-2 border-slate-100 shadow-inner space-y-6">
                            <h4 className="font-black text-xs uppercase tracking-widest text-slate-800 leading-none">First Fortnight Index (1-15)</h4>
                            <div className="grid grid-cols-2 gap-6">
                                <div className="space-y-1.5">
                                    <Label className="text-[9px] font-black uppercase text-slate-400 ml-1">ACTIVE SLIDES</Label>
                                    <Input type="number" value={formState.active1} onChange={e => setFormState(s=>({...s, active1: Number(e.target.value)}))} className="h-12 font-black text-xl text-primary border-primary/20 shadow-inner bg-white" />
                                </div>
                                <div className="space-y-1.5">
                                    <Label className="text-[9px] font-black uppercase text-slate-400 ml-1">PASSIVE SLIDES</Label>
                                    <Input type="number" value={formState.passive1} onChange={e => setFormState(s=>({...s, passive1: Number(e.target.value)}))} className="h-12 font-black text-xl text-slate-800 border-slate-200 shadow-inner bg-white" />
                                </div>
                            </div>
                        </div>
                        <div className="p-6 bg-slate-50 rounded-[2rem] border-2 border-slate-100 shadow-inner space-y-6">
                            <h4 className="font-black text-xs uppercase tracking-widest text-slate-800 leading-none">Second Fortnight Index (16-End)</h4>
                            <div className="grid grid-cols-2 gap-6">
                                <div className="space-y-1.5">
                                    <Label className="text-[9px] font-black uppercase text-slate-400 ml-1">ACTIVE SLIDES</Label>
                                    <Input type="number" value={formState.active2} onChange={e => setFormState(s=>({...s, active2: Number(e.target.value)}))} className="h-12 font-black text-xl text-primary border-primary/20 shadow-inner bg-white" />
                                </div>
                                <div className="space-y-1.5">
                                    <Label className="text-[9px] font-black uppercase text-slate-400 ml-1">PASSIVE SLIDES</Label>
                                    <Input type="number" value={formState.passive2} onChange={e => setFormState(s=>({...s, passive2: Number(e.target.value)}))} className="h-12 font-black text-xl text-slate-800 border-slate-200 shadow-inner bg-white" />
                                </div>
                            </div>
                        </div>
                    </div>
                    <DialogFooter className="bg-slate-50 p-6 border-t rounded-b-[2.5rem]">
                        <Button variant="ghost" onClick={() => setIsFormOpen(false)} className="font-black uppercase text-xs">Discard</Button>
                        <Button onClick={handleAddOrUpdate} className="font-black uppercase tracking-widest shadow-xl shadow-primary/30 h-12 px-12 rounded-2xl leading-none">COMMIT TO REGISTER</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            <Dialog open={!!viewingTarget} onOpenChange={(open) => !open && setViewingTarget(null)}>
                <DialogContent className="max-w-xl rounded-[2.5rem] border-none shadow-2xl p-0 overflow-hidden bg-white">
                    <DialogHeader className="bg-slate-800 text-white p-8 space-y-1 text-left">
                        <div className="flex justify-between items-start">
                            <div className="flex flex-col">
                                <p className="text-primary font-black uppercase text-[9px] tracking-[0.3em] leading-none">SURVEILLANCE RECORD</p>
                                <DialogTitleModal className="text-3xl font-black uppercase tracking-tighter leading-none mt-2">{viewingTarget?.staffName}</DialogTitleModal>
                                <p className="text-primary font-bold uppercase text-xs tracking-widest mt-1">{viewingTarget ? months[viewingTarget.month] : ''} {viewingTarget?.year}</p>
                            </div>
                            <Badge className="bg-white/20 text-white border-none font-black text-[10px] py-1 px-3 leading-none">RECORD AUDIT</Badge>
                        </div>
                    </DialogHeader>
                    {viewingTarget && (
                        <div className="p-8 space-y-8 bg-white">
                            <div className="grid grid-cols-2 gap-6">
                                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 shadow-inner space-y-1 text-center">
                                    <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest leading-none">1st FORTNIGHT TOTAL</p>
                                    <p className="text-2xl font-black text-slate-800 leading-none py-1.5">{(viewingTarget.f1?.activeSlides || 0) + (viewingTarget.f1?.passiveSlides || 0)}</p>
                                </div>
                                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 shadow-inner space-y-1 text-center">
                                    <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest leading-none">2nd FORTNIGHT TOTAL</p>
                                    <p className="text-2xl font-black text-slate-800 leading-none py-1.5">{(viewingTarget.f2?.activeSlides || 0) + (viewingTarget.f2?.passiveSlides || 0)}</p>
                                </div>
                            </div>
                            <Separator className="opacity-50" />
                            <div className="p-6 bg-primary rounded-[2rem] shadow-2xl ring-4 ring-primary/10 flex flex-col items-center justify-center text-center text-white">
                                <p className="text-[10px] font-black uppercase tracking-[0.2em] mb-2 opacity-70">MONTHLY CONSOLIDATED TOTAL</p>
                                <p className="text-5xl font-black tracking-tighter leading-none">
                                    {(viewingTarget.f1?.activeSlides || 0) + (viewingTarget.f1?.passiveSlides || 0) + 
                                     (viewingTarget.f2?.activeSlides || 0) + (viewingTarget.f2?.passiveSlides || 0)}
                                </p>
                                <div className="flex gap-4 mt-4 pt-4 border-t border-white/5 w-full justify-center">
                                    <div className="text-[9px] font-bold uppercase tracking-widest opacity-60">SYNC VERIFIED</div>
                                </div>
                            </div>
                        </div>
                    )}
                    <DialogFooter className="p-4 bg-slate-50 border-t flex flex-row gap-2 rounded-b-[2.5rem]">
                        <Button className="w-full font-black uppercase tracking-widest h-12 text-[10px] rounded-2xl shadow-xl shadow-primary/30 leading-none" onClick={() => setViewingTarget(null)}>CLOSE TERMINAL</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
            
            <div className="text-center py-10 opacity-20">
                <p className="text-[10px] font-black uppercase tracking-[0.5em] leading-none">Official Malaria Documentation Network Active</p>
            </div>
        </div>
    )
    
}
