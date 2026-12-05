
"use client";

import React, { useState, useMemo, useRef, useEffect } from 'react';
import { useToast } from '@/hooks/use-toast';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { 
    ArrowLeft, PlusCircle, Trash2, Edit, Save, X, 
    Download, Eye, Pill, Camera, FolderOpen, SwitchCamera, 
    Upload, Search, Calendar, FileDown, MoreHorizontal, 
    ShieldCheck, ClipboardList, Activity, ImageIcon, MapPin 
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { format, getYear, getMonth, parseISO } from 'date-fns';
import type { MdaRecord, MediaItem } from '@/lib/types';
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
import { Dialog, DialogContent, DialogHeader, DialogTitle as DialogTitleModal, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import Image from 'next/image';
import imageCompression from 'browser-image-compression';
import { Progress } from '@/components/ui/progress';
import Webcam from 'react-webcam';
import { useAppContext } from '@/context/app-context';
import { addFontAndSet } from '@/lib/fonts/PTSans-Regular-normal';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import { cn } from '@/lib/utils';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ScrollArea } from '@/components/ui/scroll-area';
import { ImageCropDialog } from '@/components/image-crop-dialog';

const monthsList = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
];

const currentYearValue = getYear(new Date());
const yearsList = Array.from({ length: 15 }, (_, i) => currentYearValue - i);

const CameraCapture = ({ onCapture, onCancel }: { onCapture: (dataUrl: string) => void, onCancel: () => void }) => {
    const webcamRef = useRef<Webcam>(null);
    const { toast } = useToast();
    const [facingMode, setFacingMode] = useState<'user' | 'environment'>('environment');

    const capture = () => {
        const imageSrc = webcamRef.current?.getScreenshot();
        if (imageSrc) onCapture(imageSrc);
        else toast({ variant: 'destructive', title: 'Camera Error' });
    };

    return (
        <DialogContent className="sm:max-w-md p-0 overflow-hidden border-none shadow-2xl rounded-3xl">
            <div className="relative">
                <Webcam audio={false} ref={webcamRef} screenshotFormat="image/jpeg" videoConstraints={{ facingMode }} className="w-full h-auto" />
            </div>
            <div className="p-6 bg-slate-900 flex justify-between gap-4">
                <Button variant="outline" className="text-white border-white/20 font-bold" onClick={onCancel}>Cancel</Button>
                <div className="flex gap-2">
                    <Button variant="ghost" className="text-white" onClick={() => setFacingMode(p => p === 'user' ? 'environment' : 'user')}><SwitchCamera/></Button>
                    <Button className="font-black uppercase tracking-widest bg-primary px-8" onClick={capture}>CAPTURE</Button>
                </div>
            </div>
        </DialogContent>
    );
};

const MdaForm = ({ onSave, onCancel, recordToEdit, faliyas }: { onSave: (data: any) => void, onCancel: () => void, recordToEdit?: MdaRecord | null, faliyas: any[] }) => {
    const [formData, setFormData] = useState<any>(recordToEdit ? {
        ...recordToEdit,
        date: format(parseISO(recordToEdit.date), 'yyyy-MM-dd')
    } : {
        date: format(new Date(), 'yyyy-MM-dd'),
        faliyaName: '',
        decCount: 0,
        albendazoleCount: 0,
        totalBeneficiaries: 0,
        photos: [],
        remarks: ''
    });

    const [uploadProgress, setUploadProgress] = useState<Record<string, number>>({});
    const [isCameraOpen, setIsCameraOpen] = useState(false);
    const [cropImage, setCropImage] = useState<string | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const { toast } = useToast();

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value, type } = e.target;
        setFormData((p:any) => ({ ...p, [name]: type === 'number' ? Number(value) : value }));
    };

    const processPhoto = async (file: File) => {
        const tempId = `temp-${Date.now()}`;
        setUploadProgress(p => ({ ...p, [tempId]: 0 }));
        try {
            const compressed = await imageCompression(file, {
                maxSizeMB: 0.15, maxWidthOrHeight: 1024, useWebWorker: true,
                onProgress: val => setUploadProgress(p => ({ ...p, [tempId]: val }))
            });
            const url = await imageCompression.getDataUrlFromFile(compressed);
            const photo: MediaItem = { id: `mda-${Date.now()}`, type: 'image', dataUrl: url, updatedAt: new Date().toISOString() };
            setFormData((p:any) => ({ ...p, photos: [...(p.photos || []), photo] }));
        } catch (e) { toast({ variant: 'destructive', title: 'Upload Failed' }); }
        finally { setUploadProgress(p => { const next = { ...p }; delete next[tempId]; return next; }); }
    };

    const handleSave = () => {
        if (!formData.date || !formData.faliyaName) {
            toast({ variant: 'destructive', title: 'Missing Fields', description: 'Date and Faliya Name are required.' });
            return;
        }
        onSave(formData);
    }

    return (
        <div className="space-y-6 max-h-[75vh] overflow-y-auto p-1 pr-4 scrollbar-hide text-left">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-left">
                <div className="space-y-1.5 text-left">
                    <Label className="text-[10px] font-black uppercase text-slate-500 ml-1 leading-none text-left">Administration Date *</Label>
                    <Input type="date" name="date" value={formData.date} onChange={handleInputChange} className="h-11 font-bold border-slate-200" />
                </div>
                <div className="space-y-1.5 text-left">
                    <Label className="text-[10px] font-black uppercase text-slate-500 ml-1 leading-none text-left">Regional Faliya *</Label>
                    <Select value={formData.faliyaName} onValueChange={v => setFormData((p:any)=>({...p, faliyaName: v}))}>
                        <SelectTrigger className="h-11 font-bold border-slate-200 text-left"><SelectValue placeholder="Select Area"/></SelectTrigger>
                        <SelectContent className="rounded-xl text-left">
                            {faliyas.map((f:any) => <SelectItem key={f.id} value={f.name} className="font-bold text-left">{f.name}</SelectItem>)}
                        </SelectContent>
                    </Select>
                </div>
            </div>

            <Separator />

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 p-6 bg-slate-800 text-white rounded-[2rem] shadow-xl text-left">
                <div className="space-y-1.5 text-left">
                    <Label className="text-[9px] font-black text-slate-400">DEC ADMINISTERED</Label>
                    <Input type="number" name="decCount" value={formData.decCount} onChange={handleInputChange} className="h-12 bg-slate-700 border-none font-black text-2xl" />
                </div>
                <div className="space-y-1.5 text-left">
                    <Label className="text-[9px] font-black text-slate-400">ALBENDAZOLE ADMIN.</Label>
                    <Input type="number" name="albendazoleCount" value={formData.albendazoleCount} onChange={handleInputChange} className="h-12 bg-slate-700 border-none font-black text-2xl text-primary" />
                </div>
                <div className="space-y-1.5 text-left">
                    <Label className="text-[9px] font-black text-slate-400">BENEFICIARIES</Label>
                    <Input type="number" name="totalBeneficiaries" value={formData.totalBeneficiaries} onChange={handleInputChange} className="h-12 bg-slate-900 border-none font-black text-2xl text-green-400" />
                </div>
            </div>

            <div className="space-y-4 text-left">
                <Label className="text-[10px] font-black uppercase text-slate-500 tracking-widest text-left">Photographic Evidence Log</Label>
                <div className="flex gap-3 text-left">
                    <Button type="button" variant="outline" className="flex-1 h-11 font-black uppercase text-[10px] border-2" onClick={() => fileInputRef.current?.click()}><Upload className="mr-2 h-4 w-4 text-primary"/>Upload Photos</Button>
                    <Button type="button" variant="outline" className="flex-1 h-11 font-black uppercase text-[10px] border-2" onClick={() => setIsCameraOpen(true)}><Camera className="mr-2 h-4 w-4 text-primary"/>Live Capture</Button>
                </div>
                <input type="file" ref={fileInputRef} multiple className="hidden" accept="image/*" onChange={e => e.target.files && Array.from(e.target.files).forEach(processPhoto)} />
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-2 text-left">
                    {formData.photos.map((p: any) => (
                        <div key={p.id} className="relative aspect-video rounded-2xl overflow-hidden border-2 border-slate-100 shadow-sm bg-white group p-1 text-left">
                            <Image src={p.dataUrl} alt="log" fill className="object-cover rounded-xl" />
                            <Button size="icon" variant="destructive" className="absolute top-1 right-1 h-6 w-6 rounded-full opacity-0 group-hover:opacity-100 shadow-2xl" onClick={() => setFormData((prev:any)=>({...prev, photos: prev.photos.filter((it:any)=>it.id!==p.id)}))}><Trash2 className="h-3 w-3"/></Button>
                        </div>
                    ))}
                    {Object.entries(uploadProgress).map(([id, p]) => (
                        <div key={id} className="aspect-video flex flex-col items-center justify-center bg-slate-50 rounded-2xl border-2 border-dashed border-slate-200 text-left">
                            <Progress value={p} className="h-1 w-12" />
                            <span className="text-[8px] font-black uppercase text-slate-400 mt-2">SYNCING</span>
                        </div>
                    ))}
                </div>
            </div>

            <div className="space-y-1.5 text-left">
                <Label className="text-[10px] font-black uppercase text-slate-500 ml-1">Administration Remarks</Label>
                <Textarea name="remarks" value={formData.remarks} onChange={handleInputChange} placeholder="Add any clinical observations or session notes..." className="min-h-[100px]" />
            </div>

            <DialogFooter className="bg-slate-50 p-6 -mx-6 -mb-6 border-t rounded-b-3xl text-left">
                <Button variant="ghost" onClick={onCancel} className="font-black uppercase text-xs text-slate-500">Discard</Button>
                <Button onClick={handleSave} className="font-black uppercase tracking-widest shadow-xl shadow-primary/30 h-12 px-12 rounded-2xl leading-none">COMMIT TO REGISTER</Button>
            </DialogFooter>

            {isCameraOpen && <CameraCapture onCapture={uri => { setCropImage(uri); setIsCameraOpen(false); }} onCancel={() => setIsCameraOpen(false)} />}
            {cropImage && <ImageCropDialog imgSrc={cropImage} onCancel={() => setCropImage(null)} onSave={uri => { fetch(uri).then(r=>r.blob()).then(b=>processPhoto(new File([b], 'cam.jpg'))).finally(()=>setCropImage(null)) }} aspect={16/9} />}
        </div>
    );
};

export default function MdaAdministrationPage() {
    const router = useRouter();
    const { settings, updateMdaRecords } = useAppContext();
    const { toast } = useToast();
    
    const [selectedYear, setSelectedYear] = useState(currentYearValue);
    const [selectedMonth, setSelectedMonth] = useState(getMonth(new Date()));
    const [searchTerm, setSearchTerm] = useState('');
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [editingRecord, setEditingRecord] = useState<MdaRecord | null>(null);
    const [viewingRecord, setViewingRecord] = useState<MdaRecord | null>(null);

    const mdaRecords = useMemo(() => settings.mdaRecords || [], [settings.mdaRecords]);

    const activeMonthData = useMemo(() => {
        return mdaRecords.filter(r => 
            r.year === selectedYear && r.month === selectedMonth &&
            (searchTerm === '' || r.faliyaName.toLowerCase().includes(searchTerm.toLowerCase()))
        ).sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    }, [mdaRecords, selectedYear, selectedMonth, searchTerm]);

    const handleSave = (data: any) => {
        const year = getYear(parseISO(data.date));
        const month = getMonth(parseISO(data.date));
        
        if (editingRecord) {
            updateMdaRecords(prev => (prev || []).map(r => r.id === editingRecord.id ? { ...editingRecord, ...data, year, month } : r));
            toast({ title: 'Record Updated' });
        } else {
            const newRecord: MdaRecord = {
                ...data,
                id: `mda-${Date.now()}`,
                year,
                month,
                createdAt: new Date().toISOString(),
                aamCentreId: settings.aamCentreId!
            };
            updateMdaRecords(prev => [newRecord, ...(prev || [])]);
            toast({ title: 'Record Commited' });
        }
        setIsFormOpen(false);
        setEditingRecord(null);
    };

    const handleDelete = (id: string) => {
        updateMdaRecords(prev => prev.filter(r => r.id !== id));
        toast({ title: 'Record Purged', variant: 'destructive' });
    };

    const generatePdf = (record: MdaRecord) => {
        const doc = new jsPDF();
        addFontAndSet(doc);
        const pageWidth = doc.internal.pageSize.getWidth();
        const pageHeight = doc.internal.pageSize.getHeight();

        doc.setDrawColor(30, 41, 59);
        doc.setLineWidth(0.5);
        doc.rect(5, 5, pageWidth - 10, pageHeight - 10);
        doc.setLineWidth(0.1);
        doc.rect(6, 6, pageWidth - 12, pageHeight - 12);

        doc.setFontSize(18).setFont('helvetica', 'bold').setTextColor(30, 41, 59);
        doc.text("MDA ADMINISTRATION VOUCHER", pageWidth / 2, 15, { align: 'center' });
        doc.setFontSize(10).setFont('helvetica', 'normal').setTextColor(100);
        doc.text(`Official Protocol Record | Centre: ${settings.aamCentreName}`, pageWidth / 2, 22, { align: 'center' });
        
        doc.setFontSize(14).setFont('helvetica', 'bold').setTextColor(0);
        doc.text(`REGION: ${record.faliyaName.toUpperCase()}`, 15, 45);
        doc.line(15, 48, pageWidth - 15, 48);

        (doc as any).autoTable({
            startY: 55,
            margin: { left: 15, right: 15 },
            body: [
                ['Deployment Date', format(parseISO(record.date), 'dd MMMM yyyy')],
                ['DEC Count', String(record.decCount)],
                ['Albendazole Count', String(record.albendazoleCount)],
                ['Total Beneficiaries', String(record.totalBeneficiaries)],
                ['Session Remarks', record.remarks || 'None recorded.'],
            ],
            theme: 'grid',
            styles: { font: 'helvetica', fontSize: 11, cellPadding: 4 },
            columnStyles: { 0: { fontStyle: 'bold', cellWidth: 60, fillColor: [245, 247, 250] } }
        });

        if (record.photos && record.photos.length > 0) {
            let currentY = (doc as any).lastAutoTable.finalY + 15;
            doc.setFontSize(12).setFont('helvetica', 'bold').text("VERIFIED EVIDENCE LOG:", 15, currentY);
            let imgY = currentY + 8;
            for (const photo of record.photos) {
                if (imgY + 100 > pageHeight - 20) { doc.addPage(); imgY = 20; }
                try {
                    doc.addImage(photo.dataUrl, 'JPEG', 15, imgY, 180, 100, undefined, 'FAST');
                    imgY += 105;
                } catch(e) {}
            }
        }

        doc.save(`MDA_RECORD_${record.faliyaName}_${format(parseISO(record.date), 'yyyyMMdd')}.pdf`);
        toast({ title: 'Voucher Exported' });
    };

    return (
        <div className="flex-1 space-y-6 p-4 md:p-8 pt-6 bg-slate-50/30 overflow-x-hidden max-w-full min-h-screen text-left">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-2 text-left text-left">
                <div className="flex items-center gap-4 text-left text-left">
                    <Button variant="default" size="lg" className="h-12 w-12 p-0 shadow-lg text-left" onClick={() => router.push('/nvbdcp-reports')}>
                        <ArrowLeft className="h-6 w-6 text-left" />
                    </Button>
                    <div className="flex flex-col text-left text-left">
                        <h2 className="text-3xl font-black tracking-tighter uppercase text-slate-800 leading-none text-left">MDA Registry</h2>
                        <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.3em] opacity-60 mt-0.5 leading-none text-left">Official Drug Administration Registry</p>
                    </div>
                </div>
                <div className="flex gap-2 w-full md:w-auto text-left text-left">
                    <Badge variant="outline" className="h-11 px-4 border-2 border-primary/20 bg-white flex items-center gap-2 text-left">
                        <ShieldCheck className="h-4 w-4 text-primary text-left" />
                        <span className="font-black text-[10px] uppercase tracking-widest text-slate-600 leading-none text-left">Protocol Active Sync</span>
                    </Badge>
                    <Button onClick={() => { setEditingRecord(null); setIsFormOpen(true); }} className="font-black uppercase tracking-widest shadow-xl shadow-primary/30 h-11 px-8 rounded-2xl leading-none text-left">
                        <PlusCircle className="mr-2 h-4 w-4 text-left"/>INDEX NEW SESSION
                    </Button>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-4 gap-8 mt-6 text-left text-left">
                <Card className="lg:col-span-1 border-none shadow-xl rounded-3xl bg-slate-800 text-white p-8 relative overflow-hidden h-fit text-left text-left">
                    <Pill className="absolute -right-4 -bottom-4 h-24 w-24 opacity-10 text-left text-left" />
                    <p className="text-[9px] font-black uppercase text-slate-400 tracking-widest leading-none text-left text-left">Monthly Period Hub</p>
                    <div className="space-y-4 mt-6 text-left text-left text-left">
                        <div className="space-y-1 text-left text-left text-left">
                            <Label className="text-[9px] font-black uppercase text-slate-500 ml-1 text-left text-left">Target Month</Label>
                            <Select value={String(selectedMonth)} onValueChange={v => setSelectedMonth(Number(v))}>
                                <SelectTrigger className="h-11 bg-slate-700 border-none text-white font-black uppercase text-[10px] rounded-xl text-left text-left"><SelectValue /></SelectTrigger>
                                <SelectContent className="rounded-xl text-left text-left text-left">{monthsList.map((m, i) => <SelectItem key={i} value={String(i)} className="font-bold text-[10px] uppercase text-left text-left">{m}</SelectItem>)}</SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-1 text-left text-left text-left">
                            <Label className="text-[9px] font-black uppercase text-slate-500 ml-1 text-left text-left">Target Year</Label>
                            <Select value={String(selectedYear)} onValueChange={v => setSelectedYear(Number(v))}>
                                <SelectTrigger className="h-11 bg-slate-700 border-none text-white font-black text-lg rounded-xl text-left text-left"><SelectValue /></SelectTrigger>
                                <SelectContent className="rounded-xl text-left text-left text-left">{yearsList.map(y => <SelectItem key={y} value={String(y)} className="font-bold text-left text-left">{y}</SelectItem>)}</SelectContent>
                            </Select>
                        </div>
                    </div>
                </Card>

                <div className="lg:col-span-3 text-left text-left">
                    <Card className="border-none shadow-xl rounded-[2.5rem] overflow-hidden bg-white min-h-[500px] text-left text-left">
                        <CardHeader className="bg-slate-50 border-b border-slate-100 p-8 text-left text-left">
                            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-6 text-left text-left">
                                <div className="flex items-center gap-4 text-left text-left text-left">
                                    <div className="h-12 w-12 rounded-xl bg-primary/10 flex items-center justify-center text-primary shadow-inner text-left text-left">
                                        <ClipboardList className="h-6 w-6 text-left text-left" />
                                    </div>
                                    <div className="text-left text-left text-left">
                                        <CardTitle className="text-xl font-black uppercase tracking-tight leading-none text-slate-800 text-left text-left">Active Registry Log</CardTitle>
                                        <CardDescription className="text-slate-400 font-bold uppercase text-[9px] tracking-widest mt-1 text-left text-left">Official surveillance records index</CardDescription>
                                    </div>
                                </div>
                                <div className="relative w-full sm:w-64 text-left text-left">
                                    <Search className="absolute left-3 top-3 h-3.5 w-3.5 text-slate-400 text-left text-left" />
                                    <Input placeholder="Filter by area..." className="pl-9 h-10 font-bold text-xs rounded-xl text-left text-left" value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />
                                </div>
                            </div>
                        </CardHeader>
                        <CardContent className="p-0 text-left text-left text-left">
                            <div className="overflow-x-auto scrollbar-hide text-left text-left text-left">
                                <Table className="text-left text-left text-left text-left">
                                    <TableHeader className="bg-slate-50 text-left text-left text-left">
                                        <TableRow className="h-12 border-slate-100 text-left text-left text-left">
                                            <TableHead className="w-24 text-center font-black text-[9px] uppercase border-r text-left text-left">DATE</TableHead>
                                            <TableHead className="font-black text-[9px] uppercase border-r min-w-[200px] text-left text-left">FALIYA IDENTITY</TableHead>
                                            <TableHead className="text-center font-black text-[9px] uppercase border-r text-left text-left">DEC LOG</TableHead>
                                            <TableHead className="text-center font-black text-[9px] uppercase border-r text-left text-left text-left">ALBENDAZOLE</TableHead>
                                            <TableHead className="text-right font-black text-[9px] uppercase pr-8 text-left text-left text-left">MANAGE</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody className="bg-white text-left text-left text-left">
                                        {activeMonthData.map((record, idx) => (
                                            <TableRow key={record.id} className="h-16 hover:bg-primary/5 transition-all border-slate-50 group text-left text-left">
                                                <TableCell className="text-center font-mono text-[10px] font-black text-slate-500 border-r leading-none text-left text-left">{format(parseISO(record.date), 'dd-MM-yy')}</TableCell>
                                                <TableCell className="border-r text-left text-left text-left">
                                                    <div className="flex flex-col text-left text-left text-left">
                                                        <span className="font-black text-xs uppercase text-slate-800 leading-none text-left text-left">{record.faliyaName}</span>
                                                        <span className="text-[8px] font-bold text-slate-400 mt-1 uppercase tracking-widest text-left text-left">{record.totalBeneficiaries} BENEFICIARIES INDEXED</span>
                                                    </div>
                                                </TableCell>
                                                <TableCell className="text-center border-r text-left text-left text-left">
                                                    <Badge variant="outline" className="font-black text-[10px] border-primary/20 text-primary h-5 px-3 leading-none text-left text-left">{record.decCount}</Badge>
                                                </TableCell>
                                                <TableCell className="text-center border-r text-left text-left text-left text-left">
                                                    <Badge variant="outline" className="font-black text-[10px] border-green-200 text-green-600 h-5 px-3 leading-none text-left text-left text-left">{record.albendazoleCount}</Badge>
                                                </TableCell>
                                                <TableCell className="text-right pr-6 text-left text-left text-left text-left">
                                                    <div className="flex justify-end gap-1 text-left text-left text-left text-left">
                                                        <Button variant="ghost" size="icon" className="h-9 w-9 text-primary hover:bg-primary/10 rounded-full text-left text-left text-left" onClick={() => setViewingRecord(record)}><Eye className="h-4 w-4 text-left text-left text-left"/></Button>
                                                        <Button variant="ghost" size="icon" className="h-9 w-9 text-blue-600 hover:bg-blue-50 rounded-full text-left text-left text-left" onClick={() => { setEditingRecord(record); setIsFormOpen(true); }}><Edit className="h-4 w-4 text-left text-left text-left"/></Button>
                                                        <AlertDialog>
                                                            <AlertDialogTrigger asChild>
                                                                <Button variant="ghost" size="icon" className="h-9 w-9 text-destructive hover:bg-destructive/10 rounded-full text-left text-left text-left"><Trash2 className="h-4 w-4 text-left text-left text-left"/></Button>
                                                            </AlertDialogTrigger>
                                                            <AlertDialogContent className="rounded-3xl border-none shadow-2xl text-left text-left text-left">
                                                                <AlertDialogHeader className="text-left text-left text-left text-left">
                                                                    <AlertDialogTitle className="font-black uppercase tracking-tighter text-destructive text-xl text-left leading-none text-left text-left text-left">Purge Registry Entry?</AlertDialogTitle>
                                                                    <AlertDialogDescription className="font-bold text-slate-600 pt-2 leading-relaxed text-left text-left text-left text-left">Permanently erase MDA data for <span className="text-slate-900 font-black">"{record.faliyaName}"</span>? This action is irreversible.</AlertDialogDescription>
                                                                </AlertDialogHeader>
                                                                <AlertDialogFooter className="gap-2 text-left text-left text-left text-left">
                                                                    <AlertDialogCancel className="font-bold rounded-xl text-left text-left text-left">Cancel</AlertDialogCancel>
                                                                    <AlertDialogAction onClick={() => handleDelete(record.id)} className="bg-destructive font-black rounded-xl uppercase text-[10px] leading-none text-left text-left text-left">PURGE</AlertDialogAction>
                                                                </AlertDialogFooter>
                                                            </AlertDialogContent>
                                                        </AlertDialog>
                                                    </div>
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                        {activeMonthData.length === 0 && (
                                            <TableRow><TableCell colSpan={5} className="text-center py-24 italic opacity-20 uppercase font-black tracking-[0.2em] text-xs text-left text-left">Registry Interface Standby: No Data Points</TableCell></TableRow>
                                        )}
                                    </TableBody>
                                </Table>
                            </div>
                        </CardContent>
                        <CardFooter className="bg-slate-50 border-t py-3 flex justify-center text-left text-left text-left text-left">
                            <p className="text-[10px] font-black uppercase text-slate-400 tracking-[0.5em] leading-none text-left text-left text-left text-left">Official MDA Registry Network Protocol v5.0 Active</p>
                        </CardFooter>
                    </Card>
                </div>
            </div>

            <Dialog open={isFormOpen} onOpenChange={(v) => { if(!v) { setIsFormOpen(false); setEditingRecord(null); } }}>
                <DialogContent className="max-w-4xl rounded-[2.5rem] border-none shadow-2xl overflow-hidden p-0 bg-white text-left text-left text-left text-left">
                    <DialogHeader className="bg-slate-800 text-white p-8 text-left text-left text-left text-left text-left">
                        <DialogTitleModal className="text-3xl font-black uppercase tracking-tighter leading-none text-left text-left text-left text-left text-left">{editingRecord ? 'Update Record Details' : 'New Entry Commitment'}</DialogTitleModal>
                        <DialogDescription className="text-slate-400 font-bold uppercase text-[10px] tracking-widest mt-1 text-left text-left text-left text-left text-left">Official Mass Drug Administration Interface</DialogDescription>
                    </DialogHeader>
                    <div className="p-8 pt-4 text-left text-left text-left text-left text-left">
                        <MdaForm onSave={handleSave} onCancel={() => setIsFormOpen(false)} recordToEdit={editingRecord} faliyas={settings.faliyas || []} />
                    </div>
                </DialogContent>
            </Dialog>

            <Dialog open={!!viewingRecord} onOpenChange={() => setViewingRecord(null)}>
                <DialogContent className="max-w-2xl rounded-[2.5rem] border-none shadow-2xl p-0 overflow-hidden bg-white text-left text-left text-left text-left">
                    <DialogHeader className="bg-slate-800 text-white p-8 space-y-1 text-left text-left text-left text-left">
                        <div className="flex justify-between items-start text-left text-left text-left text-left">
                            <div className="flex flex-col text-left text-left text-left text-left text-left">
                                <p className="text-primary font-black uppercase text-[9px] tracking-[0.3em] leading-none text-left text-left text-left text-left text-left">RECORD DETAILS</p>
                                <DialogTitleModal className="text-3xl font-black uppercase tracking-tighter leading-none mt-2 text-left text-left text-left text-left">{viewingRecord?.faliyaName}</DialogTitleModal>
                                <p className="text-primary font-bold uppercase text-[10px] tracking-widest mt-1 text-left text-left text-left text-left">{viewingRecord ? format(parseISO(viewingRecord.date), 'dd MMMM yyyy') : ''}</p>
                            </div>
                            <Badge className="bg-white/20 text-white border-none font-black text-[10px] py-1 px-3 leading-none text-left text-left text-left text-left text-left">RECORD DETAILS</Badge>
                        </div>
                    </DialogHeader>
                    <ScrollArea className="max-h-[75vh] overflow-y-auto pr-2 scrollbar-hide text-left text-left text-left text-left text-left">
                        {viewingRecord && (
                            <div className="p-8 space-y-8 text-left text-left text-left text-left text-left">
                                <div className="grid grid-cols-2 sm:grid-cols-3 gap-6 text-left text-left text-left text-left text-left">
                                    <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 shadow-inner text-center space-y-1 text-left text-left text-left text-left text-left">
                                        <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest leading-none text-center text-left text-left text-left text-left">DEC LOG</p>
                                        <p className="text-2xl font-black text-slate-800 leading-none py-1.5 text-center text-left text-left text-left text-left">{viewingRecord.decCount}</p>
                                    </div>
                                    <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 shadow-inner text-center space-y-1 text-left text-left text-left text-left text-left text-left">
                                        <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest leading-none text-center text-left text-left text-left text-left">ALBENDAZOLE</p>
                                        <p className="text-2xl font-black text-slate-800 leading-none py-1.5 text-center text-left text-left text-left text-left text-left">{viewingRecord.albendazoleCount}</p>
                                    </div>
                                    <div className="p-4 bg-primary/5 rounded-2xl border-2 border-primary/10 text-center space-y-1 text-left text-left text-left text-left text-left text-left text-left">
                                        <p className="text-[8px] font-black text-primary uppercase tracking-widest leading-none text-center text-left text-left text-left text-left text-left">BENEFICIARIES</p>
                                        <p className="text-2xl font-black text-primary leading-none py-1.5 text-center text-left text-left text-left text-left text-left">{viewingRecord.totalBeneficiaries}</p>
                                    </div>
                                </div>

                                <div className="space-y-4 text-left text-left text-left text-left text-left">
                                    <h4 className="font-black text-xs uppercase tracking-widest text-slate-800 flex items-center gap-2 leading-none text-left text-left text-left text-left text-left">
                                        <ImageIcon className="h-4 w-4 text-primary text-left text-left text-left text-left text-left" /> Visual Documentation Log
                                    </h4>
                                    {viewingRecord.photos && viewingRecord.photos.length > 0 ? (
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-left text-left text-left text-left text-left text-left">
                                            {viewingRecord.photos.map(photo => (
                                                <div key={photo.id} className="relative aspect-video rounded-3xl overflow-hidden border-4 border-slate-100 shadow-xl group text-left text-left text-left text-left text-left text-left text-left">
                                                    <Image src={photo.dataUrl} alt="MDA Photo" fill className="object-cover transition-transform group-hover:scale-110 duration-500 text-left" />
                                                </div>
                                            ))}
                                        </div>
                                    ) : (
                                        <div className="p-16 text-center border-2 border-dashed rounded-[2.5rem] opacity-20 font-black uppercase text-xs tracking-widest leading-none text-left text-left text-left text-left text-left">No Visual Documentation Indexed</div>
                                    )}
                                </div>

                                {viewingRecord.remarks && (
                                    <div className="p-6 bg-slate-50 rounded-3xl border border-slate-100 italic text-sm font-medium text-slate-700 leading-relaxed shadow-inner text-left text-left text-left text-left text-left">
                                        "{viewingRecord.remarks}"
                                    </div>
                                )}
                            </div>
                        )}
                    </ScrollArea>
                    <DialogFooter className="p-4 bg-slate-50 border-t flex flex-row gap-3 rounded-b-[2.5rem] text-left text-left text-left text-left text-left text-left text-left text-left text-left">
                        <Button variant="outline" onClick={() => viewingRecord && generatePdf(viewingRecord)} className="flex-1 font-black text-[9px] uppercase h-12 rounded-2xl border-2 shadow-sm leading-none text-left text-left text-left text-left text-left text-left text-left text-left text-left"><FileDown className="mr-2 h-4 w-4 text-primary text-left text-left text-left text-left text-left text-left text-left text-left text-left"/>EXPORT VOUCHER</Button>
                        <Button className="flex-1 font-black uppercase tracking-widest h-12 text-[10px] rounded-2xl shadow-xl shadow-primary/30 leading-none text-left text-left text-left text-left text-left text-left text-left text-left text-left" onClick={() => setViewingRecord(null)}>CLOSE TERMINAL</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
