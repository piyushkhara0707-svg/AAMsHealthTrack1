
"use client";

import React, { useState, useMemo, useEffect, useRef } from 'react';
import { useToast } from '@/hooks/use-toast';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ArrowLeft, PlusCircle, Trash2, Edit, Save, X, FileUp, Image as ImageIcon, Calendar, Camera, Download, Eye, FileText, MoreHorizontal, FileDown, Upload, SwitchCamera, ShieldCheck, ClipboardList, User, MapPin } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { format, getYear, getMonth, parseISO } from 'date-fns';
import type { NvbdcpNoticePhoto, MediaItem } from '@/lib/types';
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
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import Image from 'next/image';
import imageCompression from 'browser-image-compression';
import { Progress } from '@/components/ui/progress';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Separator } from '@/components/ui/separator';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import { useAppContext } from '@/context/app-context';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import Webcam from 'react-webcam';
import { addFontAndSet } from '@/lib/fonts/PTSans-Regular-normal';
import { Loader } from '@/components/loader';
import { Badge } from '@/components/ui/badge';
import { ImageCropDialog } from '@/components/image-crop-dialog';

const CameraCapture = ({ onCapture, onCancel }: { onCapture: (dataUrl: string) => void, onCancel: () => void }) => {
    const webcamRef = useRef<Webcam>(null);
    const { toast } = useToast();
    const [facingMode, setFacingMode] = useState<'user' | 'environment'>('environment');

    const videoConstraints = {
        width: 1280,
        height: 720,
        facingMode: facingMode
    };

    const capture = () => {
        const imageSrc = webcamRef.current?.getScreenshot();
        if (imageSrc) {
            onCapture(imageSrc);
        } else {
             toast({ variant: 'destructive', title: 'Camera Error' });
        }
    };

    return (
        <DialogContent className="sm:max-w-md p-0 overflow-hidden border-none shadow-2xl rounded-3xl">
            <DialogHeader className="sr-only">
                <DialogTitle>Take Photo</DialogTitle>
            </DialogHeader>
            <div className="relative">
                <Webcam 
                    audio={false} 
                    ref={webcamRef} 
                    screenshotFormat="image/jpeg" 
                    videoConstraints={videoConstraints} 
                    className="w-full h-auto" 
                    onUserMediaError={() => toast({ variant: 'destructive', title: 'Camera Access Denied'})}
                />
            </div>
            <div className="p-6 bg-slate-900 flex justify-between items-center gap-4">
                <Button variant="outline" className="text-white border-white/20 font-bold" onClick={onCancel}>Cancel</Button>
                <div className="flex gap-2">
                    <Button variant="ghost" className="text-white hover:bg-white/10" size="icon" onClick={() => setFacingMode(p => p === 'user' ? 'environment' : 'user')}><SwitchCamera className="h-5 w-5"/></Button>
                    <Button className="font-black uppercase tracking-widest bg-primary px-8" onClick={capture}>CAPTURE</Button>
                </div>
            </div>
        </DialogContent>
    )
};

const NoticePhotoForm = ({ onSave, onCancel, noticeToEdit, faliyas }: { onSave: (data: Omit<NvbdcpNoticePhoto, 'id' | 'month' | 'year' | 'isNilReport'>) => void, onCancel: () => void, noticeToEdit?: NvbdcpNoticePhoto | null, faliyas: string[] }) => {
    const [date, setDate] = useState(noticeToEdit?.date ? format(parseISO(noticeToEdit.date), 'yyyy-MM-dd') : format(new Date(), 'yyyy-MM-dd'));
    const [name, setName] = useState(noticeToEdit?.name || '');
    const [address, setAddress] = useState(noticeToEdit?.address || '');
    const [faliyaName, setFaliyaName] = useState(noticeToEdit?.faliyaName || '');
    const [generatedAddress, setGeneratedAddress] = useState(noticeToEdit?.generatedAddress || '');
    const [remarks, setRemarks] = useState(noticeToEdit?.remarks || '');
    const [photo, setPhoto] = useState(noticeToEdit?.photo || '');
    const [progress, setProgress] = useState(100);
    const [positiveContainers, setPositiveContainers] = useState(noticeToEdit?.positiveContainers || 0);
    const [showCamera, setShowCamera] = useState(false);
    const [cropImage, setCropImage] = useState<string | null>(null);
    
    const fileInputRef = useRef<HTMLInputElement>(null);
    const { toast } = useToast();

    useEffect(() => {
        const addressParts = [];
        if (address) addressParts.push(address);
        if (faliyaName) addressParts.push(faliyaName);
        setGeneratedAddress(addressParts.join(', '));
    }, [address, faliyaName]);

    const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => setCropImage(reader.result as string);
        reader.readAsDataURL(file);
        if (e.target) e.target.value = '';
    }

    const onCropComplete = async (croppedUri: string) => {
        setProgress(0);
        try {
            const res = await fetch(croppedUri);
            const blob = await res.blob();
            const file = new File([blob], 'notice.jpg', { type: 'image/jpeg' });
            
            const compressedFile = await imageCompression(file, {
                maxSizeMB: 0.2,
                maxWidthOrHeight: 1024,
                useWebWorker: true,
                onProgress: (p) => setProgress(p),
            });
            const dataUrl = await imageCompression.getDataUrlFromFile(compressedFile);
            setPhoto(dataUrl);
        } catch (error) {
            toast({ variant: 'destructive', title: 'Processing Error' });
        } finally {
            setProgress(100);
            setCropImage(null);
        }
    };

    const handleSave = () => {
        if (!date || !name || !address || !photo) {
            toast({ variant: 'destructive', title: 'Incomplete Entry', description: 'Photo evidence and recipient details are mandatory.' });
            return;
        }
        onSave({ date: new Date(date).toISOString(), name, address, faliyaName, generatedAddress, remarks, photo, positiveContainers });
    };

    return (
        <div className="space-y-6 max-h-[75vh] overflow-y-auto p-1 pr-4 scrollbar-hide bg-white text-left">
            <div className="flex flex-col items-center gap-4 text-left">
                <div className="w-full aspect-video rounded-3xl border-4 border-slate-100 shadow-xl bg-slate-50 overflow-hidden relative flex items-center justify-center">
                    {photo ? (
                        <Image src={photo} alt="Evidence" fill className="object-contain bg-white" />
                    ) : (
                        <div className="flex flex-col items-center opacity-20">
                            <ImageIcon className="h-16 w-16 mb-2"/>
                            <p className="font-black text-[10px] uppercase tracking-widest leading-none">NO EVIDENCE CAPTURED</p>
                        </div>
                    )}
                    {progress < 100 && (
                        <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm flex flex-col items-center justify-center p-8">
                            <Progress value={progress} className="h-1.5 w-full bg-white/20" />
                            <p className="text-[10px] font-black text-white mt-3 uppercase tracking-widest">SYNCING EVIDENCE... {progress.toFixed(0)}%</p>
                        </div>
                    )}
                </div>
                <div className="flex gap-3 w-full">
                    <Button variant="outline" className="flex-1 font-black uppercase text-[10px] border-2 h-11 rounded-xl bg-white" onClick={() => fileInputRef.current?.click()}><Upload className="mr-2 h-4 w-4 text-primary"/>UPLOAD FROM DISK</Button>
                    <Button variant="outline" className="flex-1 font-black uppercase text-[10px] border-2 h-11 rounded-xl bg-white" onClick={() => setShowCamera(true)}><Camera className="mr-2 h-4 w-4 text-primary"/>LIVE CAPTURE</Button>
                </div>
                <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={handleFileSelect} />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-1.5 text-left">
                    <Label className="text-[10px] font-black uppercase text-slate-500 ml-1 leading-none">Notice Date *</Label>
                    <Input type="date" value={date} onChange={e => setDate(e.target.value)} className="h-11 font-bold border-slate-200 shadow-sm" />
                </div>
                <div className="space-y-1.5 text-left">
                    <Label className="text-[10px] font-black uppercase text-rose-500 ml-1 leading-none">Positive Containers Found</Label>
                    <Input type="number" value={positiveContainers} onChange={e => setPositiveContainers(Number(e.target.value))} className="h-11 font-black text-rose-600 border-rose-100 bg-rose-50/30" />
                </div>
            </div>

            <div className="space-y-1.5 text-left">
                <Label className="text-[10px] font-black uppercase text-slate-500 ml-1 leading-none">Recipient Entity (Full Name) *</Label>
                <Input value={name} onChange={e => setName(e.target.value)} className="h-11 font-black uppercase border-slate-200" placeholder="e.g., RAMESHBHAI PATEL" />
            </div>

            <div className="space-y-1.5 text-left">
                <Label className="text-[10px] font-black uppercase text-slate-500 ml-1 leading-none">Regional Faliya *</Label>
                <Select value={faliyaName} onValueChange={setFaliyaName}>
                    <SelectTrigger className="h-11 font-bold border-slate-200 shadow-sm"><SelectValue placeholder="Select Area" /></SelectTrigger>
                    <SelectContent className="rounded-xl">
                        {faliyas.map(f => <SelectItem key={f} value={f} className="font-bold">{f}</SelectItem>)}
                    </SelectContent>
                </Select>
            </div>

            <div className="space-y-1.5 text-left">
                <Label className="text-[10px] font-black uppercase text-slate-500 ml-1 leading-none">Premises Address</Label>
                <Textarea value={address} onChange={e => setAddress(e.target.value)} className="font-medium min-h-[80px] border-slate-200" placeholder="Specific house/room number..." />
            </div>

            <div className="space-y-1.5 text-left">
                <Label className="text-[10px] font-black uppercase text-slate-500 ml-1 leading-none">Operational Remarks (Optional)</Label>
                <Textarea value={remarks} onChange={e => setRemarks(e.target.value)} className="font-medium h-20 border-slate-200" placeholder="Add diagnosis details or compliance breach..." />
            </div>

            <DialogFooter className="bg-slate-50 p-6 -mx-6 -mb-6 border-t rounded-b-[2rem]">
                <Button variant="ghost" onClick={onCancel} className="font-black uppercase text-xs">Discard</Button>
                <Button onClick={handleSave} className="font-black uppercase tracking-widest shadow-xl shadow-primary/30 h-12 px-12 rounded-2xl leading-none">COMMIT EVIDENCE</Button>
            </DialogFooter>

            {showCamera && <Dialog open={showCamera} onOpenChange={setShowCamera}><CameraCapture onCapture={uri => { setCropImage(uri); setShowCamera(false); }} onCancel={() => setShowCamera(false)} /></Dialog>}
            {cropImage && <ImageCropDialog imgSrc={cropImage} onCancel={() => setCropImage(null)} onSave={onCropComplete} aspect={4/3} />}
        </div>
    );
};

export default function NoticeIssuedPhotosPage() {
    const { settings, isInitialSetup } = useAppContext();
    const [notices, setNotices] = useState<NvbdcpNoticePhoto[]>([]);
    const [isDataLoaded, setIsDataLoaded] = useState(false);
    const [editingNotice, setEditingNotice] = useState<NvbdcpNoticePhoto | 'new' | null>(null);
    const [viewingNotice, setViewingNotice] = useState<NvbdcpNoticePhoto | null>(null);
    const [searchTerm, setSearchTerm] = useState('');
    const router = useRouter();
    const { toast } = useToast();
    const months = Array.from({ length: 12 }, (_, i) => format(new Date(2000, i, 1), 'MMMM'));
    const faliyas = useMemo(() => settings.faliyas.map(f => f.name), [settings.faliyas]);

    const STORAGE_KEY = useMemo(() => {
        if (!settings.aamCentreId) return null;
        return `nvbdcp_notice_photos_${settings.aamCentreId}`;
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


    const noticesByYearMonth = useMemo(() => {
        const grouped: { [year: number]: { [month: number]: NvbdcpNoticePhoto[] } } = {};
        (notices || []).forEach(notice => {
            const noticeDate = parseISO(notice.date);
            const year = getYear(noticeDate);
            const month = getMonth(noticeDate);
            if (!grouped[year]) grouped[year] = {};
            if (!grouped[year][month]) grouped[year][month] = [];
            grouped[year][month].push(notice);
        });
        return Object.entries(grouped)
            .sort(([yearA], [yearB]) => Number(yearB) - Number(yearA))
            .map(([year, monthsData]) => ({
                year: Number(year),
                months: Object.entries(monthsData)
                    .sort(([monthA], [monthB]) => Number(monthB) - Number(monthA))
                    .map(([month, monthNotices]) => ({
                        month: Number(month),
                        notices: monthNotices,
                    })),
            }));
    }, [notices]);
    
    const handleSaveNotice = (data: Omit<NvbdcpNoticePhoto, 'id' | 'month' | 'year' | 'isNilReport'>) => {
        const noticeDate = parseISO(data.date);
        const year = getYear(noticeDate);
        const month = getMonth(noticeDate);

        if (editingNotice && typeof editingNotice === 'object') {
            setNotices(prev => (prev || []).map(n => n.id === editingNotice.id ? { ...n, ...data, year, month } as NvbdcpNoticePhoto : n));
            toast({ title: "Evidence Updated" });
        } else {
            const newNotice: NvbdcpNoticePhoto = { ...data, id: `notice-photo-${Date.now()}`, year, month, isNilReport: false };
            setNotices(prev => [...(prev || []), newNotice]);
            toast({ title: "Registry Record Indexed" });
        }
        setEditingNotice(null);
    };

    const handleDeleteNotice = (id: string) => {
        setNotices(prev => (prev || []).filter(n => n.id !== id));
        toast({ title: "Record Purged", variant: 'destructive' });
    };

    const generateNoticePdf = async (notice: NvbdcpNoticePhoto) => {
        const doc = new jsPDF();
        addFontAndSet(doc);
        const pageWidth = doc.internal.pageSize.getWidth();
        const pageHeight = doc.internal.pageSize.getHeight();
        let y = 15;
        
        doc.setDrawColor(30, 41, 59);
        doc.setLineWidth(0.5);
        doc.rect(5, 5, pageWidth - 10, pageHeight - 10);
        doc.setLineWidth(0.1);
        doc.rect(6, 6, pageWidth - 12, pageHeight - 12);

        doc.setFontSize(18).setFont('helvetica', 'bold').setTextColor(30, 41, 59);
        doc.text("AYUSHMAN AROGYA MANDIR", pageWidth / 2, y, { align: 'center' });
        y += 7;
        doc.setFontSize(10).setFont('helvetica', 'normal').setTextColor(100);
        doc.text(`Official Notice Evidence Voucher | PHC: ${settings.phcName}`, pageWidth / 2, y, { align: 'center' });
        y += 15;

        doc.setFontSize(16).setFont('helvetica', 'bold').setTextColor(0);
        doc.text("NVBDCP SITE INSPECTION VOUCHER", pageWidth / 2, y, { align: 'center' });
        y += 10;

        (doc as any).autoTable({
            startY: y,
            margin: { left: 15, right: 15 },
            body: [
                ['Inspection Date', format(parseISO(notice.date), 'dd MMMM yyyy')],
                ['Recipient Entity', notice.name.toUpperCase()],
                ['Regional Faliya', (notice.faliyaName || 'N/A').toUpperCase()],
                ['Premises Address', (notice.address || 'N/A').toUpperCase()],
                ['Anomalies Detected', `${notice.positiveContainers || 0} POSITIVE CONTAINERS`],
                ['Clinical Remarks', notice.remarks || 'No detailed remarks recorded in registry.'],
            ],
            theme: 'grid',
            styles: { font: 'helvetica', fontSize: 10, cellPadding: 4 },
            columnStyles: { 0: { fontStyle: 'bold', cellWidth: 50, fillColor: [245, 247, 250] } }
        });
        y = (doc as any).lastAutoTable.finalY + 15;
        
        if (notice.photo) {
            try {
                doc.setFontSize(12).setFont('helvetica', 'bold').text("VERIFIED SITE PHOTOGRAPH:", 15, y);
                y += 8;
                doc.addImage(notice.photo, 'JPEG', 15, y, 180, 120, undefined, 'FAST');
            } catch(e) {}
        }

        const footerText = `System Generated Record Audit | ${format(new Date(), 'PPP p')}`;
        doc.setFontSize(7).setTextColor(150);
        doc.text(footerText, pageWidth - 15, pageHeight - 15, { align: 'right' });

        doc.save(`NOTICE_VOUCHER_${notice.name.replace(/\s/g, '_')}.pdf`);
        toast({ title: 'Voucher Exported' });
    };
    
    if (isInitialSetup) return <SetupScreen />;
    if (!isDataLoaded) return <Loader />;

    return (
        <div className="flex-1 space-y-6 p-4 md:p-8 pt-6 bg-slate-50/30 overflow-x-hidden max-w-full min-h-screen text-left">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-2 text-left">
                <div className="flex items-center gap-4 text-left">
                    <Button variant="default" size="lg" className="h-12 w-12 p-0 shadow-lg" onClick={() => router.push('/nvbdcp-reports')}>
                        <ArrowLeft className="h-6 w-6" />
                    </Button>
                    <div className="flex flex-col text-left">
                        <h2 className="text-3xl font-black tracking-tighter uppercase text-slate-800 leading-none text-left">Photo Evidence</h2>
                        <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.3em] opacity-60 mt-1 leading-none text-left">NVBDCP Inspection Documentation Terminal</p>
                    </div>
                </div>
                <div className="flex gap-2 w-full md:w-auto">
                    <Badge variant="outline" className="h-11 px-4 border-2 border-primary/20 bg-white flex items-center gap-2">
                        <ShieldCheck className="h-4 w-4 text-primary" />
                        <span className="font-black text-[10px] uppercase tracking-widest text-slate-600">Sync Active</span>
                    </Badge>
                    <Button onClick={() => setEditingNotice('new')} className="font-black uppercase tracking-widest shadow-xl shadow-primary/30 h-11 px-8 rounded-2xl leading-none">
                        <PlusCircle className="mr-2 h-4 w-4"/>FILE NEW EVIDENCE
                    </Button>
                </div>
            </div>
            
            <Card className="border-none shadow-xl rounded-[2.5rem] overflow-hidden bg-white text-left">
                <CardHeader className="bg-slate-800 text-white p-8 text-left">
                    <div className="flex items-center gap-4 text-left">
                        <div className="h-14 w-14 rounded-2xl bg-primary/10 flex items-center justify-center text-primary border border-primary/20 shadow-inner">
                            <ClipboardList className="h-8 w-8" />
                        </div>
                        <div className="flex flex-col text-left">
                            <CardTitle className="text-2xl font-black uppercase tracking-tight leading-none text-left">Evidence Repository</CardTitle>
                            <CardDescription className="text-slate-400 font-bold uppercase text-[9px] tracking-widest mt-2 leading-none text-left">Master Register documentation ledger</CardDescription>
                        </div>
                    </div>
                </CardHeader>
                <CardContent className="p-0 text-left">
                    <div className="overflow-x-auto scrollbar-hide text-left">
                        <Accordion type="single" collapsible className="w-full text-left">
                            {noticesByYearMonth.map(({ year, months: yearMonths }) => (
                                <AccordionItem value={String(year)} key={year} className="border-none text-left">
                                    <AccordionTrigger className="hover:no-underline py-4 px-8 bg-slate-50 hover:bg-slate-100/50 transition-colors text-left">
                                        <div className="flex items-center gap-4 text-left">
                                            <Badge className="bg-slate-800 text-white border-none font-black text-xs px-3 leading-none h-6">{year}</Badge>
                                            <span className="font-black text-xs uppercase tracking-widest text-slate-500">{yearMonths.length} MONTHS ARCHIVED</span>
                                        </div>
                                    </AccordionTrigger>
                                    <AccordionContent className="p-0 text-left">
                                        {yearMonths.map(({ month, notices: monthNotices }) => (
                                            <div key={month} className="p-8 space-y-6 bg-white border-b border-slate-50 last:border-0 text-left">
                                                <div className="flex justify-between items-center px-2 text-left">
                                                    <h4 className="text-xl font-black uppercase tracking-tighter text-slate-800 flex items-center gap-2 text-left">
                                                        <Calendar className="h-5 w-5 text-primary"/> {months[month]} {year}
                                                    </h4>
                                                    <Badge variant="outline" className="font-black text-[9px] uppercase border-slate-200">{monthNotices.length} ASSETS</Badge>
                                                </div>
                                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8 text-left">
                                                    {monthNotices.map(notice => (
                                                        <Card key={notice.id} className="border-none shadow-md hover:shadow-2xl transition-all rounded-[2rem] overflow-hidden bg-white group/card text-left">
                                                            <div className="p-3 text-left">
                                                                <div className="aspect-[4/3] relative cursor-pointer rounded-2xl overflow-hidden shadow-inner border border-slate-100" onClick={() => setViewingNotice(notice)}>
                                                                    <Image src={notice.photo} alt="Notice" fill className="object-cover transition-transform group-hover/card:scale-110 duration-700" />
                                                                    <div className="absolute inset-0 bg-slate-900/40 opacity-0 group-hover/card:opacity-100 transition-opacity flex items-center justify-center backdrop-blur-[2px]">
                                                                        <Button variant="secondary" size="sm" className="font-black text-[10px] uppercase rounded-xl h-8">FULL INSPECTION</Button>
                                                                    </div>
                                                                </div>
                                                            </div>
                                                            <CardContent className="px-6 pb-2 text-left">
                                                                <div className="flex flex-col text-left">
                                                                    <span className="font-black text-sm uppercase text-slate-800 truncate leading-none text-left">{notice.name}</span>
                                                                    <span className="text-[8px] font-bold text-slate-400 uppercase tracking-widest leading-none mt-1.5 text-left">{notice.faliyaName || 'UNASSIGNED AREA'}</span>
                                                                </div>
                                                                <Separator className="my-3 opacity-50 text-left" />
                                                                <div className="flex justify-between items-center text-left">
                                                                    <Badge className="font-black text-[8px] bg-rose-600 border-none h-4 px-2">{notice.positiveContainers} POSITIVE</Badge>
                                                                    <span className="text-[9px] font-mono font-bold text-slate-400">{format(parseISO(notice.date), 'dd-MM-yyyy')}</span>
                                                                </div>
                                                            </CardContent>
                                                            <CardFooter className="px-6 pb-6 pt-4 flex justify-end gap-1 opacity-100 text-left">
                                                                <Button variant="ghost" size="icon" className="h-8 w-8 text-primary hover:bg-primary/10 rounded-full" onClick={() => setViewingNotice(notice)}><Eye className="h-4 w-4"/></Button>
                                                                <Button variant="ghost" size="icon" className="h-8 w-8 text-green-600 hover:bg-green-50 rounded-full" onClick={() => generateNoticePdf(notice)}><FileDown className="h-4 w-4"/></Button>
                                                                <Button variant="ghost" size="icon" className="h-8 w-8 text-blue-600 hover:bg-blue-50 rounded-full" onClick={() => setEditingNotice(notice)}><Edit className="h-4 w-4"/></Button>
                                                                <AlertDialog>
                                                                    <AlertDialogTrigger asChild>
                                                                        <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:bg-destructive/10 rounded-full"><Trash2 className="h-4 w-4"/></Button>
                                                                    </AlertDialogTrigger>
                                                                    <AlertDialogContent className="rounded-3xl border-none shadow-2xl">
                                                                        <AlertDialogHeader>
                                                                            <AlertDialogTitle className="font-black uppercase tracking-tighter text-destructive text-xl leading-none text-left">Purge Documentation?</AlertDialogTitle>
                                                                            <AlertDialogDescription className="font-bold text-slate-600 pt-2 leading-relaxed text-left">Permanently erase photographic evidence for <span className="text-slate-900 font-black">"{notice.name}"</span>?</AlertDialogDescription>
                                                                        </AlertDialogHeader>
                                                                        <AlertDialogFooterComponent>
                                                                            <AlertDialogCancel className="font-bold rounded-xl">Cancel</AlertDialogCancel>
                                                                            <AlertDialogAction onClick={() => handleDeleteNotice(notice.id)} className="bg-destructive font-black rounded-xl uppercase text-[10px]">PURGE</AlertDialogAction>
                                                                        </AlertDialogFooterComponent>
                                                                    </AlertDialogContent>
                                                                </AlertDialog>
                                                            </CardFooter>
                                                        </Card>
                                                    ))}
                                                </div>
                                            </div>
                                        ))}
                                    </AccordionContent>
                                </AccordionItem>
                            ))}
                        </Accordion>
                        {notices.length === 0 && (
                            <div className="text-center py-32 opacity-20 flex flex-col items-center text-left">
                                <ImageIcon className="h-16 w-16 mb-4" />
                                <p className="font-black uppercase tracking-[0.3em] text-xs">Registry Standby: No Documentation</p>
                            </div>
                        )}
                    </div>
                </CardContent>
                <CardFooter className="bg-slate-50 border-t p-6 flex justify-center text-left">
                    <p className="text-[10px] font-black uppercase text-slate-400 tracking-[0.5em] leading-none text-left">AAM Professional Evidence Sync Active</p>
                </CardFooter>
            </Card>

            <Dialog open={!!editingNotice} onOpenChange={() => setEditingNotice(null)}>
                <DialogContent className="max-w-2xl rounded-[2rem] border-none shadow-2xl overflow-hidden p-0 bg-white">
                    <DialogHeader className="bg-slate-800 text-white p-8">
                        <DialogTitleModal className="text-3xl font-black uppercase tracking-tighter leading-none text-left">{editingNotice === 'new' ? 'New Evidence Commitment' : 'Update Notice Evidence'}</DialogTitleModal>
                        <DialogDescription className="text-slate-400 font-bold uppercase text-[10px] tracking-widest mt-1 text-left">Official Evidence Entry Terminal</DialogDescription>
                    </DialogHeader>
                    <div className="p-8 pt-4">
                        <NoticePhotoForm onSave={handleSaveNotice} onCancel={() => setEditingNotice(null)} noticeToEdit={typeof editingNotice === 'object' ? editingNotice : null} faliyas={faliyas} />
                    </div>
                </DialogContent>
            </Dialog>

            <Dialog open={!!viewingNotice} onOpenChange={() => setViewingNotice(null)}>
                <DialogContent className="max-w-xl rounded-[2rem] border-none shadow-2xl p-0 overflow-hidden bg-white text-left">
                    <DialogHeader className="bg-slate-800 text-white p-8 space-y-1 text-left text-left">
                        <div className="flex justify-between items-start text-left">
                            <div className="flex flex-col text-left">
                                <p className="text-primary font-black uppercase text-[9px] tracking-[0.3em] leading-none text-left">FIELD INSPECTION VOUCHER</p>
                                <DialogTitleModal className="text-3xl font-black uppercase tracking-tighter leading-none mt-2 text-left">{viewingNotice?.name}</DialogTitleModal>
                            </div>
                            <Badge className="bg-white/20 text-white border-none font-black text-[10px] py-1 px-3 leading-none text-left">EVIDENCE LOG</Badge>
                        </div>
                    </DialogHeader>
                    {viewingNotice && (
                        <div className="p-8 space-y-8 bg-white text-left">
                            <div className="relative aspect-video rounded-3xl overflow-hidden border-4 border-slate-100 shadow-2xl p-1 bg-white text-left">
                                <Image src={viewingNotice.photo} alt="Evidence" fill className="object-contain rounded-2xl bg-slate-50" />
                            </div>
                            <div className="grid grid-cols-2 gap-6 text-left">
                                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 shadow-inner space-y-1 text-center">
                                    <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest leading-none text-left">POSITIVE ANOMALIES</p>
                                    <p className="text-2xl font-black text-rose-600 leading-none mt-1.5 text-center">{viewingNotice.positiveContainers}</p>
                                </div>
                                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 shadow-inner space-y-1 text-center">
                                    <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest leading-none text-left">TIMESTAMP</p>
                                    <p className="text-sm font-black text-slate-800 uppercase leading-none mt-2 text-center">{format(parseISO(viewingNotice.date), 'dd MMM yyyy')}</p>
                                </div>
                            </div>
                            <div className="space-y-4 pt-2 text-left">
                                <div className="flex items-start gap-3 text-left">
                                    <div className="h-9 w-9 rounded-2xl bg-primary/10 flex items-center justify-center text-primary shadow-sm text-left"><User className="h-4 w-4 text-left"/></div>
                                    <div className="text-left"><p className="text-[8px] font-black text-slate-400 uppercase leading-none text-left">RECIPIENT ENTITY</p><p className="text-xs font-bold text-slate-700 uppercase mt-1 leading-none text-left">{viewingNotice.name}</p></div>
                                </div>
                                <div className="flex items-start gap-3 text-left">
                                    <div className="h-9 w-9 rounded-2xl bg-primary/10 flex items-center justify-center text-primary shadow-sm text-left"><MapPin className="h-4 w-4 text-left"/></div>
                                    <div className="text-left"><p className="text-[8px] font-black text-slate-400 uppercase leading-none text-left">LOCALE SIGNATURE</p><p className="text-xs font-bold text-slate-700 uppercase mt-1 leading-relaxed text-left">{viewingNotice.generatedAddress}</p></div>
                                </div>
                                {viewingNotice.remarks && (
                                    <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 italic text-[11px] font-medium text-slate-600 leading-relaxed shadow-inner text-left">
                                        "{viewingNotice.remarks}"
                                    </div>
                                )}
                            </div>
                        </div>
                    )}
                    <DialogFooter className="p-4 bg-slate-50 border-t flex flex-row gap-2 rounded-b-[2rem]">
                        <Button variant="outline" onClick={() => viewingNotice && generateNoticePdf(viewingNotice)} className="flex-1 font-black text-[9px] uppercase h-11 border-2 bg-white shadow-sm leading-none"><FileDown className="mr-2 h-4 w-4 text-primary"/>EXPORT VOUCHER</Button>
                        <Button className="flex-1 font-black uppercase tracking-widest h-11 text-[10px] leading-none" onClick={() => setViewingNotice(null)}>CLOSE HUB</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
