
"use client";

import React, { useState, useMemo, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowLeft, PlusCircle, Trash2, Edit, Save, FileDown, Eye, FileText, FileSpreadsheet, Search, CheckCircle2, ListChecks, Calendar, X, MoreHorizontal, ShieldCheck, Trash } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useToast } from '@/hooks/use-toast';
import { useAppContext } from '@/context/app-context';
import type { BreedingSiteDestroyedEntry } from '@/lib/types';
import { format, parseISO, getYear } from 'date-fns';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Dialog, DialogContent, DialogHeader, DialogTitle as DialogTitleModal, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import * as XLSX from 'xlsx';
import { addFontAndSet } from '@/lib/fonts/PTSans-Regular-normal';
import { cn } from '@/lib/utils';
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
import { Loader } from '@/components/loader';

const monthsList = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
];

const currentYear = getYear(new Date());
const years = Array.from({ length: 10 }, (_, i) => currentYear - i);

const StatItem = ({ label, value, color }: { label: string, value: string | number, color: string }) => (
    <div className="space-y-1">
        <p className="text-[10px] font-bold uppercase opacity-50 tracking-wider leading-none">{label}</p>
        <p className={cn("text-2xl font-black tracking-tighter leading-none mt-0.5", color)}>{value.toLocaleString()}</p>
    </div>
);

const SummaryMiniItem = ({ label, value }: { label: string, value: string | number }) => (
    <div className="text-center">
        <p className="text-[8px] font-black uppercase tracking-widest opacity-60 leading-none">{label}</p>
        <p className="text-lg font-black tracking-tighter mt-0.5 leading-none">{value.toLocaleString()}</p>
    </div>
);

const EntryForm = ({ onSave, onCancel, initialData }: { onSave: (d: any) => void, onCancel: () => void, initialData?: BreedingSiteDestroyedEntry | null }) => {
    const [year, setYear] = useState(initialData?.year || currentYear);
    const [month, setMonth] = useState(initialData?.month || 0);
    const [screened, setScreened] = useState(initialData?.containersScreened || 0);
    const [positive, setPositive] = useState(initialData?.positiveFound || 0);
    const [notices, setNotices] = useState(initialData?.noticesIssued || 0);
    const [fine, setFine] = useState(initialData?.fineAmount || 0);
    const [remarks, setRemarks] = useState(initialData?.remarks || '');

    return (
        <div className="space-y-6 bg-white">
            <div className="grid grid-cols-2 gap-6">
                <div className="space-y-1.5">
                    <Label className="text-[10px] font-black uppercase text-slate-500 leading-none ml-1">Selection Year</Label>
                    <Select value={String(year)} onValueChange={v => setYear(Number(v))}>
                        <SelectTrigger className="h-11 font-bold border-slate-200"><SelectValue /></SelectTrigger>
                        <SelectContent className="rounded-xl">
                            {years.map(y => <SelectItem key={y} value={String(y)} className="font-bold">{y}</SelectItem>)}
                        </SelectContent>
                    </Select>
                </div>
                <div className="space-y-1.5">
                    <Label className="text-[10px] font-black uppercase text-slate-500 leading-none ml-1">Selection Month</Label>
                    <Select value={String(month)} onValueChange={v => setMonth(Number(v))}>
                        <SelectTrigger className="h-11 font-bold border-slate-200"><SelectValue /></SelectTrigger>
                        <SelectContent className="rounded-xl">
                            {monthsList.map((m, i) => <SelectItem key={i} value={String(i)} className="font-bold uppercase text-[10px]">{m}</SelectItem>)}
                        </SelectContent>
                    </Select>
                </div>
            </div>

            <Separator />

            <div className="grid grid-cols-2 gap-6">
                <div className="space-y-1.5">
                    <Label className="text-[10px] font-black uppercase text-slate-500 leading-none ml-1">Containers Screened</Label>
                    <Input type="number" value={screened} onChange={e => setScreened(Number(e.target.value))} className="h-11 font-black text-lg shadow-inner" />
                </div>
                <div className="space-y-1.5">
                    <Label className="text-[10px] font-black uppercase text-rose-500 leading-none ml-1">Positive Found</Label>
                    <Input type="number" value={positive} onChange={e => setPositive(Number(e.target.value))} className="h-11 font-black text-lg text-rose-600 border-rose-100 shadow-inner" />
                </div>
            </div>

            <div className="grid grid-cols-2 gap-6">
                <div className="space-y-1.5">
                    <Label className="text-[10px] font-black uppercase text-amber-500 leading-none ml-1">Notices Issued</Label>
                    <Input type="number" value={notices} onChange={e => setNotices(Number(e.target.value))} className="h-11 font-black text-lg text-amber-600 border-amber-100 shadow-inner" />
                </div>
                <div className="space-y-1.5">
                    <Label className="text-[10px] font-black uppercase text-green-600 leading-none ml-1">Fine Collected (Rs.)</Label>
                    <Input type="number" value={fine} onChange={e => setFine(Number(e.target.value))} className="h-11 font-black text-lg text-green-600 border-green-100 shadow-inner" />
                </div>
            </div>

            <div className="space-y-1.5">
                <Label className="text-[10px] font-black uppercase text-slate-500 leading-none ml-1">Operational Remarks</Label>
                <Textarea value={remarks} onChange={e => setRemarks(e.target.value)} placeholder="Enter details or clinical notes..." className="font-medium min-h-[100px] border-slate-200" />
            </div>

            <DialogFooter className="bg-slate-50 p-6 -mx-8 -mb-8 border-t flex justify-end gap-3">
                <Button variant="ghost" onClick={onCancel} className="font-black uppercase text-[10px]">Cancel</Button>
                <Button onClick={() => onSave({ year, month, containersScreened: screened, positiveFound: positive, noticesIssued: notices, fineAmount: fine, remarks })} className="font-black uppercase tracking-widest shadow-xl shadow-primary/30 h-12 px-12 rounded-2xl leading-none">COMMIT DATA</Button>
            </DialogFooter>
        </div>
    );
};

export default function BreedingSiteDestroyedPage() {
    const router = useRouter();
    const { toast } = useToast();
    const { settings, updateBreedingSiteDestroyedEntries, isInitialSetup } = useAppContext();
    
    const [selectedYear, setSelectedYear] = useState(currentYear);
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedMonthIds, setSelectedMonthIds] = useState<string[]>([]);
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [editingEntry, setEditingEntry] = useState<BreedingSiteDestroyedEntry | null>(null);
    const [viewingEntry, setViewingEntry] = useState<BreedingSiteDestroyedEntry | null>(null);

    const allEntries = useMemo(() => settings.breedingSiteDestroyedEntries || [], [settings.breedingSiteDestroyedEntries]);

    const activeYearEntries = useMemo(() => {
        return allEntries.filter(e => e.year === selectedYear).sort((a,b) => a.month - b.month);
    }, [allEntries, selectedYear]);

    const filteredEntries = useMemo(() => {
        if (!searchTerm) return activeYearEntries;
        const term = searchTerm.toLowerCase();
        return activeYearEntries.filter(e => monthsList[e.month].toLowerCase().includes(term));
    }, [activeYearEntries, searchTerm]);

    const yearlyTotal = useMemo(() => {
        return activeYearEntries.reduce((acc, curr) => ({
            screened: acc.screened + curr.containersScreened,
            positive: acc.positive + curr.positiveFound,
            notices: acc.notices + curr.noticesIssued,
            fine: acc.fine + curr.fineAmount
        }), { screened: 0, positive: 0, notices: 0, fine: 0 });
    }, [activeYearEntries]);

    const selectedTotal = useMemo(() => {
        const selected = activeYearEntries.filter(e => selectedMonthIds.includes(e.id));
        return selected.reduce((acc, curr) => ({
            screened: acc.screened + curr.containersScreened,
            positive: acc.positive + curr.positiveFound,
            notices: acc.notices + curr.noticesIssued,
            fine: acc.fine + curr.fineAmount
        }), { screened: 0, positive: 0, notices: 0, fine: 0 });
    }, [activeYearEntries, selectedMonthIds]);

    const handleSave = (data: Partial<BreedingSiteDestroyedEntry>) => {
        if (editingEntry) {
            updateBreedingSiteDestroyedEntries(prev => prev.map(e => e.id === editingEntry.id ? ({ ...editingEntry, ...data, updatedAt: new Date().toISOString() } as BreedingSiteDestroyedEntry) : e));
            toast({ title: "Registry Updated" });
        } else {
            const exists = allEntries.find(e => e.year === data.year && e.month === data.month);
            if (exists) {
                toast({ variant: 'destructive', title: 'Data Exists', description: `Record for ${monthsList[data.month!]} ${data.year} already exists.` });
                return;
            }
            const newEntry: BreedingSiteDestroyedEntry = {
                ...data,
                id: `bsd-${Date.now()}`,
                aamCentreId: settings.aamCentreId!,
                updatedAt: new Date().toISOString()
            } as BreedingSiteDestroyedEntry;
            updateBreedingSiteDestroyedEntries(prev => [...(prev || []), newEntry]);
            toast({ title: "Month Indexed" });
        }
        setIsFormOpen(false);
        setEditingEntry(null);
    };

    const handleDelete = (id: string) => {
        updateBreedingSiteDestroyedEntries(prev => prev.filter(e => e.id !== id));
        setSelectedMonthIds(prev => prev.filter(mid => mid !== id));
        toast({ title: "Record Purged", variant: 'destructive' });
    };

    const handleToggleMonth = (id: string) => {
        setSelectedMonthIds(prev => 
            prev.includes(id) ? prev.filter(mid => mid !== id) : [...prev, id]
        );
    };

    const handleSelectAll = (checked: boolean) => {
        if (checked) {
            setSelectedMonthIds(filteredEntries.map(e => e.id));
        } else {
            setSelectedMonthIds([]);
        }
    };

    const handleExport = (formatType: 'pdf' | 'excel', singleEntry?: BreedingSiteDestroyedEntry) => {
        const dataToExport = singleEntry ? [singleEntry] : activeYearEntries.filter(e => selectedMonthIds.length > 0 ? selectedMonthIds.includes(e.id) : true);
        if (dataToExport.length === 0) return;

        const filename = singleEntry 
            ? `BREEDING_SITE_VOUCHER_${monthsList[singleEntry.month]}_${singleEntry.year}`
            : `BREEDING_SITE_REGISTRY_${selectedYear}`;

        if (formatType === 'pdf') {
            const doc = new jsPDF();
            addFontAndSet(doc);
            const pageWidth = doc.internal.pageSize.getWidth();
            const pageHeight = doc.internal.pageSize.getHeight();

            const drawFrame = () => {
                doc.setDrawColor(30, 41, 59);
                doc.setLineWidth(0.5);
                doc.rect(5, 5, pageWidth - 10, pageHeight - 10);
                doc.setLineWidth(0.1);
                doc.rect(6, 6, pageWidth - 12, pageHeight - 12);
            };

            if (singleEntry) {
                drawFrame();
                doc.setFontSize(18).setFont('helvetica', 'bold');
                doc.text("BREEDING SITE SURVEILLANCE VOUCHER", pageWidth / 2, 15, { align: 'center' });
                doc.setFontSize(10).setFont('helvetica', 'normal').setTextColor(100);
                doc.text(`Official Protocol Audit | ${settings.aamCentreName}`, pageWidth / 2, 22, { align: 'center' });
                
                doc.setFontSize(12).setFont('helvetica', 'bold').setTextColor(0);
                doc.text(`PERIOD: ${monthsList[singleEntry.month].toUpperCase()} ${singleEntry.year}`, 15, 40);
                
                doc.setDrawColor(200);
                doc.line(15, 45, pageWidth - 15, 45);

                (doc as any).autoTable({
                    startY: 55,
                    margin: { left: 15, right: 15 },
                    body: [
                        ['Total Containers Screened', singleEntry.containersScreened],
                        ['Positive Containers Found', singleEntry.positiveFound],
                        ['NVBDCP Notices Issued', singleEntry.noticesIssued],
                        ['Total Fine Amount Collected', `Rs. ${singleEntry.fineAmount}`],
                        ['Clinical Remarks', singleEntry.remarks || 'No remarks provided.'],
                    ],
                    theme: 'grid',
                    styles: { font: 'helvetica', fontSize: 11, cellPadding: 5 },
                    columnStyles: { 0: { fontStyle: 'bold', cellWidth: 70, fillColor: [245, 247, 250] } }
                });
            } else {
                doc.setFontSize(18).setFont('helvetica', 'bold');
                doc.text("BREEDING SITE DESTRUCTION MASTER REGISTRY", pageWidth / 2, 15, { align: 'center' });
                doc.setFontSize(10).setFont('helvetica', 'normal');
                doc.text(`${settings.aamCentreName} | PHC: ${settings.phcName} | YEAR: ${selectedYear}`, pageWidth / 2, 22, { align: 'center' });

                (doc as any).autoTable({
                    startY: 30,
                    head: [['MONTH', 'SCREENED', 'POSITIVE', 'NOTICES', 'FINE (RS)']],
                    body: dataToExport.map(e => [monthsList[e.month].toUpperCase(), e.containersScreened, e.positiveFound, e.noticesIssued, e.fineAmount]),
                    theme: 'grid',
                    headStyles: { fillColor: [30, 41, 59], fontSize: 9, halign: 'center' },
                    styles: { fontSize: 8, font: 'helvetica', halign: 'center' },
                    didDrawPage: () => drawFrame()
                });
            }

            const footerText = `System Generated Satellite Report | ${format(new Date(), 'PPP')}`;
            doc.setFontSize(7).setTextColor(150);
            doc.text(footerText, pageWidth - 15, pageHeight - 15, { align: 'right' });
            doc.save(`${filename}.pdf`);
        } else {
            const worksheet = XLSX.utils.json_to_sheet(dataToExport.map(e => ({
                MONTH: monthsList[e.month], SCREENED: e.containersScreened, POSITIVE: e.positiveFound, NOTICES: e.noticesIssued, FINE: e.fineAmount
            })));
            const workbook = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(workbook, worksheet, "Records");
            XLSX.writeFile(workbook, `${filename}.xlsx`);
        }
        toast({ title: 'Export Generated' });
    };

    if (isInitialSetup) return <SetupScreen />;

    return (
        <div className="flex-1 space-y-6 p-4 md:p-8 pt-6 bg-slate-50/30 overflow-x-hidden max-w-full min-h-screen">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-2">
                <div className="flex items-center gap-4">
                    <Button variant="default" size="lg" className="h-12 w-12 p-0 shadow-lg" onClick={() => router.back()}>
                        <ArrowLeft className="h-6 w-6" />
                    </Button>
                    <div className="flex flex-col">
                        <h2 className="text-3xl font-black tracking-tighter uppercase text-slate-800 leading-none">Breeding Control</h2>
                        <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.3em] opacity-60 mt-0.5 leading-none">Source Reduction & Compliance Registry</p>
                    </div>
                </div>
                <div className="flex gap-2 w-full md:w-auto">
                    <Badge variant="outline" className="h-8 px-3 border-2 border-primary/20 bg-white flex items-center gap-2">
                        <ShieldCheck className="h-3.5 w-3.5 text-primary" />
                        <span className="font-black text-[9px] uppercase tracking-widest text-slate-600 leading-none">Protocol v5.0 Active</span>
                    </Badge>
                    <Button onClick={() => { setEditingEntry(null); setIsFormOpen(true); }} className="font-black uppercase tracking-widest shadow-xl shadow-primary/30 h-11 px-8 rounded-2xl leading-none">
                        <PlusCircle className="mr-2 h-4 w-4"/>INDEX MONTHLY DATA
                    </Button>
                </div>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-4 gap-6">
                <div className="xl:col-span-1 space-y-6">
                    <Card className="border-none shadow-xl rounded-3xl bg-slate-800 text-white overflow-hidden relative p-8 h-full">
                        <div className="absolute top-0 right-0 p-8 opacity-10"><Calendar className="h-20 w-20"/></div>
                        <p className="text-[9px] font-black uppercase tracking-widest opacity-60 leading-none">Yearly Audit: {selectedYear}</p>
                        <h3 className="text-3xl font-black tracking-tighter mt-1.5 border-b border-white/10 pb-4 leading-none">Master Totals</h3>
                        
                        <div className="space-y-6 mt-6">
                            <StatItem label="Total Screened" value={yearlyTotal.screened} color="text-primary" />
                            <StatItem label="Positive Found" value={yearlyTotal.positive} color="text-rose-500" />
                            <StatItem label="Notices Issued" value={yearlyTotal.notices} color="text-amber-500" />
                            <StatItem label="Fines Collected" value={`Rs. ${yearlyTotal.fine}`} color="text-green-500" />
                        </div>
                    </Card>
                </div>

                <div className="xl:col-span-3 space-y-6">
                    {selectedMonthIds.length > 0 && (
                        <Card className="border-none shadow-2xl rounded-3xl bg-primary text-white overflow-hidden animate-in slide-in-from-top-4">
                            <div className="p-6 flex wrap items-center justify-between gap-6">
                                <div className="flex items-center gap-4">
                                    <div className="h-12 w-12 rounded-2xl bg-white/20 flex items-center justify-center">
                                        <ListChecks className="h-6 w-6"/>
                                    </div>
                                    <div className="flex flex-col">
                                        <p className="text-[9px] font-black uppercase tracking-widest opacity-70 leading-none">{selectedMonthIds.length} MONTHS SELECTED</p>
                                        <h4 className="text-xl font-black uppercase tracking-tight leading-none mt-1">Consolidated Summary</h4>
                                    </div>
                                </div>
                                <div className="flex flex-wrap gap-8">
                                    <SummaryMiniItem label="SCREENED" value={selectedTotal.screened} />
                                    <SummaryMiniItem label="POSITIVE" value={selectedTotal.positive} />
                                    <SummaryMiniItem label="NOTICES" value={selectedTotal.notices} />
                                    <SummaryMiniItem label="FINES (RS)" value={selectedTotal.fine} />
                                </div>
                                <Button variant="ghost" size="icon" className="text-white hover:bg-white/10 rounded-full h-10 w-10" onClick={() => setSelectedMonthIds([])}><X className="h-5 w-5"/></Button>
                            </div>
                        </Card>
                    )}

                    <Card className="border-none shadow-xl rounded-[2.5rem] overflow-hidden bg-white min-h-[500px]">
                        <CardHeader className="bg-slate-800 text-white p-8">
                            <div className="flex flex-col sm:flex-row justify-between items-center gap-6">
                                <CardTitle className="text-sm font-black uppercase tracking-widest">Active Residential Index</CardTitle>
                                <div className="flex flex-wrap gap-3 w-full md:w-auto">
                                    <div className="relative flex-1 md:w-72">
                                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                                        <Input
                                            placeholder="Filter months..."
                                            className="pl-10 h-11 bg-slate-700/50 border-none text-white font-bold text-xs rounded-xl placeholder:text-slate-500"
                                            value={searchTerm}
                                            onChange={(e) => setSearchTerm(e.target.value)}
                                        />
                                    </div>
                                    <Select value={String(selectedYear)} onValueChange={v => setSelectedYear(Number(v))}>
                                        <SelectTrigger className="w-full sm:w-[120px] bg-slate-700/50 border-none text-white font-bold h-11 rounded-xl"><SelectValue /></SelectTrigger>
                                        <SelectContent className="rounded-xl">
                                            {years.map(y => <SelectItem key={y} value={String(y)} className="font-bold">{y}</SelectItem>)}
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>
                        </CardHeader>
                        <CardContent className="p-0">
                            <div className="overflow-x-auto scrollbar-hide">
                                <Table>
                                    <TableHeader className="bg-slate-50">
                                        <TableRow className="h-12 border-slate-100">
                                            <TableHead className="w-12 text-center p-0">
                                                <Checkbox 
                                                    checked={selectedMonthIds.length === filteredEntries.length && filteredEntries.length > 0}
                                                    onCheckedChange={handleSelectAll}
                                                    className="h-4 w-4 rounded border-2"
                                                />
                                            </TableHead>
                                            <TableHead className="font-black text-[10px] uppercase text-slate-500 border-r border-slate-100">MONTH ENTITY</TableHead>
                                            <TableHead className="text-center font-black text-[10px] uppercase border-r border-slate-100">SCREENED</TableHead>
                                            <TableHead className="text-center font-black text-[10px] uppercase border-r border-slate-100">POSITIVE</TableHead>
                                            <TableHead className="text-center font-black text-[10px] uppercase border-r border-slate-100">NOTICES</TableHead>
                                            <TableHead className="text-center font-black text-[10px] uppercase border-r border-slate-100">FINE (RS)</TableHead>
                                            <TableHead className="text-right font-black text-[10px] uppercase text-slate-500 pr-8">MANAGE</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {filteredEntries.length > 0 ? filteredEntries.map(entry => (
                                            <TableRow key={entry.id} className={cn(
                                                "h-16 transition-all border-slate-50",
                                                selectedMonthIds.includes(entry.id) ? "bg-primary/5" : "hover:bg-slate-50"
                                            )}>
                                                <TableCell className="text-center p-0">
                                                    <Checkbox 
                                                        checked={selectedMonthIds.includes(entry.id)}
                                                        onCheckedChange={() => handleToggleMonth(entry.id)}
                                                        className="h-4 w-4 rounded border-2"
                                                    />
                                                </TableCell>
                                                <TableCell className="border-r border-slate-50">
                                                    <p className="font-black text-xs uppercase text-slate-800 tracking-tight leading-none">{monthsList[entry.month]}</p>
                                                    <p className="text-[8px] font-bold text-slate-400 uppercase tracking-widest mt-1 leading-none">Year: {entry.year}</p>
                                                </TableCell>
                                                <TableCell className="text-center font-mono font-bold text-slate-600 border-r border-slate-50 leading-none">{entry.containersScreened}</TableCell>
                                                <TableCell className="text-center font-mono font-black text-rose-600 border-r border-slate-50 leading-none">{entry.positiveFound}</TableCell>
                                                <TableCell className="text-center font-mono font-bold text-amber-600 border-r border-slate-50 leading-none">{entry.noticesIssued}</TableCell>
                                                <TableCell className="text-center font-mono font-bold text-green-600 border-r border-slate-50 leading-none">₹{entry.fineAmount}</TableCell>
                                                <TableCell className="text-right pr-6">
                                                    <div className="flex justify-end gap-1">
                                                        <Button variant="ghost" size="icon" className="h-8 w-8 text-primary hover:bg-primary/10 rounded-full" onClick={() => setViewingEntry(entry)}><Eye className="h-4 w-4"/></Button>
                                                        <Button variant="ghost" size="icon" className="h-8 w-8 text-blue-600 hover:bg-blue-50 rounded-full" onClick={() => { setEditingEntry(entry); setIsFormOpen(true); }}><Edit className="h-4 w-4"/></Button>
                                                        <DropdownMenu>
                                                            <DropdownMenuTrigger asChild>
                                                                <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-400 hover:bg-slate-100 rounded-full"><MoreHorizontal className="h-4 w-4"/></Button>
                                                            </DropdownMenuTrigger>
                                                            <DropdownMenuContent align="end" className="rounded-xl border-none shadow-2xl">
                                                                <DropdownMenuItem onClick={() => handleExport('pdf', entry)} className="font-bold text-[10px] uppercase tracking-tight"><FileText className="mr-2 h-3.5 w-3.5 text-primary"/>Voucher PDF</DropdownMenuItem>
                                                                <DropdownMenuItem onClick={() => handleExport('excel', entry)} className="font-bold text-[10px] uppercase tracking-tight"><FileSpreadsheet className="mr-2 h-3.5 w-3.5 text-green-600"/>Excel Entry</DropdownMenuItem>
                                                                <Separator className="my-1"/>
                                                                <AlertDialog>
                                                                    <AlertDialogTrigger asChild>
                                                                        <div className="relative flex cursor-default select-none items-center gap-2 rounded-sm px-2 py-1.5 text-[10px] outline-none transition-colors focus:bg-accent focus:text-accent-foreground text-destructive font-black uppercase w-full">
                                                                            <Trash2 className="mr-2 h-3.5 w-3.5"/>Purge Month
                                                                        </div>
                                                                    </AlertDialogTrigger>
                                                                    <AlertDialogContent className="rounded-[2rem] border-none shadow-2xl">
                                                                        <AlertDialogHeader>
                                                                            <AlertDialogTitle className="font-black uppercase text-destructive tracking-tighter text-xl leading-none">Confirm Registry Purge?</AlertDialogTitle>
                                                                            <AlertDialogDescription className="font-bold text-slate-600 pt-2 leading-relaxed">Permanently erase audit trail for <span className="text-slate-900 font-black">{monthsList[entry.month]} {entry.year}</span>?</AlertDialogDescription>
                                                                        </AlertDialogHeader>
                                                                        <AlertDialogFooter><AlertDialogCancel className="font-bold rounded-xl">Cancel</AlertDialogCancel><AlertDialogAction onClick={() => handleDelete(entry.id)} className="bg-destructive font-black rounded-xl uppercase text-[10px] leading-none">PURGE</AlertDialogAction></AlertDialogFooter>
                                                                    </AlertDialogContent>
                                                                </AlertDialog>
                                                            </DropdownMenuContent>
                                                        </DropdownMenu>
                                                    </div>
                                                </TableCell>
                                            </TableRow>
                                        )) : (
                                            <TableRow><TableCell colSpan={7} className="text-center py-32 opacity-20 uppercase font-black tracking-[0.2em] text-xs leading-none">Registry Terminal Standby</TableCell></TableRow>
                                        )}
                                    </TableBody>
                                </Table>
                            </div>
                        </CardContent>
                        <CardFooter className="bg-slate-50 border-t py-2 flex justify-center">
                            <p className="text-[10px] font-black uppercase text-slate-400 tracking-[0.5em] leading-none">AAM System Health Monitoring Protocol v5.0 Active</p>
                        </CardFooter>
                    </Card>
                </div>
            </div>

            <Dialog open={isFormOpen} onOpenChange={(val) => { if(!val) setIsFormOpen(false); }}>
                <DialogContent className="max-w-2xl rounded-[2.5rem] border-none shadow-2xl overflow-hidden p-0 bg-white">
                    <DialogHeader className="bg-slate-800 text-white p-8">
                        <DialogTitleModal className="text-2xl font-black uppercase tracking-tighter leading-none">{editingEntry ? 'Update Registry Points' : 'New Month Commitment'}</DialogTitleModal>
                        <DialogDescription className="text-slate-400 font-bold uppercase text-[10px] tracking-widest mt-0.5 leading-none">Official Surveillance Input Terminal</DialogDescription>
                    </DialogHeader>
                    <div className="p-8">
                        <EntryForm onSave={handleSave} onCancel={() => setIsFormOpen(false)} initialData={editingEntry} />
                    </div>
                </DialogContent>
            </Dialog>

            <Dialog open={!!viewingEntry} onOpenChange={() => setViewingEntry(null)}>
                <DialogContent className="max-w-md rounded-[2.5rem] border-none shadow-2xl p-0 overflow-hidden bg-white">
                    <DialogHeader className="bg-slate-800 text-white p-8 space-y-1 text-left">
                        <div className="flex justify-between items-start">
                            <div className="flex flex-col">
                                <p className="text-primary font-black uppercase text-[9px] tracking-[0.3em] leading-none">MONTHLY AUDIT RECORD</p>
                                <DialogTitleModal className="text-3xl font-black uppercase tracking-tighter leading-none mt-2">{viewingEntry ? monthsList[viewingEntry.month] : ''} {viewingEntry?.year}</DialogTitleModal>
                            </div>
                            <Badge className="bg-white/20 text-white border-none font-black text-[10px] py-1 px-3 leading-none">RECORD AUDIT</Badge>
                        </div>
                    </DialogHeader>
                    {viewingEntry && (
                        <div className="p-8 space-y-6 bg-white">
                            <div className="grid grid-cols-2 gap-4">
                                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 shadow-inner text-center space-y-1">
                                    <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest leading-none">CONTAINERS SCREENED</p>
                                    <p className="text-xl font-black text-slate-800 leading-none py-1.5">{viewingEntry.containersScreened}</p>
                                    <p className="text-[7px] font-black text-slate-400 uppercase tracking-[0.2em] leading-none">TOTAL UNITS</p>
                                </div>
                                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 shadow-inner text-center space-y-1">
                                    <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest leading-none text-rose-600">POSITIVE DETECTED</p>
                                    <p className="text-xl font-black text-rose-600 leading-none py-1.5">{viewingEntry.positiveFound}</p>
                                    <p className="text-[7px] font-black text-slate-400 uppercase tracking-[0.2em] leading-none">ANOMALIES</p>
                                </div>
                                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 shadow-inner text-center space-y-1">
                                    <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest text-amber-600">NOTICES ISSUED</p>
                                    <p className="text-xl font-black text-amber-600 leading-none py-1.5">{viewingEntry.noticesIssued}</p>
                                    <p className="text-[7px] font-black text-slate-400 uppercase tracking-[0.2em] leading-none">LEGAL ACTIONS</p>
                                </div>
                                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 shadow-inner text-center space-y-1">
                                    <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest text-green-600">FINES COLLECTED</p>
                                    <p className="text-xl font-black text-green-600 leading-none py-1.5">₹{viewingEntry.fineAmount}</p>
                                    <p className="text-[7px] font-black text-slate-400 uppercase tracking-[0.2em] leading-none">TOTAL REVENUE</p>
                                </div>
                            </div>
                            {viewingEntry.remarks && (
                                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 shadow-inner">
                                    <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1.5 leading-none">CLINICAL REMARKS</p>
                                    <p className="text-xs font-bold text-slate-700 italic leading-relaxed">"{viewingEntry.remarks}"</p>
                                </div>
                            )}
                        </div>
                    )}
                    <DialogFooter className="p-4 bg-slate-50 border-t flex flex-row gap-2">
                        <Button variant="outline" className="flex-1 font-black uppercase text-[10px] h-11 rounded-xl border-2 leading-none" onClick={() => viewingEntry && handleExport('pdf', viewingEntry)}>DOWNLOAD VOUCHER</Button>
                        <Button className="flex-1 font-black uppercase h-11 text-[10px] rounded-xl leading-none" onClick={() => setViewingEntry(null)}>CLOSE AUDIT</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
