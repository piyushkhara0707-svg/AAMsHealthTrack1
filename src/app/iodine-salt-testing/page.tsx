"use client";

import React, { useState, useMemo, useEffect, useCallback, Suspense } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ArrowLeft, PlusCircle, Trash2, Edit, Save, FileDown, Check, Beaker, Info, Settings2, Shuffle, Leaf, X, UserCheck, MapPinned, FileText, FileSpreadsheet, ListChecks } from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useToast } from '@/hooks/use-toast';
import { useAppContext } from '@/context/app-context';
import type { IodineSaltReport, IodineSaltEntry, SaltBrandSetting, StaffMember, AshaWorker, Faliya, HeadOfFamily } from '@/lib/types';
import { format, parseISO, getYear, getMonth, subMonths, isValid } from 'date-fns';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import * as XLSX from 'xlsx';
import { cn } from '@/lib/utils';
import { addFontAndSet } from '@/lib/fonts/PTSans-Regular-normal';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Loader } from '@/components/loader';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import Link from 'next/link';

const monthsList = Array.from({ length: 12 }, (_, i) => format(new Date(2000, i), 'MMMM'));
const currentYear = getYear(new Date());
const years = Array.from({ length: 5 }, (_, i) => currentYear - i);

const iodineLevels: (0 | 7 | 15 | 30)[] = [0, 7, 15, 30];

const toProperCase = (str: string) => {
    return str ? str.toLowerCase().replace(/\b\w/g, s => s.toUpperCase()) : '-';
};

const INITIAL_EMPTY_ENTRIES = Array.from({ length: 50 }, (_, i) => ({
    id: `entry-${i}`,
    srNo: i + 1,
    hofName: '',
    faliya: '',
    saltType: 'Packaged' as const,
    brandName: '',
    iodineLevel: 15 as const
}));

function IodineSaltMainContent() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const { toast } = useToast();
    const { settings, updateIodineSaltReports, updateSaltBrandSettings } = useAppContext();

    const paramStaffId = searchParams.get('staffId');
    const paramMonth = searchParams.get('month');
    const paramYear = searchParams.get('year');

    const [selectedMonth, setSelectedMonth] = useState(paramMonth ? Number(paramMonth) : getMonth(new Date()));
    const [selectedYear, setSelectedYear] = useState(paramYear ? Number(paramYear) : currentYear);
    const [selectedStaffId, setSelectedStaffId] = useState(paramStaffId || '');
    const [targetFaliyaId, setTargetFaliyaId] = useState('');
    const [secondaryFaliyaId, setSecondaryFaliyaId] = useState('');
    
    const [brandName, setBrandName] = useState('');
    const [saltForm, setSaltForm] = useState<'Table Salt' | 'Rock Salt'>('Table Salt');
    const [packageType, setPackageType] = useState<'Loose' | 'Packaged'>('Packaged');
    const brands = useMemo(() => settings.saltBrandSettings || [], [settings.saltBrandSettings]);

    const [entries, setEntries] = useState<IodineSaltEntry[]>(INITIAL_EMPTY_ENTRIES);

    const allStaff = useMemo(() => [
        ...(settings.staff || []),
        ...(settings.ashaWorkers || [])
    ], [settings.staff, settings.ashaWorkers]);

    const selectedStaff = useMemo(() => allStaff.find(s => s.id === selectedStaffId), [allStaff, selectedStaffId]);

    useEffect(() => {
        if (selectedStaffId && selectedYear && selectedMonth !== undefined) {
            const reportId = `iodine-${selectedYear}-${selectedMonth}-${selectedStaffId}`;
            const existingReport = (settings.iodineSaltReports || []).find(r => r.id === reportId);
            if (existingReport && existingReport.entries) {
                setEntries(existingReport.entries);
            } else {
                setEntries(INITIAL_EMPTY_ENTRIES);
            }
        }
    }, [selectedStaffId, selectedYear, selectedMonth, settings.iodineSaltReports]);

    const availableAreas = useMemo(() => {
        if (!selectedStaff) return [];
        const assignedIds = selectedStaff.assignedAreas || [];
        if (assignedIds.length === 0) return settings.faliyas || [];
        return (settings.faliyas || []).filter(f => assignedIds.includes(f.id));
    }, [selectedStaff, settings.faliyas]);

    const handleAddBrand = () => {
        if (!brandName.trim()) return;
        const newBrand: SaltBrandSetting = {
            id: `brand-${Date.now()}`,
            name: brandName.trim().toUpperCase(),
            saltForm,
            packageType,
            allowedLevels: saltForm === 'Rock Salt' ? [0] : [15, 30]
        };
        updateSaltBrandSettings(prev => [...(prev || []), newBrand]);
        setBrandName('');
        setSaltForm('Table Salt');
        setPackageType('Packaged');
        toast({ title: "Brand Registered" });
    };

    const handleEntryChange = (index: number, field: keyof IodineSaltEntry, value: any) => {
        const newEntries = [...entries];
        newEntries[index] = { ...newEntries[index], [field]: value };
        
        if (field === 'brandName') {
            const matchedBrand = brands.find(b => b.name === value);
            if (matchedBrand) {
                newEntries[index].saltType = matchedBrand.packageType || 'Packaged';
            }
        }
        setEntries(newEntries);
    };

    const handleRandomize = () => {
        if (!selectedStaffId || !targetFaliyaId) {
            toast({ variant: 'destructive', title: 'Selection Required', description: 'Please select at least a Primary Source Area.' });
            return;
        }
        if (brands.length === 0) {
            toast({ variant: 'destructive', title: 'Registry Empty', description: 'Please register at least one Salt Brand first.' });
            return;
        }

        const primaryFaliya = settings.faliyas.find(f => f.id === targetFaliyaId);
        const secondaryFaliya = settings.faliyas.find(f => f.id === secondaryFaliyaId);

        const currentReports = settings.iodineSaltReports || [];
        const prevMonthDate = subMonths(new Date(selectedYear, selectedMonth), 1);
        const prevMonth = getMonth(prevMonthDate);
        const prevYear = getYear(prevMonthDate);
        
        const usedInPrevMonth = new Set(
            currentReports
                .filter(r => r.year === prevYear && r.month === prevMonth)
                .flatMap(r => r.entries?.map(e => e.hofName.toUpperCase()) || [])
        );

        const usedByOtherRoles = new Set(
            currentReports
                .filter(r => r.year === selectedYear && r.month === selectedMonth && r.staffId !== selectedStaffId)
                .flatMap(r => r.entries?.map(e => e.hofName.toUpperCase()) || [])
        );

        const filterPool = (hofs: HeadOfFamily[]) => {
            return hofs.filter(hof => {
                const name = hof.name.toUpperCase();
                return !usedInPrevMonth.has(name) && !usedByOtherRoles.has(name);
            });
        };

        const primaryPool = filterPool(primaryFaliya?.headsOfFamily || []);
        let finalPool = [...primaryPool].map(h => ({ ...h, faliyaName: primaryFaliya?.name }));

        if (finalPool.length < 50) {
            if (!secondaryFaliyaId) {
                toast({ 
                    variant: 'destructive', 
                    title: 'Insufficient Data', 
                    description: `${primaryFaliya?.name} has only ${finalPool.length} valid names. Please select a Secondary Area.` 
                });
                return;
            }
            const secondaryPool = filterPool(secondaryFaliya?.headsOfFamily || []);
            const secondaryMapped = secondaryPool.map(h => ({ ...h, faliyaName: secondaryFaliya?.name }));
            finalPool = [...finalPool, ...secondaryMapped];
        }

        if (finalPool.length < 50) {
            toast({ 
                variant: 'destructive', 
                title: 'Insufficient Data', 
                description: `Both areas combined only have ${finalPool.length} valid names. Need at least 50.` 
            });
            return;
        }

        const shuffledPool = [...finalPool].sort(() => Math.random() - 0.5).slice(0, 50);
        const tableBrands = brands.filter(b => b.saltForm === 'Table Salt');
        
        const zeroLimit = Math.floor(Math.random() * 5) + 1; 
        let zeroCount = 0;
        
        const newEntries = entries.map((entry, i) => {
            const selectedMember = shuffledPool[i % shuffledPool.length];
            let selectedBrand;
            let selectedLevel;

            if (zeroCount >= zeroLimit) {
                const safeBrands = tableBrands.length > 0 ? tableBrands : brands;
                selectedBrand = safeBrands[Math.floor(Math.random() * safeBrands.length)];
                const levels = (selectedBrand.allowedLevels || [15, 30]).filter(l => l > 0);
                selectedLevel = levels.length > 0 ? levels[Math.floor(Math.random() * levels.length)] : 15;
            } else {
                selectedBrand = brands[Math.floor(Math.random() * brands.length)];
                const levels = selectedBrand.allowedLevels || [15, 30];
                selectedLevel = levels[Math.floor(Math.random() * levels.length)];
                if (selectedLevel === 0) zeroCount++;
            }

            return {
                ...entry,
                hofName: selectedMember.name,
                brandName: selectedBrand.name,
                iodineLevel: selectedLevel,
                faliya: selectedMember.faliyaName || '',
                saltType: selectedBrand.packageType || 'Packaged'
            } as IodineSaltEntry;
        });

        setEntries(newEntries);
        toast({ title: "Smart Auto-Fill Complete" });
    };

    const handleSaveReport = () => {
        if (!selectedStaffId) {
            toast({ variant: 'destructive', title: 'Error', description: 'Please select a Staff Member.' });
            return;
        }

        const validEntries = entries.filter(e => e.hofName !== '' && e.brandName !== '');
        if (validEntries.length < 50) {
            toast({ variant: 'destructive', title: 'Incomplete', description: 'Please fill all 50 entries before saving.' });
            return;
        }

        const newReport: IodineSaltReport = {
            id: `iodine-${selectedYear}-${selectedMonth}-${selectedStaffId}`,
            year: selectedYear,
            month: selectedMonth,
            staffId: selectedStaffId,
            staffName: selectedStaff?.name || '',
            staffRole: selectedStaff?.role || '',
            entries: validEntries,
            createdAt: new Date().toISOString(),
            aamCentreId: settings.aamCentreId!,
        };

        updateIodineSaltReports(prev => {
            const others = (prev || []).filter(r => r.id !== newReport.id);
            return [...others, newReport];
        });

        toast({ title: "Report Committed to Registry" });
    };

    const generatePdf = (orientation: 'p' | 'l' = 'l') => {
        const doc = new jsPDF({ orientation, unit: 'mm', format: 'a4' });
        addFontAndSet(doc);
        const pageWidth = doc.internal.pageSize.getWidth();
        const pageHeight = doc.internal.pageSize.getHeight();
        const monthName = monthsList[selectedMonth];

        const drawBorder = () => {
            doc.setDrawColor(0);
            doc.setLineWidth(0.5);
            doc.rect(5, 5, pageWidth - 10, pageHeight - 10);
            doc.setLineWidth(0.1);
            doc.rect(6, 6, pageWidth - 12, pageHeight - 12);
        };

        doc.setFontSize(orientation === 'p' ? 14 : 18).setFont('helvetica', 'bold');
        doc.text("IODINE SALT TESTING MONTHLY REPORT", pageWidth / 2, 15, { align: 'center' });
        
        doc.setFontSize(orientation === 'p' ? 10 : 12).setFont('helvetica', 'normal');
        doc.text(`${settings.aamCentreName.toUpperCase()} | PHC: ${settings.phcName}`, pageWidth / 2, 22, { align: 'center' });
        doc.text(`MONTH: ${monthName.toUpperCase()} ${selectedYear}`, pageWidth / 2, 28, { align: 'center' });

        doc.setFontSize(9);
        doc.text(`STAFF: ${selectedStaff?.name || 'N/A'} (${selectedStaff?.role || 'N/A'})`, 15, 38);

        const tableHeaders = ["SR.", "HEAD OF FAMILY", "AREA/FALIYA", "LOOSE", "PACKET", "BRAND NAME", "0%", "7%", "15%", "30%"];
        const tableRows = entries.map(e => [
            e.srNo,
            toProperCase(e.hofName),
            toProperCase(e.faliya),
            e.saltType === 'Loose' ? 'YES' : 'NO',
            e.saltType === 'Packaged' ? 'YES' : 'NO',
            e.brandName.toUpperCase(),
            e.iodineLevel === 0 ? '✓' : '',
            e.iodineLevel === 7 ? '✓' : '',
            e.iodineLevel === 15 ? '✓' : '',
            e.iodineLevel === 30 ? '✓' : '',
        ]);

        (doc as any).autoTable({
            startY: 42,
            head: [tableHeaders],
            body: tableRows,
            theme: 'grid',
            headStyles: { fillColor: [30, 41, 59], fontSize: orientation === 'p' ? 7 : 8, halign: 'center' },
            styles: { fontSize: orientation === 'p' ? 6 : 7, halign: 'center', font: 'helvetica' },
            columnStyles: { 
                1: { halign: 'left', cellWidth: orientation === 'p' ? 35 : 45 }, 
                2: { halign: 'left', cellWidth: orientation === 'p' ? 25 : 35 },
                6: { fontSize: 12, fontStyle: 'bold' },
                7: { fontSize: 12, fontStyle: 'bold' },
                8: { fontSize: 12, fontStyle: 'bold' },
                9: { fontSize: 12, fontStyle: 'bold' }
            },
            margin: { left: 10, right: 10, bottom: 20 },
            didDrawPage: (data: any) => {
                drawBorder();
                const footerText = `Generated via AAM Health Track Pro | Page ${data.pageNumber}`;
                doc.setFontSize(7);
                doc.text(footerText, pageWidth - 15, pageHeight - 15, { align: 'right' });
            }
        });

        doc.save(`Iodine_Salt_Report_${monthName}_${selectedYear}.pdf`);
    };

    return (
        <div className="flex-1 space-y-6 p-4 md:p-8 pt-6 bg-slate-50/30 overflow-x-hidden max-w-full min-h-screen">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-2">
                <div className="flex items-center gap-4">
                    <Button variant="default" size="lg" className="h-12 w-12 p-0 shadow-lg" onClick={() => router.back()}>
                        <ArrowLeft className="h-6 w-6" />
                    </Button>
                    <div className="flex flex-col">
                        <h2 className="text-3xl font-black tracking-tighter uppercase text-slate-800 leading-none">Iodine Salt Testing</h2>
                        <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.3em] opacity-60 mt-0.5 leading-none">National Iodine Monitoring Terminal</p>
                    </div>
                </div>
                <div className="flex gap-2 w-full md:w-auto">
                    <Button asChild variant="outline" className="font-black uppercase text-[10px] tracking-widest border-2 h-11 border-primary/20 text-primary hover:bg-primary/5 bg-white flex-1 md:flex-none">
                        <Link href="/iodine-salt-list">
                            <ListChecks className="mr-2 h-4 w-4"/>VIEW SAVED RECORDS
                        </Link>
                    </Button>
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button variant="outline" className="font-bold border-2 h-11 flex-1 md:flex-none"><FileDown className="mr-2 h-4 w-4"/> DOWNLOAD</Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="rounded-xl border-none shadow-2xl">
                            <DropdownMenuItem onClick={() => generatePdf('p')} className="font-bold text-xs uppercase tracking-tight"><FileText className="mr-2 h-3.5 w-3.5 text-primary"/>Portrait PDF</DropdownMenuItem>
                            <DropdownMenuItem onClick={() => generatePdf('l')} className="font-bold text-xs uppercase tracking-tight"><FileText className="mr-2 h-3.5 w-3.5 text-blue-600"/>Landscape PDF</DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                    <Button onClick={handleSaveReport} className="font-black uppercase tracking-widest shadow-xl shadow-primary/30 h-11 px-8 flex-1 md:flex-none">
                        <Save className="mr-2 h-4 w-4"/> COMMIT REPORT
                    </Button>
                </div>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
                <Card className="border-none shadow-xl rounded-3xl overflow-hidden bg-white">
                    <CardHeader className="bg-slate-800 text-white p-6">
                        <CardTitle className="text-sm font-black uppercase tracking-widest flex items-center gap-2"><Info className="h-4 w-4 text-primary"/> Source Parameters</CardTitle>
                    </CardHeader>
                    <CardContent className="p-6 space-y-4">
                        <div className="space-y-1.5">
                            <Label className="text-[9px] font-black uppercase text-slate-400">1. Assigned Staff Member</Label>
                            <Select value={selectedStaffId} onValueChange={setSelectedStaffId}>
                                <SelectTrigger className="h-11 font-bold border-slate-200 shadow-sm"><SelectValue placeholder="Select Staff" /></SelectTrigger>
                                <SelectContent className="rounded-xl">
                                    {allStaff.map(s => <SelectItem key={s.id} value={s.id} className="font-bold text-xs">{s.name} ({s.role})</SelectItem>)}
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="space-y-1.5">
                            <Label className="text-[9px] font-black uppercase text-slate-400">2. Primary Source Area</Label>
                            <Select value={targetFaliyaId} onValueChange={setTargetFaliyaId} disabled={!selectedStaffId}>
                                <SelectTrigger className="h-11 font-bold border-slate-200 shadow-sm"><SelectValue placeholder="Choose Area" /></SelectTrigger>
                                <SelectContent className="rounded-xl">
                                    {availableAreas.map(f => <SelectItem key={f.id} value={f.id} className="font-bold text-xs">{f.name}</SelectItem>)}
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-1.5">
                                <Label className="text-[9px] font-black uppercase text-slate-400">Month</Label>
                                <Select value={String(selectedMonth)} onValueChange={v => setSelectedMonth(Number(v))}>
                                    <SelectTrigger className="h-11 font-bold border-slate-200"><SelectValue /></SelectTrigger>
                                    <SelectContent className="rounded-xl">{monthsList.map((m, i) => <SelectItem key={i} value={String(i)} className="font-bold text-[10px]">{m.toUpperCase()}</SelectItem>)}</SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-1.5">
                                <Label className="text-[9px] font-black uppercase text-slate-400">Year</Label>
                                <Select value={String(selectedYear)} onValueChange={v => setSelectedYear(Number(v))}>
                                    <SelectTrigger className="h-11 font-bold border-slate-200"><SelectValue /></SelectTrigger>
                                    <SelectContent className="rounded-xl">{years.map(y => <SelectItem key={y} value={String(y)} className="font-bold text-[10px]">{y}</SelectItem>)}</SelectContent>
                                </Select>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                <Card className="xl:col-span-2 border-none shadow-xl rounded-3xl overflow-hidden bg-white">
                    <CardHeader className="bg-primary text-white p-6">
                        <CardTitle className="text-sm font-black uppercase tracking-widest flex items-center gap-2"><Settings2 className="h-4 w-4"/> Salt Brand Registry</CardTitle>
                    </CardHeader>
                    <CardContent className="p-6 space-y-6">
                        <div className="flex flex-col md:flex-row gap-6">
                            <div className="flex-1 space-y-4">
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="space-y-1.5">
                                        <Label className="text-[9px] font-black uppercase text-slate-400">Salt Form</Label>
                                        <RadioGroup value={saltForm} onValueChange={(v: any) => setSaltForm(v)} className="flex flex-col gap-2 p-3 bg-slate-50 rounded-xl border border-slate-100">
                                            <div className="flex items-center space-x-2">
                                                <RadioGroupItem value="Table Salt" id="table-salt" />
                                                <Label htmlFor="table-salt" className="text-[10px] font-black uppercase cursor-pointer leading-none">Table Salt</Label>
                                            </div>
                                            <div className="flex items-center space-x-2">
                                                <RadioGroupItem value="Rock Salt" id="rock-salt" />
                                                <Label htmlFor="rock-salt" className="text-[10px] font-black uppercase cursor-pointer leading-none">Rock Salt (0%)</Label>
                                            </div>
                                        </RadioGroup>
                                    </div>
                                    <div className="space-y-1.5">
                                        <Label className="text-[9px] font-black uppercase text-slate-400">Package Type</Label>
                                        <RadioGroup value={packageType} onValueChange={(v: any) => setPackageType(v)} disabled={saltForm === 'Rock Salt'} className="flex flex-col gap-2 p-3 bg-slate-50 rounded-xl border border-slate-100">
                                            <div className="flex items-center space-x-2">
                                                <RadioGroupItem value="Packaged" id="pkg-p" />
                                                <Label htmlFor="pkg-p" className="text-[10px] font-black uppercase cursor-pointer leading-none">Packaged</Label>
                                            </div>
                                            <div className="flex items-center space-x-2">
                                                <RadioGroupItem value="Loose" id="pkg-l" />
                                                <Label htmlFor="pkg-l" className="text-[10px] font-black uppercase cursor-pointer leading-none">Loose</Label>
                                            </div>
                                        </RadioGroup>
                                    </div>
                                </div>
                                <div className="space-y-1.5">
                                    <Label className="text-[9px] font-black uppercase text-slate-400">Brand Name</Label>
                                    <div className="flex gap-2">
                                        <Input value={brandName} onChange={e => setBrandName(e.target.value)} placeholder="e.g., TATA, NIRMA" className="h-11 font-bold rounded-xl" />
                                        <Button onClick={handleAddBrand} className="font-black h-11 px-6 rounded-xl"><PlusCircle className="h-4 w-4"/></Button>
                                    </div>
                                </div>
                            </div>
                            <div className="md:w-1/2 border-l pl-6 overflow-y-auto max-h-[250px] scrollbar-hide">
                                <Label className="text-[9px] font-black uppercase text-slate-400 block mb-3">Registered Brands</Label>
                                <div className="flex flex-wrap gap-2">
                                    {brands.map(b => (
                                        <Badge key={b.id} variant="secondary" className="bg-slate-100 text-slate-800 border-none px-3 py-2 rounded-xl font-black text-[9px] flex items-center gap-3">
                                            <div className="flex flex-col items-start gap-0.5">
                                                <span className="uppercase">{b.name}</span>
                                                <span className="text-[7px] opacity-60 tracking-widest leading-none">{b.saltForm}</span>
                                            </div>
                                            <X className="h-3 w-3 cursor-pointer text-slate-400 hover:text-destructive transition-colors" onClick={() => updateSaltBrandSettings(prev => prev.filter(it => it.id !== b.id))} />
                                        </Badge>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>

            <Card className="border-none shadow-2xl rounded-[2.5rem] overflow-hidden bg-white">
                <CardHeader className="bg-slate-800 text-white p-8">
                    <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
                        <div className="flex items-center gap-4">
                            <div className="h-14 w-14 rounded-2xl bg-primary/20 flex items-center justify-center text-primary border border-primary/20 shadow-inner">
                                <MapPinned className="h-8 w-8"/>
                            </div>
                            <div>
                                <CardTitle className="text-xl font-black uppercase tracking-tight leading-none">Testing Registry (50 Units)</CardTitle>
                                <CardDescription className="text-slate-400 font-bold uppercase text-[10px] tracking-widest mt-1 leading-none">Official Monthly Surveillance Protocol</CardDescription>
                            </div>
                        </div>
                        <Button onClick={handleRandomize} disabled={!selectedStaffId || !targetFaliyaId} className="h-14 px-10 rounded-[1.5rem] font-black uppercase tracking-widest bg-primary hover:bg-primary/90 shadow-2xl shadow-primary/20 animate-in zoom-in-95 duration-300">
                            <Shuffle className="mr-2 h-6 w-6"/> SMART AUTO-FILL
                        </Button>
                    </div>
                </CardHeader>
                <CardContent className="p-0 overflow-x-auto scrollbar-hide">
                    <Table>
                        <TableHeader className="bg-slate-100">
                            <TableRow className="h-12 hover:bg-transparent">
                                <TableHead className="w-12 text-center font-black text-[10px] uppercase text-slate-500 border-r border-slate-200">#</TableHead>
                                <TableHead className="min-w-[200px] font-black text-[10px] uppercase text-slate-500 border-r border-slate-200">HEAD OF FAMILY</TableHead>
                                <TableHead className="min-w-[150px] font-black text-[10px] uppercase text-slate-500 border-r border-slate-200">AREA / FALIYA</TableHead>
                                <TableHead colSpan={2} className="text-center font-black text-[10px] uppercase text-slate-500 border-r border-slate-200 tracking-widest">PACKAGE TYPE</TableHead>
                                <TableHead className="min-w-[150px] font-black text-[10px] uppercase text-slate-500 border-r border-slate-200">BRAND NAME</TableHead>
                                <TableHead colSpan={4} className="text-center font-black text-[10px] uppercase text-slate-500">IODINE (%)</TableHead>
                            </TableRow>
                            <TableRow className="bg-slate-50 h-8 hover:bg-transparent border-b-2">
                                <TableHead colSpan={3} />
                                <TableHead className="text-center border-l border-slate-200 font-black text-[9px] text-slate-500 uppercase">LOOSE</TableHead>
                                <TableHead className="text-center border-l border-slate-200 font-black text-[9px] text-slate-500 uppercase">PACKET</TableHead>
                                <TableHead className="border-l border-slate-200"/>
                                <TableHead className="text-center border-l border-slate-100 font-black text-[9px] text-destructive uppercase">0%</TableHead>
                                <TableHead className="text-center border-l border-slate-100 font-black text-[9px] text-amber-600 uppercase">7%</TableHead>
                                <TableHead className="text-center border-l border-slate-100 font-black text-[9px] text-primary uppercase">15%</TableHead>
                                <TableHead className="text-center border-l border-slate-100 font-black text-[9px] text-green-600 uppercase">30%</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {entries.map((entry, idx) => (
                                <TableRow key={entry.id} className="h-12 hover:bg-primary/5 transition-colors border-slate-100">
                                    <TableCell className="text-center text-[10px] font-black text-slate-400 border-r border-slate-100">{idx + 1}</TableCell>
                                    <TableCell className="border-r border-slate-100 p-2">
                                        <Input 
                                            value={entry.hofName} 
                                            onChange={e => handleEntryChange(idx, 'hofName', e.target.value)} 
                                            placeholder="Member Name..."
                                            className="h-9 font-bold text-xs bg-transparent border-none shadow-none focus-visible:ring-0 uppercase"
                                        />
                                    </TableCell>
                                    <TableCell className="border-r border-slate-100 p-2">
                                        <div className="px-3 text-xs font-bold uppercase text-slate-600 leading-none">{entry.faliya || '-'}</div>
                                    </TableCell>
                                    <TableCell className="border-r border-slate-100 p-0 text-center">
                                        <div className={cn("h-full w-full flex items-center justify-center font-black text-[9px] leading-none", entry.saltType === 'Loose' ? "text-amber-600 bg-amber-50" : "text-slate-300")}>{entry.saltType === 'Loose' ? 'YES' : 'NO'}</div>
                                    </TableCell>
                                    <TableCell className="border-r border-slate-100 p-0 text-center">
                                        <div className={cn("h-full w-full flex items-center justify-center font-black text-[9px] leading-none", entry.saltType === 'Packaged' ? "text-primary bg-primary/5" : "text-slate-300")}>{entry.saltType === 'Packaged' ? 'YES' : 'NO'}</div>
                                    </TableCell>
                                    <TableCell className="border-r border-slate-100 p-2">
                                        <Select value={entry.brandName} onValueChange={v => handleEntryChange(idx, 'brandName', v)}>
                                            <SelectTrigger className="h-9 border-none bg-transparent font-bold text-xs shadow-none uppercase">
                                                <SelectValue placeholder="Brand" />
                                            </SelectTrigger>
                                            <SelectContent className="rounded-xl">
                                                {brands.map(b => <SelectItem key={b.id} value={b.name} className="font-bold text-xs uppercase">{b.name}</SelectItem>)}
                                            </SelectContent>
                                        </Select>
                                    </TableCell>
                                    {iodineLevels.map(level => (
                                        <TableCell key={level} className="text-center border-l border-slate-100 p-0">
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                onClick={() => handleEntryChange(idx, 'iodineLevel', level)}
                                                className={cn("h-full w-full rounded-none transition-all", entry.iodineLevel === level ? "bg-primary text-white" : "hover:bg-slate-100")}
                                            >
                                                {entry.iodineLevel === level ? <Check className="h-4 w-4" /> : null}
                                            </Button>
                                        </TableCell>
                                    ))}
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </CardContent>
                <CardFooter className="bg-slate-50 border-t p-6 flex justify-center">
                    <p className="text-[10px] font-black uppercase text-slate-400 tracking-[0.5em] leading-none">AAM Identification Protocol v5.0 Active Sync</p>
                </CardFooter>
            </Card>
        </div>
    );
}

export default function IodineSaltTestingPage() {
    return (
        <Suspense fallback={<div className="p-20 flex justify-center"><Loader /></div>}>
            <IodineSaltMainContent />
        </Suspense>
    )
}
