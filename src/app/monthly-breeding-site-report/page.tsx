
"use client";

import React, { useState, useEffect, useMemo } from 'react';
import { useToast } from '@/hooks/use-toast';
import type { BreedingSiteReport, BreedingSiteReportEntry, PanchayatWorker, NilReportReason } from '@/lib/types';
import { format, getYear, getMonth, parseISO, isValid } from 'date-fns';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableFooter } from '@/components/ui/table';
import { ArrowLeft, PlusCircle, Trash2, Edit, Save, X, FileDown, Eye, FileText, FileSpreadsheet, Search, ShieldCheck, ClipboardList, Activity, CheckCircle, Droplet, Users, ListChecks, CalendarRange, AlertCircle, Ban, ChevronDown, Archive, Trash } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useAppContext } from '@/context/app-context';
import SetupScreen from '@/components/setup-screen';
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { Loader } from '@/components/loader';
import { Checkbox } from '@/components/ui/checkbox';
import { Switch } from '@/components/ui/switch';
import { ScrollArea } from '@/components/ui/scroll-area';
import { addFontAndSet } from '@/lib/fonts/PTSans-Regular-normal';
import Link from 'next/link';
import { cn } from '@/lib/utils';

const monthsList = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
];

const years = Array.from({ length: 10 }, (_, i) => getYear(new Date()) - i);

const initialEntry: BreedingSiteReportEntry = {
    totalHouseScreening: 0, totalHousePositive: 0,
    industryScreening: 0, industryPositive: 0,
    constructionScreening: 0, constructionPositive: 0,
    scrapSiteScreening: 0, scrapSitePositive: 0,
    schoolScreening: 0, schoolPositive: 0,
    plasticContainerScreening: 0, plasticContainerPositive: 0,
    tinContainerScreening: 0, tinContainerPositive: 0,
    clayPotScreening: 0, clayPotPositive: 0,
    cementTankScreening: 0, cementTankPositive: 0,
    tyresScreening: 0, tyresPositive: 0,
    anyOthersScreening: 0, anyOthersPositive: 0,
    noticeIssued: 0,
    fine: 0,
    spreadLarvicide: '',
    panchayatWorkers: [],
};

const MetricInputCard = ({ title, sValue, pValue, onChange }: { title: string, sValue: number, pValue: number, onChange: (field: 's' | 'p', v: number) => void }) => {
    return (
        <Card className="border-2 border-slate-100 shadow-sm rounded-2xl overflow-hidden group hover:border-primary/20 transition-all bg-white">
            <CardHeader className="p-3 pb-1 border-b border-slate-50 bg-slate-50/50 text-left">
                <CardTitle className="text-[10px] font-black uppercase text-slate-500 tracking-tight leading-none text-left">{title}</CardTitle>
            </CardHeader>
            <CardContent className="p-3 flex items-center justify-between gap-4">
                <div className="flex-1 space-y-1">
                    <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest leading-none">SCREENED</p>
                    <Input type="number" value={sValue} onChange={e => onChange('s', Number(e.target.value))} className="h-8 text-center bg-slate-50 border-none shadow-none font-bold text-xs" />
                </div>
                <div className="flex-1 space-y-1">
                    <p className="text-[8px] font-black text-rose-400 uppercase tracking-widest leading-none">POSITIVE</p>
                    <Input type="number" value={pValue} onChange={e => onChange('p', Number(e.target.value))} className="h-8 font-black text-xs text-center bg-rose-50 border border-rose-100 shadow-none text-rose-600" />
                </div>
            </CardContent>
        </Card>
    );
}

const ReportForm = ({ onSave, onCancel, reportToEdit, faliyas, masterWorkers, isWorkerAvailable }: { onSave: (data: Partial<Omit<BreedingSiteReport, 'id' | 'aamCentreId' | 'aamCentreName'>>) => void, onCancel: () => void, reportToEdit?: BreedingSiteReport | null, faliyas: string[], masterWorkers: PanchayatWorker[], isWorkerAvailable: boolean }) => {
    const [formData, setFormData] = useState({
        date: reportToEdit?.date ? format(parseISO(reportToEdit.date), 'yyyy-MM-dd') : format(new Date(), 'yyyy-MM-dd'),
        faliyaName: reportToEdit?.faliyaName || '',
        entry: reportToEdit?.entry || JSON.parse(JSON.stringify(initialEntry))
    });
    
    const { toast } = useToast();

    const handleEntryChange = (field: keyof BreedingSiteReportEntry, value: any) => {
        setFormData(prev => ({ ...prev, entry: { ...prev.entry, [field]: value } }));
    };
    
    const handleToggleWorker = (worker: PanchayatWorker, checked: boolean) => {
        const current = formData.entry.panchayatWorkers || [];
        let updated;
        if (checked) {
            updated = [...current, worker];
        } else {
            updated = current.filter((w: any) => w.id !== worker.id);
        }
        handleEntryChange('panchayatWorkers', updated);
    }
    
    const containerTotals = useMemo(() => {
        const entry = formData.entry;
        const screeningTotal = (Number(entry.plasticContainerScreening) || 0) + (Number(entry.tinContainerScreening) || 0) + (Number(entry.clayPotScreening) || 0) + (Number(entry.cementTankScreening) || 0) + (Number(entry.tyresScreening) || 0) + (Number(entry.anyOthersScreening) || 0);
        const positiveTotal = (Number(entry.plasticContainerPositive) || 0) + (Number(entry.tinContainerPositive) || 0) + (Number(entry.clayPotPositive) || 0) + (Number(entry.cementTankPositive) || 0) + (Number(entry.tyresPositive) || 0) + (Number(entry.anyOthersPositive) || 0);
        return { screeningTotal, positiveTotal };
    }, [formData.entry]);

    const handleSave = () => {
        if (!formData.date || !formData.faliyaName) {
            toast({ variant: 'destructive', title: 'Missing Fields', description: 'Date and Faliya Name are required.' });
            return;
        }
        onSave({
            date: new Date(formData.date).toISOString(),
            faliyaName: formData.faliyaName,
            isNilReport: false,
            entry: formData.entry,
        });
    }

    return (
        <div className="space-y-6 max-h-[75vh] overflow-y-auto p-1 pr-4 scrollbar-hide text-left">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-1.5 text-left">
                    <Label className="text-[10px] font-black uppercase text-slate-500 ml-1 leading-none">Inspection Date *</Label>
                    <Input type="date" value={formData.date} onChange={e => setFormData({...formData, date: e.target.value})} className="h-11 font-bold border-slate-200 shadow-sm" />
                </div>
                <div className="space-y-1.5 text-left">
                    <Label className="text-[10px] font-black uppercase text-slate-500 ml-1 leading-none">Regional Faliya *</Label>
                    <Select value={formData.faliyaName} onValueChange={v => setFormData({...formData, faliyaName: v})}>
                        <SelectTrigger className="h-11 font-bold border-slate-200 shadow-sm"><SelectValue placeholder="Select Area" /></SelectTrigger>
                        <SelectContent className="rounded-xl">
                            {faliyas.map(f => <SelectItem key={f} value={f} className="font-bold uppercase text-[10px]">{f}</SelectItem>)}
                        </SelectContent>
                    </Select>
                </div>
            </div>
            
            <Separator />
            
            <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-primary flex items-center gap-2 leading-none text-left">
                <ShieldCheck className="h-3.5 w-3.5" /> Area Surveillance Metrics
            </h4>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                <MetricInputCard title="Residential Units" sValue={formData.entry.totalHouseScreening} pValue={formData.entry.totalHousePositive} onChange={(f, v) => handleEntryChange(f === 's' ? 'totalHouseScreening' : 'totalHousePositive', v)} />
                <MetricInputCard title="Industrial Hubs" sValue={formData.entry.industryScreening} pValue={formData.entry.industryPositive} onChange={(f, v) => handleEntryChange(f === 's' ? 'industryScreening' : 'industryPositive', v)} />
                <MetricInputCard title="Construction Sites" sValue={formData.entry.constructionScreening} pValue={formData.entry.constructionPositive} onChange={(f, v) => handleEntryChange(f === 's' ? 'constructionScreening' : 'constructionPositive', v)} />
                <MetricInputCard title="Scrap Repositories" sValue={formData.entry.scrapSiteScreening} pValue={formData.entry.scrapSitePositive} onChange={(f, v) => handleEntryChange(f === 's' ? 'scrapSiteScreening' : 'scrapSitePositive', v)} />
                <MetricInputCard title="Academic Facilities" sValue={formData.entry.schoolScreening} pValue={formData.entry.schoolPositive} onChange={(f, v) => handleEntryChange(f === 's' ? 'schoolScreening' : 'schoolPositive', v)} />
            </div>

            <Separator />
            <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-primary flex items-center gap-2 leading-none text-left">
                <Droplet className="h-3.5 w-3.5" /> Container Compliance Index
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                <MetricInputCard title="Plastic Inventory" sValue={formData.entry.plasticContainerScreening} pValue={formData.entry.plasticContainerPositive} onChange={(f, v) => handleEntryChange(f === 's' ? 'plasticContainerScreening' : 'plasticContainerPositive', v)} />
                <MetricInputCard title="Tin Hardware" sValue={formData.entry.tinContainerScreening} pValue={formData.entry.tinContainerPositive} onChange={(f, v) => handleEntryChange(f === 's' ? 'tinContainerScreening' : 'tinContainerPositive', v)} />
                <MetricInputCard title="Clay / Earthenware" sValue={formData.entry.clayPotScreening} pValue={formData.entry.clayPotPositive} onChange={(f, v) => handleEntryChange(f === 's' ? 'clayPotScreening' : 'clayPotPositive', v)} />
                <MetricInputCard title="Cemented Storage" sValue={formData.entry.cementTankScreening} pValue={formData.entry.cementTankPositive} onChange={(f, v) => handleEntryChange(f === 's' ? 'cementTankScreening' : 'cementTankPositive', v)} />
                <MetricInputCard title="Rubber / Tyres" sValue={formData.entry.tyresScreening} pValue={formData.entry.tyresPositive} onChange={(f, v) => handleEntryChange(f === 's' ? 'tyresScreening' : 'tyresPositive', v)} />
                <MetricInputCard title="Miscellaneous" sValue={formData.entry.anyOthersScreening} pValue={formData.entry.anyOthersPositive} onChange={(f, v) => handleEntryChange(f === 's' ? 'anyOthersScreening' : 'anyOthersPositive', v)} />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-800 text-white p-6 rounded-[2rem] shadow-xl">
                <div className="space-y-1 text-left">
                    <Label className="text-[9px] font-black uppercase text-slate-400">Consolidated Screening</Label>
                    <p className="text-3xl font-black tracking-tighter leading-none">{containerTotals.screeningTotal}</p>
                </div>
                <div className="space-y-1 text-left">
                    <Label className="text-[9px] font-black uppercase text-primary">Consolidated Anomalies</Label>
                    <p className="text-3xl font-black tracking-tighter leading-none text-primary">{containerTotals.positiveTotal}</p>
                </div>
            </div>

            <Separator />
            <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-primary flex items-center gap-2 leading-none text-left">
                <CheckCircle className="h-3.5 w-3.5" /> Operational Commitments
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-left">
                <div className="space-y-1.5 text-left">
                    <Label className="text-[9px] font-black uppercase text-slate-500">Notices Committed</Label>
                    <Input type="number" value={formData.entry.noticeIssued || 0} onChange={e => handleEntryChange('noticeIssued', Number(e.target.value))} className="h-11 font-bold" />
                </div>
                <div className="space-y-1.5 text-left">
                    <Label className="text-[9px] font-black uppercase text-slate-500">Fines Realized (₹)</Label>
                    <Input type="number" value={formData.entry.fine || 0} onChange={e => handleEntryChange('fine', Number(e.target.value))} className="h-11 font-bold" />
                </div>
                <div className="space-y-1.5 text-left">
                    <Label className="text-[9px] font-black uppercase text-slate-500">Larvicide Protocol</Label>
                    <Input value={formData.entry.spreadLarvicide || ''} onChange={e => handleEntryChange('spreadLarvicide', e.target.value)} className="h-11 font-bold uppercase text-[10px]" placeholder="e.g., TEMEPHOS" />
                </div>
            </div>

            <div className={cn(
                "space-y-4 p-6 rounded-[2.5rem] border transition-all shadow-inner text-left",
                isWorkerAvailable ? "bg-slate-50 border-slate-100" : "bg-slate-100 border-slate-200 opacity-50"
            )}>
                <div className="flex items-center justify-between">
                    <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 flex items-center gap-2 leading-none text-left">
                        <Users className="h-3.5 w-3.5" /> Personnel Deployment
                    </h4>
                    {!isWorkerAvailable && <Badge variant="destructive" className="font-black text-[8px] h-4">DISABLED FOR THIS PERIOD</Badge>}
                </div>
                
                {isWorkerAvailable ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                        {masterWorkers.map(worker => {
                            const isSelected = (formData.entry.panchayatWorkers || []).some((w: any) => w.id === worker.id);
                            return (
                                <div key={worker.id} className={cn(
                                    "flex items-center space-x-3 p-3 rounded-xl border transition-all cursor-pointer",
                                    isSelected ? "bg-primary/10 border-primary/20 shadow-sm scale-[1.02]" : "bg-white border-slate-200"
                                )} onClick={() => handleToggleWorker(worker, !isSelected)}>
                                    <Checkbox checked={isSelected} className="h-4 w-4 rounded border-2" onCheckedChange={() => {}} />
                                    <div className="flex flex-col text-left">
                                        <span className="text-[10px] font-black uppercase text-slate-800 leading-none">{worker.name}</span>
                                        <span className="text-[7px] font-bold text-slate-400 mt-1 uppercase leading-none">{worker.gender}</span>
                                    </div>
                                </div>
                            )
                        })}
                        {masterWorkers.length === 0 && (
                            <div className="col-span-full py-6 text-center">
                                <p className="text-[10px] font-black text-slate-400 uppercase">Registry Empty.</p>
                            </div>
                        )}
                    </div>
                ) : (
                    <div className="flex flex-col items-center justify-center py-10 gap-2">
                        <Ban className="h-8 w-8 text-slate-300" />
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none text-center">Personnel registry deactivated for this month</p>
                    </div>
                )}
            </div>

            <DialogFooter className="bg-slate-50 p-6 -mx-6 -mb-6 border-t rounded-b-[2rem]">
                <Button variant="ghost" onClick={onCancel} className="font-black uppercase text-xs text-slate-500">Discard</Button>
                <Button onClick={handleSave} className="font-black uppercase tracking-widest shadow-xl shadow-primary/30 h-12 px-12 rounded-2xl leading-none">COMMIT TO CLOUD</Button>
            </DialogFooter>
        </div>
    );
};

const NilReportForm = ({ onSave, onCancel }: { onSave: (data: Partial<Omit<BreedingSiteReport, 'id' | 'aamCentreId' | 'aamCentreName'>>) => void, onCancel: () => void }) => {
    const [date, setDate] = useState(format(new Date(), 'yyyy-MM-dd'));
    const [reason, setReason] = useState<NilReportReason>('Nil Report');
    const [otherReason, setOtherReason] = useState('');
    const { toast } = useToast();

    const handleSave = () => {
        if (!date || !reason) {
            toast({ variant: 'destructive', title: 'Missing Fields' });
            return;
        }
        if (reason === 'Other' && !otherReason) {
            toast({ variant: 'destructive', title: 'Details Required' });
            return;
        }
        onSave({ date: new Date(date).toISOString(), faliyaName: 'N/A', isNilReport: true, nilReportReason: reason, otherNilReason: reason === 'Other' ? otherReason : '' });
    }

    return (
         <div className="space-y-6 bg-white text-left">
            <div className="space-y-1.5 text-left">
                <Label className="text-[10px] font-black uppercase text-slate-500 ml-1 leading-none">Operational Date</Label>
                <Input type="date" value={date} onChange={e => setDate(e.target.value)} className="h-11 font-bold border-slate-200 shadow-sm" />
            </div>
            <div className="space-y-1.5 text-left">
                <Label className="text-[10px] font-black uppercase text-slate-500 ml-1 leading-none">Exclusion Rationale</Label>
                <Select value={reason} onValueChange={(v: NilReportReason) => setReason(v)}>
                    <SelectTrigger className="h-11 font-black uppercase text-xs border-slate-200 bg-white"><SelectValue/></SelectTrigger>
                    <SelectContent className="rounded-xl">
                        <SelectItem value="Nil Report" className="font-bold uppercase text-[10px]">NIL REPORT (DEFAULT)</SelectItem>
                        <SelectItem value="Sunday" className="font-bold uppercase text-[10px]">SUNDAY (WEEKLY OFF)</SelectItem>
                        <SelectItem value="Holiday" className="font-bold uppercase text-[10px]">PUBLIC HOLIDAY</SelectItem>
                        <SelectItem value="CL Leave" className="font-bold text-amber-600 uppercase text-[10px]">CASUAL LEAVE (CL)</SelectItem>
                        <SelectItem value="EL Leave" className="font-bold text-amber-600 uppercase text-[10px]">EARNED LEAVE (EL)</SelectItem>
                        <SelectItem value="Other" className="font-bold uppercase text-[10px]">OTHER (SPECIFY)</SelectItem>
                    </SelectContent>
                </Select>
            </div>
            {reason === 'Other' && (
                <div className="space-y-1.5 animate-in slide-in-from-top-1 text-left">
                    <Label className="text-[10px] font-black uppercase text-slate-500 ml-1">Exclusion Narrative</Label>
                    <Input value={otherReason} onChange={e => setOtherReason(e.target.value)} className="h-11 font-bold border-slate-200 shadow-inner" placeholder="Detailed reason..." />
                </div>
            )}
            <DialogFooter className="bg-slate-50 p-6 -mx-6 -mb-6 border-t rounded-b-[2rem]">
                <Button variant="ghost" onClick={onCancel} className="font-black uppercase text-xs text-slate-500">Discard</Button>
                <Button onClick={handleSave} className="font-black uppercase tracking-widest shadow-xl shadow-primary/30 h-12 px-12 rounded-2xl leading-none">COMMIT STATUS</Button>
            </DialogFooter>
        </div>
    )
}

const BreedingDetailsView = ({ report }: { report: BreedingSiteReport | null }) => {
    if (!report) return null;

    return (
        <div className="space-y-8 text-left">
            {report.isNilReport ? (
                <div className="p-6 bg-amber-50 rounded-3xl border-2 border-amber-100 flex items-center gap-4 text-left">
                    <Ban className="h-10 w-10 text-amber-600" />
                    <div className="text-left">
                        <p className="text-[10px] font-black text-amber-600 uppercase tracking-widest leading-none">EXCLUSION RATIONALE</p>
                        <p className="text-lg font-black text-slate-800 uppercase mt-1 leading-none">{report.nilReportReason}</p>
                        {report.otherNilReason && <p className="text-xs font-bold text-slate-500 mt-2 italic">"{report.otherNilReason}"</p>}
                    </div>
                </div>
            ) : (
                <div className="space-y-8 text-left">
                    <div className="grid grid-cols-2 gap-6 text-left">
                        <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 shadow-inner text-center space-y-1">
                            <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest leading-none">RESIDENTIAL SCREENED</p>
                            <p className="text-xl font-black text-slate-800 leading-none py-1">{report.entry?.totalHouseScreening}</p>
                        </div>
                        <div className="p-4 bg-rose-50 rounded-2xl border-2 border-rose-100 text-center space-y-1">
                            <p className="text-[8px] font-black text-rose-600 uppercase tracking-widest leading-none">RESIDENTIAL POSITIVE</p>
                            <p className="text-xl font-black text-rose-600 leading-none py-1">{report.entry?.totalHousePositive}</p>
                        </div>
                    </div>

                    <Separator className="opacity-50" />

                    <div className="space-y-4 text-left">
                        <h4 className="font-black text-xs uppercase tracking-widest text-slate-800 flex items-center gap-2 leading-none text-left">
                            <Users className="h-4 w-4 text-primary" /> Personnel Deployed
                        </h4>
                        <div className="flex flex-wrap gap-2 text-left">
                            {report.entry?.panchayatWorkers?.length! > 0 ? report.entry?.panchayatWorkers.map(w => (
                                <Badge key={w.id} variant="secondary" className="bg-slate-100 text-slate-800 border-none px-3 py-1.5 rounded-xl font-black text-[10px] uppercase">
                                    {w.name} ({w.gender})
                                </Badge>
                            )) : <p className="text-[10px] font-bold text-slate-400 italic">No workers assigned.</p>}
                        </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 text-left">
                        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-100 text-left">
                            <p className="text-[8px] font-black text-amber-600 uppercase tracking-widest leading-none">NOTICES COMMITTED</p>
                            <p className="text-xl font-black text-slate-800 mt-1">{report.entry?.noticeIssued || 0}</p>
                        </div>
                        <div className="p-4 rounded-2xl bg-green-50 border border-green-100 text-left">
                            <p className="text-[8px] font-black text-green-600 uppercase tracking-widest leading-none">REVENUE RECOVERED</p>
                            <p className="text-xl font-black text-slate-800 mt-1">₹{report.entry?.fine || 0}</p>
                        </div>
                    </div>
                    
                    {report.entry?.spreadLarvicide && (
                        <div className="p-4 bg-primary/5 rounded-2xl border border-primary/10 text-left">
                            <p className="text-[8px] font-black text-primary uppercase tracking-widest mb-1 leading-none">CHEMICAL PROTOCOL</p>
                            <p className="text-sm font-black text-slate-800 uppercase">{report.entry.spreadLarvicide}</p>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

export default function BreedingSiteReportPage() {
    const router = useRouter();
    const { settings, updateSettings, isInitialSetup, updateBreedingSiteReports } = useAppContext();
    const { toast } = useToast();
    
    const reports = useMemo(() => settings.breedingSiteReports || [], [settings.breedingSiteReports]);
    const masterWorkers = useMemo(() => settings.panchayatWorkersMaster || [], [settings.panchayatWorkersMaster]);
    const workerAvailability = useMemo(() => settings.panchayatWorkerAvailability || {}, [settings.panchayatWorkerAvailability]);
    
    const [hasMounted, setHasMounted] = useState(false);
    const [editingReport, setEditingReport] = useState<BreedingSiteReport | 'new' | null>(null);
    const [viewingReport, setViewingReport] = useState<BreedingSiteReport | null>(null);
    const [showNilForm, setShowNilForm] = useState(false);
    const [casesFound, setCasesFound] = useState<string>('no');

    const [selectedMonth, setSelectedMonth] = useState(getMonth(new Date()));
    const [selectedYear, setSelectedYear] = useState(getYear(new Date()));

    const currentMonthKey = `${selectedYear}-${selectedMonth}`;
    const isWorkerActiveForMonth = workerAvailability[currentMonthKey] !== false;

    useEffect(() => {
        setHasMounted(true);
    }, []);

    const handleSave = (data: Partial<Omit<BreedingSiteReport, 'id' | 'aamCentreId' | 'aamCentreName'>>) => {
        if (!settings.aamCentreId) return;

        let updatedReports;
        if (editingReport && typeof editingReport === 'object') {
            updatedReports = reports.map(r => r.id === editingReport.id ? { ...editingReport, ...data } as BreedingSiteReport : r);
            toast({ title: "Update Saved" });
        } else {
            const newReport: BreedingSiteReport = {
                ...data,
                id: `bsr-${Date.now()}`,
                aamCentreId: settings.aamCentreId!,
                aamCentreName: settings.aamCentreName,
            } as BreedingSiteReport;
            updatedReports = [newReport, ...reports];
            toast({ title: "Audit Committed" });
        }
        updateBreedingSiteReports(updatedReports);
        setEditingReport(null);
        setShowNilForm(false);
    };

    const handleReportSelection = () => {
        if (casesFound === 'no') {
            setShowNilForm(true);
        } else {
            setEditingReport('new');
        }
    }

    const handleDelete = (id: string) => {
        updateBreedingSiteReports(reports.filter(r => r.id !== id));
        toast({ title: 'Record Purged', variant: 'destructive' });
    };

    const monthlyData = useMemo(() => {
        if (!hasMounted) return [];
        return (reports || [])
            .filter(r => {
                const date = parseISO(r.date);
                return getYear(date) === selectedYear && getMonth(date) === selectedMonth;
            })
            .sort((a,b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    }, [reports, selectedMonth, selectedYear, hasMounted]);

    if (isInitialSetup) return <SetupScreen />;

    return (
        <div className="flex-1 space-y-6 p-4 md:p-8 pt-6 bg-slate-50/30 overflow-x-hidden max-w-full min-h-screen">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-2">
                <div className="flex items-center gap-4">
                    <Button variant="default" size="lg" className="h-12 w-12 p-0 shadow-lg" onClick={() => router.back()}>
                        <ArrowLeft className="h-6 w-6" />
                    </Button>
                    <div className="flex flex-col">
                        <h2 className="text-3xl font-black tracking-tighter uppercase text-slate-800 leading-none text-left">Breeding Report</h2>
                        <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.3em] opacity-60 mt-1 leading-none text-left">Official Surveillance HUB</p>
                    </div>
                </div>
                <div className="flex gap-2 w-full md:w-auto">
                    <Badge variant="outline" className="h-11 px-4 border-2 border-primary/20 bg-white flex items-center gap-2">
                        <ShieldCheck className="h-4 w-4 text-primary" />
                        <span className="font-black text-[10px] uppercase tracking-widest text-slate-600">Protocol v5.0 Active Sync</span>
                    </Badge>
                    <Button onClick={() => setEditingReport('new')} className="font-black uppercase tracking-widest shadow-xl shadow-primary/30 h-11 px-8 rounded-2xl leading-none">
                        <PlusCircle className="mr-2 h-4 w-4"/>FILE NEW AUDIT
                    </Button>
                </div>
            </div>

            <Card className="border-none shadow-xl rounded-[2.5rem] overflow-hidden bg-white min-h-[500px] text-left">
                <CardHeader className="bg-slate-800 text-white p-8 text-left">
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-6 text-left">
                        <div className="flex items-center gap-4 text-left">
                            <div className="h-14 w-14 rounded-2xl bg-primary/10 flex items-center justify-center text-primary border border-primary/20 shadow-inner">
                                <ClipboardList className="h-8 w-8" />
                            </div>
                            <div className="flex flex-col text-left">
                                <CardTitle className="text-2xl font-black uppercase tracking-tight text-left">Monthly Audit ledger</CardTitle>
                                <CardDescription className="text-slate-400 font-bold uppercase text-[9px] tracking-widest mt-2 leading-none text-left">Live Surveillance Monitoring Terminal</CardDescription>
                            </div>
                        </div>
                        <div className="flex flex-wrap gap-3 w-full md:w-auto">
                            <Select value={String(selectedMonth)} onValueChange={v => setSelectedMonth(Number(v))}>
                                <SelectTrigger className="w-full sm:w-[160px] h-11 font-bold border-none bg-slate-700 text-white rounded-xl uppercase text-[9px] tracking-widest"><SelectValue /></SelectTrigger>
                                <SelectContent className="rounded-xl">{monthsList.map((m, i) => <SelectItem key={i} value={String(i)} className="font-bold text-[10px] uppercase">{m}</SelectItem>)}</SelectContent>
                            </Select>
                            <Select value={String(selectedYear)} onValueChange={v => setSelectedYear(Number(v))}>
                                <SelectTrigger className="w-full sm:w-[120px] h-11 font-bold border-none bg-slate-700 text-white rounded-xl"><SelectValue placeholder="Year" /></SelectTrigger>
                                <SelectContent className="rounded-xl">{years.map(y => <SelectItem key={y} value={String(y)} className="font-bold">{y}</SelectItem>)}</SelectContent>
                            </Select>
                        </div>
                    </div>
                </CardHeader>
                <CardContent className="p-0 text-left">
                    <div className="overflow-x-auto scrollbar-hide text-left">
                        <Table className="text-left">
                            <TableHeader className="bg-slate-50 text-left">
                                <TableRow className="h-12 hover:bg-transparent text-left">
                                    <TableHead className="w-24 text-center font-black text-[9px] uppercase border-r">DATE</TableHead>
                                    <TableHead className="font-black text-[9px] uppercase border-r min-w-[200px] text-left">AUDIT ENTITY (AREA)</TableHead>
                                    <TableHead className="text-center font-black text-[9px] uppercase border-r">HOUSE (S/P)</TableHead>
                                    <TableHead className="text-center font-black text-[9px] uppercase border-r">ANOMALIES</TableHead>
                                    <TableHead className="text-right font-black text-[9px] uppercase pr-8">MANAGE</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody className="text-left">
                                {monthlyData.length > 0 ? monthlyData.map(report => (
                                    <TableRow key={report.id} className="h-16 hover:bg-primary/5 transition-colors border-slate-50 group text-left">
                                        <TableCell className="text-center font-mono text-[10px] font-black text-slate-500 border-r leading-none">{format(parseISO(report.date), 'dd-MM-yy')}</TableCell>
                                        <TableCell className="border-r text-left">
                                            <div className="flex flex-col text-left">
                                                <span className="font-black text-xs uppercase text-slate-800 leading-none text-left">{report.isNilReport ? (report.nilReportReason === 'Other' ? report.otherNilReason : report.nilReportReason) : report.faliyaName}</span>
                                                <span className="text-[8px] font-bold text-slate-400 mt-1 uppercase tracking-widest leading-none text-left">{report.isNilReport ? 'EXCLUSION COMMITTED' : 'FIELD INSPECTION ACTIVE'}</span>
                                            </div>
                                        </TableCell>
                                        <TableCell className="text-center font-bold text-[10px] border-r text-slate-600 leading-none">
                                            {report.isNilReport ? '-' : `${report.entry?.totalHouseScreening} / ${report.entry?.totalHousePositive}`}
                                        </TableCell>
                                        <TableCell className="text-center border-r">
                                            {!report.isNilReport && report.entry?.totalHousePositive! > 0 ? (
                                                <Badge variant="destructive" className="font-black text-[9px] uppercase h-5 border-none shadow-sm px-3 leading-none">{report.entry?.totalHousePositive} DETECTED</Badge>
                                            ) : <span className="text-[8px] font-black text-slate-300">NIL</span>}
                                        </TableCell>
                                        <TableCell className="text-right pr-6">
                                            <div className="flex justify-end gap-1 opacity-100">
                                                <Button variant="ghost" size="icon" className="h-8 w-8 text-primary hover:bg-primary/10 rounded-full" onClick={() => setViewingReport(report)}><Eye className="h-4 w-4"/></Button>
                                                <Button variant="ghost" size="icon" className="h-8 w-8 text-blue-600 hover:bg-blue-50 rounded-full" onClick={() => report.isNilReport ? setShowNilForm(true) : setEditingReport(report)}><Edit className="h-4 w-4"/></Button>
                                                <AlertDialog>
                                                    <AlertDialogTrigger asChild>
                                                        <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:bg-destructive/10 rounded-full"><Trash2 className="h-4 w-4" /></Button>
                                                    </AlertDialogTrigger>
                                                    <AlertDialogContent className="rounded-[2.5rem] border-none shadow-2xl">
                                                        <AlertDialogHeader>
                                                            <AlertDialogTitle className="font-black uppercase tracking-tighter text-destructive text-xl leading-none text-left">Purge Registry Entry?</AlertDialogTitle>
                                                            <AlertDialogDescription className="font-bold text-slate-600 pt-2 leading-relaxed text-left">Permanently erase surveillance data for <span className="text-slate-900 font-black">"{report.isNilReport ? 'NIL Report' : report.faliyaName}"</span> on {format(parseISO(report.date), 'dd MMM')}?</AlertDialogDescription>
                                                        </AlertDialogHeader>
                                                        <AlertDialogFooterComponent><AlertDialogCancel className="font-bold rounded-xl">Cancel</AlertDialogCancel><AlertDialogAction onClick={() => handleDelete(report.id)} className="bg-destructive font-black rounded-xl uppercase text-[10px] leading-none">COMMIT PURGE</AlertDialogAction></AlertDialogFooterComponent>
                                                    </AlertDialogContent>
                                                </AlertDialog>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                )) : (
                                    <TableRow><TableCell colSpan={5} className="text-center py-24 italic opacity-20 uppercase font-black tracking-[0.2em] text-xs">Registry Interface Standby: No Monthly Data Points</TableCell></TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </div>
                </CardContent>
                <CardFooter className="bg-slate-50 border-t p-6 flex justify-center">
                    <p className="text-[10px] font-black uppercase text-slate-400 tracking-[0.5em] leading-none">AAM Global Surveillance Network Protocol v5.0 Active</p>
                </CardFooter>
            </Card>

            {/* FORM DIALOGS */}
            <Dialog open={!!editingReport} onOpenChange={(val) => { if(!val) setEditingReport(null); }}>
                <DialogContent className="max-w-4xl rounded-[2.5rem] border-none shadow-2xl overflow-hidden p-0 bg-white">
                    <DialogHeader className="bg-slate-800 text-white p-8">
                        <DialogTitleModal className="text-3xl font-black uppercase tracking-tighter leading-none">{editingReport === 'new' ? 'New Audit Documentation' : 'Update Surveillance Record'}</DialogTitleModal>
                        <DialogDescription className="text-slate-400 font-bold uppercase text-[10px] tracking-widest mt-1">Official Clinical Surveillance Entry Terminal</DialogDescription>
                    </DialogHeader>
                    <div className="p-8">
                        <ReportForm 
                            faliyas={settings.faliyas.map(f => f.name)}
                            onSave={handleSave} 
                            onCancel={() => setEditingReport(null)}
                            reportToEdit={typeof editingReport === 'object' ? editingReport : null}
                            masterWorkers={masterWorkers}
                            isWorkerAvailable={isWorkerActiveForMonth}
                        />
                    </div>
                </DialogContent>
            </Dialog>

            <Dialog open={showNilForm} onOpenChange={setShowNilForm}>
                 <DialogContent className="max-w-xl rounded-[2.5rem] border-none shadow-2xl overflow-hidden p-0 bg-white">
                    <DialogHeader className="bg-slate-800 text-white p-8">
                        <DialogTitleModal className="text-3xl font-black uppercase tracking-tighter leading-none">Status Commitment</DialogTitleModal>
                        <DialogDescription className="text-slate-400 font-bold uppercase text-[10px] mt-1">Formal Administrative Exclusion Registry</DialogDescription>
                    </DialogHeader>
                    <div className="p-8">
                        <NilReportForm onSave={handleSave} onCancel={() => setShowNilForm(false)} />
                    </div>
                </DialogContent>
            </Dialog>

            {/* NEW REDESIGNED VIEW DIALOG */}
            <Dialog open={!!viewingReport} onOpenChange={() => setViewingReport(null)}>
                <DialogContent className="max-w-2xl rounded-[2.5rem] border-none shadow-2xl overflow-hidden p-0 bg-white text-left">
                    <DialogHeader className="bg-slate-800 text-white p-8 space-y-1 text-left">
                        <div className="flex justify-between items-start">
                            <div className="flex flex-col text-left">
                                <p className="text-primary font-black uppercase text-[9px] tracking-[0.3em] leading-none">AUDIT DISCLOSURE INDEX</p>
                                <DialogTitleModal className="text-3xl font-black uppercase tracking-tighter leading-none mt-2 text-left">
                                    {viewingReport?.isNilReport ? 'NIL STATUS LOG' : viewingReport?.faliyaName}
                                </DialogTitleModal>
                                <p className="text-primary font-bold uppercase text-xs tracking-widest mt-1 text-left">
                                    {viewingReport?.date ? format(parseISO(viewingReport.date), 'dd MMMM yyyy') : ''}
                                </p>
                            </div>
                            <Badge className="bg-white/20 text-white border-none font-black text-[10px] py-1 px-3 leading-none">RECORD AUDIT</Badge>
                        </div>
                    </DialogHeader>
                    <ScrollArea className="max-h-[70vh] overflow-y-auto pr-2 scrollbar-hide text-left">
                        <div className="p-8">
                            <BreedingDetailsView report={viewingReport} />
                        </div>
                    </ScrollArea>
                    <DialogFooter className="p-4 bg-slate-50 border-t flex flex-row gap-2 rounded-b-[2.5rem]">
                        <Button className="w-full font-black uppercase tracking-widest h-12 text-[10px] rounded-2xl shadow-xl shadow-primary/30 leading-none" onClick={() => setViewingReport(null)}>CLOSE TERMINAL</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    )
}
