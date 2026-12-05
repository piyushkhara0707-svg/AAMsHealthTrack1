
"use client";

import React, { useState, useMemo, useRef, useEffect, Suspense } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { 
    ArrowLeft, PlusCircle, Save, Search, Eye, Edit, Trash2, 
    ShieldCheck, ClipboardList, Activity, ScanLine, MapPin, 
    CheckCircle2, AlertCircle, X, Archive, FileDown, 
    MoreHorizontal, User, History, ChevronDown, Camera, Upload, 
    FileText, FileSpreadsheet, Users, UserCheck, TrendingUp,
    Image as ImageIcon, SwitchCamera, ListChecks, CalendarSearch
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useToast } from '@/hooks/use-toast';
import { useAppContext } from '@/context/app-context';
import type { XraySessionRecord, MediaItem } from '@/lib/types';
import { format, parseISO, getYear, getMonth, isValid } from 'date-fns';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle as DialogTitleModal, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableFooter } from '@/components/ui/table';
import { Checkbox } from '@/components/ui/checkbox';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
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
import Image from 'next/image';
import { jsPDF } from 'jspdf';
import 'jspdf-autotable';
import { addFontAndSet } from '@/lib/fonts/PTSans-Regular-normal';
import { cn } from '@/lib/utils';
import { Loader } from '@/components/loader';
import imageCompression from 'browser-image-compression';
import { Progress } from '@/components/ui/progress';
import Webcam from 'react-webcam';
import * as XLSX from 'xlsx';

const monthsList = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
];

const currentYearValue = getYear(new Date());
const yearsList = Array.from({ length: 10 }, (_, i) => currentYearValue - i);

const XrayForm = ({ onSave, onCancel, recordToEdit, faliyas, allStaff }: { 
    onSave: (data: any) => void, 
    onCancel: () => void, 
    recordToEdit?: XraySessionRecord | null,
    faliyas: any[],
    allStaff: any[]
}) => {
    const [formData, setFormData] = useState<any>(recordToEdit ? {
        ...recordToEdit,
        date: format(parseISO(recordToEdit.date), 'yyyy-MM-dd')
    } : {
        date: format(new Date(), 'yyyy-MM-dd'),
        placeName: '',
        negativeCount: 0,
        suspectedCount: 0,
        machineNumber: '',
        nikshayIdDone: 0,
        repeatXrayCount: 0,
        newXrayCount: 0,
        availableStaff: [],
        photos: [],
        remarks: ''
    });

    const [uploadProgress, setUploadProgress] = useState<Record<string, number>>({});
    const fileInputRef = useRef<HTMLInputElement>(null);
    const { toast } = useToast();

    const totalXrays = useMemo(() => 
        (Number(formData.negativeCount) || 0) + (Number(formData.suspectedCount) || 0)
    , [formData.negativeCount, formData.suspectedCount]);

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value, type } = e.target;
        setFormData((prev: any) => ({ ...prev, [name]: type === 'number' ? Number(value) : value }));
    };

    const handleStaffToggle = (staffId: string, checked: boolean) => {
        const current = formData.availableStaff || [];
        setFormData((prev: any) => ({
            ...prev,
            availableStaff: checked ? [...current, staffId] : current.filter((id: string) => id !== staffId)
        }));
    };

    const handleSave = () => {
        if (!formData.date || !formData.placeName || !formData.machineNumber) {
            toast({ variant: 'destructive', title: 'Missing Fields', description: 'Date, Place and Machine Number are mandatory.' });
            return;
        }
        onSave({
            ...formData,
            totalCount: totalXrays,
            date: new Date(formData.date).toISOString(),
            year: getYear(parseISO(formData.date)),
            month: getMonth(parseISO(formData.date))
        });
    };

    return (
        <div className="space-y-8 max-h-[75vh] overflow-y-auto p-1 pr-4 scrollbar-hide text-left">
            <section className="space-y-6 text-left">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-1.5">
                        <Label className="text-[10px] font-black uppercase text-slate-500 ml-1 leading-none">Session Date *</Label>
                        <Input type="date" name="date" value={formData.date} onChange={handleInputChange} className="h-11 font-bold border-slate-200" />
                    </div>
                    <div className="space-y-1.5">
                        <Label className="text-[10px] font-black uppercase text-slate-500 ml-1 leading-none">Session Location *</Label>
                        <Select value={formData.placeName} onValueChange={v => setFormData((p:any)=>({...p, placeName:v}))}>
                            <SelectTrigger className="h-11 font-bold border-slate-200"><SelectValue placeholder="Choose Place"/></SelectTrigger>
                            <SelectContent className="rounded-xl">
                                {faliyas.map((f: any) => <SelectItem key={f.id} value={f.name} className="font-bold">{f.name}</SelectItem>)}
                            </SelectContent>
                        </Select>
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="space-y-1.5"><Label className="text-[10px] font-black uppercase text-slate-500">Machine Number *</Label><Input name="machineNumber" value={formData.machineNumber} onChange={handleInputChange} className="h-11 font-mono font-bold" placeholder="e.g., M-001" /></div>
                    <div className="space-y-1.5"><Label className="text-[10px] font-black uppercase text-slate-500">New X-rays</Label><Input type="number" name="newXrayCount" value={formData.newXrayCount} onChange={handleInputChange} className="h-11 font-black" /></div>
                    <div className="space-y-1.5"><Label className="text-[10px] font-black uppercase text-slate-500">Repeat X-rays</Label><Input type="number" name="repeatXrayCount" value={formData.repeatXrayCount} onChange={handleInputChange} className="h-11 font-black" /></div>
                </div>
            </section>

            <Separator />

            <section className="p-6 bg-slate-800 text-white rounded-[2rem] shadow-xl">
                <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-primary mb-6 leading-none">Outcome Statistics Register</h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-8">
                    <div className="space-y-1.5">
                        <Label className="text-[9px] font-black text-slate-400">NEGATIVE RESULT</Label>
                        <Input type="number" name="negativeCount" value={formData.negativeCount} onChange={handleInputChange} className="h-12 bg-slate-700 border-none font-black text-2xl" />
                    </div>
                    <div className="space-y-1.5">
                        <Label className="text-[9px] font-black text-slate-400">SUSPECTED X-RAY</Label>
                        <Input type="number" name="suspectedCount" value={formData.suspectedCount} onChange={handleInputChange} className="h-12 bg-rose-900/50 border-none font-black text-2xl text-rose-400" />
                    </div>
                    <div className="space-y-1.5">
                        <Label className="text-[9px] font-black text-primary">TOTAL INDEXED</Label>
                        <div className="h-12 flex items-center px-4 bg-primary text-white rounded-xl font-black text-3xl tracking-tighter shadow-inner">
                            {totalXrays}
                        </div>
                    </div>
                </div>
                <div className="mt-6 pt-6 border-t border-white/5">
                    <div className="space-y-1.5 w-full sm:w-1/3">
                        <Label className="text-[9px] font-black text-slate-400">NIKSHAY ID MAPPING</Label>
                        <Input type="number" name="nikshayIdDone" value={formData.nikshayIdDone} onChange={handleInputChange} className="h-10 bg-slate-700 border-none font-black text-lg" />
                    </div>
                </div>
            </section>

            <section className="space-y-4">
                <Label className="text-[10px] font-black uppercase text-slate-500 ml-1">Personnel Presence (At Session)</Label>
                <ScrollArea className="h-48 border-2 border-slate-100 rounded-3xl p-4 bg-slate-50/50 shadow-inner">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {allStaff.map((staff: any) => {
                            const isPresent = (formData.availableStaff || []).includes(staff.id);
                            return (
                                <div key={staff.id} className={cn(
                                    "flex items-center space-x-3 p-3 rounded-xl border transition-all cursor-pointer",
                                    isPresent ? "bg-primary/10 border-primary/20 shadow-sm" : "bg-white border-slate-200"
                                )} onClick={() => handleStaffToggle(staff.id, !isPresent)}>
                                    <Checkbox checked={isPresent} onCheckedChange={() => {}} className="h-4 w-4 rounded border-2" />
                                    <div className="flex flex-col text-left">
                                        <span className="text-[10px] font-black uppercase text-slate-800 leading-none">{staff.name}</span>
                                        <span className="text-[7px] font-bold text-slate-400 uppercase">{staff.role}</span>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </ScrollArea>
            </section>

            <div className="space-y-1.5">
                <Label className="text-[10px] font-black uppercase text-slate-500 ml-1 leading-none">Operational Remarks (Optional)</Label>
                <Textarea name="remarks" value={formData.remarks} onChange={handleInputChange} placeholder="Add specific session details..." className="min-h-[100px]" />
            </div>

            <DialogFooter className="bg-slate-50 p-6 -mx-6 -mb-6 border-t rounded-b-3xl">
                <Button variant="ghost" onClick={onCancel} className="font-black uppercase text-xs text-slate-500">Discard</Button>
                <Button onClick={handleSave} className="font-black uppercase tracking-widest shadow-xl shadow-primary/30 h-12 px-12 rounded-2xl leading-none">COMMIT SESSION</Button>
            </DialogFooter>
        </div>
    );
};

export default function XrayManagementPage() {
    const router = useRouter();
    const { settings, isInitialSetup, updateXraySessions } = useAppContext();
    const { toast } = useToast();
    
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedYear, setSelectedYear] = useState(currentYearValue);
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [editingRecord, setEditingRecord] = useState<XraySessionRecord | null>(null);
    const [viewingRecord, setViewingRecord] = useState<XraySessionRecord | null>(null);

    const faliyas = settings.faliyas || [];
    const allStaff = [...(settings.staff || []), ...(settings.ashaWorkers || [])];
    const sessions = useMemo(() => settings.xraySessions || [], [settings.xraySessions]);

    const activeYearData = useMemo(() => {
        const list = [];
        for (let m = 0; m < 12; m++) {
            const monthSessions = sessions.filter(s => {
                const d = parseISO(s.date);
                return getYear(d) === selectedYear && getMonth(d) === m &&
                    (searchTerm === '' || s.placeName.toLowerCase().includes(searchTerm.toLowerCase()));
            }).sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime());

            const monthTotal = monthSessions.reduce((acc, curr) => acc + curr.totalCount, 0);
            const monthSuspected = monthSessions.reduce((acc, curr) => acc + (curr.suspectedCount || 0), 0);

            list.push({
                month: m,
                sessions: monthSessions,
                total: monthTotal,
                suspected: monthSuspected
            });
        }
        return list;
    }, [sessions, selectedYear, searchTerm]);

    const yearlyGrandTotal = useMemo(() => {
        return activeYearData.reduce((acc, curr) => ({
            total: acc.total + curr.total,
            suspected: acc.suspected + curr.suspected
        }), { total: 0, suspected: 0 });
    }, [activeYearData]);

    const handleSaveSession = (data: any) => {
        if (editingRecord) {
            updateXraySessions(prev => (prev || []).map(s => s.id === editingRecord.id ? { ...editingRecord, ...data } : s));
            toast({ title: 'Session Updated' });
        } else {
            const newSession: XraySessionRecord = {
                ...data,
                id: `xray-${Date.now()}`,
                createdAt: new Date().toISOString()
            };
            updateXraySessions(prev => [newSession, ...(prev || [])]);
            toast({ title: 'Session Recorded' });
        }
        setIsFormOpen(false);
        setEditingRecord(null);
    };

    const handleDelete = (id: string) => {
        updateXraySessions(prev => (prev || []).filter(s => s.id !== id));
        toast({ title: 'Record Purged', variant: 'destructive' });
    };

    const handleExport = (formatType: 'pdf' | 'excel', exportType: 'annual' | 'session', data?: any) => {
        const title = exportType === 'annual' ? `X-ray Annual Register - ${selectedYear}` : `X-ray Session Record - ${data?.placeName}`;
        const filename = exportType === 'annual' ? `XRAY_ANNUAL_${selectedYear}` : `XRAY_SESSION_${format(parseISO(data?.date || ''), 'yyyyMMdd')}`;

        let headers: string[] = [];
        let body: any[] = [];

        if (exportType === 'annual') {
            headers = ["MONTH", "TOTAL X-RAYS", "SUSPECTED FINDINGS", "SESSIONS"];
            body = activeYearData.map(m => [monthsList[m.month].toUpperCase(), m.total, m.suspected, m.sessions.length]);
            body.push(['GRAND TOTAL', yearlyGrandTotal.total, yearlyGrandTotal.suspected, '']);
        } else {
            headers = ["ATTRIBUTE", "RECORDED VALUE"];
            body = [
                ["Location", data.placeName],
                ["Date", format(parseISO(data.date), 'dd MMMM yyyy')],
                ["Machine Ref", data.machineNumber],
                ["Total X-rays", data.totalCount],
                ["Suspected Findings", data.suspectedCount],
                ["Negative Result", data.negativeCount],
                ["Nikshay Sync", data.nikshayIdDone],
                ["New / Repeat", `${data.newXrayCount} / ${data.repeatXrayCount}`],
                ["Remarks", data.remarks || 'None'],
            ];
        }

        if (formatType === 'pdf') {
            const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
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

            drawFrame();
            doc.setFontSize(18).setFont('helvetica', 'bold').setTextColor(30, 41, 59);
            doc.text(settings.aamCentreName.toUpperCase(), pageWidth / 2, 15, { align: 'center' });
            doc.setFontSize(10).setFont('helvetica', 'normal').setTextColor(100);
            doc.text(`Official Protocol Audit | ${title}`, pageWidth / 2, 22, { align: 'center' });

            (doc as any).autoTable({
                head: [headers],
                body: body,
                startY: 30,
                theme: 'grid',
                headStyles: { fillColor: [30, 41, 59], fontSize: 10, halign: 'center' },
                styles: { fontSize: 9, halign: 'center', font: 'helvetica' },
                columnStyles: { 0: { halign: 'left', fontStyle: 'bold' } },
                didDrawPage: () => drawFrame()
            });

            const footerText = `System Generated Record Audit | ${format(new Date(), 'PPP')}`;
            doc.setFontSize(7).setTextColor(150);
            doc.text(footerText, pageWidth - 15, pageHeight - 15, { align: 'right' });
            doc.save(`${filename}.pdf`);
        } else {
            const worksheet = XLSX.utils.aoa_to_sheet([headers, ...body]);
            const workbook = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(workbook, worksheet, "Registry");
            XLSX.writeFile(workbook, `${filename}.xlsx`);
        }
        toast({ title: 'Export Complete' });
    };

    return (
        <div className="flex-1 space-y-6 p-4 md:p-8 pt-6 bg-slate-50/30 overflow-x-hidden max-w-full min-h-screen text-left">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-2 text-left">
                <div className="flex items-center gap-4 text-left">
                    <Button variant="default" size="lg" className="h-12 w-12 p-0 shadow-lg text-left" onClick={() => router.back()}>
                        <ArrowLeft className="h-6 w-6 text-left" />
                    </Button>
                    <div className="flex flex-col text-left">
                        <h2 className="text-3xl font-black tracking-tighter uppercase text-slate-800 leading-none text-left">X-ray Hub</h2>
                        <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.3em] opacity-60 mt-1 leading-none text-left">Yearly total index Month wise Terminal</p>
                    </div>
                </div>
                <div className="flex gap-2 w-full md:w-auto text-left">
                    <Badge variant="outline" className="h-11 px-4 border-2 border-primary/20 bg-white flex items-center gap-2 text-left">
                        <ShieldCheck className="h-4 w-4 text-primary text-left" />
                        <span className="font-black text-[10px] uppercase tracking-widest text-slate-600 leading-none text-left">Protocol Active Sync</span>
                    </Badge>
                    <Button onClick={() => { setEditingRecord(null); setIsFormOpen(true); }} className="font-black uppercase tracking-widest shadow-xl shadow-primary/30 h-11 px-8 rounded-2xl leading-none text-left">
                        <PlusCircle className="mr-2 h-4 w-4 text-left"/>INDEX NEW SESSION
                    </Button>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 text-left">
                <Card className="border-none shadow-xl rounded-3xl bg-slate-800 text-white p-8 relative overflow-hidden h-full text-left">
                    <ScanLine className="absolute -right-4 -bottom-4 h-24 w-24 opacity-10 text-left" />
                    <p className="text-[9px] font-black uppercase text-slate-400 tracking-widest leading-none text-left">Yearly Aggregate Data</p>
                    <p className="text-5xl font-black tracking-tighter mt-2 leading-none text-left">{yearlyGrandTotal.total}</p>
                    <div className="flex gap-4 mt-6 pt-6 border-t border-white/10 text-left">
                        <div className="flex flex-col text-left"><span className="text-[8px] font-black text-rose-400 uppercase leading-none">SUSPECTED</span><span className="text-sm font-black text-rose-400 leading-none mt-1">{yearlyGrandTotal.suspected}</span></div>
                        <div className="w-px h-8 bg-white/10 self-center text-left" />
                        <div className="flex flex-col text-left"><span className="text-[8px] font-black text-slate-400 uppercase leading-none">TARGET YEAR</span><span className="text-sm font-black text-slate-200 leading-none mt-1">{selectedYear}</span></div>
                    </div>
                </Card>

                <Card className="lg:col-span-3 border-none shadow-xl rounded-3xl bg-white flex flex-col justify-center p-6 text-left">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-left">
                        <div className="space-y-1.5 text-left">
                            <Label className="text-[10px] font-black uppercase text-slate-400 ml-1 text-left">Select Assessment Year</Label>
                            <Select value={String(selectedYear)} onValueChange={v => setSelectedYear(Number(v))}>
                                <SelectTrigger className="h-11 font-black text-lg border-2 border-slate-100 rounded-xl text-left"><SelectValue /></SelectTrigger>
                                <SelectContent className="rounded-xl text-left">
                                    {yearsList.map(y => <SelectItem key={y} value={String(y)} className="font-bold text-left">{y}</SelectItem>)}
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-1.5 text-left">
                            <Label className="text-[10px] font-black uppercase text-slate-400 ml-1 text-left">Search Location</Label>
                            <div className="relative text-left">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 text-left" />
                                <Input 
                                    placeholder="Filter by place..." 
                                    className="pl-10 h-11 border-2 border-slate-100 font-bold text-xs rounded-xl focus:border-primary text-left"
                                    value={searchTerm}
                                    onChange={e => setSearchTerm(e.target.value)}
                                />
                            </div>
                        </div>
                    </div>
                </Card>
            </div>

            <Card className="border-none shadow-xl rounded-[2.5rem] overflow-hidden bg-white text-left">
                <CardHeader className="bg-slate-800 text-white p-8 text-left">
                    <div className="flex items-center justify-between text-left">
                        <div className="flex items-center gap-4 text-left text-left text-left">
                            <div className="h-14 w-14 rounded-2xl bg-primary/10 flex items-center justify-center text-primary border border-primary/20 shadow-inner text-left text-left">
                                <ClipboardList className="h-8 w-8 text-left text-left" />
                            </div>
                            <div className="flex flex-col text-left text-left">
                                <CardTitle className="text-2xl font-black uppercase tracking-tight text-left text-left">Yearly total index Month wise</CardTitle>
                                <CardDescription className="text-slate-400 font-bold uppercase text-[9px] tracking-widest mt-2 leading-none text-left text-left">Official Radiology Master Registry</CardDescription>
                            </div>
                        </div>
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button variant="outline" className="bg-slate-700 border-none text-white font-black text-[9px] h-10 px-6 rounded-xl leading-none text-left text-left"><FileDown className="mr-2 h-4 w-4 text-left text-left"/> ANNUAL EXPORT</Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="rounded-xl border-none shadow-2xl text-left text-left">
                                <DropdownMenuItem onClick={() => handleExport('pdf', 'annual')} className="font-bold text-xs uppercase text-primary text-left text-left">Export Yearly PDF</DropdownMenuItem>
                                <DropdownMenuItem onClick={() => handleExport('excel', 'annual')} className="font-bold text-xs uppercase text-green-600 text-left text-left">Export Yearly Excel</DropdownMenuItem>
                            </DropdownMenuContent>
                        </DropdownMenu>
                    </div>
                </CardHeader>
                <CardContent className="p-0 text-left text-left">
                    <div className="overflow-x-auto scrollbar-hide text-left text-left">
                        <ScrollArea className="w-full text-left text-left">
                            <Accordion type="single" collapsible className="w-full text-left text-left">
                                {activeYearData.map(monthData => (
                                    <AccordionItem value={`m-${monthData.month}`} key={monthData.month} className="border-b last:border-0 hover:bg-slate-50 transition-colors border-slate-50 group text-left text-left">
                                        <AccordionTrigger className="hover:no-underline py-6 px-8 text-left text-left">
                                            <div className="flex items-center justify-between w-full pr-4 text-left text-left">
                                                <div className="flex items-center gap-4 text-left text-left">
                                                    <div className="h-12 w-12 rounded-2xl bg-slate-100 text-slate-800 border-none flex items-center justify-center font-black text-lg shadow-inner text-left text-left">
                                                        {monthData.month + 1}
                                                    </div>
                                                    <div className="text-left text-left">
                                                        <h3 className="text-xl font-black uppercase tracking-tighter leading-none text-left text-left">{monthsList[monthData.month]}</h3>
                                                        <p className="text-[10px] font-bold opacity-60 uppercase mt-1.5 leading-none text-left text-left">{monthData.sessions.length} SESSIONS CONDUCTED</p>
                                                    </div>
                                                </div>
                                                <div className="flex gap-4 text-left text-left">
                                                    <div className="flex flex-col items-center text-left text-left">
                                                        <span className="text-[8px] font-black text-slate-400 uppercase leading-none text-left text-left">TOTAL</span>
                                                        <span className="text-sm font-black text-slate-800 leading-none mt-1 text-left text-left">{monthData.total}</span>
                                                    </div>
                                                    <div className="flex flex-col items-center text-left text-left">
                                                        <span className="text-[8px] font-black text-rose-500 uppercase leading-none text-left text-left text-left">SUSPECTED</span>
                                                        <span className="text-sm font-black text-rose-600 leading-none mt-1 text-left text-left text-left">{monthData.suspected}</span>
                                                    </div>
                                                </div>
                                            </div>
                                        </AccordionTrigger>
                                        <AccordionContent className="p-0 bg-slate-50/50 text-left text-left">
                                            <div className="overflow-x-auto w-full scrollbar-hide text-left text-left border-t border-slate-100">
                                                <Table className="text-left text-left min-w-[900px]">
                                                    <TableHeader className="bg-slate-100/50 text-left text-left">
                                                        <TableRow className="h-10 hover:bg-transparent text-left text-left">
                                                            <TableHead className="w-24 text-center font-black text-[9px] uppercase border-r text-left text-left">DATE</TableHead>
                                                            <TableHead className="font-black text-[9px] uppercase border-r min-w-[200px] text-left text-left">LOCATION (PLACE)</TableHead>
                                                            <TableHead className="text-center font-black text-[9px] uppercase border-r text-left text-left">MACHINE</TableHead>
                                                            <TableHead className="text-center font-black text-[9px] uppercase border-r text-left text-left">NEG / SUSPECTED</TableHead>
                                                            <TableHead className="text-center font-black text-[9px] uppercase border-r text-left text-left">TOTAL</TableHead>
                                                            <TableHead className="text-right font-black text-[9px] uppercase pr-8 text-left text-left">MANAGE</TableHead>
                                                        </TableRow>
                                                    </TableHeader>
                                                    <TableBody className="text-left text-left">
                                                        {monthData.sessions.length > 0 ? monthData.sessions.map(session => (
                                                            <TableRow key={session.id} className="h-14 hover:bg-white transition-colors border-slate-100 text-left text-left">
                                                                <TableCell className="text-center font-mono text-[10px] font-black text-slate-500 border-r leading-none text-left text-left">{format(parseISO(session.date), 'dd-MM-yy')}</TableCell>
                                                                <TableCell className="border-r text-left text-left">
                                                                    <span className="font-black text-xs uppercase text-slate-800 text-left text-left">{session.placeName}</span>
                                                                </TableCell>
                                                                <TableCell className="text-center border-r font-mono text-[10px] text-left text-left">{session.machineNumber}</TableCell>
                                                                <TableCell className="text-center border-r text-left text-left">
                                                                    <div className="flex justify-center gap-2 text-left text-left">
                                                                        <span className="text-[10px] font-bold text-slate-400 text-left text-left">{session.negativeCount}</span>
                                                                        <span className="text-[10px] font-black text-rose-600 text-left text-left">/ {session.suspectedCount || 0}</span>
                                                                    </div>
                                                                </TableCell>
                                                                <TableCell className="text-center border-r text-left text-left">
                                                                    <Badge variant="outline" className="font-black text-[10px] border-primary/20 text-primary h-5 px-3 leading-none text-left text-left">{session.totalCount}</Badge>
                                                                </TableCell>
                                                                <TableCell className="text-right pr-6 text-left text-left">
                                                                    <div className="flex justify-end gap-1 text-left text-left">
                                                                        <Button variant="ghost" size="icon" className="h-8 w-8 text-primary hover:bg-primary/10 rounded-full text-left text-left" onClick={() => setViewingRecord(session)}><Eye className="h-4 w-4 text-left text-left"/></Button>
                                                                        <DropdownMenu>
                                                                            <DropdownMenuTrigger asChild>
                                                                                <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-400 hover:bg-slate-100 rounded-full text-left text-left"><MoreHorizontal className="h-4 w-4 text-left text-left"/></Button>
                                                                            </DropdownMenuTrigger>
                                                                            <DropdownMenuContent align="end" className="rounded-xl border-none shadow-2xl text-left text-left">
                                                                                <DropdownMenuItem onClick={() => handleExport('pdf', 'session', session)} className="font-bold text-xs uppercase text-primary text-left text-left text-left"><FileText className="mr-2 h-4 w-4 text-primary text-left text-left text-left"/>Session PDF</DropdownMenuItem>
                                                                                <DropdownMenuItem onClick={() => { setEditingRecord(session); setIsFormOpen(true); }} className="font-bold text-xs uppercase text-blue-600 text-left text-left text-left"><Edit className="mr-2 h-4 w-4 text-blue-600 text-left text-left text-left"/>Edit Session</DropdownMenuItem>
                                                                                <Separator className="my-1 text-left text-left text-left" />
                                                                                <AlertDialog>
                                                                                    <AlertDialogTrigger asChild>
                                                                                        <div className="relative flex cursor-default select-none items-center gap-2 rounded-sm px-2 py-1.5 text-xs outline-none transition-colors focus:bg-accent focus:text-accent-foreground text-destructive font-black uppercase w-full text-left text-left">
                                                                                            <Trash2 className="mr-2 h-4 w-4 text-left text-left" />Purge Record
                                                                                        </div>
                                                                                    </AlertDialogTrigger>
                                                                                    <AlertDialogContent className="rounded-3xl border-none shadow-2xl text-left text-left text-left">
                                                                                        <AlertDialogHeader className="text-left text-left text-left text-left">
                                                                                            <AlertDialogTitle className="font-black uppercase tracking-tighter text-destructive text-xl leading-none text-left text-left text-left">Decommission Session?</AlertDialogTitle>
                                                                                            <AlertDialogDescription className="font-bold text-slate-600 pt-2 text-left text-left">Permanently erase session data for <span className="text-slate-900 font-black">"{session.placeName}"</span>?</AlertDialogDescription>
                                                                                        </AlertDialogHeader>
                                                                                        <AlertDialogFooterComponent className="text-left text-left text-left text-left">
                                                                                            <AlertDialogCancel className="font-bold rounded-xl text-left text-left text-left">Cancel</AlertDialogCancel>
                                                                                            <AlertDialogAction onClick={() => handleDelete(session.id)} className="bg-destructive font-black rounded-xl uppercase text-[10px] leading-none text-left text-left text-left">PURGE</AlertDialogAction>
                                                                                        </AlertDialogFooterComponent>
                                                                                    </AlertDialogContent>
                                                                                </AlertDialog>
                                                                            </DropdownMenuContent>
                                                                        </DropdownMenu>
                                                                    </div>
                                                                </TableCell>
                                                            </TableRow>
                                                        )) : (
                                                            <TableRow><TableCell colSpan={6} className="text-center py-10 opacity-30 uppercase font-black tracking-widest text-[9px] text-left text-left text-left">No sessions logged for this month</TableCell></TableRow>
                                                        )}
                                                    </TableBody>
                                                </Table>
                                            </div>
                                        </AccordionContent>
                                    </AccordionItem>
                                ))}
                            </Accordion>
                            <ScrollBar orientation="horizontal" className="text-left text-left text-left text-left" />
                        </ScrollArea>
                    </div>
                </CardContent>
                <CardFooter className="bg-slate-50 border-t p-6 flex justify-center text-left text-left">
                    <p className="text-[10px] font-black uppercase text-slate-400 tracking-[0.5em] leading-none text-left text-left">Official Radiology Command Terminal Active</p>
                </CardFooter>
            </Card>

            <Dialog open={isFormOpen} onOpenChange={(v) => { if(!v) { setIsFormOpen(false); setEditingRecord(null); } }}>
                <DialogContent className="max-w-4xl rounded-[2rem] border-none shadow-2xl overflow-hidden p-0 bg-white text-left text-left">
                    <DialogHeader className="bg-slate-800 text-white p-8 text-left text-left text-left">
                        <DialogTitleModal className="text-3xl font-black uppercase tracking-tighter leading-none text-left text-left text-left">{editingRecord ? 'Update Record Data' : 'New Entry Commitment'}</DialogTitleModal>
                        <DialogDescription className="text-slate-400 font-bold uppercase text-[10px] tracking-widest mt-1 text-left text-left text-left">Official Radiology Surveillance Interface</DialogDescription>
                    </DialogHeader>
                    <div className="p-8 text-left text-left">
                        <XrayForm onSave={handleSaveSession} onCancel={() => setIsFormOpen(false)} recordToEdit={editingRecord} faliyas={faliyas} allStaff={allStaff} />
                    </div>
                </DialogContent>
            </Dialog>

            <Dialog open={!!viewingRecord} onOpenChange={() => setViewingRecord(null)}>
                <DialogContent className="max-w-2xl rounded-[2.5rem] border-none shadow-2xl p-0 overflow-hidden bg-white text-left text-left">
                    <DialogHeader className="bg-slate-800 text-white p-8 space-y-1 text-left text-left text-left">
                        <div className="flex justify-between items-start text-left text-left text-left">
                            <div className="flex flex-col text-left text-left text-left">
                                <p className="text-primary font-black uppercase text-[9px] tracking-[0.3em] leading-none text-left text-left text-left">RECORD AUDIT VIEW</p>
                                <DialogTitleModal className="text-3xl font-black uppercase tracking-tighter leading-none mt-2 text-left text-left text-left text-left">{viewingRecord?.placeName}</DialogTitleModal>
                                <p className="text-primary font-bold uppercase text-[10px] tracking-widest mt-1 text-left text-left text-left">{viewingRecord ? format(parseISO(viewingRecord.date), 'dd MMMM yyyy') : ''}</p>
                            </div>
                            <Badge className="bg-white/20 text-white border-none font-black text-[10px] py-1 px-3 leading-none text-left text-left text-left">SESSION DETAILS</Badge>
                        </div>
                    </DialogHeader>
                    <ScrollArea className="max-h-[75vh] overflow-y-auto pr-2 scrollbar-hide text-left text-left text-left">
                        {viewingRecord && (
                            <div className="p-8 space-y-8 text-left text-left text-left">
                                <div className="grid grid-cols-2 gap-6 text-left text-left text-left">
                                    <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 shadow-inner space-y-1 text-center text-left text-left">
                                        <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest leading-none text-center text-left text-left">MACHINE REF</p>
                                        <p className="text-sm font-black uppercase text-center mt-1 text-left text-left text-left">{viewingRecord.machineNumber}</p>
                                    </div>
                                    <div className="p-4 bg-primary/5 rounded-2xl border-2 border-primary/10 text-center space-y-1 text-left text-left text-left">
                                        <p className="text-[8px] font-black text-primary uppercase tracking-widest leading-none text-center text-left text-left text-left">SESSION TOTAL</p>
                                        <p className="text-2xl font-black text-primary leading-none py-1.5 text-center text-left text-left text-left">{viewingRecord.totalCount}</p>
                                    </div>
                                </div>

                                <Separator className="opacity-50 text-left text-left text-left text-left" />

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 text-left text-left text-left">
                                    <div className="space-y-4 text-left text-left text-left text-left">
                                        <h4 className="text-[10px] font-black uppercase tracking-widest text-slate-400 leading-none text-left text-left text-left">Diagnostic Split</h4>
                                        <div className="space-y-3 text-left text-left text-left text-left">
                                            <div className="flex items-center gap-2 text-left text-left text-left">
                                                <div className="h-2 w-2 rounded-full bg-rose-600 text-left text-left text-left" />
                                                <span className="text-xs font-bold text-slate-700 text-left text-left text-left">Suspected X-ray: {viewingRecord.suspectedCount || 0}</span>
                                            </div>
                                            <div className="flex items-center gap-2 text-left text-left text-left text-left">
                                                <div className="h-2 w-2 rounded-full bg-slate-800 text-left text-left text-left text-left" />
                                                <span className="text-xs font-bold text-slate-700 text-left text-left text-left text-left">Negative Findings: {viewingRecord.negativeCount}</span>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="space-y-4 text-left text-left text-left text-left">
                                        <h4 className="text-[10px] font-black uppercase tracking-widest text-slate-400 leading-none text-left text-left text-left text-left">Staff Attendance</h4>
                                        <div className="flex flex-wrap gap-2 text-left text-left text-left text-left">
                                            {viewingRecord.availableStaff && viewingRecord.availableStaff.length > 0 ? viewingRecord.availableStaff.map((sid: any) => {
                                                const staff = allStaff.find(s=>s.id===sid);
                                                return <Badge key={sid} variant="secondary" className="bg-slate-100 text-slate-800 border-none font-black text-[9px] uppercase px-3 h-6 rounded-xl text-left text-left text-left">{staff?.name || 'Unknown'}</Badge>
                                            }) : <p className="text-[10px] font-bold text-slate-300 italic text-left text-left text-left">No personnel logged.</p>}
                                        </div>
                                    </div>
                                </div>

                                {viewingRecord.remarks && (
                                    <div className="p-6 bg-slate-50 rounded-3xl border border-slate-100 italic text-sm font-medium text-slate-700 leading-relaxed shadow-inner text-left text-left text-left">
                                        "{viewingRecord.remarks}"
                                    </div>
                                )}
                            </div>
                        )}
                    </ScrollArea>
                    <DialogFooter className="p-4 bg-slate-50 border-t flex flex-row gap-3 rounded-b-[2.5rem] text-left text-left text-left">
                        <Button variant="outline" onClick={() => viewingRecord && handleExport('pdf', 'session', viewingRecord)} className="flex-1 font-black text-[9px] uppercase h-12 rounded-2xl border-2 shadow-sm leading-none text-left text-left text-left"><FileDown className="mr-2 h-4 w-4 text-primary text-left text-left text-left"/>EXPORT RECORD</Button>
                        <Button className="flex-1 font-black uppercase tracking-widest h-12 text-[10px] rounded-2xl shadow-xl shadow-primary/30 leading-none text-left text-left text-left" onClick={() => setViewingRecord(null)}>CLOSE TERMINAL</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            <div className="text-center py-10 opacity-20 text-left text-left text-left">
                <p className="text-[10px] font-black uppercase tracking-[0.5em] leading-none text-center text-left text-left">Official Radiology Documentation Hub Active</p>
            </div>
        </div>
    );
}
