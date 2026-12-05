
"use client";

import React, { useState, useMemo, useEffect, useCallback, Suspense } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ArrowLeft, PlusCircle, Trash2, ShieldCheck, ListChecks, CalendarDays, Users, Save, FileText, FileSpreadsheet, ChevronDown, CheckCircle2, ListPlus, Trash, Calendar, Info, X, MapPin, FileDown, MoreHorizontal, Archive, Ban, AlertCircle } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useAppContext } from '@/context/app-context';
import { useToast } from '@/hooks/use-toast';
import { format, parseISO, startOfMonth, endOfMonth, eachDayOfInterval, getYear, getMonth, isValid } from 'date-fns';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';
import { Loader } from '@/components/loader';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import * as XLSX from 'xlsx';
import { addFontAndSet } from '@/lib/fonts/PTSans-Regular-normal';
import type { PanchayatWorker, BreedingSiteReport, BreedingSiteMuster, NilReportReason } from '@/lib/types';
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
import { Dialog, DialogContent, DialogHeader, DialogTitle as DialogTitleModal, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Switch } from '@/components/ui/switch';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import Link from 'next/link';

const monthsList = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
];

const currentYear = getYear(new Date());
const years = Array.from({ length: 10 }, (_, i) => currentYear - i);

const DailyAttendanceForm = ({ workers, onSave, onCancel }: { workers: PanchayatWorker[], onSave: (date: string, attendance: Record<string, string>) => void, onCancel: () => void }) => {
    const [date, setDate] = useState(format(new Date(), 'yyyy-MM-dd'));
    const [attendance, setAttendance] = useState<Record<string, string>>({});
    const [isSundayWorking, setIsSundayWorking] = useState(false);

    const isSunday = useMemo(() => {
        if (!date) return false;
        try {
            return format(parseISO(date), 'EEEE') === 'Sunday';
        } catch (e) {
            return false;
        }
    }, [date]);

    useEffect(() => {
        const initial: Record<string, string> = {};
        workers.forEach(w => initial[w.id] = isSunday && !isSundayWorking ? 'OFF' : 'AB');
        setAttendance(initial);
    }, [workers, isSunday, isSundayWorking]);

    const handleStatusChange = (workerId: string, status: string) => {
        setAttendance(prev => ({ ...prev, [workerId]: status }));
    };

    const handleBatchSave = () => {
        onSave(date, attendance);
    };

    return (
        <div className="space-y-6 bg-white">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-end text-left">
                <div className="space-y-1.5 text-left">
                    <Label className="text-[10px] font-black uppercase text-slate-500 ml-1 leading-none text-left">Target Date</Label>
                    <Input type="date" value={date} onChange={e => setDate(e.target.value)} className="h-11 font-black" />
                </div>
                {isSunday && (
                    <div className="flex items-center gap-3 bg-amber-50 p-3 rounded-xl border border-amber-100">
                        <Switch checked={isSundayWorking} onCheckedChange={setIsSundayWorking} className="scale-75" />
                        <Label className="text-[10px] font-black uppercase text-amber-700 leading-none">Enable Working Sunday</Label>
                    </div>
                )}
            </div>

            <Separator />

            <div className="space-y-3 max-h-[40vh] overflow-y-auto pr-2 scrollbar-hide text-left">
                {workers.map(worker => (
                    <div key={worker.id} className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 border border-slate-100 shadow-sm text-left">
                        <div className="flex flex-col text-left">
                            <span className="font-black text-xs uppercase text-slate-800 text-left">{worker.name}</span>
                            <span className="text-[8px] font-bold text-slate-400 uppercase tracking-widest text-left">{worker.gender}</span>
                        </div>
                        <RadioGroup 
                            disabled={isSunday && !isSundayWorking}
                            value={attendance[worker.id]} 
                            onValueChange={v => handleStatusChange(worker.id, v)} 
                            className="flex items-center gap-4"
                        >
                            <div className="flex items-center space-x-1.5">
                                <RadioGroupItem value="P" id={`p-${worker.id}`} className="h-4 w-4 border-2 border-green-600 text-green-600" />
                                <Label htmlFor={`p-${worker.id}`} className="text-[10px] font-black text-green-600 cursor-pointer">P</Label>
                            </div>
                            <div className="flex items-center space-x-1.5">
                                <RadioGroupItem value="AB" id={`a-${worker.id}`} className="h-4 w-4 border-2 border-rose-600 text-rose-600" />
                                <Label htmlFor={`a-${worker.id}`} className="text-[10px] font-black text-rose-600 cursor-pointer">AB</Label>
                            </div>
                        </RadioGroup>
                    </div>
                ))}
            </div>

            <DialogFooter className="bg-slate-50 p-6 -mx-6 -mb-6 border-t rounded-b-[2rem] text-left">
                <Button variant="ghost" onClick={onCancel} className="font-black uppercase text-xs text-slate-500">Discard</Button>
                <Button onClick={handleBatchSave} className="font-black uppercase tracking-widest shadow-xl shadow-primary/30 h-12 px-12 rounded-2xl leading-none">COMMIT ATTENDANCE</Button>
            </DialogFooter>
        </div>
    );
};

export default function PanchayatWorkersPage() {
    const router = useRouter();
    const { settings, updatePanchayatWorkersMaster, updateBreedingSiteReports, updateBreedingSiteMusters, updateSettings } = useAppContext();
    const { toast } = useToast();
    
    const masterWorkers = useMemo(() => settings.panchayatWorkersMaster || [], [settings.panchayatWorkersMaster]);
    const reports = useMemo(() => settings.breedingSiteReports || [], [settings.breedingSiteReports]);
    const savedMusters = useMemo(() => settings.breedingSiteMusters || [], [settings.breedingSiteMusters]);
    const workerAvailability = useMemo(() => settings.panchayatWorkerAvailability || {}, [settings.panchayatWorkerAvailability]);

    const [selectedYear, setSelectedYear] = useState(currentYear);
    const [selectedMonth, setSelectedMonth] = useState(getMonth(new Date()));
    const [newName, setNewName] = useState('');
    const [newGender, setNewGender] = useState<'Male' | 'Female' | 'Other'>('Male');
    const [showDailyForm, setShowDailyForm] = useState(false);

    const monthKey = `${selectedYear}-${selectedMonth}`;
    const isMonthFinalized = useMemo(() => savedMusters.some(m => m.id === monthKey), [savedMusters, monthKey]);
    
    // Explicitly check for true. Defaults to false if not set.
    const isWorkerActiveForMonth = workerAvailability[monthKey] === true;

    const monthStart = startOfMonth(new Date(selectedYear, selectedMonth));
    const monthEnd = endOfMonth(new Date(selectedYear, selectedMonth));
    const days = eachDayOfInterval({ start: monthStart, end: monthEnd });

    const getWorkerStatus = (workerId: string, date: Date) => {
        const dateStr = format(date, 'yyyy-MM-dd');
        const report = reports.find(r => format(parseISO(r.date), 'yyyy-MM-dd') === dateStr);
        if (!report) return null;
        if (report.isNilReport) return 'NIL';
        const wasPresent = (report.entry?.panchayatWorkers || []).some(w => w.id === workerId);
        return wasPresent ? 'P' : 'AB';
    };

    const handleAddWorker = () => {
        if (!newName.trim()) return;
        const newWorker: PanchayatWorker = { id: `pw-${Date.now()}`, name: newName.trim().toUpperCase(), gender: newGender };
        updatePanchayatWorkersMaster(prev => [...(prev || []), newWorker]);
        setNewName('');
        toast({ title: 'Personnel Indexed' });
    };

    const handleDailyAttendanceSave = (date: string, attendanceMap: Record<string, string>) => {
        const presentWorkers = masterWorkers.filter(w => attendanceMap[w.id] === 'P');
        const existingReport = reports.find(r => format(parseISO(r.date), 'yyyy-MM-dd') === date);

        if (existingReport) {
            updateBreedingSiteReports(prev => prev.map(r => r.id === existingReport.id ? {
                ...r,
                isNilReport: false,
                entry: { ...(r.entry || {}), panchayatWorkers: presentWorkers }
            } as BreedingSiteReport : r));
        } else {
            const newReport: BreedingSiteReport = {
                id: `bsr-att-${Date.now()}`,
                date: new Date(date).toISOString(),
                faliyaName: 'Attendance Update',
                isNilReport: false,
                aamCentreId: settings.aamCentreId!,
                aamCentreName: settings.aamCentreName,
                entry: { 
                    totalHouseScreening: 0, totalHousePositive: 0, industryScreening: 0, industryPositive: 0, 
                    constructionScreening: 0, constructionPositive: 0, scrapSiteScreening: 0, scrapSitePositive: 0, 
                    schoolScreening: 0, schoolPositive: 0, plasticContainerScreening: 0, plasticContainerPositive: 0, 
                    tinContainerScreening: 0, tinContainerPositive: 0, clayPotScreening: 0, clayPotPositive: 0, 
                    cementTankScreening: 0, cementTankPositive: 0, tyresScreening: 0, tyresPositive: 0, 
                    anyOthersScreening: 0, anyOthersPositive: 0, noticeIssued: 0, fine: 0, spreadLarvicide: '', 
                    panchayatWorkers: presentWorkers 
                }
            };
            updateBreedingSiteReports(prev => [...(prev || []), newReport]);
        }
        setShowDailyForm(false);
        toast({ title: 'Attendance Synced' });
    };

    const handleFinalizeMonth = () => {
        if (isMonthFinalized) return;

        const attendanceData: Record<string, Record<string, string>> = {};
        masterWorkers.forEach(worker => {
            attendanceData[worker.id] = {};
            days.forEach(day => {
                const status = getWorkerStatus(worker.id, day);
                attendanceData[worker.id][format(day, 'yyyy-MM-dd')] = status || (format(day, 'EEEE') === 'Sunday' ? 'OFF' : 'AB');
            });
        });

        const newMuster: BreedingSiteMuster = {
            id: monthKey,
            year: selectedYear,
            month: selectedMonth,
            attendanceData,
            workers: [...masterWorkers],
            finalized: true,
            finalizedAt: new Date().toISOString()
        };

        updateBreedingSiteMusters(prev => [...(prev || []), newMuster]);
        toast({ title: "Session Finalized" });
    };

    const handleExport = (formatType: 'pdf' | 'excel') => {
        if (formatType === 'pdf') {
            const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
            addFontAndSet(doc);
            generateSplitMusterPdf(doc, settings, selectedYear, selectedMonth, masterWorkers, (wid, d) => getWorkerStatus(wid, d));
            doc.save(`MUSTER_${settings.aamCentreName.replace(/\s/g, '_')}_${monthKey}.pdf`);
        } else {
            const headers = ["PERSONNEL NAME", ...days.map(d => format(d, 'd'))];
            const data = masterWorkers.map(w => [
                w.name,
                ...days.map(d => {
                    const status = getWorkerStatus(w.id, d);
                    if (status) return status;
                    return format(d, 'EEEE') === 'Sunday' ? 'OFF' : 'AB';
                })
            ]);
            const worksheet = XLSX.utils.json_to_sheet([headers, ...data]);
            const workbook = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(workbook, worksheet, "Muster");
            XLSX.writeFile(workbook, `MUSTER_${settings.aamCentreName.replace(/\s/g, '_')}_${monthKey}.xlsx`);
        }
        toast({ title: 'Export Generated' });
    };

    return (
        <div className="flex-1 space-y-6 p-4 md:p-8 pt-6 bg-slate-50/30 overflow-x-hidden max-w-full min-h-screen text-left">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-2 text-left">
                <div className="flex items-center gap-4 text-left">
                    <Button variant="default" size="lg" className="h-12 w-12 p-0 shadow-lg text-left" onClick={() => router.back()}>
                        <ArrowLeft className="h-6 w-6" />
                    </Button>
                    <div className="flex flex-col text-left">
                        <h2 className="text-3xl font-black tracking-tighter uppercase text-slate-800 leading-none text-left">Personnel Registry</h2>
                        <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.3em] opacity-60 mt-1 leading-none text-left">Panchayat Deployment Command Terminal</p>
                    </div>
                </div>
                <div className="flex gap-2 text-left">
                    <Badge variant="outline" className="h-11 px-4 border-2 border-primary/20 bg-white flex items-center gap-2 text-left">
                        <ShieldCheck className="h-4 w-4 text-primary" />
                        <span className="font-black text-[10px] uppercase tracking-widest text-slate-600 leading-none">Protocol v5.0 Active</span>
                    </Badge>
                    <Button 
                        disabled={!isWorkerActiveForMonth}
                        onClick={() => setShowDailyForm(true)} 
                        className="font-black uppercase tracking-widest shadow-xl shadow-primary/30 h-11 px-8 rounded-2xl leading-none text-left"
                    >
                        <ListPlus className="mr-2 h-4 w-4 text-left"/> DAILY ATTENDANCE
                    </Button>
                </div>
            </div>

            <Card className="border-none shadow-xl rounded-3xl overflow-hidden bg-white text-left">
                <CardHeader className="bg-slate-50 p-6 border-b text-left">
                    <CardTitle className="text-sm font-black uppercase tracking-widest text-slate-800 text-left">Operational Distribution Status</CardTitle>
                </CardHeader>
                <CardContent className="flex items-center justify-between p-8 text-left">
                    <div className="space-y-1 text-left">
                        <Label className="text-[10px] font-black uppercase text-slate-500 ml-1 leading-none text-left">Worker Deployment Toggle</Label>
                        <p className="text-xs font-bold text-slate-600 text-left leading-relaxed">Indicate if any workers were distributed/deployed for Gram Panchayat this month.</p>
                    </div>
                    <div className="flex items-center gap-4 text-left">
                        <Switch checked={isWorkerActiveForMonth} onCheckedChange={(val) => {
                            updateSettings(prev => ({
                                ...prev,
                                panchayatWorkerAvailability: {
                                    ...(prev.panchayatWorkerAvailability || {}),
                                    [monthKey]: val
                                }
                            }));
                            toast({ title: val ? "Worker tracking enabled" : "Month marked as Not Distributed" });
                        }} className="scale-110" />
                        <Badge variant={isWorkerActiveForMonth ? "default" : "destructive"} className="font-black h-8 px-6 text-xs uppercase leading-none">
                            {isWorkerActiveForMonth ? "DISTRIBUTED" : "NOT DISTRIBUTED"}
                        </Badge>
                    </div>
                </CardContent>
            </Card>

            {!isWorkerActiveForMonth && (
                <Alert variant="destructive" className="rounded-[2rem] border-2 border-rose-200 bg-rose-50 shadow-2xl animate-in slide-in-from-top-4 duration-500 text-left">
                    <AlertCircle className="h-8 w-8 text-rose-600" />
                    <div className="ml-4 text-left">
                        <AlertTitle className="font-black uppercase tracking-[0.2em] text-rose-700 text-lg leading-none text-left">WORKER NOT DISTRIBUTED</AlertTitle>
                        <AlertDescription className="text-sm font-black text-rose-600 mt-2 leading-relaxed text-left">
                             Worker not Distributed for Gram Panchayat this month for <strong>{monthsList[selectedMonth]} {selectedYear}</strong>.
                             <p className="text-[10px] font-bold mt-2 opacity-70">Note: Manual attendance and notifications are deactivated when distribution status is OFF.</p>
                        </AlertDescription>
                    </div>
                </Alert>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 text-left">
                <Card className="border-none shadow-xl rounded-[2.5rem] overflow-hidden bg-white h-fit text-left">
                    <CardHeader className="bg-slate-800 text-white p-8 text-left">
                        <CardTitle className="text-sm font-black uppercase tracking-widest flex items-center gap-2 text-left">
                            <Users className="h-4 w-4 text-primary text-left"/> Master Enrollment
                        </CardTitle>
                        <CardDescription className="text-slate-400 font-bold uppercase text-[9px] mt-1 text-left">Personnel registration interface</CardDescription>
                    </CardHeader>
                    <CardContent className="p-8 space-y-6 text-left">
                        <div className="space-y-4 text-left">
                            <div className="space-y-1.5 text-left">
                                <Label className="text-[10px] font-black uppercase text-slate-500 ml-1 leading-none text-left">Personnel Legal Name *</Label>
                                <Input value={newName} onChange={e => setNewName(e.target.value)} placeholder="ENTER FULL NAME..." className="h-12 font-black uppercase text-sm" />
                            </div>
                            <div className="space-y-1.5 text-left">
                                <Label className="text-[10px] font-black uppercase text-slate-500 ml-1 leading-none text-left">Gender Identification</Label>
                                <Select value={newGender} onValueChange={(v: any) => setNewGender(v)}>
                                    <SelectTrigger className="h-11 font-bold border-slate-200"><SelectValue /></SelectTrigger>
                                    <SelectContent className="rounded-xl text-left">
                                        <SelectItem value="Male" className="font-bold">MALE</SelectItem>
                                        <SelectItem value="Female" className="font-bold">FEMALE</SelectItem>
                                        <SelectItem value="Other" className="font-bold">OTHER</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            <Button onClick={handleAddWorker} className="w-full h-12 font-black uppercase tracking-widest shadow-xl shadow-primary/30 rounded-2xl leading-none">
                                COMMIT TO MASTER
                            </Button>
                        </div>

                        <Separator className="opacity-50" />

                        <div className="space-y-4 text-left">
                            <h4 className="text-[10px] font-black uppercase tracking-widest text-slate-400 leading-none">Enrolled Staff ({masterWorkers.length})</h4>
                            <ScrollArea className="h-[200px] pr-4">
                                <div className="space-y-2 text-left">
                                    {masterWorkers.map(w => (
                                        <div key={w.id} className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 border border-slate-100 hover:bg-white transition-all shadow-sm text-left text-left">
                                            <div className="flex flex-col text-left">
                                                <span className="font-black text-xs uppercase text-slate-800 leading-none text-left">{w.name}</span>
                                                <span className="text-[8px] font-bold text-slate-400 uppercase mt-1 leading-none text-left">{w.gender}</span>
                                            </div>
                                            <AlertDialog>
                                                <AlertDialogTrigger asChild>
                                                    <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:bg-destructive/10 rounded-full"><Trash2 className="h-4 w-4"/></Button>
                                                </AlertDialogTrigger>
                                                <AlertDialogContent className="rounded-3xl border-none shadow-2xl text-left">
                                                    <AlertDialogHeader className="text-left text-left text-left">
                                                        <AlertDialogTitle className="font-black uppercase tracking-tighter text-destructive text-left text-left">Remove Personnel?</AlertDialogTitle>
                                                        <AlertDialogDescription className="font-bold text-slate-600 pt-2 leading-relaxed text-left text-left text-left text-left">Permanently delete "{w.name}" from the master registry?</AlertDialogDescription>
                                                    </AlertDialogHeader>
                                                    <AlertDialogFooterComponent className="text-left text-left text-left">
                                                        <AlertDialogCancel className="font-bold rounded-xl text-left text-left">Cancel</AlertDialogCancel>
                                                        <AlertDialogAction onClick={() => updatePanchayatWorkersMaster(prev => prev.filter(it => it.id !== w.id))} className="bg-destructive font-black rounded-xl leading-none text-left text-left">DELETE</AlertDialogAction>
                                                    </AlertDialogFooterComponent>
                                                </AlertDialogContent>
                                            </AlertDialog>
                                        </div>
                                    ))}
                                </div>
                            </ScrollArea>
                        </div>
                    </CardContent>
                </Card>

                <div className="lg:col-span-2 space-y-6 text-left">
                    <Card className="border-none shadow-2xl rounded-[2.5rem] overflow-hidden bg-white text-left">
                        <CardHeader className="bg-slate-800 text-white p-8 text-left">
                            <div className="flex flex-col sm:flex-row justify-between items-center gap-6 text-left text-left">
                                <div className="flex items-center gap-4 text-left text-left text-left">
                                    <div className="h-14 w-14 rounded-2xl bg-primary/10 flex items-center justify-center text-primary border border-primary/20 shadow-inner text-left text-left text-left">
                                        <CalendarDays className="h-8 w-8 text-left text-left text-left" />
                                    </div>
                                    <div className="text-left text-left text-left">
                                        <CardTitle className="text-2xl font-black uppercase tracking-tight leading-none text-left text-left text-left">Attendance Terminal</CardTitle>
                                        <CardDescription className="text-slate-400 font-bold uppercase text-[9px] tracking-widest mt-2 leading-none text-left text-left text-left">Interactive Surveillance Muster</CardDescription>
                                    </div>
                                </div>
                                <div className="flex gap-3 text-left">
                                    <Select value={String(selectedMonth)} onValueChange={v => setSelectedMonth(Number(v))}>
                                        <SelectTrigger className="h-10 bg-slate-700 border-none text-white font-bold uppercase text-[10px] w-[140px] text-left text-left"><SelectValue /></SelectTrigger>
                                        <SelectContent className="rounded-xl text-left text-left">{monthsList.map((m, i) => <SelectItem key={i} value={String(i)} className="font-bold text-[10px] uppercase text-left">{m}</SelectItem>)}</SelectContent>
                                    </Select>
                                    <Select value={String(selectedYear)} onValueChange={v => setSelectedYear(Number(v))}>
                                        <SelectTrigger className="h-10 bg-slate-700 border-none text-white font-bold w-[100px] text-left text-left"><SelectValue /></SelectTrigger>
                                        <SelectContent className="rounded-xl text-left text-left">{years.map(y => <SelectItem key={y} value={String(y)} className="font-bold text-left text-left">{y}</SelectItem>)}</SelectContent>
                                    </Select>
                                </div>
                            </div>
                        </CardHeader>
                        <CardContent className="p-0 text-left">
                            <div className="p-8 space-y-8 text-left">
                                <div className="text-center space-y-3">
                                    <h3 className="text-4xl font-black uppercase tracking-tighter text-slate-800 leading-none">{settings.aamCentreName}</h3>
                                    <p className="text-xs font-black text-slate-400 uppercase tracking-[0.4em] leading-none">PHC: {settings.phcName}</p>
                                    <div className="flex justify-center gap-4 pt-4">
                                        <Badge className="bg-slate-800 text-white font-black uppercase px-8 h-10 text-xs tracking-widest shadow-xl ring-4 ring-slate-100">{monthsList[selectedMonth]} {selectedYear}</Badge>
                                        <DropdownMenu>
                                            <DropdownMenuTrigger asChild>
                                                <Button variant="outline" className="h-10 font-black border-2 border-primary/20 bg-white text-primary shadow-sm px-6 rounded-xl leading-none text-left"><FileDown className="mr-2 h-4 w-4 text-left"/>EXPORT OPTIONS</Button>
                                            </DropdownMenuTrigger>
                                            <DropdownMenuContent align="end" className="rounded-xl shadow-2xl border-none text-left text-left">
                                                <DropdownMenuItem onClick={() => handleExport('pdf')} className="font-bold text-xs uppercase tracking-tight text-primary text-left text-left"><FileText className="mr-2 h-4 w-4 text-left"/>Download as PDF</DropdownMenuItem>
                                                <DropdownMenuItem onClick={() => handleExport('excel')} className="font-bold text-xs uppercase tracking-tight text-green-600 text-left text-left"><FileSpreadsheet className="mr-2 h-4 w-4 text-left"/>Download as Excel</DropdownMenuItem>
                                            </DropdownMenuContent>
                                        </DropdownMenu>
                                    </div>
                                </div>

                                <Card className="border-none shadow-2xl rounded-[2.5rem] overflow-hidden bg-white border-2 border-slate-100 text-left">
                                    <ScrollArea className="w-full text-left">
                                        <div className="min-w-max text-left text-left">
                                            <Table className="border-collapse text-left text-left">
                                                <TableHeader className="bg-slate-800 text-left">
                                                    <TableRow className="h-14 hover:bg-transparent border-b border-white/5 text-left text-left">
                                                        <TableHead className="w-[250px] text-white font-black text-[10px] uppercase border-r border-white/10 sticky left-0 z-40 bg-slate-800 shadow-xl text-left">PERSONNEL IDENTITY INDEX</TableHead>
                                                        {days.map(d => (
                                                            <TableHead key={d.toString()} className="text-white text-center font-black text-[10px] p-0 w-10 border-r border-white/5 text-left">{format(d, 'd')}</TableHead>
                                                        ))}
                                                    </TableRow>
                                                </TableHeader>
                                                <TableBody className="text-left text-left">
                                                    {masterWorkers.map(w => (
                                                        <TableRow key={w.id} className="h-12 hover:bg-primary/5 transition-colors border-b border-slate-200 text-left text-left">
                                                            <TableCell className="font-black text-xs uppercase text-slate-700 border-r border-slate-300 bg-slate-50 sticky left-0 z-20 shadow-md whitespace-nowrap min-w-[200px] text-left">{w.name}</TableCell>
                                                            {days.map(d => {
                                                                const status = getWorkerStatus(w.id, d);
                                                                const isSunday = format(d, 'EEEE') === 'Sunday';
                                                                const displayStatus = status || (isSunday ? 'OFF' : 'AB');
                                                                
                                                                return (
                                                                    <TableCell 
                                                                        key={d.toString()} 
                                                                        className={cn(
                                                                            "text-center p-0 border-r border-slate-200 font-black text-[11px] transition-all",
                                                                            displayStatus === 'P' ? "text-green-600 bg-green-50/20" : 
                                                                            (displayStatus === 'OFF' ? "text-slate-300 bg-slate-50" : "text-rose-600/20 hover:text-rose-600 hover:bg-rose-50 cursor-pointer")
                                                                        )}
                                                                    >
                                                                        {displayStatus}
                                                                    </TableCell>
                                                                )
                                                            })}
                                                        </TableRow>
                                                    ))}
                                                </TableBody>
                                            </Table>
                                        </div>
                                        <ScrollBar orientation="horizontal" className="bg-slate-100 text-left" />
                                    </ScrollArea>
                                </Card>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-12 pt-16 px-10 text-left">
                                    <div className="text-center space-y-4 text-left">
                                        <div className="h-0.5 bg-slate-800 w-full opacity-20 text-left" />
                                        <p className="text-[10px] font-black uppercase tracking-widest text-slate-800 leading-none text-left">Official Signature of MPHW</p>
                                    </div>
                                    <div className="text-center space-y-4 text-left">
                                        <div className="h-0.5 bg-slate-800 w-full opacity-20 text-left" />
                                        <p className="text-[10px] font-black uppercase tracking-widest text-slate-800 leading-none text-left">Official Signature of CHO</p>
                                    </div>
                                </div>
                            </div>
                        </CardContent>
                        <CardFooter className="bg-slate-50 border-t p-8 flex justify-center items-center gap-6 text-left">
                            <p className="text-[10px] font-black uppercase text-slate-400 tracking-[0.5em] leading-none text-left">AAM Personnel Monitoring System Active</p>
                            {!isMonthFinalized ? (
                                <Button 
                                    disabled={!isWorkerActiveForMonth}
                                    onClick={handleFinalizeMonth} 
                                    className="font-black uppercase tracking-widest shadow-xl shadow-primary/30 rounded-2xl h-12 px-12 bg-primary text-left"
                                >
                                    FINALIZE & END SESSION
                                </Button>
                            ) : (
                                <Badge className="h-12 px-12 rounded-2xl font-black text-xs uppercase bg-green-600 shadow-xl shadow-green-100 border-none leading-none text-left"><CheckCircle2 className="mr-2 h-5 w-5 text-left"/>SESSION ARCHIVED</Badge>
                            )}
                        </CardFooter>
                    </Card>

                    <Card className="border-none shadow-xl rounded-[2.5rem] overflow-hidden bg-white text-left">
                        <CardHeader className="bg-slate-100 p-6 border-b text-left">
                            <CardTitle className="text-sm font-black uppercase tracking-widest flex items-center gap-2 text-left text-left">
                                <Archive className="h-4 w-4 text-primary text-left text-left" /> Saved Musters Archive
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="p-0 text-left text-left">
                            <div className="divide-y divide-slate-50 text-left text-left">
                                {savedMusters.sort((a,b) => b.id.localeCompare(a.id)).map(muster => (
                                    <div key={muster.id} className="p-6 flex items-center justify-between hover:bg-slate-50 transition-colors text-left text-left">
                                        <div className="flex items-center gap-4 text-left text-left">
                                            <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary border border-primary/20 text-left text-left text-left">
                                                <Calendar className="h-5 w-5 text-left text-left text-left" />
                                            </div>
                                            <div className="text-left text-left">
                                                <p className="font-black text-lg text-slate-800 uppercase leading-none tracking-tighter text-left text-left">{monthsList[muster.month]} {muster.year}</p>
                                                <p className="text-[9px] font-bold text-slate-400 mt-1 uppercase tracking-widest leading-none text-left text-left">Committed on: {muster.finalizedAt ? format(parseISO(muster.finalizedAt), 'PPP') : 'N/A'}</p>
                                            </div>
                                        </div>
                                        <div className="flex gap-2 text-left">
                                            <Button variant="outline" size="sm" className="h-9 font-black text-[10px] border-2 bg-white px-4 rounded-xl leading-none text-left" onClick={() => {
                                                const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
                                                addFontAndSet(doc);
                                                generateSplitMusterPdf(doc, settings, muster.year, muster.month, muster.workers, (wid, d) => muster.attendanceData[wid]?.[format(d, 'yyyy-MM-dd')]);
                                                doc.save(`ARCHIVE_MUSTER_${settings.aamCentreName.replace(/\s/g, '_')}_${muster.id}.pdf`);
                                            }}><FileDown className="mr-1.5 h-3.5 w-3.5 text-left"/>PDF</Button>
                                            <AlertDialog>
                                                <AlertDialogTrigger asChild>
                                                    <Button variant="ghost" size="icon" className="h-9 w-9 text-destructive hover:bg-destructive/10 rounded-full text-left text-left text-left"><Trash2 className="h-4 w-4 text-left text-left" /></Button>
                                                </AlertDialogTrigger>
                                                <AlertDialogContent className="rounded-[2.5rem] border-none shadow-2xl text-left text-left">
                                                    <AlertDialogHeader className="text-left text-left text-left">
                                                        <AlertDialogTitle className="font-black uppercase tracking-tighter text-destructive text-left text-left">Erase Audit History?</AlertDialogTitle>
                                                        <AlertDialogDescription className="font-bold text-slate-600 pt-2 leading-relaxed text-left text-left">Permanently remove the finalized muster for <span className="text-slate-900 font-black">{monthsList[muster.month]} {muster.year}</span>?</AlertDialogDescription>
                                                    </AlertDialogHeader>
                                                    <AlertDialogFooterComponent className="gap-2 text-left text-left">
                                                        <AlertDialogCancel className="font-bold rounded-xl text-left text-left">Cancel</AlertDialogCancel>
                                                        <AlertDialogAction onClick={() => updateBreedingSiteMusters(prev => prev.filter(m => m.id !== muster.id))} className="bg-destructive font-black rounded-xl uppercase text-[10px] leading-none text-left text-left">PURGE</AlertDialogAction>
                                                    </AlertDialogFooterComponent>
                                                </AlertDialogContent>
                                            </AlertDialog>
                                        </div>
                                    </div>
                                ))}
                                {savedMusters.length === 0 && (
                                    <div className="py-20 text-center opacity-20 flex flex-col items-center text-left text-left text-left">
                                        <Archive className="h-16 w-16 mb-4 text-left text-left" />
                                        <p className="font-black uppercase tracking-widest text-xs leading-none text-left text-left">Library Idle: No Archives Found</p>
                                    </div>
                                )}
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </div>

            <Dialog open={showDailyForm} onOpenChange={setShowDailyForm}>
                <DialogContent className="max-w-2xl rounded-[2.5rem] border-none shadow-2xl overflow-hidden p-0 bg-white text-left">
                    <DialogHeader className="bg-slate-800 text-white p-8 text-left text-left">
                        <DialogTitleModal className="text-3xl font-black uppercase tracking-tighter leading-none text-left text-left">Attendance Terminal</DialogTitleModal>
                        <DialogDescription className="text-slate-400 font-bold uppercase text-[10px] tracking-widest mt-1 leading-none text-left text-left">Personnel deployment commitment interface</DialogDescription>
                    </DialogHeader>
                    <div className="p-8 pt-4 text-left text-left">
                        <DailyAttendanceForm 
                            workers={masterWorkers}
                            onSave={handleDailyAttendanceSave}
                            onCancel={() => setShowDailyForm(false)}
                        />
                    </div>
                </DialogContent>
            </Dialog>
        </div>
    );
}

const generateSplitMusterPdf = (doc: jsPDF, settings: any, year: number, month: number, workers: PanchayatWorker[], getStatus: (wid: string, d: Date) => string | null) => {
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const monthName = monthsList[month];
    const monthStart = startOfMonth(new Date(year, month));
    const monthEnd = endOfMonth(new Date(year, month));
    const allDays = eachDayOfInterval({ start: monthStart, end: monthEnd });

    const drawProfessionalBorder = () => {
        doc.setDrawColor(0);
        doc.setLineWidth(0.5);
        doc.rect(5, 5, pageWidth - 10, pageHeight - 10);
        doc.setLineWidth(0.1);
        doc.rect(6, 6, pageWidth - 12, pageHeight - 12);
    };

    drawProfessionalBorder();

    // Institutional Header
    doc.setFontSize(18).setFont('helvetica', 'bold').setTextColor(30, 41, 59);
    doc.text(settings.aamCentreName.toUpperCase(), pageWidth / 2, 15, { align: 'center' });
    doc.setFontSize(12).setFont('helvetica', 'normal').setTextColor(100);
    doc.text(`PHC: ${settings.phcName} | Official Registry Record`, pageWidth / 2, 22, { align: 'center' });
    
    doc.setFontSize(16).setFont('helvetica', 'bold').setTextColor(0);
    doc.text("BREEDING SITE WORKERS MUSTER", pageWidth / 2, 32, { align: 'center' });
    doc.setFontSize(12).text(`${monthName.toUpperCase()} ${year}`, pageWidth / 2, 38, { align: 'center' });

    // Table 1: Days 1 to 15
    const days1to15 = allDays.slice(0, 15);
    const headers1 = ["PERSONNEL NAME", ...days1to15.map(d => format(d, 'd'))];
    const data1 = workers.map(w => [
        w.name,
        ...days1to15.map(d => {
            const status = getStatus(w.id, d);
            if (status) return status;
            return format(d, 'EEEE') === 'Sunday' ? 'OFF' : 'AB';
        })
    ]);

    (doc as any).autoTable({
        head: [headers1],
        body: data1,
        startY: 45,
        theme: 'grid',
        styles: { fontSize: 9, halign: 'center', cellPadding: 2, font: 'helvetica', lineColor: [0, 0, 0], lineWidth: 0.1 },
        headStyles: { fillColor: [30, 41, 59], textColor: 255, fontStyle: 'bold' },
        columnStyles: { 0: { halign: 'left', cellWidth: 50, fontStyle: 'bold' } },
        margin: { left: 10, right: 10 }
    });

    // Table 2: Days 16 to end
    const days16onwards = allDays.slice(15);
    const headers2 = ["PERSONNEL NAME", ...days16onwards.map(d => format(d, 'd'))];
    const data2 = workers.map(w => [
        w.name,
        ...days16onwards.map(d => {
            const status = getStatus(w.id, d);
            if (status) return status;
            return format(d, 'EEEE') === 'Sunday' ? 'OFF' : 'AB';
        })
    ]);

    (doc as any).autoTable({
        head: [headers2],
        body: data2,
        startY: (doc as any).lastAutoTable.finalY + 15,
        theme: 'grid',
        styles: { fontSize: 9, halign: 'center', cellPadding: 2, font: 'helvetica', lineColor: [0, 0, 0], lineWidth: 0.1 },
        headStyles: { fillColor: [30, 41, 59], textColor: 255, fontStyle: 'bold' },
        columnStyles: { 0: { halign: 'left', cellWidth: 50, fontStyle: 'bold' } },
        margin: { left: 10, right: 10 }
    });

    // Signatures
    const finalY = (doc as any).lastAutoTable.finalY + 30;
    doc.setFontSize(10).setFont('helvetica', 'bold');
    doc.line(15, finalY - 5, 75, finalY - 5);
    doc.text("Official Signature of MPHW", 45, finalY, { align: 'center' });

    doc.line(pageWidth - 75, finalY - 5, pageWidth - 15, finalY - 5);
    doc.text("Official Signature of CHO", pageWidth - 45, finalY, { align: 'center' });

    const footerText = `System Generated Official Register | ${format(new Date(), 'PPP p')}`;
    doc.setFontSize(7).setTextColor(150);
    doc.text(footerText, pageWidth - 15, pageHeight - 12, { align: 'right' });
};
