
"use client";

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useToast } from '@/hooks/use-toast';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { ArrowLeft, PlusCircle, Trash2, Edit, Save, X, FileUp, Download, Eye, Briefcase, Camera, GalleryVertical, SwitchCamera, FolderOpen, MoreHorizontal, Upload, Search, Calendar, ChevronRight, FileDown, ShieldCheck, ClipboardList, Activity, UserCheck, ImageIcon } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { format, getYear, parseISO, isValid } from 'date-fns';
import type { SpecialVisit, MediaItem } from '@/lib/types';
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
import { ScrollArea } from '@/components/ui/scroll-area';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';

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
             toast({
                variant: 'destructive',
                title: 'Camera Error',
                description: 'Could not capture a photo. Please ensure camera permissions are granted.',
            });
        }
    };

    const toggleCamera = () => {
        setFacingMode(prev => prev === 'user' ? 'environment' : 'user');
    }
    
    return (
        <DialogContent className="sm:max-w-md p-0 overflow-hidden border-none shadow-2xl rounded-3xl">
            <DialogHeader className="sr-only">
                <DialogTitleModal>Take Photo</DialogTitleModal>
            </DialogHeader>
            <div className="relative">
                <Webcam
                    audio={false}
                    ref={webcamRef}
                    screenshotFormat="image/jpeg"
                    className="w-full h-auto"
                    videoConstraints={videoConstraints}
                />
            </div>
            <div className="p-6 bg-slate-900 flex justify-between items-center gap-4">
                <Button variant="outline" className="text-white border-white/20 font-bold" onClick={onCancel}>Cancel</Button>
                <div className="flex gap-2">
                    <Button variant="ghost" className="text-white hover:bg-white/10" size="icon" onClick={toggleCamera}><SwitchCamera className="h-5 w-5"/></Button>
                    <Button className="font-black uppercase tracking-widest bg-primary px-8" onClick={capture}>CAPTURE</Button>
                </div>
            </div>
        </DialogContent>
    )
};

const VisitForm = ({ onSave, onCancel, visitToEdit }: { onSave: (data: Omit<SpecialVisit, 'id' | 'year' | 'srNo' | 'aamCentreId' | 'aamCentreName'>) => void, onCancel: () => void, visitToEdit?: SpecialVisit | null }) => {
    const [date, setDate] = useState(visitToEdit?.date ? format(parseISO(visitToEdit.date), 'yyyy-MM-dd') : format(new Date(), 'yyyy-MM-dd'));
    const [visitorName, setVisitorName] = useState(visitToEdit?.visitorName || '');
    const [department, setDepartment] = useState(visitToEdit?.department || '');
    const [remarks, setRemarks] = useState(visitToEdit?.remarks || '');
    const [photos, setPhotos] = useState<MediaItem[]>(visitToEdit?.photos || []);
    const [uploadProgress, setUploadProgress] = useState<Record<string, number>>({});
    const [showCamera, setShowCamera] = useState(false);
    
    const fileInputRef = useRef<HTMLInputElement>(null);
    const { toast } = useToast();

    const processPhoto = async (fileOrDataUrl: File | string) => {
        const tempId = `temp-${Date.now()}`;
        setUploadProgress(prev => ({ ...prev, [tempId]: 0 }));
        
        const placeholder: MediaItem = { id: tempId, type: 'image', dataUrl: '', caption: '', updatedAt: new Date().toISOString(), progress: 0 };
        setPhotos(prev => [...prev, placeholder]);

        try {
            const isDataUrl = typeof fileOrDataUrl === 'string';
            const fileToCompress = isDataUrl ? await imageCompression.dataUrltoFile(fileOrDataUrl, `visit-${Date.now()}.jpg`) : fileOrDataUrl;

            const compressedFile = await imageCompression(fileToCompress, {
                maxSizeMB: 0.15, maxWidthOrHeight: 1024, useWebWorker: true,
                onProgress: p => setUploadProgress(prev => ({ ...prev, [tempId]: p }))
            });
            const dataUrl = await imageCompression.getDataUrlFromFile(compressedFile);
            
            const finalPhoto: MediaItem = { ...placeholder, id: `photo-${Date.now()}-${Math.random()}`, dataUrl, caption: fileToCompress.name, progress: 100 };
            setPhotos(prev => prev.map(p => p.id === tempId ? finalPhoto : p));
        } catch (error) {
            toast({ variant: 'destructive', title: 'Upload Error' });
            setPhotos(prev => prev.filter(p => p.id !== tempId));
        } finally {
             if (fileInputRef.current) fileInputRef.current.value = '';
        }
    };

    const handleSave = () => {
        if (!visitorName || !department) {
            toast({ variant: 'destructive', title: 'Required Fields', description: 'Visitor Name and Department are mandatory.' });
            return;
        }
        onSave({
            date: new Date(date).toISOString(),
            visitorName,
            department,
            photos: photos.filter(p => !!p.dataUrl),
            remarks,
        });
    }

    return (
        <div className="space-y-6 max-h-[80vh] overflow-y-auto p-1 pr-4 scrollbar-hide bg-white text-left">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-left">
                <div className="space-y-1.5 text-left">
                    <Label className="text-[10px] font-black uppercase text-slate-500 ml-1 leading-none">Date of Visit *</Label>
                    <Input type="date" value={date} onChange={e => setDate(e.target.value)} className="h-11 font-bold border-slate-200" />
                </div>
                <div className="space-y-1.5 text-left">
                    <Label className="text-[10px] font-black uppercase text-slate-500 ml-1 leading-none">Visitor Full Name *</Label>
                    <Input value={visitorName} onChange={e => setVisitorName(e.target.value)} className="h-11 font-black uppercase border-slate-200" placeholder="e.g., DR. RAJESH KUMAR" />
                </div>
            </div>
            <div className="space-y-1.5 text-left">
                <Label className="text-[10px] font-black uppercase text-slate-500 ml-1 leading-none">Organization / Department *</Label>
                <Input value={department} onChange={e => setDepartment(e.target.value)} className="h-11 font-bold border-slate-200" placeholder="e.g., Regional Health Office" />
            </div>
            <div className="space-y-1.5 text-left">
                <Label className="text-[10px] font-black uppercase text-slate-500 ml-1 leading-none">Observation Remarks (Optional)</Label>
                <Textarea value={remarks} onChange={e => setRemarks(e.target.value)} placeholder="Add any clinical or operational remarks..." className="font-medium min-h-[100px] border-slate-200" />
            </div>
            
            <Separator />

            <div className="space-y-4 text-left">
                <div className="flex items-center justify-between text-left">
                    <Label className="text-[10px] font-black uppercase text-slate-500 tracking-widest leading-none">Photographic Evidence</Label>
                    <span className="text-[9px] font-black text-primary bg-primary/5 px-2 py-0.5 rounded-full border border-primary/10 leading-none">{photos.length} ASSETS LOGGED</span>
                </div>
                
                <div className="flex gap-3 text-left">
                    <Button type="button" variant="outline" className="h-11 font-black uppercase text-[10px] flex-1 bg-white border-2 border-slate-200" onClick={() => fileInputRef.current?.click()}>
                        <Upload className="mr-2 h-4 w-4 text-primary"/>Upload from Disk</Button>
                    <Button type="button" variant="outline" className="h-11 font-black uppercase text-[10px] flex-1 bg-white border-2 border-slate-200" onClick={() => setShowCamera(true)}>
                        <Camera className="mr-2 h-4 w-4 text-primary"/>Live Capture</Button>
                </div>
                <input type="file" ref={fileInputRef} multiple className="hidden" accept="image/*" onChange={e => e.target.files && Array.from(e.target.files).forEach(processPhoto)} />
                
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 mt-4">
                    {photos.map(photo => (
                        <div key={photo.id} className="relative aspect-video group border-2 border-slate-100 rounded-2xl overflow-hidden shadow-sm bg-white p-1">
                            {photo.dataUrl ? (
                                <Image src={photo.dataUrl} alt="Evidence" fill className="object-cover rounded-xl" />
                            ) : (
                                <div className="flex flex-col items-center justify-center h-full gap-2 text-left">
                                    <Progress value={uploadProgress[photo.id] || 0} className="h-1 w-12" />
                                    <span className="text-[8px] font-black uppercase text-slate-400">Syncing</span>
                                </div>
                            )}
                            <Button size="icon" variant="destructive" className="absolute top-1 right-1 h-6 w-6 rounded-full shadow-xl opacity-0 group-hover:opacity-100 transition-opacity" onClick={() => setPhotos(p => p.filter(it => it.id !== photo.id))}><Trash2 className="h-3 w-3"/></Button>
                        </div>
                    ))}
                </div>
            </div>

            <DialogFooter className="border-t pt-6 bg-slate-50 -mx-6 px-6 -mb-6 pb-6 rounded-b-[2rem]">
                <Button variant="ghost" onClick={onCancel} className="font-black uppercase text-xs text-slate-500">Discard Entry</Button>
                <Button onClick={handleSave} className="font-black uppercase tracking-widest h-12 px-12 rounded-2xl shadow-xl shadow-primary/30 h-12">COMMIT TO REGISTRY</Button>
            </DialogFooter>

            {showCamera && <Dialog open={showCamera} onOpenChange={setShowCamera}><CameraCapture onCapture={processAndSet => { processPhoto(processAndSet); setShowCamera(false); }} onCancel={() => setShowCamera(false)} /></Dialog>}
        </div>
    );
};

export default function SpecialVisitsPage() {
    const { settings, updateSettings, isInitialSetup } = useAppContext();
    const [visits, setVisits] = useState<SpecialVisit[]>(settings.specialVisits || []);
    const [isDataLoaded, setIsDataLoaded] = useState(false);
    const [editingVisit, setEditingVisit] = useState<SpecialVisit | 'new' | null>(null);
    const [viewingVisit, setViewingVisit] = useState<SpecialVisit | null>(null);
    const [searchTerm, setSearchTerm] = useState('');
    const router = useRouter();
    const { toast } = useToast();

    useEffect(() => {
        setVisits(settings.specialVisits || []);
        setIsDataLoaded(true);
    }, [settings.specialVisits]);

    const updateSpecialVisits = (newVisits: SpecialVisit[]) => {
        setVisits(newVisits);
        updateSettings({ ...settings, specialVisits: newVisits });
    };

    const reassignSrNos = (list: SpecialVisit[]): SpecialVisit[] => {
        const visitsByYear: { [year: number]: SpecialVisit[] } = {};
        (list || []).forEach(v => {
            const year = getYear(parseISO(v.date));
            if (!visitsByYear[year]) visitsByYear[year] = [];
            visitsByYear[year].push({ ...v, year });
        });
        
        const result: SpecialVisit[] = [];
        Object.keys(visitsByYear).sort((a, b) => Number(b) - Number(a)).forEach(yearStr => {
            const year = Number(yearStr);
            const sorted = visitsByYear[year].sort((a,b) => new Date(a.date).getTime() - new Date(b.date).getTime());
            sorted.forEach((item, index) => {
                result.push({ ...item, year, srNo: index + 1 });
            });
        });
        return result;
    };

    const handleSave = (data: Omit<SpecialVisit, 'id' | 'year' | 'srNo' | 'aamCentreId' | 'aamCentreName'>) => {
        const visitDate = parseISO(data.date);
        const year = getYear(visitDate);
        
        let updatedVisits;
        if (editingVisit && typeof editingVisit === 'object') {
            const updatedVisit: SpecialVisit = { ...editingVisit, ...data, year, date: data.date, srNo: editingVisit.srNo };
            updatedVisits = reassignSrNos((visits || []).map(v => v.id === editingVisit.id ? updatedVisit : v));
            toast({ title: "Audit Updated" });
        } else {
            const newVisit: Omit<SpecialVisit, 'srNo'> = { ...data, id: `sv-${Date.now()}`, year, date: data.date, aamCentreId: settings.aamCentreId!, aamCentreName: settings.aamCentreName };
            updatedVisits = reassignSrNos([...(visits || []), newVisit as SpecialVisit]);
            toast({ title: "New Visit Indexed" });
        }
        updateSpecialVisits(updatedVisits);
        setEditingVisit(null);
    };

    const handleDelete = (id: string) => {
        updateSpecialVisits(reassignSrNos((visits || []).filter(v => v.id !== id)));
        toast({ title: "Entry Purged", variant: 'destructive' });
    };

    const visitsByYear = useMemo(() => {
        const grouped: { [year: number]: SpecialVisit[] } = {};
        const filtered = (visits || []).filter(v => 
            v.visitorName.toLowerCase().includes(searchTerm.toLowerCase()) || 
            v.department.toLowerCase().includes(searchTerm.toLowerCase())
        );
        filtered.forEach(v => {
            if (!grouped[v.year]) grouped[v.year] = [];
            grouped[v.year].push(v);
        });
        return Object.entries(grouped).sort(([yearA], [yearB]) => Number(yearB) - Number(yearA));
    }, [visits, searchTerm]);

    const downloadPdf = (visit: SpecialVisit) => {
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

        drawFrame();
        doc.setFontSize(18).setFont('helvetica', 'bold');
        doc.text("OFFICIAL VISIT AUDIT VOUCHER", pageWidth / 2, 15, { align: 'center' });
        doc.setFontSize(10).setFont('helvetica', 'normal').setTextColor(100);
        doc.text(`Official Record Index | ${settings.aamCentreName}`, pageWidth / 2, 22, { align: 'center' });
        
        doc.setFontSize(12).setFont('helvetica', 'bold').setTextColor(0);
        doc.text(`RECORD ID: ${visit.year}-${visit.srNo}`, 15, 40);
        doc.setDrawColor(200);
        doc.line(15, 42, pageWidth - 15, 42);

        (doc as any).autoTable({
            startY: 50,
            margin: { left: 15, right: 15 },
            body: [
                ['Date of Inspection', format(parseISO(visit.date), 'PPP')],
                ['Inspector / Visitor', visit.visitorName.toUpperCase()],
                ['Origin Organization', visit.department.toUpperCase()],
                ['Final Audit Remarks', visit.remarks || 'No remarks provided in current registry.'],
            ],
            theme: 'grid',
            styles: { font: 'helvetica', fontSize: 11, cellPadding: 5 },
            columnStyles: { 0: { fontStyle: 'bold', cellWidth: 60, fillColor: [245, 247, 250] } }
        });

        let currentY = (doc as any).lastAutoTable.finalY + 15;

        if (visit.photos && visit.photos.length > 0) {
            doc.setFontSize(12).setFont('helvetica', 'bold').text("VERIFIED EVIDENCE LOG:", 15, currentY);
            currentY += 8;
            
            const photoHeight = 60;
            const photoWidth = 80;
            
            visit.photos.forEach((photo, idx) => {
                if (currentY + photoHeight > pageHeight - 20) {
                    doc.addPage();
                    drawFrame();
                    currentY = 20;
                }
                try {
                    doc.addImage(photo.dataUrl, 'JPEG', 15, currentY, photoWidth, photoHeight, undefined, 'FAST');
                    currentY += photoHeight + 5;
                } catch (e) {}
            });
        }

        const footerText = `System Generated Record Audit | ${format(new Date(), 'PPP p')}`;
        doc.setFontSize(7).setTextColor(150);
        doc.text(footerText, pageWidth - 15, pageHeight - 15, { align: 'right' });

        doc.save(`VISIT_AUDIT_${visit.visitorName.replace(/\s/g, '_')}.pdf`);
        toast({ title: "PDF Report Generated" });
    };

    if (isInitialSetup) return <SetupScreen />;
    if (!isDataLoaded) return <Loader />;

    return (
        <div className="flex-1 space-y-6 p-4 md:p-8 pt-6 bg-slate-50/30 overflow-x-hidden max-w-full min-h-screen text-left">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-2 text-left">
                <div className="flex items-center gap-4 text-left">
                    <Button variant="default" size="lg" className="h-12 w-12 p-0 shadow-lg" onClick={() => router.back()}>
                        <ArrowLeft className="h-6 w-6" />
                    </Button>
                    <div className="flex flex-col text-left">
                        <h2 className="text-3xl font-black tracking-tighter uppercase text-slate-800 leading-none">Special Visits</h2>
                        <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.3em] opacity-60 mt-0.5 leading-none text-left">High-Level Inspection & Audit Registry</p>
                    </div>
                </div>
                <div className="flex gap-2 w-full md:w-auto">
                    <Badge variant="outline" className="h-11 px-4 border-2 border-primary/20 bg-white flex items-center gap-2">
                        <ShieldCheck className="h-4 w-4 text-primary" />
                        <span className="font-black text-[10px] uppercase tracking-widest text-slate-600 leading-none">Protocol v5.0 Active</span>
                    </Badge>
                    <Button onClick={() => setEditingVisit('new')} className="font-black uppercase tracking-widest shadow-xl shadow-primary/30 h-11 px-8 rounded-2xl leading-none">
                        <PlusCircle className="mr-2 h-4 w-4"/>INDEX NEW VISIT
                    </Button>
                </div>
            </div>

            <Card className="border-none shadow-xl rounded-[2rem] overflow-hidden bg-white text-left">
                <CardHeader className="bg-slate-800 text-white p-8 text-left">
                    <div className="flex flex-col sm:flex-row justify-between items-center gap-6 text-left">
                        <div className="flex items-center gap-4 text-left">
                            <div className="h-14 w-14 rounded-2xl bg-primary/20 flex items-center justify-center text-primary border border-primary/20 shadow-inner">
                                <UserCheck className="h-8 w-8" />
                            </div>
                            <div className="flex flex-col text-left">
                                <CardTitle className="text-2xl font-black uppercase tracking-tight leading-none text-left">Active Audit Index</CardTitle>
                                <CardDescription className="text-slate-400 font-bold uppercase text-[9px] tracking-widest mt-0.5 leading-none text-left">Official Surveillance Tracking Ledger</CardDescription>
                            </div>
                        </div>
                        <div className="relative w-full sm:w-72 text-left">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                            <Input
                                placeholder="Filter by Name/Dept..."
                                className="pl-10 h-11 bg-slate-700/50 border-none text-white font-bold text-xs rounded-xl placeholder:text-slate-500 focus:ring-primary/20"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                        </div>
                    </div>
                </CardHeader>
                <CardContent className="p-0 text-left">
                    <div className="max-h-[calc(100vh-350px)] overflow-y-auto scrollbar-hide text-left">
                        <Accordion type="multiple" className="w-full text-left" defaultValue={visitsByYear.length > 0 ? [String(visitsByYear[0][0])] : []}>
                            {visitsByYear.map(([year, yearVisits]) => (
                                <AccordionItem value={year} key={year} className="border-b last:border-0 border-slate-50 text-left">
                                    <AccordionTrigger className="hover:no-underline py-4 px-8 bg-slate-50 hover:bg-slate-100/50 transition-colors text-left">
                                        <div className="flex items-center gap-4 text-left">
                                            <Badge className="bg-slate-800 text-white border-none font-black text-xs px-3 leading-none h-6">{year}</Badge>
                                            <span className="font-black text-xs uppercase tracking-widest text-slate-500 leading-none">{yearVisits.length} AUDITS COMMITTED</span>
                                        </div>
                                    </AccordionTrigger>
                                    <AccordionContent className="p-0 bg-white text-left">
                                        <Table className="text-left">
                                            <TableHeader className="bg-white/50 text-left">
                                                <TableRow className="h-10 hover:bg-transparent text-left">
                                                    <TableHead className="w-16 text-center font-black text-[9px] uppercase border-r">SR.</TableHead>
                                                    <TableHead className="w-32 text-center font-black text-[9px] uppercase border-r text-left">DATE</TableHead>
                                                    <TableHead className="font-black text-[9px] uppercase border-r min-w-[200px] text-left">VISITOR ENTITY</TableHead>
                                                    <TableHead className="font-black text-[9px] uppercase border-r text-left">ORGANIZATION</TableHead>
                                                    <TableHead className="text-center font-black text-[9px] uppercase border-r text-left">EVIDENCE</TableHead>
                                                    <TableHead className="text-right font-black text-[9px] uppercase pr-8 text-left">MANAGE</TableHead>
                                                </TableRow>
                                            </TableHeader>
                                            <TableBody className="bg-white text-left">
                                                {yearVisits.map(visit => (
                                                    <TableRow key={visit.id} className="h-16 hover:bg-primary/5 transition-colors border-slate-50 group text-left">
                                                        <TableCell className="text-center font-black text-slate-400 text-[10px] border-r">#{visit.srNo}</TableCell>
                                                        <TableCell className="text-center font-mono text-[10px] font-black text-slate-500 border-r leading-none">{format(parseISO(visit.date), 'dd-MM-yy')}</TableCell>
                                                        <TableCell className="border-r text-left">
                                                            <div className="flex flex-col text-left">
                                                                <span className="font-black text-xs uppercase text-slate-800 leading-none text-left">{visit.visitorName}</span>
                                                                <span className="text-[8px] font-bold text-slate-400 mt-1 uppercase tracking-widest truncate max-w-[250px] leading-none text-left">{visit.remarks || 'No remarks provided.'}</span>
                                                            </div>
                                                        </TableCell>
                                                        <TableCell className="border-r text-left"><Badge variant="secondary" className="font-black text-[8px] uppercase border-none bg-slate-100 text-slate-600 h-5 leading-none">{visit.department}</Badge></TableCell>
                                                        <TableCell className="text-center border-r text-left">
                                                            {visit.photos && visit.photos.length > 0 ? (
                                                                <div className="inline-flex -space-x-3 text-left">
                                                                    {visit.photos.slice(0, 3).map((p, i) => (
                                                                        <div key={p.id} className="h-8 w-8 rounded-lg border-2 border-white bg-slate-100 overflow-hidden shadow-sm relative" style={{ zIndex: 3 - i }}>
                                                                            <Image src={p.dataUrl} alt="sig" fill className="object-cover" />
                                                                        </div>
                                                                    ))}
                                                                    {visit.photos.length > 3 && (
                                                                        <div className="h-8 w-8 rounded-lg border-2 border-white bg-slate-800 text-white flex items-center justify-center text-[8px] font-black z-0">
                                                                            +{visit.photos.length - 3}
                                                                        </div>
                                                                    )}
                                                                </div>
                                                            ) : <span className="text-[8px] font-black text-slate-300">NONE</span>}
                                                        </TableCell>
                                                        <TableCell className="text-right pr-6">
                                                            <div className="flex justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                                                <Button variant="ghost" size="icon" className="h-8 w-8 text-primary hover:bg-primary/10 rounded-full" onClick={() => setViewingVisit(visit)}><Eye className="h-4 w-4"/></Button>
                                                                <Button variant="ghost" size="icon" className="h-8 w-8 text-green-600 hover:bg-green-50 rounded-full" onClick={() => downloadPdf(visit)}><FileDown className="h-4 w-4"/></Button>
                                                                <Button variant="ghost" size="icon" className="h-8 w-8 text-blue-600 hover:bg-blue-50 rounded-full" onClick={() => { setEditingVisit(visit); }}><Edit className="h-4 w-4"/></Button>
                                                                <AlertDialog>
                                                                    <AlertDialogTrigger asChild>
                                                                        <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:bg-destructive/10 rounded-full"><Trash2 className="h-4 w-4"/></Button>
                                                                    </AlertDialogTrigger>
                                                                    <AlertDialogContent className="rounded-3xl border-none shadow-2xl">
                                                                        <AlertDialogHeader>
                                                                            <AlertDialogTitle className="font-black uppercase tracking-tighter text-destructive text-xl leading-none text-left">Purge Audit Record?</AlertDialogTitle>
                                                                            <AlertDialogDescription className="font-bold text-slate-600 pt-2 leading-relaxed text-left">Permanently erase inspection records for <span className="text-slate-900 font-black">"{visit.visitorName}"</span>? This action is irreversible.</AlertDialogDescription>
                                                                        </AlertDialogHeader>
                                                                        <AlertDialogFooterComponent className="gap-2">
                                                                            <AlertDialogCancel className="font-bold rounded-xl">Cancel</AlertDialogCancel>
                                                                            <AlertDialogAction onClick={() => handleDelete(visit.id)} className="bg-destructive font-black rounded-xl uppercase text-[10px] leading-none">COMMIT DELETE</AlertDialogAction>
                                                                        </AlertDialogFooterComponent>
                                                                    </AlertDialogContent>
                                                                </AlertDialog>
                                                            </div>
                                                        </TableCell>
                                                    </TableRow>
                                                ))}
                                            </TableBody>
                                        </Table>
                                    </AccordionContent>
                                </AccordionItem>
                            ))}
                        </Accordion>
                        {visits.length === 0 && (
                            <div className="text-center py-32 opacity-20 flex flex-col items-center text-left">
                                <Briefcase className="h-20 w-20 mb-4" />
                                <p className="font-black text-xl uppercase tracking-[0.2em] leading-none">Audit Ledger Empty</p>
                            </div>
                        )}
                    </div>
                </CardContent>
                <CardFooter className="bg-slate-50 border-t py-3 flex justify-center">
                    <p className="text-[10px] font-black uppercase text-slate-400 tracking-[0.5em] leading-none">AAM Professional Inspection Protocol v5.0 Active</p>
                </CardFooter>
            </Card>

            {/* FORM DIALOG */}
            <Dialog open={!!editingVisit} onOpenChange={(v) => { if(!v) setEditingVisit(null); }}>
                <DialogContent className="max-w-3xl w-[95vw] rounded-[2.5rem] border-none shadow-2xl overflow-hidden p-0 bg-white">
                    <DialogHeader className="bg-slate-800 text-white p-8">
                        <DialogTitleModal className="text-2xl font-black uppercase tracking-tighter leading-none text-left">
                            {editingVisit === 'new' ? 'New Audit Commitment' : 'Update Visit Record'}
                        </DialogTitleModal>
                        <DialogDescription className="text-slate-400 font-bold uppercase text-[10px] tracking-widest mt-0.5 leading-none text-left">Official Facility Surveillance Terminal</DialogDescription>
                    </DialogHeader>
                    <div className="p-8 pt-4">
                        <VisitForm onSave={handleSave} onCancel={() => setEditingVisit(null)} visitToEdit={typeof editingVisit === 'object' ? editingVisit : null} />
                    </div>
                </DialogContent>
            </Dialog>
            
            {/* VIEW DIALOG - NEW DESIGN */}
            <Dialog open={!!viewingVisit} onOpenChange={() => setViewingVisit(null)}>
                 <DialogContent className="max-w-4xl w-[95vw] rounded-[2.5rem] border-none shadow-2xl p-0 overflow-hidden bg-white text-left">
                     <DialogHeader className="bg-slate-800 text-white p-8 space-y-1 text-left">
                        <div className="flex justify-between items-start text-left">
                            <div className="flex flex-col text-left">
                                <p className="text-primary font-black uppercase text-[9px] tracking-[0.3em] leading-none text-left">OFFICIAL INSPECTION VOUCHER</p>
                                <DialogTitleModal className="text-3xl font-black uppercase tracking-tighter leading-none mt-2 text-left">{viewingVisit?.visitorName}</DialogTitleModal>
                                <p className="text-primary font-bold uppercase text-[10px] tracking-widest mt-1 text-left">{viewingVisit?.department}</p>
                            </div>
                            <Button size="icon" variant="ghost" className="text-white hover:bg-white/10 rounded-full h-10 w-10" onClick={() => setViewingVisit(null)}><X/></Button>
                        </div>
                    </DialogHeader>
                    {viewingVisit && (
                        <div className="flex-1 h-full flex flex-col text-left">
                            <ScrollArea className="max-h-[60vh] overflow-y-auto p-8 scrollbar-hide text-left">
                                <div className="space-y-10 text-left">
                                    <div className="grid grid-cols-2 gap-6 text-left">
                                        <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 shadow-inner space-y-1 text-center">
                                            <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest leading-none">RECORD INDEX ID</p>
                                            <p className="text-sm font-black text-slate-800 uppercase leading-none mt-1">{viewingVisit.year}-{viewingVisit.srNo}</p>
                                        </div>
                                        <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 shadow-inner space-y-1 text-center">
                                            <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest leading-none">TIMESTAMP</p>
                                            <p className="text-sm font-black text-primary uppercase leading-none mt-1">{format(parseISO(viewingVisit.date), 'dd MMMM yyyy')}</p>
                                        </div>
                                    </div>

                                    {viewingVisit.remarks && (
                                        <div className="p-6 bg-slate-50 rounded-3xl border border-slate-100 shadow-inner text-left">
                                            <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2 leading-none text-left">FINAL AUDIT REMARKS</p>
                                            <p className="text-sm font-medium text-slate-700 leading-relaxed italic text-left">"{viewingVisit.remarks}"</p>
                                        </div>
                                    )}

                                    <div className="space-y-4 text-left">
                                        <h4 className="font-black text-xs uppercase tracking-widest text-slate-800 flex items-center gap-2 leading-none text-left">
                                            <ImageIcon className="h-4 w-4 text-primary" /> Verified Evidence Log
                                        </h4>
                                        {viewingVisit.photos && viewingVisit.photos.length > 0 ? (
                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-left">
                                                {viewingVisit.photos.map(photo => (
                                                    <div key={photo.id} className="relative aspect-video rounded-3xl overflow-hidden border-4 border-white shadow-xl group text-left">
                                                        <Image src={photo.dataUrl} alt="Visit Photo" fill className="object-cover transition-transform group-hover:scale-110 duration-500" />
                                                        <div className="absolute inset-0 bg-slate-900/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center backdrop-blur-[2px]">
                                                            <Button size="icon" variant="secondary" className="rounded-full shadow-2xl h-8 w-8" onClick={() => {
                                                                const link = document.createElement('a');
                                                                link.href = photo.dataUrl;
                                                                link.download = `Evidence_${viewingVisit.visitorName.replace(/\s/g, '_')}.jpg`;
                                                                link.click();
                                                            }}><Download className="h-4 w-4"/></Button>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        ) : (
                                            <div className="p-16 text-center border-2 border-dashed rounded-[2.5rem] opacity-20 font-black uppercase text-xs tracking-widest leading-none">No Visual Documentation Indexed</div>
                                        )}
                                    </div>
                                </div>
                            </ScrollArea>
                            <DialogFooter className="p-6 bg-slate-50 border-t flex flex-row gap-3 rounded-b-[2.5rem]">
                                <Button variant="outline" onClick={() => viewingVisit && downloadPdf(viewingVisit)} className="flex-1 font-black text-[9px] uppercase h-12 rounded-2xl border-2 shadow-sm leading-none"><FileDown className="mr-2 h-4 w-4 text-primary"/>EXPORT VOUCHER</Button>
                                <Button className="flex-1 font-black uppercase tracking-widest h-12 text-[10px] rounded-2xl shadow-xl shadow-primary/30 leading-none" onClick={() => setViewingVisit(null)}>CLOSE TERMINAL</Button>
                            </DialogFooter>
                        </div>
                    )}
                </DialogContent>
            </Dialog>
            <div className="text-center py-10 opacity-20 text-left">
                <p className="text-[10px] font-black uppercase tracking-[0.5em] leading-none text-center">Official Audit Terminal Protocol v5.0 Active</p>
            </div>
        </div>
    )
}
