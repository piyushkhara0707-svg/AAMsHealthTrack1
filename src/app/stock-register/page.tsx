
"use client";

import React, { useState, useMemo, useRef, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ArrowLeft, PlusCircle, Trash2, Edit, Save, X, FileDown, Eye, FileText, FileSpreadsheet, MoreHorizontal, Package, Calendar, User, Upload, Camera, SwitchCamera, FolderOpen, Search, AlertCircle, TrendingDown, ChevronDown } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { format, getYear, getMonth, parseISO, isValid, isPast, startOfDay } from 'date-fns';
import type { StockEntry, MediaItem } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { useAppContext } from '@/context/app-context';
import { Dialog, DialogContent, DialogHeader, DialogTitle as DialogTitleModal, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import * as XLSX from 'xlsx';
import Image from 'next/image';
import imageCompression from 'browser-image-compression';
import { Progress } from '@/components/ui/progress';
import Webcam from 'react-webcam';
import { addFontAndSet } from '@/lib/fonts/PTSans-Regular-normal';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { cn } from '@/lib/utils';

const monthsList = Array.from({ length: 12 }, (_, i) => format(new Date(0, i), 'MMMM'));

const StockForm = ({ onSave, onCancel, entryToEdit }: { onSave: (data: Omit<StockEntry, 'id' | 'year' | 'month' | 'aamCentreId' | 'aamCentreName'>) => void, onCancel: () => void, entryToEdit?: StockEntry | null }) => {
    const [formData, setFormData] = useState<Partial<StockEntry>>(entryToEdit || {
        date: format(new Date(), 'yyyy-MM-dd'),
        medicineName: '',
        receivedFrom: '',
        billNo: '',
        quantityReceived: 0,
        batchNo: '',
        cost: 0,
        mfdDate: '',
        expDate: '',
        mfgCompName: '',
        issuedTo: '',
        openingBalance: 0,
        quantityIssued: 0,
        closingBalance: 0,
        receiverSignature: '',
        remarks: '',
    });
    
    const [isCameraOpen, setIsCameraOpen] = useState(false);
    const [uploadProgress, setUploadProgress] = useState(100);
    const { toast } = useToast();
    const photoInputRef = useRef<HTMLInputElement>(null);

    const closingBalance = useMemo(() => {
        return (Number(formData.openingBalance) || 0) + (Number(formData.quantityReceived) || 0) - (Number(formData.quantityIssued) || 0);
    }, [formData.openingBalance, formData.quantityReceived, formData.quantityIssued]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value, type } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handlePhotoUpload = async (file: File) => {
        try {
            setUploadProgress(0);
            const compressedFile = await imageCompression(file, { maxSizeMB: 0.5, maxWidthOrHeight: 800, onProgress: (p) => setUploadProgress(p) });
            const dataUrl = await imageCompression.getDataUrlFromFile(compressedFile);
            setFormData(prev => ({ ...prev, receiverSignature: dataUrl }));
        } catch (error) {
            toast({ variant: 'destructive', title: 'Upload failed' });
        } finally { setUploadProgress(100); }
    };

    const handleSave = () => {
        if (!formData.medicineName || !formData.date) {
            toast({ variant: 'destructive', title: 'Missing fields', description: 'Medicine name and Date are required.' });
            return;
        }
        onSave({ ...formData, closingBalance } as Omit<StockEntry, 'id' | 'year' | 'month' | 'aamCentreId' | 'aamCentreName'>);
    };

    return (
        <div className="space-y-6 max-h-[80vh] overflow-y-auto p-1 pr-4 scrollbar-hide">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5"><Label className="text-[10px] font-black uppercase text-slate-500">Transaction Date</Label><Input type="date" name="date" value={formData.date ? format(parseISO(formData.date), 'yyyy-MM-dd') : ''} onChange={handleChange} className="font-bold" /></div>
                <div className="space-y-1.5"><Label className="text-[10px] font-black uppercase text-slate-500">Medicine Name</Label><Input name="medicineName" value={formData.medicineName} onChange={handleChange} placeholder="e.g., Paracetamol 500mg" className="font-bold" /></div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5"><Label className="text-[10px] font-black uppercase text-slate-500">Received From</Label><Input name="receivedFrom" value={formData.receivedFrom} onChange={handleChange} placeholder="District Medical Store" className="font-bold" /></div>
                <div className="space-y-1.5"><Label className="text-[10px] font-black uppercase text-slate-500">Bill No. & Reference</Label><Input name="billNo" value={formData.billNo} onChange={handleChange} placeholder="BILL/2024/123" className="font-bold" /></div>
            </div>

            <Separator />

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-1.5"><Label className="text-[10px] font-black uppercase text-slate-500">Batch No.</Label><Input name="batchNo" value={formData.batchNo} onChange={handleChange} placeholder="B-9988" className="font-mono font-bold" /></div>
                <div className="space-y-1.5"><Label className="text-[10px] font-black uppercase text-slate-500">Mfd. Date</Label><Input type="date" name="mfdDate" value={formData.mfdDate ? format(parseISO(formData.mfdDate), 'yyyy-MM-dd') : ''} onChange={handleChange} className="font-bold" /></div>
                <div className="space-y-1.5"><Label className="text-[10px] font-black uppercase text-slate-500">Exp. Date</Label><Input type="date" name="expDate" value={formData.expDate ? format(parseISO(formData.expDate), 'yyyy-MM-dd') : ''} onChange={handleChange} className="font-bold border-red-200 focus:border-red-500" /></div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5"><Label className="text-[10px] font-black uppercase text-slate-500">Mfg. Company Name</Label><Input name="mfgCompName" value={formData.mfgCompName} onChange={handleChange} placeholder="Cipla Ltd." className="font-bold" /></div>
                <div className="space-y-1.5"><Label className="text-[10px] font-black uppercase text-slate-500">Issued To</Label><Input name="issuedTo" value={formData.issuedTo} onChange={handleChange} placeholder="Staff Name / OPD" className="font-bold" /></div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 bg-slate-100 p-5 rounded-2xl border-2 border-slate-200">
                <div className="space-y-1.5"><Label className="text-[9px] font-black uppercase text-slate-500">Opening Balance</Label><Input type="number" name="openingBalance" value={formData.openingBalance} onChange={handleChange} className="h-11 font-black text-lg shadow-inner" /></div>
                <div className="space-y-1.5"><Label className="text-[9px] font-black uppercase text-primary">Qty Received (+)</Label><Input type="number" name="quantityReceived" value={formData.quantityReceived} onChange={handleChange} className="h-11 font-black text-lg text-primary border-primary/20 shadow-inner" /></div>
                <div className="space-y-1.5"><Label className="text-[9px] font-black uppercase text-destructive">Qty Issued (-)</Label><Input type="number" name="quantityIssued" value={formData.quantityIssued} onChange={handleChange} className="h-11 font-black text-lg text-destructive border-destructive/20 shadow-inner" /></div>
                <div className="space-y-1.5"><Label className="text-[9px] font-black uppercase text-green-600">Closing Balance</Label><Input type="number" value={closingBalance} readOnly className="h-11 font-black text-2xl bg-green-50 text-green-700 border-green-200 shadow-sm" /></div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5"><Label className="text-[10px] font-black uppercase text-slate-500">Cost of Batch (₹)</Label><Input type="number" name="cost" value={formData.cost} onChange={handleChange} className="font-bold" /></div>
                <div className="space-y-1.5"><Label className="text-[10px] font-black uppercase text-slate-500">Remarks (Optional)</Label><Input name="remarks" value={formData.remarks} onChange={handleChange} className="font-bold" /></div>
            </div>

            <div className="space-y-3 p-4 border-2 border-dashed border-slate-200 rounded-2xl bg-slate-50/50">
                <Label className="text-[10px] font-black uppercase tracking-widest text-slate-500">Receiver Digital Signature / ID Proof</Label>
                <div className="flex flex-col sm:flex-row items-center gap-4">
                    <div className="flex gap-2">
                        <Button type="button" variant="outline" size="sm" className="h-9 font-black uppercase text-[10px] bg-white" onClick={() => photoInputRef.current?.click()}><Upload className="mr-2 h-3.5 w-3.5"/>Upload File</Button>
                        <Button type="button" variant="outline" size="sm" className="h-9 font-black uppercase text-[10px] bg-white" onClick={() => setIsCameraOpen(true)}><Camera className="mr-2 h-3.5 w-3.5"/>Open Camera</Button>
                    </div>
                    <input type="file" ref={photoInputRef} className="hidden" accept="image/*" onChange={e => e.target.files && handlePhotoUpload(e.target.files[0])} />
                    {formData.receiverSignature ? (
                        <div className="relative h-16 w-32 border-2 border-white rounded-xl overflow-hidden shadow-xl ring-1 ring-slate-200">
                            <Image src={formData.receiverSignature} alt="sig" fill className="object-contain bg-white" />
                            <Button size="icon" variant="destructive" className="absolute top-0 right-0 h-5 w-5 rounded-full" onClick={() => setFormData(p => ({...p, receiverSignature: ''}))}><X className="h-2.5 w-2.5"/></Button>
                        </div>
                    ) : uploadProgress < 100 && <div className="w-32 space-y-1"><Progress value={uploadProgress} /><p className="text-[8px] font-bold text-center">PROCESSING...</p></div>}
                </div>
            </div>

            <DialogFooter className="gap-2 sm:gap-0 border-t pt-6 bg-slate-50 -mx-6 px-6 -mb-6 pb-6">
                <Button variant="ghost" onClick={onCancel} className="font-black uppercase tracking-tight">Discard</Button>
                <Button onClick={handleSave} className="font-black uppercase tracking-widest shadow-xl shadow-primary/30 h-12 px-12">COMMIT TO REGISTER</Button>
            </DialogFooter>

            {isCameraOpen && (
                <Dialog open={isCameraOpen} onOpenChange={setIsCameraOpen}>
                    <DialogContent className="sm:max-w-md p-0 overflow-hidden border-none shadow-2xl rounded-3xl">
                        <Webcam audio={false} screenshotFormat="image/jpeg" className="w-full h-auto">
                            {({ getScreenshot }) => (
                                <div className="p-6 bg-slate-900 flex justify-between gap-4">
                                    <Button variant="outline" className="text-white border-white/20 font-bold" onClick={() => setIsCameraOpen(false)}>Cancel</Button>
                                    <Button className="font-black uppercase tracking-widest bg-primary px-8" onClick={() => {
                                        const img = getScreenshot();
                                        if (img) {
                                            setFormData(prev => ({ ...prev, receiverSignature: img }));
                                            setIsCameraOpen(false);
                                        }
                                    }}>CAPTURE NOW</Button>
                                </div>
                            )}
                        </Webcam>
                    </DialogContent>
                </Dialog>
            )}
        </div>
    );
};

export default function StockRegisterPage() {
    const router = useRouter();
    const { settings, updateStockEntries, isInitialSetup } = useAppContext();
    const { toast } = useToast();
    const [showForm, setShowForm] = useState(false);
    const [editingEntry, setEditingEntry] = useState<StockEntry | null>(null);
    const [viewingEntry, setViewingEntry] = useState<StockEntry | null>(null);
    const [searchTerm, setSearchTerm] = useState('');

    const entries = useMemo(() => settings.stockEntries || [], [settings.stockEntries]);

    const groupedEntries = useMemo(() => {
        const grouped: Record<number, Record<number, StockEntry[]>> = {};
        entries.forEach(entry => {
            if (!grouped[entry.year]) grouped[entry.year] = {};
            if (!grouped[entry.year][entry.month]) grouped[entry.year][entry.month] = [];
            grouped[entry.year][entry.month].push(entry);
        });
        return grouped;
    }, [entries]);

    const expiredStock = useMemo(() => {
        const today = startOfDay(new Date());
        return entries.filter(e => {
            if (!e.expDate || e.closingBalance <= 0) return false;
            return isPast(parseISO(e.expDate));
        }).sort((a,b) => parseISO(a.expDate).getTime() - parseISO(b.expDate).getTime());
    }, [entries]);

    const handleSave = (data: Omit<StockEntry, 'id' | 'year' | 'month' | 'aamCentreId' | 'aamCentreName'>) => {
        const date = parseISO(data.date);
        const year = getYear(date);
        const month = getMonth(date);
        const centreId = settings.aamCentreId!;
        const centreName = settings.aamCentreName;

        if (editingEntry) {
            updateStockEntries(prev => prev.map(e => e.id === editingEntry.id ? ({ ...editingEntry, ...data, year, month } as StockEntry) : e));
            toast({ title: 'Record Updated' });
        } else {
            const newEntry: StockEntry = {
                ...data,
                id: `stock-${Date.now()}`,
                year,
                month,
                aamCentreId: centreId,
                aamCentreName: centreName,
            } as StockEntry;
            updateStockEntries(prev => [...(prev || []), newEntry]);
            toast({ title: 'New Entry Commited' });
        }
        setShowForm(false);
        setEditingEntry(null);
    };

    const handleDelete = (id: string) => {
        updateStockEntries(prev => prev.filter(e => e.id !== id));
        toast({ title: 'Record Deleted', variant: 'destructive' });
    };

    const addPdfFrame = (doc: jsPDF) => {
        const pageWidth = doc.internal.pageSize.getWidth();
        const pageHeight = doc.internal.pageSize.getHeight();
        doc.setDrawColor(0);
        doc.setLineWidth(0.5);
        doc.rect(5, 5, pageWidth - 10, pageHeight - 10);
        doc.setLineWidth(0.1);
        doc.rect(6, 6, pageWidth - 12, pageHeight - 12);
    };

    const generateSingleEntryPdf = (entry: StockEntry) => {
        const doc = new jsPDF();
        addFontAndSet(doc);
        addPdfFrame(doc);
        const pageWidth = doc.internal.pageSize.getWidth();
        
        doc.setFontSize(18);
        doc.setFont('helvetica', 'bold');
        doc.text(settings.aamCentreName.toUpperCase(), pageWidth / 2, 15, { align: 'center' });
        doc.setFontSize(12);
        doc.text(`PHC: ${settings.phcName}`, pageWidth / 2, 22, { align: 'center' });
        
        doc.setFontSize(14);
        doc.text("Stock Transaction Voucher", pageWidth / 2, 32, { align: 'center' });
        
        doc.setFontSize(10);
        doc.setFont('helvetica', 'normal');
        doc.text(`Transaction Date: ${format(parseISO(entry.date), 'dd/MM/yyyy')}`, 15, 42);

        const body = [
            ['Medicine Name', entry.medicineName],
            ['Batch Number', entry.batchNo],
            ['Mfd. / Exp.', `${entry.mfdDate ? format(parseISO(entry.mfdDate), 'MM/yy') : 'N/A'} / ${entry.expDate ? format(parseISO(entry.expDate), 'MM/yy') : 'N/A'}`],
            ['Source', entry.receivedFrom],
            ['Bill/Ref No.', entry.billNo],
            ['Manufacturer', entry.mfgCompName],
            ['Issued To', entry.issuedTo],
            ['Opening Balance', String(entry.openingBalance)],
            ['Quantity Received', `+ ${entry.quantityReceived}`],
            ['Quantity Issued', `- ${entry.quantityIssued}`],
            ['Closing Balance', String(entry.closingBalance)],
            ['Remarks', entry.remarks || 'None'],
        ];

        (doc as any).autoTable({
            startY: 48,
            margin: { left: 15, right: 15 },
            body: body,
            theme: 'grid',
            styles: { font: 'helvetica', fontSize: 10 },
            columnStyles: { 0: { fontStyle: 'bold', cellWidth: 60 } }
        });

        if (entry.receiverSignature) {
            const finalY = (doc as any).lastAutoTable.finalY + 15;
            doc.text("Receiver/Officer Signature:", 15, finalY);
            doc.addImage(entry.receiverSignature, 'JPEG', 15, finalY + 5, 40, 20);
        }

        const footerText = `Report generated from AAM ${settings.aamCentreName} Health Track Pro System`;
        doc.setFontSize(8);
        doc.text(footerText, pageWidth - 15, doc.internal.pageSize.getHeight() - 15, { align: 'right' });

        doc.save(`Stock_Entry_${entry.medicineName.replace(/\s/g, '_')}.pdf`);
    };

    const generateReport = (year: number, month: number, formatType: 'pdf' | 'excel') => {
        const monthEntries = groupedEntries[year]?.[month] || [];
        if (monthEntries.length === 0) {
            toast({ variant: 'destructive', title: 'No Data', description: 'No transactions for this month.' });
            return;
        }

        const title = `Stock Register - ${monthsList[month]} ${year}`;
        const filename = `Stock_Report_${year}_${month + 1}`;
        const headers = ["Date", "Medicine Name", "Batch", "Opening", "Recv (+)", "Issued (-)", "Closing"];
        const data = monthEntries.map(e => [
            format(parseISO(e.date), 'dd/MM/yy'),
            e.medicineName,
            e.batchNo,
            e.openingBalance,
            e.quantityReceived,
            e.quantityIssued,
            e.closingBalance
        ]);

        if (formatType === 'pdf') {
            const doc = new jsPDF({ orientation: 'landscape' });
            addFontAndSet(doc);
            addPdfFrame(doc);
            const pageWidth = doc.internal.pageSize.getWidth();

            doc.setFontSize(18);
            doc.setFont('helvetica', 'bold');
            doc.text(settings.aamCentreName.toUpperCase(), pageWidth / 2, 15, { align: 'center' });
            doc.setFontSize(12);
            doc.text(`PHC: ${settings.phcName} | Monthly Stock Register: ${monthsList[month]} ${year}`, pageWidth / 2, 22, { align: 'center' });

            (doc as any).autoTable({
                head: [headers],
                body: data,
                startY: 30,
                margin: { left: 15, right: 15 },
                styles: { font: 'helvetica', fontSize: 8 },
                headStyles: { fillColor: [30, 41, 59] }
            });
            doc.save(`${filename}.pdf`);
        } else {
            const worksheet = XLSX.utils.aoa_to_sheet([headers, ...data]);
            const workbook = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(workbook, worksheet, "Stock");
            XLSX.writeFile(workbook, `${filename}.xlsx`);
        }
        toast({ title: 'Report Generated' });
    };

    if (isInitialSetup) return <SetupScreen />;

    return (
        <div className="flex-1 space-y-4 p-4 md:p-8 pt-6 bg-slate-50/30 overflow-x-hidden max-w-full">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                    <Button variant="default" size="lg" className="h-12 w-12 p-0 shadow-lg" onClick={() => router.back()}>
                        <ArrowLeft className="h-6 w-6" />
                    </Button>
                    <div>
                        <h2 className="text-3xl font-black tracking-tighter uppercase text-slate-800 flex items-center gap-2">
                            <Package className="text-primary h-8 w-8" /> Stock Register
                        </h2>
                        <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.3em] opacity-60">Medicine Inventory Index</p>
                    </div>
                </div>
                <div className="flex gap-2 w-full md:w-auto">
                    <Button onClick={() => setShowForm(true)} className="flex-1 md:flex-none font-black uppercase tracking-widest shadow-xl shadow-primary/30 h-11 px-8">
                        <PlusCircle className="mr-2 h-4 w-4"/> ADD NEW STOCK
                    </Button>
                </div>
            </div>

            <Separator className="bg-slate-200" />

            {expiredStock.length > 0 && (
                <Card className="border-destructive/20 bg-destructive/5 rounded-2xl overflow-hidden shadow-lg animate-in fade-in slide-in-from-top-2">
                    <CardHeader className="bg-destructive/10 pb-2">
                        <div className="flex items-center gap-2">
                            <AlertCircle className="h-5 w-5 text-destructive animate-pulse" />
                            <CardTitle className="text-sm font-black text-destructive uppercase tracking-widest">CRITICAL ALERT: EXPIRED STOCK DETECTED</CardTitle>
                        </div>
                        <CardDescription className="text-[10px] font-bold text-destructive/70">Medicines past expiry date with remaining balance. Urgent action required.</CardDescription>
                    </CardHeader>
                    <CardContent className="p-0">
                        <div className="overflow-x-auto">
                            <Table>
                                <TableHeader className="bg-destructive/5">
                                    <TableRow className="h-8">
                                        <TableHead className="text-[9px] font-black uppercase text-destructive">MEDICINE NAME</TableHead>
                                        <TableHead className="text-center text-[9px] font-black uppercase text-destructive">EXP DATE</TableHead>
                                        <TableHead className="text-center text-[9px] font-black uppercase text-destructive">BATCH</TableHead>
                                        <TableHead className="text-center text-[9px] font-black uppercase text-destructive">STOCK REMAINING</TableHead>
                                        <TableHead className="text-right text-[9px] font-black uppercase text-destructive">ACTION</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {expiredStock.map(e => (
                                        <TableRow key={e.id} className="h-10 hover:bg-destructive/10 border-destructive/10">
                                            <TableCell className="font-black text-xs text-destructive uppercase">{e.medicineName}</TableCell>
                                            <TableCell className="text-center text-[10px] font-bold text-destructive">{format(parseISO(e.expDate), 'dd MMM yyyy')}</TableCell>
                                            <TableCell className="text-center text-[10px] font-mono font-bold text-destructive">{e.batchNo}</TableCell>
                                            <TableCell className="text-center"><Badge variant="destructive" className="font-black h-5">{e.closingBalance} UNITS</Badge></TableCell>
                                            <TableCell className="text-right">
                                                <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => setViewingEntry(e)}><Eye className="h-3.5 w-3.5"/></Button>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </div>
                    </CardContent>
                </Card>
            )}

            <div className="space-y-6">
                {Object.keys(groupedEntries).length === 0 ? (
                    <div className="text-center py-32 opacity-20 flex flex-col items-center">
                        <Package className="h-24 w-24 mb-4" />
                        <p className="text-2xl font-black uppercase tracking-tighter">Inventory Index Empty</p>
                    </div>
                ) : (
                    Object.entries(groupedEntries).sort(([yA], [yB]) => Number(yB) - Number(yA)).map(([year, months]) => (
                        <div key={year} className="space-y-4">
                            <h3 className="text-2xl font-black text-slate-800 tracking-tighter border-l-4 border-primary pl-4 uppercase">{year} MONTHLY INDEX</h3>
                            <Accordion type="multiple" className="grid grid-cols-1 gap-4">
                                {Object.entries(months).sort(([mA], [mB]) => Number(mB) - Number(mA)).map(([month, monthEntries]) => (
                                    <Card key={month} className="border-none shadow-xl rounded-2xl overflow-hidden bg-white">
                                        <AccordionItem value={month} className="border-0">
                                            <AccordionTrigger className="hover:no-underline p-0 group">
                                                <div className="flex items-center justify-between w-full p-5 bg-slate-800 text-white group-data-[state=open]:bg-primary transition-colors">
                                                    <div className="text-left">
                                                        <CardTitle className="text-xl font-black uppercase tracking-tighter">{monthsList[Number(month)]}</CardTitle>
                                                        <CardDescription className="text-white/50 text-[9px] font-bold uppercase tracking-widest">{monthEntries.length} Transactions Recorded</CardDescription>
                                                    </div>
                                                    <div className="flex items-center gap-4">
                                                        <Badge variant="outline" className="font-black text-white border-white/20 uppercase text-[9px]">VIEWING INDEX</Badge>
                                                        <ChevronDown className="h-5 w-5 opacity-50 group-data-[state=open]:rotate-180 transition-transform" />
                                                    </div>
                                                </div>
                                            </AccordionTrigger>
                                            <AccordionContent className="p-0">
                                                <div className="overflow-x-auto border-t border-slate-100">
                                                    <Table>
                                                        <TableHeader className="bg-slate-50">
                                                            <TableRow className="h-9">
                                                                <TableHead className="font-black text-[10px] uppercase text-slate-500">Medicine Name</TableHead>
                                                                <TableHead className="text-center font-black text-[10px] uppercase text-slate-500">Exp. Date</TableHead>
                                                                <TableHead className="text-center font-black text-[10px] uppercase text-slate-500">Batch No.</TableHead>
                                                                <TableHead className="text-center font-black text-[10px] uppercase text-slate-500">Qty (In/Out)</TableHead>
                                                                <TableHead className="text-center font-black text-[10px] uppercase text-slate-500">Status</TableHead>
                                                                <TableHead className="text-right font-black text-[10px] uppercase text-slate-500">Actions</TableHead>
                                                            </TableRow>
                                                        </TableHeader>
                                                        <TableBody>
                                                            {monthEntries.sort((a,b) => parseISO(b.date).getTime() - parseISO(a.date).getTime()).map(entry => {
                                                                const isExpired = entry.expDate && isPast(parseISO(entry.expDate));
                                                                return (
                                                                    <TableRow key={entry.id} className={cn("h-12 hover:bg-slate-50 group", isExpired && "bg-red-50/30")}>
                                                                        <TableCell className="py-2">
                                                                            <p className="font-black text-[11px] text-slate-800 uppercase leading-none">{entry.medicineName}</p>
                                                                            <p className="text-[9px] font-bold text-muted-foreground mt-1">{format(parseISO(entry.date), 'dd MMM yyyy')}</p>
                                                                        </TableCell>
                                                                        <TableCell className="text-center py-2">
                                                                            <p className={cn("text-[10px] font-black uppercase tracking-tighter", isExpired ? "text-destructive" : "text-slate-600")}>
                                                                                {entry.expDate ? format(parseISO(entry.expDate), 'dd MMM yyyy') : 'N/A'}
                                                                            </p>
                                                                        </TableCell>
                                                                        <TableCell className="text-center py-2 font-mono text-[10px] font-bold text-slate-500">{entry.batchNo}</TableCell>
                                                                        <TableCell className="text-center py-2">
                                                                            <div className="flex flex-col gap-0.5">
                                                                                <span className="text-[9px] font-black text-green-600">+{entry.quantityReceived}</span>
                                                                                <span className="text-[9px] font-black text-red-500">-{entry.quantityIssued}</span>
                                                                            </div>
                                                                        </TableCell>
                                                                        <TableCell className="text-center py-2">
                                                                            <Badge variant={entry.closingBalance > 0 ? "secondary" : "outline"} className="text-[9px] font-black h-5">
                                                                                {entry.closingBalance} LEFT
                                                                            </Badge>
                                                                        </TableCell>
                                                                        <TableCell className="text-right py-2">
                                                                            <div className="flex justify-end gap-0.5 opacity-40 group-hover:opacity-100 transition-opacity">
                                                                                <Button variant="ghost" size="icon" className="h-7 w-7 text-primary hover:bg-primary/10" onClick={() => setViewingEntry(entry)}><Eye className="h-3.5 w-3.5"/></Button>
                                                                                <Button variant="ghost" size="icon" className="h-7 w-7 text-green-600 hover:bg-green-50" onClick={() => generateSingleEntryPdf(entry)}><FileDown className="h-3.5 w-3.5"/></Button>
                                                                                <Button variant="ghost" size="icon" className="h-7 w-7 text-blue-600 hover:bg-blue-50" onClick={() => { setEditingEntry(entry); setShowForm(true); }}><Edit className="h-3.5 w-3.5"/></Button>
                                                                                <AlertDialog>
                                                                                    <AlertDialogTrigger asChild>
                                                                                        <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive hover:bg-destructive/10"><Trash2 className="h-3.5 w-3.5"/></Button>
                                                                                    </AlertDialogTrigger>
                                                                                    <AlertDialogContent className="rounded-2xl border-none shadow-2xl">
                                                                                        <AlertDialogHeader>
                                                                                            <AlertDialogTitle className="font-black uppercase tracking-tighter text-destructive text-xl">Delete Record?</AlertDialogTitle>
                                                                                            <AlertDialogDescription className="font-bold text-slate-600 pt-2">Permanently remove the transaction for <span className="text-slate-900">{entry.medicineName}</span> from the official register?</AlertDialogDescription>
                                                                                        </AlertDialogHeader>
                                                                                        <AlertDialogFooter>
                                                                                            <AlertDialogCancel className="font-bold rounded-xl">Cancel</AlertDialogCancel>
                                                                                            <AlertDialogAction onClick={() => handleDelete(entry.id)} className="bg-destructive font-black rounded-xl uppercase tracking-widest text-[10px]">DELETE PERMANENTLY</AlertDialogAction>
                                                                                        </AlertDialogFooter>
                                                                                    </AlertDialogContent>
                                                                                </AlertDialog>
                                                                            </div>
                                                                        </TableCell>
                                                                    </TableRow>
                                                                );
                                                            })}
                                                        </TableBody>
                                                    </Table>
                                                </div>
                                                <div className="p-4 bg-slate-50 flex justify-between items-center border-t border-slate-100">
                                                    <p className="text-[9px] font-black uppercase text-slate-400">Total Month Turnover: <span className="text-slate-800">{monthEntries.reduce((a,e)=>a+e.quantityReceived,0)} Received / {monthEntries.reduce((a,e)=>a+e.quantityIssued,0)} Issued</span></p>
                                                    <div className="flex gap-2">
                                                        <Button variant="outline" size="sm" className="h-7 text-[9px] font-black uppercase bg-white border-slate-200" onClick={() => generateReport(Number(year), Number(month), 'pdf')}>MONTHLY PDF</Button>
                                                        <Button variant="outline" size="sm" className="h-7 text-[9px] font-black uppercase bg-white border-slate-200" onClick={() => generateReport(Number(year), Number(month), 'excel')}>MONTHLY EXCEL</Button>
                                                    </div>
                                                </div>
                                            </AccordionContent>
                                        </AccordionItem>
                                    </Card>
                                ))}
                            </Accordion>
                        </div>
                    ))
                )}
            </div>

            <Dialog open={showForm} onOpenChange={(v) => { if (!v) { setShowForm(false); setEditingEntry(null); } }}>
                <DialogContent className="max-w-4xl w-[95vw] rounded-3xl border-none shadow-2xl overflow-hidden p-0">
                    <DialogHeader className="bg-slate-800 text-white p-8">
                        <DialogTitleModal className="text-2xl font-black uppercase tracking-tighter">
                            {editingEntry ? 'Update Transaction' : 'Stock Entry System'}
                        </DialogTitleModal>
                        <DialogDescription className="text-slate-400 font-bold uppercase text-[10px] tracking-widest">Official Inventory Commit Protocol</DialogDescription>
                    </DialogHeader>
                    <div className="p-8 pt-4">
                        <StockForm onSave={handleSave} onCancel={() => { setShowForm(false); setEditingEntry(null); }} entryToEdit={editingEntry} />
                    </div>
                </DialogContent>
            </Dialog>

            <Dialog open={!!viewingEntry} onOpenChange={() => setViewingEntry(null)}>
                <DialogContent className="max-w-2xl w-[95vw] rounded-2xl border-none shadow-2xl overflow-hidden p-0 bg-white">
                    <DialogHeader className="bg-slate-800 text-white p-6">
                        <div className="flex justify-between items-center">
                            <DialogTitleModal className="text-xl font-black uppercase tracking-tighter">Transaction Audit</DialogTitleModal>
                            <Badge className="bg-primary/20 text-primary border-none font-black">{viewingEntry?.id}</Badge>
                        </div>
                    </DialogHeader>
                    {viewingEntry && (
                        <div className="p-6 space-y-6">
                            <div className="flex flex-col sm:flex-row justify-between items-start gap-4">
                                <div className="space-y-1">
                                    <h3 className="text-2xl font-black text-slate-800 uppercase tracking-tighter leading-none">{viewingEntry.medicineName}</h3>
                                    <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest">BATCH: {viewingEntry.batchNo}</p>
                                </div>
                                <div className="text-right flex flex-col items-end gap-1">
                                    <Badge variant="outline" className="font-black text-[10px] border-primary/20 text-primary uppercase h-6 px-3">{format(parseISO(viewingEntry.date), 'dd MMM yyyy')}</Badge>
                                    {viewingEntry.expDate && isPast(parseISO(viewingEntry.expDate)) && viewingEntry.closingBalance > 0 && (
                                        <Badge variant="destructive" className="font-black text-[9px] uppercase h-5 animate-pulse">STOCK EXPIRED</Badge>
                                    )}
                                </div>
                            </div>
                            
                            <Separator />

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 space-y-1">
                                    <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Source / Received From</p>
                                    <p className="text-xs font-black text-slate-700 uppercase">{viewingEntry.receivedFrom}</p>
                                    <p className="text-[10px] font-bold text-slate-500">Ref: {viewingEntry.billNo}</p>
                                </div>
                                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 space-y-1">
                                    <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Manufacturer Details</p>
                                    <p className="text-xs font-black text-slate-700 uppercase">{viewingEntry.mfgCompName}</p>
                                    <p className="text-[10px] font-bold text-slate-500">Mfd: {viewingEntry.mfdDate ? format(parseISO(viewingEntry.mfdDate), 'MMM yyyy') : 'N/A'}</p>
                                </div>
                            </div>

                            <div className="grid grid-cols-4 gap-2 text-center">
                                <div className="p-2 space-y-1"><p className="text-[8px] font-black text-slate-400 uppercase">Opening</p><p className="text-sm font-black text-slate-600">{viewingEntry.openingBalance}</p></div>
                                <div className="p-2 space-y-1 bg-green-50 rounded-xl"><p className="text-[8px] font-black text-green-600 uppercase">Received</p><p className="text-sm font-black text-green-700">+{viewingEntry.quantityReceived}</p></div>
                                <div className="p-2 space-y-1 bg-red-50 rounded-xl"><p className="text-[8px] font-black text-red-500 uppercase">Issued</p><p className="text-sm font-black text-red-700">-{viewingEntry.quantityIssued}</p></div>
                                <div className="p-2 space-y-1 bg-primary/5 rounded-xl"><p className="text-[8px] font-black text-primary uppercase">Balance</p><p className="text-sm font-black text-primary">{viewingEntry.closingBalance}</p></div>
                            </div>

                            <div className="space-y-4 pt-2">
                                <div className="flex justify-between items-center text-xs font-bold border-b pb-2">
                                    <span className="text-slate-500 uppercase tracking-tight">Issued Distribution To:</span>
                                    <span className="font-black text-slate-800 uppercase">{viewingEntry.issuedTo}</span>
                                </div>
                                {viewingEntry.remarks && (
                                    <div className="p-3 bg-muted/30 rounded-xl border border-slate-100 text-[11px] font-medium text-slate-600 italic">
                                        "{viewingEntry.remarks}"
                                    </div>
                                )}
                            </div>

                            {viewingEntry.receiverSignature && (
                                <div className="space-y-3 flex flex-col items-center border-t pt-6">
                                    <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                                        <TrendingDown className="h-3 w-3" /> VERIFIED DIGITAL SIGNATURE
                                    </p>
                                    <div className="relative h-28 w-48 border-2 border-slate-100 rounded-2xl overflow-hidden bg-white shadow-inner p-2 group cursor-zoom-in">
                                        <Image src={viewingEntry.receiverSignature} alt="Receiver Sign" fill className="object-contain transition-transform group-hover:scale-110 duration-500" />
                                    </div>
                                    <p className="text-[10px] font-black uppercase text-primary tracking-tighter">{viewingEntry.issuedTo}</p>
                                </div>
                            )}
                        </div>
                    )}
                    <DialogFooter className="bg-slate-50 p-4 flex flex-row gap-2">
                        <Button variant="outline" onClick={() => viewingEntry && generateSingleEntryPdf(viewingEntry)} className="font-black text-[10px] uppercase h-11 flex-1 border-2">DOWNLOAD PDF</Button>
                        <Button onClick={() => setViewingEntry(null)} className="font-black uppercase tracking-widest h-11 flex-1">CLOSE AUDIT</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
