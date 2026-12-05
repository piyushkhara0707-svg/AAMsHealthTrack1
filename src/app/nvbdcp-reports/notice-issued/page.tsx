
"use client";

import React, { useState, useMemo, useEffect } from 'react';
import { useToast } from '@/hooks/use-toast';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ArrowLeft, PlusCircle, Trash2, Edit, Save, X, FileDown, Eye, FileText, FileSpreadsheet, MoreHorizontal, Inbox, Calendar, Search, ShieldCheck, ClipboardList, CheckCircle2, User, Activity, MapPin, Mail } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { format, getYear, getMonth, parseISO } from 'date-fns';
import type { NvbdcpNotice } from '@/lib/types';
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
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { useAppContext } from '@/context/app-context';
import SetupScreen from '@/components/setup-screen';
import { Loader } from '@/components/loader';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { addFontAndSet } from '@/lib/fonts/PTSans-Regular-normal';
import { Separator } from '@/components/ui/separator';

const months = Array.from({ length: 12 }, (_, i) => format(new Date(2000, i), 'MMMM'));

const NoticeForm = ({ onSave, onCancel, noticeToEdit, faliyas }: { onSave: (data: Omit<NvbdcpNotice, 'id' | 'srNo' | 'year'>) => void, onCancel: () => void, noticeToEdit?: NvbdcpNotice | null, faliyas: string[] }) => {
    const [date, setDate] = useState(noticeToEdit?.date ? format(parseISO(noticeToEdit.date), 'yyyy-MM-dd') : format(new Date(), 'yyyy-MM-dd'));
    const [name, setName] = useState(noticeToEdit?.name || '');
    const [address, setAddress] = useState(noticeToEdit?.address || '');
    const [faliyaName, setFaliyaName] = useState(noticeToEdit?.faliyaName || '');
    const [generatedAddress, setGeneratedAddress] = useState(noticeToEdit?.generatedAddress || '');
    const [noticeNumber, setNoticeNumber] = useState(noticeToEdit?.noticeNumber || '');
    const [remarks, setRemarks] = useState(noticeToEdit?.remarks || '');
    const [positiveContainers, setPositiveContainers] = useState(noticeToEdit?.positiveContainers || 0);
    const { toast } = useToast();
    
    useEffect(() => {
        const addressParts = [];
        if (address) addressParts.push(address);
        if (faliyaName) addressParts.push(faliyaName);
        setGeneratedAddress(addressParts.join(', '));
    }, [address, faliyaName]);

    const handleSave = () => {
        if (!date || !name || !address || !noticeNumber) {
            toast({ variant: 'destructive', title: 'Missing Fields', description: 'All marked fields are required.' });
            return;
        }
        onSave({
            date: new Date(date).toISOString(),
            name,
            address,
            faliyaName,
            generatedAddress,
            noticeNumber,
            remarks,
            positiveContainers
        });
    }

    return (
        <div className="space-y-6 max-h-[75vh] overflow-y-auto p-1 pr-4 scrollbar-hide">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-1.5">
                    <Label className="text-[10px] font-black uppercase text-slate-500 ml-1 leading-none">Notice Date *</Label>
                    <Input type="date" value={date} onChange={e => setDate(e.target.value)} className="h-11 font-bold border-slate-200 shadow-sm" />
                </div>
                <div className="space-y-1.5">
                    <Label className="text-[10px] font-black uppercase text-slate-500 ml-1 leading-none">Official Notice Number *</Label>
                    <Input value={noticeNumber} onChange={e => setNoticeNumber(e.target.value)} className="h-11 font-mono font-black border-slate-200 shadow-sm" placeholder="e.g., NVBDCP/2024/001" />
                </div>
            </div>
            <div className="space-y-1.5">
                <Label className="text-[10px] font-black uppercase text-slate-500 ml-1 leading-none">Recipient Name (Full Name) *</Label>
                <Input value={name} onChange={e => setName(e.target.value)} className="h-11 font-black uppercase border-slate-200 shadow-sm" placeholder="e.g., JOHN DOE" />
            </div>
            <div className="space-y-1.5">
                <Label className="text-[10px] font-black uppercase text-slate-500 ml-1 leading-none">Premises Address</Label>
                <Textarea value={address} onChange={e => setAddress(e.target.value)} className="font-medium min-h-[80px]" placeholder="Specific house/room number..." />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-1.5">
                    <Label className="text-[10px] font-black uppercase text-slate-500 ml-1 leading-none">Regional Faliya *</Label>
                    <Select value={faliyaName} onValueChange={setFaliyaName}>
                        <SelectTrigger className="h-11 font-bold border-slate-200"><SelectValue placeholder="Select Area" /></SelectTrigger>
                        <SelectContent className="rounded-xl">
                            {faliyas.map(f => <SelectItem key={f} value={f} className="font-bold">{f}</SelectItem>)}
                        </SelectContent>
                    </Select>
                </div>
                <div className="space-y-1.5">
                    <Label className="text-[10px] font-black uppercase text-rose-500 ml-1 leading-none">Positive Containers Found</Label>
                    <Input type="number" value={positiveContainers} onChange={e => setPositiveContainers(Number(e.target.value))} className="h-11 font-black text-rose-600 border-rose-100 bg-rose-50/30" />
                </div>
            </div>
            <div className="space-y-1.5">
                <Label className="text-[10px] font-black uppercase text-slate-500 ml-1 leading-none">Official Remarks (Optional)</Label>
                <Textarea value={remarks} onChange={e => setRemarks(e.target.value)} className="font-medium h-20" placeholder="Add any details about the compliance breach..." />
            </div>
            <DialogFooter className="bg-slate-50 p-6 -mx-6 -mb-6 border-t rounded-b-[2rem]">
                <Button variant="ghost" onClick={onCancel} className="font-black uppercase text-xs">Discard</Button>
                <Button onClick={handleSave} className="font-black uppercase tracking-widest shadow-xl shadow-primary/30 h-12 px-12 rounded-2xl leading-none">COMMIT TO REGISTER</Button>
            </DialogFooter>
        </div>
    );
};

const NoticeTable = ({ notices, onEdit, onView, onDelete }: { notices: NvbdcpNotice[], onEdit: (n: NvbdcpNotice) => void, onView: (n: NvbdcpNotice) => void, onDelete: (id: string) => void }) => (
    <div className="overflow-x-auto scrollbar-hide rounded-xl border border-slate-100 shadow-inner">
        <Table>
            <TableHeader className="bg-slate-50">
                <TableRow className="h-10 hover:bg-transparent">
                    <TableHead className="w-12 text-center font-black text-[9px] uppercase text-slate-500 border-r">#</TableHead>
                    <TableHead className="w-24 text-center font-black text-[9px] uppercase text-slate-500 border-r">DATE</TableHead>
                    <TableHead className="font-black text-[9px] uppercase border-r">RECIPIENT ENTITY</TableHead>
                    <TableHead className="text-center font-black text-[9px] uppercase border-r">NOTICE NO.</TableHead>
                    <TableHead className="text-center font-black text-[9px] uppercase border-r text-rose-600">POS. CTNR</TableHead>
                    <TableHead className="text-right font-black text-[9px] uppercase text-slate-500 pr-6">ACTIONS</TableHead>
                </TableRow>
            </TableHeader>
            <TableBody className="bg-white">
                {notices.map(notice => (
                    <TableRow key={notice.id} className="h-12 hover:bg-primary/5 transition-colors border-slate-50 group">
                        <TableCell className="text-center font-black text-slate-400 text-[10px] border-r">{notice.srNo}</TableCell>
                        <TableCell className="text-center font-mono text-[9px] font-bold text-slate-500 border-r leading-none">{format(parseISO(notice.date), 'dd-MM-yy')}</TableCell>
                        <TableCell className="border-r">
                            <div className="flex flex-col">
                                <span className="font-black text-xs uppercase text-slate-800 leading-none">{notice.name}</span>
                                <span className="text-[8px] font-bold text-slate-400 mt-1 uppercase tracking-tighter leading-none truncate max-w-[200px]">{notice.generatedAddress}</span>
                            </div>
                        </TableCell>
                        <TableCell className="text-center font-mono text-[10px] font-black text-primary border-r leading-none">{notice.noticeNumber}</TableCell>
                        <TableCell className="text-center border-r">
                            <Badge variant="outline" className="font-black text-[10px] border-rose-200 text-rose-600 bg-rose-50 h-5 leading-none">{notice.positiveContainers || 0}</Badge>
                        </TableCell>
                        <TableCell className="text-right pr-4">
                           <div className="flex justify-end gap-1 opacity-100">
                                <Button variant="ghost" size="icon" className="h-8 w-8 text-primary hover:bg-primary/10 rounded-full" onClick={() => onView(notice)}><Eye className="h-4 w-4"/></Button>
                                <Button variant="ghost" size="icon" className="h-8 w-8 text-blue-600 hover:bg-blue-50 rounded-full" onClick={() => onEdit(notice)}><Edit className="h-4 w-4"/></Button>
                                <AlertDialog>
                                    <AlertDialogTrigger asChild>
                                        <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:bg-destructive/10 rounded-full"><Trash2 className="h-4 w-4"/></Button>
                                    </AlertDialogTrigger>
                                    <AlertDialogContent className="rounded-3xl border-none shadow-2xl">
                                        <AlertDialogHeader>
                                            <AlertDialogTitle className="font-black uppercase tracking-tighter text-destructive text-xl leading-none">Delete Notice Record?</AlertDialogTitle>
                                            <AlertDialogDescription className="font-bold text-slate-600 pt-2 leading-relaxed">Permanently erase audit trail for notice <span className="text-slate-900 font-black">#{notice.noticeNumber}</span>?</AlertDialogDescription>
                                        </AlertDialogHeader>
                                        <AlertDialogFooterComponent>
                                            <AlertDialogCancel className="font-bold rounded-xl">Cancel</AlertDialogCancel>
                                            <AlertDialogAction onClick={() => onDelete(notice.id)} className="bg-destructive font-black rounded-xl uppercase text-[10px] leading-none">PURGE</AlertDialogAction>
                                        </AlertDialogFooterComponent>
                                    </AlertDialogContent>
                                </AlertDialog>
                            </div>
                        </TableCell>
                    </TableRow>
                ))}
            </TableBody>
        </Table>
    </div>
)

export default function NoticeIssuedPage() {
    const { settings, isInitialSetup } = useAppContext();
    const [notices, setNotices] = useState<NvbdcpNotice[]>([]);
    const [isDataLoaded, setIsDataLoaded] = useState(false);
    const [editingNotice, setEditingNotice] = useState<NvbdcpNotice | 'new' | null>(null);
    const [viewingNotice, setViewingNotice] = useState<NvbdcpNotice | null>(null);
    const router = useRouter();
    const { toast } = useToast();
    const faliyas = useMemo(() => settings.faliyas.map(f => f.name), [settings.faliyas]);

    const STORAGE_KEY = useMemo(() => {
        if (!settings.aamCentreId) return null;
        return `nvbdcp_notices_${settings.aamCentreId}`;
    }, [settings.aamCentreId]);

    useEffect(() => {
        if (isInitialSetup || !STORAGE_KEY) return;
        try {
            const savedNotices = localStorage.getItem(STORAGE_KEY);
            if (savedNotices) setNotices(JSON.parse(savedNotices));
        } catch (error) { console.error(error); }
        setIsDataLoaded(true);
    }, [isInitialSetup, STORAGE_KEY]);

    useEffect(() => {
        if (!isDataLoaded || !STORAGE_KEY) return;
        localStorage.setItem(STORAGE_KEY, JSON.stringify(notices));
    }, [notices, isDataLoaded, STORAGE_KEY]);


    const reassignSrNos = (noticeList: NvbdcpNotice[]): NvbdcpNotice[] => {
        const sorted = [...noticeList].sort((a,b) => new Date(a.date).getTime() - new Date(b.date).getTime());
        return sorted.map((item, index) => ({ ...item, srNo: index + 1 }));
    };

    const handleSaveNotice = (data: Omit<NvbdcpNotice, 'id' | 'srNo' | 'year'>) => {
        const year = getYear(parseISO(data.date));
        if (editingNotice && typeof editingNotice === 'object') {
            setNotices(prev => reassignSrNos((prev || []).map(n => n.id === editingNotice.id ? { ...n, ...data, year } as NvbdcpNotice : n)));
            toast({ title: "Audit Trail Updated" });
        } else {
            const newNotice: NvbdcpNotice = { ...data, year, id: `notice-${Date.now()}`, srNo: 0 };
            setNotices(prev => reassignSrNos([...(prev || []), newNotice]));
            toast({ title: "Notice indexed in registry" });
        }
        setEditingNotice(null);
    };
    
    const handleDeleteNotice = (id: string) => {
        setNotices(prev => reassignSrNos((prev || []).filter(n => n.id !== id)));
        toast({ title: "Record Purged", variant: 'destructive' });
    }

    const handleEmailShare = (notice: NvbdcpNotice) => {
        const subject = encodeURIComponent(`NVBDCP Official Notice - #${notice.noticeNumber}`);
        const body = encodeURIComponent(`To: ${notice.name}\nAddress: ${notice.generatedAddress}\nDate: ${format(parseISO(notice.date), 'PPP')}\n\nYou are hereby issued an official notice regarding positive vector breeding sites detected on your premises.\n\nContainers Found: ${notice.positiveContainers}\n\nRemarks: ${notice.remarks || 'None'}`);
        window.open(`mailto:?subject=${subject}&body=${body}`);
    };

    const noticesByYear = useMemo(() => {
        const actualGrouped: { [year: number]: NvbdcpNotice[] } = {};
        (notices || []).forEach(notice => {
            const year = getYear(parseISO(notice.date));
            if (!actualGrouped[year]) actualGrouped[year] = [];
            actualGrouped[year].push(notice);
        });

        return Object.entries(actualGrouped).sort(([yearA], [yearB]) => Number(yearB) - Number(yearA));
    }, [notices]);

    const currentYearValue = getYear(new Date());
    const currentMonthValue = getMonth(new Date());

    const { monthlyTotal, yearlyTotal } = useMemo(() => {
        const totals = { monthlyTotal: 0, yearlyTotal: 0 };
        (notices || []).forEach(notice => {
            const noticeDate = parseISO(notice.date);
            if (getYear(noticeDate) === currentYearValue) {
                totals.yearlyTotal += notice.positiveContainers || 0;
                if (getMonth(noticeDate) === currentMonthValue) {
                    totals.monthlyTotal += notice.positiveContainers || 0;
                }
            }
        });
        return totals;
    }, [notices, currentYearValue, currentMonthValue]);

    const handleExport = (formatType: 'pdf' | 'csv', year: number) => {
        const yearData = (notices || []).filter(n => getYear(parseISO(n.date)) === year);
        if (yearData.length === 0) {
            toast({ variant: 'destructive', title: 'No Data' });
            return;
        }

        const exportData = yearData.map(n => ({
            'Sr.': n.srNo,
            'Date': format(parseISO(n.date), 'dd-MM-yyyy'),
            'Recipient': n.name.toUpperCase(),
            'Address': n.generatedAddress || n.address,
            'Notice No.': n.noticeNumber,
            'Anomalies': n.positiveContainers || 0
        }));
        
        const filename = `NVBDCP_NOTICES_${year}_${settings.aamCentreName.replace(/\s/g, '_')}`;

        if (formatType === 'pdf') {
            const doc = new jsPDF();
            addFontAndSet(doc);
            const pageWidth = doc.internal.pageSize.getWidth();
            const pageHeight = doc.internal.pageSize.getHeight();

            doc.setDrawColor(30, 41, 59);
            doc.setLineWidth(0.5);
            doc.rect(5, 5, pageWidth - 10, pageHeight - 10);
            doc.setLineWidth(0.1);
            doc.rect(6, 6, pageWidth - 12, pageHeight - 12);

            doc.setFontSize(18).setFont('helvetica', 'bold');
            doc.text(settings.aamCentreName.toUpperCase(), pageWidth / 2, 15, { align: 'center' });
            doc.setFontSize(10).setFont('helvetica', 'normal');
            doc.text(`PHC: ${settings.phcName} | Official Notice Registry Audit`, pageWidth / 2, 22, { align: 'center' });
            doc.setFontSize(14).setFont('helvetica', 'bold');
            doc.text(`YEAR: ${year}`, pageWidth / 2, 30, { align: 'center' });

            (doc as any).autoTable({
                head: [Object.keys(exportData[0])],
                body: exportData.map(Object.values),
                startY: 35,
                theme: 'grid',
                headStyles: { fillColor: [30, 41, 59], halign: 'center' },
                styles: { fontSize: 8, font: 'helvetica', halign: 'center' },
                margin: { left: 10, right: 10 }
            });
            doc.save(`${filename}.pdf`);
        } else {
            const worksheet = XLSX.utils.json_to_sheet(exportData);
            const workbook = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(workbook, worksheet, `Notices`);
            XLSX.writeFile(workbook, `${filename}.xlsx`);
        }
        toast({ title: 'Registry Exported' });
    };

    if (isInitialSetup) return <SetupScreen />;
    if (!isDataLoaded) return <Loader />;

    return (
        <div className="flex-1 space-y-6 p-4 md:p-8 pt-6 bg-slate-50/30 overflow-x-hidden max-w-full min-h-screen">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-2">
                <div className="flex items-center gap-4">
                    <Button variant="default" size="lg" className="h-12 w-12 p-0 shadow-lg" onClick={() => router.push('/nvbdcp-reports')}>
                        <ArrowLeft className="h-6 w-6" />
                    </Button>
                    <div className="flex flex-col">
                        <h2 className="text-3xl font-black tracking-tighter uppercase text-slate-800 leading-none">Notice Index</h2>
                        <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.3em] opacity-60 mt-1 leading-none">Official Compliance & Notice Log</p>
                    </div>
                </div>
                <div className="flex gap-2 w-full md:w-auto">
                    <Badge variant="outline" className="h-11 px-4 border-2 border-primary/20 bg-white flex items-center gap-2">
                        <ShieldCheck className="h-4 w-4 text-primary" />
                        <span className="font-black text-[10px] uppercase tracking-widest text-slate-600">Protocol v5.0 Active</span>
                    </Badge>
                    <Button onClick={() => setEditingNotice('new')} className="font-black uppercase tracking-widest shadow-xl shadow-primary/30 h-11 px-8 rounded-2xl leading-none">
                        <PlusCircle className="mr-2 h-4 w-4"/>FILE NEW NOTICE
                    </Button>
                </div>
            </div>

            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                 <Card className="border-none shadow-xl rounded-3xl bg-slate-800 text-white p-6 relative overflow-hidden">
                    <Inbox className="absolute -right-4 -bottom-4 h-24 w-24 opacity-5" />
                    <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest leading-none">Monthly Anomaly Index</p>
                    <div className="text-4xl font-black tracking-tighter mt-2 leading-none">{monthlyTotal} <span className="text-[10px] text-primary">CONTAINERS</span></div>
                    <p className="text-[8px] font-bold text-slate-500 mt-4 uppercase">FOR {months[currentMonthValue].toUpperCase()} {currentYearValue}</p>
                </Card>
                 <Card className="border-none shadow-xl rounded-3xl bg-white p-6 relative overflow-hidden group hover:bg-primary/5 transition-colors">
                    <Calendar className="absolute -right-4 -bottom-4 h-24 w-24 opacity-5 text-primary" />
                    <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest leading-none">Yearly Anomaly Index</p>
                    <div className="text-4xl font-black tracking-tighter text-slate-800 mt-2 leading-none">{yearlyTotal} <span className="text-[10px] text-primary">TOTAL FOUND</span></div>
                    <p className="text-[8px] font-bold text-slate-400 mt-4 uppercase">COLLECTED IN {currentYearValue}</p>
                </Card>
            </div>

            <Card className="border-none shadow-2xl rounded-[2.5rem] overflow-hidden bg-white">
                <CardHeader className="bg-slate-800 text-white p-8">
                    <div className="flex items-center gap-4">
                        <div className="h-14 w-14 rounded-2xl bg-primary/10 flex items-center justify-center text-primary border border-primary/20 shadow-inner">
                            <ClipboardList className="h-8 w-8" />
                        </div>
                        <div className="flex flex-col">
                            <CardTitle className="text-2xl font-black uppercase tracking-tight leading-none">Notice Audit Archive</CardTitle>
                            <CardDescription className="text-slate-400 font-bold uppercase text-[9px] tracking-widest mt-2 leading-none">Consolidated historical registry data</CardDescription>
                        </div>
                    </div>
                </CardHeader>
                <CardContent className="p-0">
                    <div className="overflow-x-auto scrollbar-hide">
                        <Accordion type="single" collapsible className="w-full">
                            {noticesByYear.map(([year, yearNotices]) => (
                                <AccordionItem value={year} key={year} className="border-b last:border-0 hover:bg-slate-50 transition-all group">
                                    <div className="flex items-center group">
                                        <AccordionTrigger className="hover:no-underline py-6 px-8 flex-1 group-data-[state=open]:bg-primary group-data-[state=open]:text-white transition-all">
                                            <div className="flex items-center justify-between w-full pr-4 items-center">
                                                <div className="flex items-center gap-4">
                                                    <div className="h-12 w-12 rounded-2xl bg-slate-100 text-slate-800 border-none flex items-center justify-center font-black text-lg group-data-[state=open]:bg-white/20 group-data-[state=open]:text-white transition-colors shadow-inner">
                                                        {year.slice(-2)}
                                                    </div>
                                                    <div className="text-left">
                                                        <h3 className="text-xl font-black uppercase tracking-tighter leading-none">{year} REGISTRY</h3>
                                                        <p className="text-[10px] font-bold opacity-60 uppercase tracking-widest mt-1.5 leading-none">{yearNotices.length} ENTRIES ARCHIVED</p>
                                                    </div>
                                                </div>
                                                <Badge variant="outline" className="font-black text-[9px] border-primary/20 bg-white/10 uppercase h-5 group-data-[state=open]:border-white/20 leading-none">COMMIT VERIFIED</Badge>
                                            </div>
                                        </AccordionTrigger>
                                        <div className="px-8 flex items-center gap-2" onClick={e => e.stopPropagation()}>
                                            <DropdownMenu>
                                                <DropdownMenuTrigger asChild>
                                                    <Button variant="ghost" size="sm" className="h-9 font-black uppercase text-[10px] opacity-100 text-primary leading-none">
                                                        <FileDown className="mr-1.5 h-4 w-4"/> EXPORT ARCHIVE
                                                    </Button>
                                                </DropdownMenuTrigger>
                                                <DropdownMenuContent align="end" className="rounded-xl border-none shadow-2xl">
                                                    <DropdownMenuItem onClick={() => handleExport('pdf', Number(year))} className="font-bold text-xs uppercase tracking-tight text-primary"><FileText className="mr-2 h-4 w-4"/>Audit as PDF</DropdownMenuItem>
                                                    <DropdownMenuItem onClick={() => handleExport('csv', Number(year))} className="font-bold text-xs uppercase tracking-tight text-green-600"><FileSpreadsheet className="mr-2 h-4 w-4"/>Archive as CSV</DropdownMenuItem>
                                                </DropdownMenuContent>
                                            </DropdownMenu>
                                        </div>
                                    </div>
                                    <AccordionContent className="p-0">
                                        <NoticeTable notices={yearNotices} onEdit={setEditingNotice} onView={setViewingNotice} onDelete={handleDeleteNotice} />
                                    </AccordionContent>
                                </AccordionItem>
                            ))}
                        </Accordion>
                        {notices.length === 0 && (
                            <div className="text-center py-24 opacity-20 flex flex-col items-center">
                                <ClipboardList className="h-16 w-16 mb-4" />
                                <p className="font-black uppercase tracking-[0.3em] text-xs">Archive Terminal Standby</p>
                            </div>
                        )}
                    </div>
                </CardContent>
                <CardFooter className="bg-slate-50 border-t p-6 flex justify-center">
                    <p className="text-[10px] font-black uppercase text-slate-400 tracking-[0.5em] leading-none">AAM NVBDCP Registry Protocol v5.0 Active</p>
                </CardFooter>
            </Card>

            <Dialog open={!!editingNotice} onOpenChange={() => setEditingNotice(null)}>
                <DialogContent className="max-w-2xl rounded-[2rem] border-none shadow-2xl overflow-hidden p-0 bg-white">
                    <DialogHeader className="bg-slate-800 text-white p-8">
                        <DialogTitleModal className="text-3xl font-black uppercase tracking-tighter leading-none">{editingNotice === 'new' ? 'New Audit Commitment' : 'Update Notice Data'}</DialogTitleModal>
                        <DialogDescription className="text-slate-400 font-bold uppercase text-[10px] tracking-widest mt-1">Official Clinical Notice Entry Terminal</DialogDescription>
                    </DialogHeader>
                    <div className="p-8 pt-4">
                        <NoticeForm onSave={handleSaveNotice} onCancel={() => setEditingNotice(null)} noticeToEdit={typeof editingNotice === 'object' ? editingNotice : null} faliyas={faliyas} />
                    </div>
                </DialogContent>
            </Dialog>

            <Dialog open={!!viewingNotice} onOpenChange={() => setViewingNotice(null)}>
                <DialogContent className="max-w-md rounded-[2rem] border-none shadow-2xl p-0 overflow-hidden bg-white">
                    <DialogHeader className="bg-slate-800 text-white p-8 space-y-1 text-left">
                        <div className="flex justify-between items-start">
                            <div className="flex flex-col">
                                <p className="text-primary font-black uppercase text-[9px] tracking-[0.3em] leading-none">OFFICIAL NOTICE VOUCHER</p>
                                <DialogTitleModal className="text-3xl font-black uppercase tracking-tighter leading-none mt-2">{viewingNotice?.noticeNumber}</DialogTitleModal>
                            </div>
                            <Badge className="bg-white/20 text-white border-none font-black text-[10px] py-1 px-3 leading-none">RECORD AUDIT</Badge>
                        </div>
                    </DialogHeader>
                    {viewingNotice && (
                        <div className="p-8 space-y-6">
                            <div className="grid grid-cols-2 gap-6">
                                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 shadow-inner space-y-1 text-center">
                                    <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest leading-none">REGISTRY SR.</p>
                                    <p className="text-sm font-black text-slate-800 uppercase leading-none mt-1">#{viewingNotice.srNo}</p>
                                </div>
                                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 shadow-inner space-y-1 text-center">
                                    <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest leading-none">TIMESTAMP</p>
                                    <p className="text-sm font-black text-primary uppercase leading-none mt-1">{format(parseISO(viewingNotice.date), 'dd MMM yyyy')}</p>
                                </div>
                            </div>
                            <div className="space-y-4">
                                <div className="flex items-start gap-3">
                                    <div className="h-9 w-9 rounded-2xl bg-primary/10 flex items-center justify-center text-primary shadow-sm"><User className="h-4 w-4"/></div>
                                    <div><p className="text-[8px] font-black text-slate-400 uppercase leading-none">RECIPIENT ENTITY</p><p className="text-sm font-black text-slate-800 uppercase mt-1 leading-none">{viewingNotice.name}</p></div>
                                </div>
                                <div className="flex items-start gap-3">
                                    <div className="h-9 w-9 rounded-2xl bg-primary/10 flex items-center justify-center text-primary shadow-sm"><Activity className="h-4 w-4"/></div>
                                    <div><p className="text-[8px] font-black text-slate-400 uppercase leading-none">ANOMALIES DETECTED</p><p className="text-sm font-black text-rose-600 uppercase mt-1 leading-none">{viewingNotice.positiveContainers} POSITIVE CONTAINERS</p></div>
                                </div>
                                <Separator className="opacity-50" />
                                <div className="flex items-start gap-3">
                                    <div className="h-9 w-9 rounded-2xl bg-primary/10 flex items-center justify-center text-primary shadow-sm"><MapPin className="h-4 w-4"/></div>
                                    <div><p className="text-[8px] font-black text-slate-400 uppercase leading-none">LOCALE SIGNATURE</p><p className="text-xs font-bold text-slate-700 uppercase mt-1 leading-relaxed">{viewingNotice.generatedAddress}</p></div>
                                </div>
                            </div>
                            <div className="flex gap-2">
                                <Button variant="outline" className="flex-1 font-black text-[10px] uppercase border-2 h-10" onClick={() => handleEmailShare(viewingNotice)}><Mail className="mr-2 h-3.5 w-3.5"/>SEND E-COPY</Button>
                            </div>
                            {viewingNotice.remarks && (
                                 <div className="p-4 bg-amber-50 rounded-2xl border border-amber-100 italic text-[11px] font-medium text-slate-700 leading-relaxed">
                                    "{viewingNotice.remarks}"
                                </div>
                            )}
                        </div>
                    )}
                    <DialogFooter className="p-4 bg-slate-50 border-t rounded-b-[2rem]">
                        <Button className="w-full font-black uppercase tracking-widest h-12 text-[10px] rounded-2xl shadow-xl shadow-primary/30 leading-none" onClick={() => setViewingNotice(null)}>CLOSE TERMINAL</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    )
}
