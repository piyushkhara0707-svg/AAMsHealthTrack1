
"use client";

import React, { useState, useMemo, useEffect } from 'react';
import { useToast } from '@/hooks/use-toast';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableFooter as TableFooterComponent } from '@/components/ui/table';
import { ArrowLeft, PlusCircle, Trash2, Edit, Save, FileDown, Eye, FileText, FileSpreadsheet, MoreHorizontal, ClipboardList } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { format, getYear, getMonth, parseISO } from 'date-fns';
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
import { Dialog, DialogContent, DialogHeader, DialogTitle as DialogTitleComponent, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAppContext } from '@/context/app-context';
import SetupScreen from '@/components/setup-screen';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import { addFontAndSet } from '@/lib/fonts/PTSans-Regular-normal';
import type { OPDMonthlySummary, OPDDiseaseSummary, OPDCaseCount, NCDScreeningSummary } from '@/lib/types';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import * as XLSX from 'xlsx';
import { Loader } from '@/components/loader';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';

const diseaseCategories = [
    "Simple Illness", "Eye Care", "Communicable Disease", "ENT Care", "ORAL Care", 
    "Mental Care", "Elderly Care", "Emergency Care", "Others", "HTN", "DM", 
    "Other NCD (OC, BC, CC, CVD, COPD, Stroke, CKD, Etc.)"
];

const ncdScreeningCategories = [
    "HTN", "DM", "OC", "BC", "CC", "NAFLD", "Eye Care", "ENT Care", "Oral Care", "Mental Care", "Elderly Care"
];

const initialDiseaseSummaries = diseaseCategories.reduce((acc, disease) => {
    acc[disease] = { 
        newCases: { male: 0, female: 0 }, 
        followUp: { male: 0, female: 0 } 
    };
    return acc;
}, {} as { [key: string]: OPDDiseaseSummary });

const initialNcdScreeningSummaries = ncdScreeningCategories.reduce((acc, disease) => {
    acc[disease] = { screened: { male: 0, female: 0 }, cumulative: { male: 0, female: 0 } };
    return acc;
}, {} as { [key: string]: NCDScreeningSummary });


const SummaryForm = ({ onSave, onCancel, summaryToEdit }: { onSave: (data: Omit<OPDMonthlySummary, 'id'>) => void, onCancel: () => void, summaryToEdit?: OPDMonthlySummary | null }) => {
    const currentYear = getYear(new Date());
    const [year, setYear] = useState(summaryToEdit?.year || currentYear);
    const [month, setMonth] = useState(summaryToEdit?.month || getMonth(new Date()));
    const [summaries, setSummaries] = useState<{ [key: string]: OPDDiseaseSummary }>(summaryToEdit?.diseaseSummaries || JSON.parse(JSON.stringify(initialDiseaseSummaries)));
    const [teleConsultation, setTeleConsultation] = useState<OPDCaseCount>(summaryToEdit?.teleConsultation || { male: 0, female: 0 });
    const [ncdScreenings, setNcdScreenings] = useState<{ [key: string]: NCDScreeningSummary }>(summaryToEdit?.ncdScreening || JSON.parse(JSON.stringify(initialNcdScreeningSummaries)));

    const handleCountChange = (disease: string, caseType: 'newCases' | 'followUp', gender: 'male' | 'female', value: string) => {
        setSummaries(prev => ({
            ...prev,
            [disease]: {
                ...(prev[disease] || { newCases: { male: 0, female: 0 }, followUp: { male: 0, female: 0 } }),
                [caseType]: {
                    ...(prev[disease]?.[caseType] || { male: 0, female: 0 }),
                    [gender]: Number(value) || 0
                }
            }
        }));
    };
    
    const handleNcdScreeningChange = (disease: string, caseType: 'screened' | 'cumulative', gender: 'male' | 'female', value: string) => {
        setNcdScreenings(prev => ({
            ...prev,
            [disease]: {
                ...(prev[disease] || { screened: { male: 0, female: 0 }, cumulative: { male: 0, female: 0 } }),
                [caseType]: {
                    ...(prev[disease]?.[caseType] || { male: 0, female: 0 }),
                    [gender]: Number(value) || 0
                }
            }
        }));
    };

    const handleTeleconsultationChange = (gender: 'male' | 'female', value: string) => {
        setTeleConsultation(prev => ({...prev, [gender]: Number(value) || 0}));
    }

    const calculateTotals = (summary?: OPDDiseaseSummary) => {
        const s = {
            newCases: summary?.newCases || { male: 0, female: 0 },
            followUp: summary?.followUp || { male: 0, female: 0 },
        };
        const newTotal = (s.newCases.male || 0) + (s.newCases.female || 0);
        const followUpTotal = (s.followUp.male || 0) + (s.followUp.female || 0);
        const totalMale = (s.newCases.male || 0) + (s.followUp.male || 0);
        const totalFemale = (s.newCases.female || 0) + (s.followUp.female || 0);
        const grandTotal = totalMale + totalFemale;
        return { newTotal, followUpTotal, totalMale, totalFemale, grandTotal };
    };
    
    const calculateNcdTotals = (summary?: NCDScreeningSummary) => {
        const s = {
            screened: summary?.screened || { male: 0, female: 0 },
            cumulative: summary?.cumulative || { male: 0, female: 0 },
        };
        const screenedTotal = (s.screened.male || 0) + (s.screened.female || 0);
        const cumulativeTotal = (s.cumulative.male || 0) + (s.cumulative.female || 0);
        return { screenedTotal, cumulativeTotal };
    };

    const grandTotals = useMemo(() => {
        return Object.values(summaries).reduce((acc, curr) => {
            acc.newCases.male += curr.newCases?.male || 0;
            acc.newCases.female += curr.newCases?.female || 0;
            acc.followUp.male += curr.followUp?.male || 0;
            acc.followUp.female += curr.followUp?.female || 0;
            return acc;
        }, { newCases: { male: 0, female: 0 }, followUp: { male: 0, female: 0 } });
    }, [summaries]);
    
    const calculatedGrandTotals = calculateTotals(grandTotals);

    const ncdGrandTotals = useMemo(() => {
        return Object.values(ncdScreenings).reduce((acc, curr) => {
            acc.screened.male += curr.screened?.male || 0;
            acc.screened.female += curr.screened?.female || 0;
            acc.cumulative.male += curr.cumulative?.male || 0;
            acc.cumulative.female += curr.cumulative?.female || 0;
            return acc;
        }, { screened: { male: 0, female: 0 }, cumulative: { male: 0, female: 0 } });
    }, [ncdScreenings]);
    
    const calculatedNcdGrandTotals = calculateNcdTotals(ncdGrandTotals);

    const handleSave = () => {
        onSave({ year, month, diseaseSummaries: summaries, teleConsultation, ncdScreening: ncdScreenings });
    };

    return (
        <DialogContent className="max-w-7xl w-[95vw] rounded-3xl border-none shadow-2xl">
            <DialogHeader>
                <DialogTitleComponent className="font-black text-2xl uppercase tracking-tighter">Edit Monthly Summary Records</DialogTitleComponent>
            </DialogHeader>
            <div className="space-y-6 max-h-[75vh] overflow-y-auto pr-2 scrollbar-hide">
                <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1">
                        <Label className="text-[10px] font-black uppercase text-slate-500">YEAR</Label>
                        <Select value={String(year)} onValueChange={v => setYear(Number(v))}>
                            <SelectTrigger className="h-11 font-bold border-slate-200 shadow-inner"><SelectValue/></SelectTrigger>
                            <SelectContent>{Array.from({length: 10}, (_, i) => currentYear - i).map(y => <SelectItem key={y} value={String(y)} className="font-bold">{y}</SelectItem>)}</SelectContent>
                        </Select>
                    </div>
                     <div className="space-y-1">
                        <Label className="text-[10px] font-black uppercase text-slate-500">MONTH</Label>
                        <Select value={String(month)} onValueChange={v => setMonth(Number(v))}>
                            <SelectTrigger className="h-11 font-bold border-slate-200 shadow-inner"><SelectValue/></SelectTrigger>
                            <SelectContent>{Array.from({length: 12}, (_, i) => ({ value: i, label: format(new Date(0, i), 'MMMM') })).map(m => <SelectItem key={m.value} value={String(m.value)} className="font-bold">{m.label}</SelectItem>)}</SelectContent>
                        </Select>
                    </div>
                </div>
                
                <Separator />
                
                <section>
                    <h3 className="font-black text-xs text-primary uppercase tracking-widest mb-3 flex items-center gap-2">
                        <span className="h-2 w-2 bg-primary rounded-full animate-pulse" />
                        1. OPD Disease Summary
                    </h3>
                    <div className="overflow-x-auto border border-slate-200 rounded-xl shadow-inner">
                        <Table>
                            <TableHeader className="bg-slate-800">
                                <TableRow className="hover:bg-transparent">
                                    <TableHead rowSpan={2} className="align-bottom border-r border-white/10 min-w-[180px] font-black text-white text-[10px] uppercase">DISEASE / PROGRAM</TableHead>
                                    <TableHead colSpan={3} className="text-center border-r border-white/10 uppercase text-[9px] font-black text-slate-400 tracking-tighter">New Cases</TableHead>
                                    <TableHead colSpan={3} className="text-center border-r border-white/10 uppercase text-[9px] font-black text-slate-400 tracking-tighter">Follow-up</TableHead>
                                    <TableHead colSpan={3} className="text-center uppercase text-[9px] font-black text-slate-400 tracking-tighter">Final Totals</TableHead>
                                </TableRow>
                                <TableRow className="hover:bg-transparent">
                                    <TableHead className="text-center w-[70px] border-r border-white/5 text-white font-black text-[9px]">M</TableHead>
                                    <TableHead className="text-center w-[70px] border-r border-white/5 text-white font-black text-[9px]">F</TableHead>
                                    <TableHead className="text-center w-[70px] border-r border-white/5 bg-white/5 font-black text-primary text-[10px]">T</TableHead>
                                    <TableHead className="text-center w-[70px] border-r border-white/5 text-white font-black text-[9px]">M</TableHead>
                                    <TableHead className="text-center w-[70px] border-r border-white/5 text-white font-black text-[9px]">F</TableHead>
                                    <TableHead className="text-center w-[70px] border-r border-white/5 bg-white/5 font-black text-primary text-[10px]">T</TableHead>
                                    <TableHead className="text-center w-[70px] border-r border-white/5 text-white font-black text-[9px]">M</TableHead>
                                    <TableHead className="text-center w-[70px] border-r border-white/5 text-white font-black text-[9px]">F</TableHead>
                                    <TableHead className="text-center w-[70px] bg-primary font-black text-white text-[10px]">G.T</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {diseaseCategories.map(disease => {
                                    const summary = summaries[disease] || { newCases: { male: 0, female: 0 }, followUp: { male: 0, female: 0 } };
                                    const totals = calculateTotals(summary);
                                    return (
                                        <TableRow key={disease} className="hover:bg-primary/5 transition-colors h-10 border-slate-100">
                                            <TableCell className="font-black text-[10px] border-r border-slate-100 uppercase text-slate-700 bg-slate-50">{disease}</TableCell>
                                            <TableCell className="p-1 border-r border-slate-100"><Input className="h-8 text-center text-xs font-bold border-none" type="number" value={summary.newCases?.male || 0} onChange={e => handleCountChange(disease, 'newCases', 'male', e.target.value)} /></TableCell>
                                            <TableCell className="p-1 border-r border-slate-100"><Input className="h-8 text-center text-xs font-bold border-none" type="number" value={summary.newCases?.female || 0} onChange={e => handleCountChange(disease, 'newCases', 'female', e.target.value)} /></TableCell>
                                            <TableCell className="text-center text-xs font-black border-r border-slate-100 bg-primary/5 text-primary">{totals.newTotal}</TableCell>
                                            <TableCell className="p-1 border-r border-slate-100"><Input className="h-8 text-center text-xs font-bold border-none" type="number" value={summary.followUp?.male || 0} onChange={e => handleCountChange(disease, 'followUp', 'male', e.target.value)} /></TableCell>
                                            <TableCell className="p-1 border-r border-slate-100"><Input className="h-8 text-center text-xs font-bold border-none" type="number" value={summary.followUp?.female || 0} onChange={e => handleCountChange(disease, 'followUp', 'female', e.target.value)} /></TableCell>
                                            <TableCell className="text-center text-xs font-black border-r border-slate-100 bg-primary/5 text-primary">{totals.followUpTotal}</TableCell>
                                            <TableCell className="text-center text-[10px] font-bold border-r border-slate-100">{totals.totalMale}</TableCell>
                                            <TableCell className="text-center text-[10px] font-bold border-r border-slate-100">{totals.totalFemale}</TableCell>
                                            <TableCell className="text-center text-xs font-black bg-primary/10 text-slate-900">{totals.grandTotal}</TableCell>
                                        </TableRow>
                                    )
                                })}
                            </TableBody>
                            <TableFooterComponent>
                                <TableRow className="font-black bg-slate-100 text-slate-900 uppercase text-[9px] border-t-2 border-slate-300">
                                    <TableCell className="border-r border-slate-200">GRAND TOTALS</TableCell>
                                    <TableCell className="text-center border-r border-slate-200">{grandTotals.newCases.male}</TableCell>
                                    <TableCell className="text-center border-r border-slate-200">{grandTotals.newCases.female}</TableCell>
                                    <TableCell className="text-center border-r border-slate-200 bg-primary/20 text-primary">{calculatedGrandTotals.newTotal}</TableCell>
                                    <TableCell className="text-center border-r border-slate-200">{grandTotals.followUp.male}</TableCell>
                                    <TableCell className="text-center border-r border-slate-200">{grandTotals.followUp.female}</TableCell>
                                    <TableCell className="text-center border-r border-slate-200 bg-primary/20 text-primary">{calculatedGrandTotals.followUpTotal}</TableCell>
                                    <TableCell className="text-center border-r border-slate-200">{calculatedGrandTotals.totalMale}</TableCell>
                                    <TableCell className="text-center border-r border-slate-200">{calculatedGrandTotals.totalFemale}</TableCell>
                                    <TableCell className="text-center bg-primary text-white text-[11px] font-black">{calculatedGrandTotals.grandTotal}</TableCell>
                                </TableRow>
                            </TableFooterComponent>
                        </Table>
                    </div>
                </section>

                <Separator />

                <section>
                    <h3 className="font-black text-xs text-accent uppercase tracking-widest mb-3 flex items-center gap-2">
                        <span className="h-2 w-2 bg-accent rounded-full animate-pulse" />
                        2. NCD Screening (Program Statistics)
                    </h3>
                    <div className="overflow-x-auto border border-slate-200 rounded-xl shadow-inner">
                        <Table>
                            <TableHeader className="bg-slate-800">
                                <TableRow className="hover:bg-transparent">
                                    <TableHead rowSpan={2} className="align-bottom border-r border-white/10 min-w-[180px] font-black text-white text-[10px] uppercase">SCREENING PROGRAM</TableHead>
                                    <TableHead colSpan={3} className="text-center border-r border-white/10 uppercase text-[9px] font-black text-slate-400 tracking-tighter">Current Month Screened</TableHead>
                                    <TableHead colSpan={3} className="text-center uppercase text-[9px] font-black text-slate-400 tracking-tighter">Cumulative Screened</TableHead>
                                </TableRow>
                                <TableRow className="hover:bg-transparent">
                                    <TableHead className="text-center w-[80px] border-r border-white/5 text-white font-black text-[9px]">MALE</TableHead>
                                    <TableHead className="text-center w-[80px] border-r border-white/5 text-white font-black text-[9px]">FEMALE</TableHead>
                                    <TableHead className="text-center w-[80px] border-r border-white/5 bg-white/5 font-black text-accent text-[10px]">TOTAL</TableHead>
                                    <TableHead className="text-center w-[80px] border-r border-white/5 text-white font-black text-[9px]">MALE</TableHead>
                                    <TableHead className="text-center w-[80px] border-r border-white/5 text-white font-black text-[9px]">FEMALE</TableHead>
                                    <TableHead className="text-center w-[80px] bg-accent font-black text-white text-[10px]">TOTAL</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {ncdScreeningCategories.map(disease => {
                                    const summary = ncdScreenings[disease] || { screened: { male: 0, female: 0 }, cumulative: { male: 0, female: 0 } };
                                    const totals = calculateNcdTotals(summary);
                                    return (
                                        <TableRow key={disease} className="hover:bg-accent/5 transition-colors h-10 border-slate-100">
                                            <TableCell className="font-black text-[10px] border-r border-slate-100 uppercase text-slate-700 bg-slate-50">{disease}</TableCell>
                                            <TableCell className="p-1 border-r border-slate-100"><Input className="h-8 text-center text-xs font-bold border-none" type="number" value={summary.screened?.male || 0} onChange={e => handleNcdScreeningChange(disease, 'screened', 'male', e.target.value)} /></TableCell>
                                            <TableCell className="p-1 border-r border-slate-100"><Input className="h-8 text-center text-xs font-bold border-none" type="number" value={summary.screened?.female || 0} onChange={e => handleNcdScreeningChange(disease, 'screened', 'female', e.target.value)} /></TableCell>
                                            <TableCell className="text-center text-xs font-black border-r border-slate-100 bg-accent/5 text-accent">{totals.screenedTotal}</TableCell>
                                            <TableCell className="p-1 border-r border-slate-100"><Input className="h-8 text-center text-xs font-bold border-none" type="number" value={summary.cumulative?.male || 0} onChange={e => handleNcdScreeningChange(disease, 'cumulative', 'male', e.target.value)} /></TableCell>
                                            <TableCell className="p-1 border-r border-slate-100"><Input className="h-8 text-center text-xs font-bold border-none" type="number" value={summary.cumulative?.female || 0} onChange={e => handleNcdScreeningChange(disease, 'cumulative', 'female', e.target.value)} /></TableCell>
                                            <TableCell className="text-center text-xs font-black bg-accent/10 text-slate-900">{totals.cumulativeTotal}</TableCell>
                                        </TableRow>
                                    )
                                })}
                            </TableBody>
                            <TableFooterComponent>
                                <TableRow className="font-black bg-slate-100 text-slate-900 uppercase text-[9px] border-t-2 border-slate-300">
                                    <TableCell className="border-r border-slate-200 text-accent">NCD TOTALS</TableCell>
                                    <TableCell className="text-center border-r border-slate-200">{ncdGrandTotals.screened.male}</TableCell>
                                    <TableCell className="text-center border-r border-slate-200">{ncdGrandTotals.screened.female}</TableCell>
                                    <TableCell className="text-center border-r border-slate-200 bg-accent/20 text-accent">{calculatedNcdGrandTotals.screenedTotal}</TableCell>
                                    <TableCell className="text-center border-r border-slate-200">{ncdGrandTotals.cumulative.male}</TableCell>
                                    <TableCell className="text-center border-r border-slate-200">{ncdGrandTotals.cumulative.female}</TableCell>
                                    <TableCell className="text-center bg-accent text-white text-[11px] font-black">{calculatedNcdGrandTotals.cumulativeTotal}</TableCell>
                                </TableRow>
                            </TableFooterComponent>
                        </Table>
                    </div>
                </section>
                
                <section className="p-6 border-2 border-dashed border-slate-200 rounded-2xl bg-muted/20">
                    <h4 className="font-black text-xs uppercase tracking-widest text-slate-500 mb-4">3. E-Sanjivani / Tele-consultation</h4>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                        <div className="space-y-1.5"><Label className="text-[10px] font-black uppercase text-slate-500">MALE</Label><Input className="h-11 font-black text-center text-lg border-slate-200 shadow-sm" type="number" value={teleConsultation.male || 0} onChange={e => handleTeleconsultationChange('male', e.target.value)} /></div>
                        <div className="space-y-1.5"><Label className="text-[10px] font-black uppercase text-slate-500">FEMALE</Label><Input className="h-11 font-black text-center text-lg border-slate-200 shadow-sm" type="number" value={teleConsultation.female || 0} onChange={e => handleTeleconsultationChange('female', e.target.value)} /></div>
                        <div className="space-y-1.5"><Label className="text-[10px] font-black uppercase text-slate-500">MONTHLY TOTAL</Label><Input className="h-11 font-black text-center text-xl bg-primary/10 border-primary/20 text-primary" value={(teleConsultation.male || 0) + (teleConsultation.female || 0)} readOnly /></div>
                    </div>
                </section>
            </div>
            <DialogFooter className="gap-2 sm:gap-0 border-t pt-6 bg-slate-50 -mx-6 px-6 -mb-6 pb-6 rounded-b-3xl">
                <Button variant="ghost" onClick={onCancel} className="font-black uppercase tracking-tight">Discard</Button>
                <Button onClick={handleSave} className="font-black uppercase tracking-widest shadow-xl shadow-primary/30 h-12 px-12">COMMIT SUMMARY DATA</Button>
            </DialogFooter>
        </DialogContent>
    );
};


export default function MonthlyOpdSummaryPage() {
    const router = useRouter();
    const { settings, isInitialSetup, updateOpdSummaries } = useAppContext();
    const [summaries, setSummaries] = useState<OPDMonthlySummary[]>(settings.opdSummaries || []);
    const [isDataLoaded, setIsDataLoaded] = useState(false);
    const [editingSummary, setEditingSummary] = useState<OPDMonthlySummary | null>(null);
    const [showForm, setShowForm] = useState(false);
    const [viewingSummary, setViewingSummary] = useState<OPDMonthlySummary | null>(null);
    const { toast } = useToast();
    
    useEffect(() => {
        setSummaries(settings.opdSummaries || []);
        setIsDataLoaded(true);
    }, [settings.opdSummaries]);


    const sortedSummaries = useMemo(() => {
        return [...summaries].sort((a,b) => (b.year - a.year) || (b.month - a.month));
    }, [summaries]);

    const handleSave = (data: Omit<OPDMonthlySummary, 'id'>) => {
        updateOpdSummaries(prev => {
            if (editingSummary) {
                return prev.map(s => s.id === editingSummary.id ? { ...s, ...data } : s);
            } else {
                return [{ ...data, id: `opd-${Date.now()}` }, ...prev];
            }
        });
        setShowForm(false);
        setEditingSummary(null);
        toast({ title: 'Record Committed Successfully'});
    };

    const handleDelete = (id: string) => {
        updateOpdSummaries(prev => prev.filter(s => s.id !== id));
        toast({ variant: 'destructive', title: 'Summary Removed' });
    };
    
     const handleExport = (formatType: 'pdf' | 'excel', summary: OPDMonthlySummary) => {
        const title = `Monthly OPD & Screening Summary`;
        const subtitle = `${format(new Date(summary.year, summary.month), 'MMMM yyyy')}`;
        const aamName = settings.aamCentreName || 'AAM Centre';
        const filename = `OPD_Summary_${summary.year}_${summary.month + 1}`;
        
        const data = diseaseCategories.map(disease => {
            const diseaseSummary = summary.diseaseSummaries[disease] || { newCases: { male: 0, female: 0 }, followUp: { male: 0, female: 0 }};
            const newCases = diseaseSummary.newCases || { male: 0, female: 0 };
            const followUp = diseaseSummary.followUp || { male: 0, female: 0 };
            const totals = {
                newTotal: (newCases.male || 0) + (newCases.female || 0),
                followUpTotal: (followUp.male || 0) + (followUp.female || 0),
                totalMale: (newCases.male || 0) + (followUp.male || 0),
                totalFemale: (newCases.female || 0) + (followUp.female || 0),
            }
            return {
                'Disease': disease,
                'New (M)': newCases.male || 0,
                'New (F)': newCases.female || 0,
                'New (T)': totals.newTotal,
                'Follow-up (M)': followUp.male || 0,
                'Follow-up (F)': followUp.female || 0,
                'Follow-up (T)': totals.followUpTotal,
                'Total (M)': totals.totalMale,
                'Total (F)': totals.totalFemale,
                'Total (T)': totals.totalMale + totals.totalFemale,
            }
        });
        
        data.push({
            'Disease': 'Tele-consultation',
            'New (M)': summary.teleConsultation?.male || 0,
            'New (F)': summary.teleConsultation?.female || 0,
            'New (T)': (summary.teleConsultation?.male || 0) + (summary.teleConsultation?.female || 0),
            'Follow-up (M)': 0, 'Follow-up (F)': 0, 'Follow-up (T)': 0,
            'Total (M)': summary.teleConsultation?.male || 0,
            'Total (F)': summary.teleConsultation?.female || 0,
            'Total (T)': (summary.teleConsultation?.male || 0) + (summary.teleConsultation?.female || 0),
        });
        
        const ncdData = ncdScreeningCategories.map(disease => {
            const screeningSummary = summary.ncdScreening?.[disease] || { screened: { male: 0, female: 0 }, cumulative: { male: 0, female: 0 }};
            return {
                'Program': disease,
                'Screened (M)': screeningSummary.screened.male || 0,
                'Screened (F)': screeningSummary.screened.female || 0,
                'Screened (T)': (screeningSummary.screened.male || 0) + (screeningSummary.screened.female || 0),
                'Cumulative (M)': screeningSummary.cumulative.male || 0,
                'Cumulative (F)': screeningSummary.cumulative.female || 0,
                'Cumulative (T)': (screeningSummary.cumulative.male || 0) + (screeningSummary.cumulative.female || 0),
            }
        });


        if (formatType === 'pdf') {
            const doc = new jsPDF({ orientation: 'landscape' });
            addFontAndSet(doc);
            const pageWidth = doc.internal.pageSize.getWidth();
            const pageHeight = doc.internal.pageSize.getHeight();

            // Border
            doc.setDrawColor(0);
            doc.setLineWidth(0.5);
            doc.rect(5, 5, pageWidth - 10, pageHeight - 10);
            doc.setLineWidth(0.1);
            doc.rect(6, 6, pageWidth - 12, pageHeight - 12);

            doc.setFont('PT Sans', 'bold');
            doc.setFontSize(18);
            doc.text(aamName.toUpperCase(), pageWidth / 2, 15, { align: 'center' });
            
            doc.setFont('PT Sans', 'normal');
            doc.setFontSize(12);
            doc.text(`PHC: ${settings.phcName} | ${title}`, pageWidth / 2, 22, { align: 'center' });
            doc.text(subtitle, pageWidth / 2, 28, { align: 'center' });

            (doc as any).autoTable({
                startY: 35,
                head: [Object.keys(data[0])],
                body: data.map(Object.values),
                theme: 'grid',
                headStyles: { font: 'PT Sans', fontStyle: 'bold', halign: 'center', fillColor: [30, 41, 59], fontSize: 8 },
                styles: { fontSize: 7, halign: 'center', font: 'PT Sans' }
            });

            if (summary.ncdScreening) {
                 (doc as any).autoTable({
                    startY: (doc as any).lastAutoTable.finalY + 10,
                    head: [Object.keys(ncdData[0])],
                    body: ncdData.map(Object.values),
                    theme: 'grid',
                    headStyles: { font: 'PT Sans', fontStyle: 'bold', halign: 'center', fillColor: [30, 41, 59], fontSize: 8 },
                    styles: { fontSize: 7, halign: 'center', font: 'PT Sans' }
                });
            }

            const footerText = `Report generated from AAM ${settings.aamCentreName} Health Track Pro System`;
            doc.setFontSize(7);
            doc.text(footerText, pageWidth - 15, pageHeight - 15, { align: 'right' });

            doc.save(`${filename}.pdf`);
        } else {
            const opd_ws = XLSX.utils.json_to_sheet(data);
            const wb = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(wb, opd_ws, "OPD Summary");
            if(summary.ncdScreening) {
                const ncd_ws = XLSX.utils.json_to_sheet(ncdData);
                XLSX.utils.book_append_sheet(wb, ncd_ws, "NCD Screening");
            }
            XLSX.writeFile(wb, `${filename}.xlsx`);
        }
        toast({ title: 'Export Generated'});
    };


    if (isInitialSetup || !isDataLoaded) {
        return <SetupScreen />;
    }

    return (
        <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                    <Button variant="default" size="lg" className="h-12 w-12 p-0 shadow-lg" onClick={() => router.back()}>
                        <ArrowLeft className="h-6 w-6" />
                    </Button>
                    <div>
                        <h2 className="text-3xl font-black tracking-tighter uppercase text-slate-800">OPD & Screening Registry</h2>
                        <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.3em] opacity-60">Consolidated Monthly Records</p>
                    </div>
                </div>
                <Button onClick={() => { setEditingSummary(null); setShowForm(true); }} className="font-black uppercase tracking-tight shadow-lg shadow-primary/20 h-11 px-8">
                    <PlusCircle className="mr-2 h-4 w-4"/>NEW MONTH ENTRY
                </Button>
            </div>

             <Card className="border-none shadow-2xl overflow-hidden rounded-2xl bg-white">
                <CardHeader className="bg-slate-800 text-white border-b border-slate-700">
                    <CardTitle className="flex items-center gap-2 text-lg font-black tracking-tighter uppercase">
                        <ClipboardList className="text-primary h-5 w-5"/> Recorded Submissions
                    </CardTitle>
                    <CardDescription className="text-slate-400 text-[10px] font-bold uppercase tracking-widest">Select a month to view detailed statistics</CardDescription>
                </CardHeader>
                <CardContent className="p-0">
                    <Accordion type="single" collapsible className="w-full">
                        {sortedSummaries.map(summary => (
                            <AccordionItem value={summary.id} key={summary.id} className="border-b last:border-0 hover:bg-slate-50 transition-all group">
                                <AccordionTrigger className="hover:no-underline py-6 px-6">
                                    <div className="flex justify-between w-full pr-4 items-center">
                                        <div className="text-left">
                                            <p className="font-black text-xl text-slate-800 uppercase tracking-tighter group-hover:text-primary transition-colors">
                                                {format(new Date(summary.year, summary.month), 'MMMM yyyy')}
                                            </p>
                                            <div className="flex gap-2 mt-1">
                                                <Badge variant="outline" className="text-[9px] font-black border-slate-200 bg-white text-slate-500 uppercase">
                                                    {Object.values(summary.diseaseSummaries).reduce((acc, s) => {
                                                        const newCases = s.newCases || { male: 0, female: 0 };
                                                        const followUp = s.followUp || { male: 0, female: 0 };
                                                        return acc + (newCases.male || 0) + (newCases.female || 0) + (followUp.male || 0) + (followUp.female || 0);
                                                    }, 0)} OPD
                                                </Badge>
                                                <Badge variant="outline" className="text-[9px] font-black border-accent/20 bg-accent/5 text-accent uppercase">
                                                    {Object.values(summary.ncdScreening || {}).reduce((acc, s) => acc + (s.screened.male || 0) + (s.screened.female || 0), 0)} SCREENED
                                                </Badge>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                                            <Button variant="ghost" size="icon" className="h-9 w-9 text-slate-400 hover:text-primary hover:bg-primary/5 rounded-full" onClick={() => setViewingSummary(summary)} title="Quick View"><Eye className="h-4 w-4"/></Button>
                                            <Button variant="ghost" size="icon" className="h-9 w-9 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-full" onClick={() => {setEditingSummary(summary); setShowForm(true);}} title="Edit Data"><Edit className="h-4 w-4"/></Button>
                                            <DropdownMenu>
                                                <DropdownMenuTrigger asChild>
                                                    <Button variant="ghost" size="icon" className="h-9 w-9 text-slate-400 hover:text-slate-900 hover:bg-slate-100 rounded-full" title="Export Options"><FileDown className="h-4 w-4"/></Button>
                                                </DropdownMenuTrigger>
                                                <DropdownMenuContent align="end" className="rounded-xl border-none shadow-xl">
                                                    <DropdownMenuItem onClick={() => handleExport('pdf', summary)} className="font-bold text-xs uppercase tracking-tight"><FileText className="mr-2 h-3.5 w-3.5 text-primary"/>Download PDF</DropdownMenuItem>
                                                    <DropdownMenuItem onClick={() => handleExport('excel', summary)} className="font-bold text-xs uppercase tracking-tight"><FileSpreadsheet className="mr-2 h-3.5 w-3.5 text-green-600"/>Download Excel</DropdownMenuItem>
                                                </DropdownMenuContent>
                                            </DropdownMenu>
                                            <AlertDialog>
                                                <AlertDialogTrigger asChild><Button variant="ghost" size="icon" className="h-9 w-9 text-slate-400 hover:text-destructive hover:bg-destructive/5 rounded-full" title="Delete"><Trash2 className="h-4 w-4"/></Button></AlertDialogTrigger>
                                                <AlertDialogContent className="rounded-2xl border-none shadow-2xl">
                                                    <AlertDialogHeader><AlertDialogTitle className="font-black uppercase text-destructive tracking-tighter">Remove Monthly Record?</AlertDialogTitle><AlertDialogDescription className="font-bold text-slate-600">This will permanently delete the summary for {format(new Date(summary.year, summary.month), 'MMMM yyyy')}. This action cannot be reversed.</AlertDialogDescription></AlertDialogHeader>
                                                    <AlertDialogFooter><AlertDialogCancel className="font-bold rounded-xl">Cancel</AlertDialogCancel><AlertDialogAction onClick={() => handleDelete(summary.id)} className="bg-destructive font-black rounded-xl uppercase tracking-widest text-[10px]">DELETE PERMANENTLY</AlertDialogAction></AlertDialogFooter>
                                                </AlertDialogContent>
                                            </AlertDialog>
                                        </div>
                                    </div>
                                </AccordionTrigger>
                                <AccordionContent className="px-6 pb-6 pt-2">
                                    <div className="bg-slate-50 rounded-2xl p-6 border border-slate-100 grid grid-cols-1 md:grid-cols-3 gap-6 shadow-inner">
                                        <div className="space-y-1">
                                            <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">OPD Total</p>
                                            <p className="text-3xl font-black text-slate-800 tracking-tighter leading-none">
                                                {Object.values(summary.diseaseSummaries).reduce((acc, s) => acc + (s.newCases.male + s.newCases.female + s.followUp.male + s.followUp.female), 0) + (summary.teleConsultation?.male || 0) + (summary.teleConsultation?.female || 0)}
                                            </p>
                                        </div>
                                        <div className="space-y-1">
                                            <p className="text-[9px] font-black text-accent uppercase tracking-widest">NCD Screening</p>
                                            <p className="text-3xl font-black text-accent tracking-tighter leading-none">
                                                {Object.values(summary.ncdScreening || {}).reduce((acc, s) => acc + s.screened.male + s.screened.female, 0)}
                                            </p>
                                        </div>
                                        <div className="flex items-center justify-end">
                                            <Button variant="outline" className="font-black text-[10px] uppercase tracking-widest border-2 h-9 px-6" onClick={() => setViewingSummary(summary)}>FULL BREAKDOWN</Button>
                                        </div>
                                    </div>
                                </AccordionContent>
                            </AccordionItem>
                        ))}
                    </Accordion>
                     {sortedSummaries.length === 0 && (
                        <div className="text-center py-32 text-muted-foreground flex flex-col items-center opacity-20">
                            <ClipboardList className="h-20 w-20 mb-4" />
                            <p className="font-black text-xl uppercase tracking-tighter">No Summary Records Found</p>
                        </div>
                     )}
                </CardContent>
             </Card>
            
            {(showForm || editingSummary) && (
                <Dialog open={showForm || !!editingSummary} onOpenChange={(open) => { if(!open) { setShowForm(false); setEditingSummary(null); }}}>
                    <SummaryForm onSave={handleSave} onCancel={() => { setShowForm(false); setEditingSummary(null); }} summaryToEdit={editingSummary}/>
                </Dialog>
            )}

            {viewingSummary && (
                 <Dialog open={!!viewingSummary} onOpenChange={() => setViewingSummary(null)}>
                    <DialogContent className="max-w-5xl w-[95vw] rounded-3xl border-none shadow-2xl bg-white p-0 overflow-hidden">
                        <DialogHeader className="bg-slate-800 text-white p-8 space-y-1 text-left">
                            <DialogTitleComponent className="font-black text-3xl tracking-tighter uppercase leading-none">Monthly Data Insight</DialogTitleComponent>
                            <DialogDescription className="font-bold text-primary text-sm tracking-widest">{format(new Date(viewingSummary.year, viewingSummary.month), 'MMMM yyyy')} | {settings.aamCentreName}</DialogDescription>
                        </DialogHeader>
                         <div className="max-h-[65vh] overflow-y-auto p-8 space-y-10 scrollbar-hide">
                            <section>
                                <h3 className="font-black text-[10px] uppercase tracking-[0.2em] text-primary border-b-2 border-primary/10 pb-2 mb-4">1. OPD Disease Breakdown</h3>
                                <div className="rounded-xl border border-slate-100 overflow-hidden shadow-sm">
                                    <Table>
                                        <TableHeader className="bg-slate-50">
                                            <TableRow className="h-10 hover:bg-transparent">
                                                <TableHead className="font-black border-r border-slate-200 text-[9px] uppercase">DISEASE</TableHead>
                                                <TableHead className="text-center border-r border-slate-200 font-black text-[9px] uppercase">NEW (M/F)</TableHead>
                                                <TableHead className="text-center border-r border-slate-200 font-black text-[9px] uppercase">F/UP (M/F)</TableHead>
                                                <TableHead className="text-center font-black bg-primary/5 text-primary text-[10px] uppercase">TOTAL</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {Object.entries(viewingSummary.diseaseSummaries).map(([disease, summary]) => {
                                                const totals = {
                                                    new: (summary.newCases?.male || 0) + (summary.newCases?.female || 0),
                                                    fup: (summary.followUp?.male || 0) + (summary.followUp?.female || 0)
                                                }
                                                return (
                                                    <TableRow key={disease} className="border-b border-slate-50 h-9">
                                                        <TableCell className="font-bold text-[10px] border-r border-slate-50 uppercase text-slate-600">{disease}</TableCell>
                                                        <TableCell className="text-center text-[10px] font-mono border-r border-slate-50">{summary.newCases?.male} / {summary.newCases?.female} ({totals.new})</TableCell>
                                                        <TableCell className="text-center text-[10px] font-mono border-r border-slate-50">{summary.followUp?.male} / {summary.followUp?.female} ({totals.fup})</TableCell>
                                                        <TableCell className="text-center text-xs font-black bg-primary/5 text-primary">{totals.new + totals.fup}</TableCell>
                                                    </TableRow>
                                                )
                                            })}
                                            <TableRow className="bg-slate-50 font-black h-10 border-t-2 border-slate-200">
                                                <TableCell className="border-r border-slate-200 text-[10px]">TELE-CONSULTATION</TableCell>
                                                <TableCell className="text-center border-r border-slate-200 text-[10px]">{viewingSummary.teleConsultation?.male} / {viewingSummary.teleConsultation?.female}</TableCell>
                                                <TableCell colSpan={2} className="text-center text-sm tracking-tighter bg-primary text-white">MONTHLY GRAND TOTAL: {Object.values(viewingSummary.diseaseSummaries).reduce((a,s)=>a+(s.newCases.male+s.newCases.female+s.followUp.male+s.followUp.female),0) + viewingSummary.teleConsultation.male + viewingSummary.teleConsultation.female}</TableCell>
                                            </TableRow>
                                        </TableBody>
                                    </Table>
                                </div>
                            </section>

                             {viewingSummary.ncdScreening && (
                                <section>
                                    <h3 className="font-black text-[10px] uppercase tracking-[0.2em] text-accent border-b-2 border-accent/10 pb-2 mb-4">2. Screening Statistics</h3>
                                    <div className="rounded-xl border border-slate-100 overflow-hidden shadow-sm">
                                        <Table>
                                            <TableHeader className="bg-slate-50">
                                                <TableRow className="h-10 hover:bg-transparent">
                                                    <TableHead className="font-black border-r border-slate-200 text-[9px] uppercase">PROGRAM</TableHead>
                                                    <TableHead className="text-center border-r border-slate-200 font-black text-[9px] uppercase text-accent">SCREENED (M/F)</TableHead>
                                                    <TableHead className="text-center font-black bg-accent/5 text-accent text-[10px] uppercase">MONTH TOTAL</TableHead>
                                                    <TableHead className="text-center font-black bg-slate-100 text-slate-900 text-[10px] uppercase">CUMULATIVE</TableHead>
                                                </TableRow>
                                            </TableHeader>
                                            <TableBody>
                                                {Object.entries(viewingSummary.ncdScreening).map(([disease, summary]) => {
                                                    const currentTotal = (summary.screened?.male || 0) + (summary.screened?.female || 0);
                                                    const cumTotal = (summary.cumulative?.male || 0) + (summary.cumulative?.female || 0);
                                                    return (
                                                        <TableRow key={disease} className="border-b border-slate-50 h-9">
                                                            <TableCell className="font-bold text-[10px] border-r border-slate-50 uppercase text-slate-600">{disease}</TableCell>
                                                            <TableCell className="text-center text-[10px] font-mono border-r border-slate-50">{summary.screened?.male} / {summary.screened?.female}</TableCell>
                                                            <TableCell className="text-center text-xs font-black bg-accent/5 text-accent">{currentTotal}</TableCell>
                                                            <TableCell className="text-center text-xs font-black bg-slate-50">{cumTotal}</TableCell>
                                                        </TableRow>
                                                    )
                                                })}
                                            </TableBody>
                                        </Table>
                                    </div>
                                </section>
                            )}
                         </div>
                         <DialogFooter className="bg-slate-50 p-6 border-t border-slate-200 flex flex-row justify-between items-center">
                             <Button variant="ghost" onClick={() => setViewingSummary(null)} className="font-black text-[10px] uppercase tracking-widest">Close View</Button>
                             <Button onClick={() => handleExport('pdf', viewingSummary)} className="font-black uppercase tracking-widest px-8 shadow-lg shadow-primary/30 h-11"><FileText className="mr-2 h-4 w-4"/>DOWNLOAD OFFICIAL PDF</Button>
                         </DialogFooter>
                    </DialogContent>
                 </Dialog>
            )}
        </div>
    );
}
