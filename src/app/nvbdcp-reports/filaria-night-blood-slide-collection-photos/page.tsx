
"use client";

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useToast } from '@/hooks/use-toast';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ArrowLeft, PlusCircle, Trash2, Edit, Save, X, FileUp, Download, Eye, ScrollText, Camera, FolderOpen, SwitchCamera, Upload, Search, Calendar, ChevronRight, FileDown, MoreHorizontal, ShieldCheck, ClipboardList, Activity, UserCheck, ImageIcon, MapPinned } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { format, getYear, getMonth, parseISO, isValid } from 'date-fns';
import type { FilariaNightBloodSlideCollection, MediaItem } from '@/lib/types';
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
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import { Separator } from '@/components/ui/separator';
import Webcam from 'react-webcam';
import { useAppContext } from '@/context/app-context';
import SetupScreen from '@/components/setup-screen';
import { Loader } from '@/components/loader';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { addFontAndSet } from '@/lib/fonts/PTSans-Regular-normal';
import { cn } from '@/lib/utils';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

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
                <DialogTitleModal>Take Photo</DialogTitleModal>
            </DialogHeader>
            <div className="relative">
                <Webcam 
                    audio={false} 
                    ref={webcamRef} 
                    screenshotFormat="image/jpeg" 
                    videoConstraints={videoConstraints} 
                    className="w-full h-auto" 
                    onUserMediaError={() => toast({ variant: 'destructive', title: 'Camera Access Error', description: 'Please check permissions.'})}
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

const FilariaCollectionForm = ({ onSave, onCancel, collectionToEdit, faliyas }: { onSave: (data: Omit<FilariaNightBloodSlideCollection, 'id' | 'year' | 'month' | 'srNo' | 'aamCentreId' | 'aamCentreName'>) => void, onCancel: () => void, collectionToEdit?: FilariaNightBloodSlideCollection | null, faliyas: string[] }) => {
    const [date, setDate] = useState(collectionToEdit?.date ? format(parseISO(collectionToEdit.date), 'yyyy-MM-dd') : format(new Date(), 'yyyy-MM-dd'));
    const [placeConduct, setPlaceConduct] = useState(collectionToEdit?.placeConduct || '');
    const [faliyaName, setFaliyaName] = useState(collectionToEdit?.faliyaName || '');
    const [generatedAddress, setGeneratedAddress] = useState(collectionToEdit?.generatedAddress || '');
    const [totalSlides, setTotalSlides] = useState<number>(collectionToEdit?.totalSlides || 0);
    const [localSlides, setLocalSlides] = useState<number>(collectionToEdit?.localSlides || 0);
    const [migrantSlides, setMigrantSlides] = useState<number>(collectionToEdit?.migrantSlides || 0);
    const [positiveSlides, setPositiveSlides] = useState<number>(collectionToEdit?.positiveSlides || 0);
    const [photos, setPhotos] = useState<MediaItem[]>(collectionToEdit?.photos || []);
    const [uploadProgress, setUploadProgress] = useState<Record<string, number>>({});
    const [showCamera, setShowCamera] = useState(false);
    
    const fileInputRef = useRef<HTMLInputElement>(null);
    const { toast } = useToast();

    useEffect(() => {
        const addressParts = [];
        if (placeConduct) addressParts.push(placeConduct);
        if (faliyaName) addressParts.push(faliyaName);
        setGeneratedAddress(addressParts.join(', '));
    }, [placeConduct, faliyaName]);

    useEffect(() => {
        setTotalSlides(Number(localSlides) + Number(migrantSlides));
    }, [localSlides, migrantSlides]);

    const processPhoto = async (fileOrDataUrl: File | string) => {
        const tempId = `temp-${Date.now()}`;
        setUploadProgress(prev => ({ ...prev, [tempId]: 0 }));
        const placeholder: MediaItem = { id: tempId, type: 'image', dataUrl: '', updatedAt: new Date().toISOString(), progress: 0 };
        setPhotos(prev => [...prev, placeholder]);

        try {
            const isDataUrl = typeof fileOrDataUrl === 'string';
            const fileToCompress = isDataUrl ? await imageCompression.dataUrltoFile(fileOrDataUrl, `nbs-${Date.now()}.jpg`) : fileOrDataUrl;

            const compressedFile = await imageCompression(fileToCompress, {
                maxSizeMB: 0.15, maxWidthOrHeight: 1024, useWebWorker: true,
                onProgress: p => setUploadProgress(prev => ({ ...prev, [tempId]: p }))
            });
            const dataUrl = await imageCompression.getDataUrlFromFile(compressedFile);
            const finalPhoto: MediaItem = { ...placeholder, id: `photo-${Date.now()}-${Math.random()}`, dataUrl, progress: 100 };
            setPhotos(prev => prev.map(p => p.id === tempId ? finalPhoto : p));
        } catch (error) {
            toast({ variant: 'destructive', title: 'Error' });
            setPhotos(prev => prev.filter(p => p.id !== tempId));
        }
    };

    const handleSave = () => {
        if (!date || !placeConduct) {
            toast({ variant: 'destructive', title: 'Required Fields' });
            return;
        }
        onSave({
            date: new Date(date).toISOString(),
            placeConduct,
            faliyaName,
            generatedAddress,
            localSlides: Number(localSlides),
            migrantSlides: Number(migrantSlides),
            totalSlides: Number(totalSlides),
            positiveSlides: Number(positiveSlides),
            photos: photos.filter(p => !!p.dataUrl),
        });
    }

    return (
        <div className="space-y-6 max-h-[80vh] overflow-y-auto p-1 pr-4 scrollbar-hide">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-1.5">
                    <Label className="text-[10px] font-black uppercase text-slate-500 ml-1 leading-none">Collection Date *</Label>
                    <Input type="date" value={date} onChange={e => setDate(e.target.value)} className="h-11 font-bold border-slate-200" />
                </div>
                <div className="space-y-1.5">
                    <Label className="text-[10px] font-black uppercase text-slate-500 ml-1 leading-none">Faliya (Area) *</Label>
                    <Select value={faliyaName} onValueChange={setFaliyaName}>
                        <SelectTrigger className="h-11 font-bold border-slate-200"><SelectValue placeholder="Select Area" /></SelectTrigger>
                        <SelectContent className="rounded-xl">
                            {faliyas.map(f => <SelectItem key={f} value={f} className="font-bold">{f}</SelectItem>)}
                        </SelectContent>
                    </Select>
                </div>
            </div>
            <div className="space-y-1.5">
                <Label className="text-[10px] font-black uppercase text-slate-500 ml-1 leading-none">Exact Conduct Location</Label>
                <Input value={placeConduct} onChange={e => setPlaceConduct(e.target.value)} className="h-11 font-black uppercase border-slate-200" placeholder="e.g., Near Primary School" />
            </div>

            <Separator />

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-6 bg-slate-100 rounded-[2rem] border-2 border-slate-200 shadow-inner">
                <div className="space-y-1.5"><Label className="text-[9px] font-black uppercase">Local</Label><Input type="number" value={localSlides} onChange={e => setLocalSlides(Number(e.target.value))} className="bg-white font-black text-lg h-10" /></div>
                <div className="space-y-1.5"><Label className="text-[9px] font-black uppercase">Migrant</Label><Input type="number" value={migrantSlides} onChange={e => setMigrantSlides(Number(e.target.value))} className="bg-white font-black text-lg h-10" /></div>
                <div className="space-y-1.5"><Label className="text-[9px] font-black uppercase text-primary">Total</Label><Input type="number" value={totalSlides} readOnly className="bg-primary/10 border-primary/20 text-primary font-black text-lg h-10 shadow-sm" /></div>
                <div className="space-y-1.5"><Label className="text-[9px] font-black uppercase text-rose-600">Positive</Label><Input type="number" value={positiveSlides} onChange={e => setPositiveSlides(Number(e.target.value))} className="bg-rose-50 border-rose-200 text-rose-600 font-black text-lg h-10" /></div>
            </div>

            <div className="space-y-4">
                <div className="flex items-center justify-between">
                    <Label className="text-[10px] font-black uppercase text-slate-500 tracking-widest leading-none">Photographic Evidence</Label>
                    <span className="text-[9px] font-black text-primary bg-primary/5 px-2 py-0.5 rounded-full border border-primary/10 leading-none">{photos.length} ASSETS LOGGED</span>
                </div>
                <div className="flex gap-3">
                    <Button type="button" variant="outline" className="h-11 font-black uppercase text-[10px] flex-1 bg-white border-2" onClick={() => fileInputRef.current?.click()}><Upload className="mr-2 h-4 w-4 text-primary"/>Upload photos</Button>
                    <Button type="button" variant="outline" className="h-11 font-black uppercase text-[10px] flex-1 bg-white border-2" onClick={() => setShowCamera(true)}><Camera className="mr-2 h-4 w-4 text-primary"/>Live Capture</Button>
                </div>
                <input type="file" ref={fileInputRef} multiple className="hidden" accept="image/*" onChange={e => e.target.files && Array.from(e.target.files).forEach(processPhoto)} />
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 mt-4">
                    {photos.map(photo => (
                        <div key={photo.id} className="relative aspect-video group border-2 border-slate-100 rounded-2xl overflow-hidden shadow-sm bg-white p-1">
                            {photo.dataUrl ? (
                                <Image src={photo.dataUrl} alt="Evidence" fill className="object-cover rounded-xl" />
                            ) : (
                                <div className="flex flex-col items-center justify-center h-full gap-2">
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
                <Button variant="ghost" onClick={onCancel} className="font-black uppercase text-xs text-slate-500">Discard</Button>
                <Button onClick={handleSave} className="font-black uppercase tracking-widest shadow-xl shadow-primary/30 h-12 px-12 rounded-2xl">COMMIT COLLECTION</Button>
            </DialogFooter>

            {showCamera && <Dialog open={showCamera} onOpenChange={setShowCamera}><CameraCapture onCapture={processAndSet => { processPhoto(processAndSet); setShowCamera(false); }} onCancel={() => setShowCamera(false)} /></Dialog>}
        </div>
    );
};

export default function FilariaNightBloodSlideCollectionPhotosPage() {
    const { settings, isInitialSetup } = useAppContext();
    const [collections, setCollections] = useState<FilariaNightBloodSlideCollection[]>([]);
    const [isDataLoaded, setIsDataLoaded] = useState(false);
    const [editingCollection, setEditingCollection] = useState<FilariaNightBloodSlideCollection | 'new' | null>(null);
    const [viewingCollection, setViewingCollection] = useState<FilariaNightBloodSlideCollection | null>(null);
    const [searchTerm, setSearchTerm] = useState('');
    const router = useRouter();
    const { toast } = useToast();

    const faliyas = useMemo(() => settings.faliyas.map(f => f.name), [settings.faliyas]);

    const STORAGE_KEY = useMemo(() => {
        if (!settings.aamCentreId) return null;
        return `filaria_collections_photos_${settings.aamCentreId}`;
    }, [settings.aamCentreId]);


     useEffect(() => {
        if (isInitialSetup || !STORAGE_KEY) return;
        try {
            const savedCollections = localStorage.getItem(STORAGE_KEY);
            if (savedCollections) setCollections(JSON.parse(savedCollections));
        } catch (error) { console.error(error); }
        setIsDataLoaded(true);
    }, [isInitialSetup, STORAGE_KEY]);

    useEffect(() => {
        if (!isDataLoaded || !STORAGE_KEY) return;
        localStorage.setItem(STORAGE_KEY, JSON.stringify(collections));
    }, [collections, isDataLoaded, STORAGE_KEY]);


    const reassignSrNos = (list: FilariaNightBloodSlideCollection[]): FilariaNightBloodSlideCollection[] => {
        const sorted = list.sort((a,b) => new Date(a.date).getTime() - new Date(b.date).getTime());
        return sorted.map((item, index) => ({ ...item, srNo: index + 1 }));
    };

    const handleSave = (data: Omit<FilariaNightBloodSlideCollection, 'id' | 'year' | 'month' | 'srNo' | 'aamCentreId' | 'aamCentreName'>) => {
        const collectionDate = parseISO(data.date);
        const year = getYear(collectionDate);
        const month = getMonth(collectionDate);
        
        if (editingCollection && typeof editingCollection === 'object') {
            setCollections(prev => reassignSrNos((prev || []).map(c => c.id === editingCollection.id ? { ...c, ...data, year, month } as FilariaNightBloodSlideCollection : c)));
            toast({ title: "Collection Updated" });
        } else {
            const newCollection: FilariaNightBloodSlideCollection = { ...data, id: `fnbsc-${Date.now()}`, year, month, srNo: 0, aamCentreId: settings.aamCentreId!, aamCentreName: settings.aamCentreName! } as FilariaNightBloodSlideCollection;
            setCollections(prev => reassignSrNos([...(prev || []), newCollection]));
            toast({ title: "New Activity Commited" });
        }
        setEditingCollection(null);
    };

    const handleDelete = (id: string) => {
        setCollections(prev => reassignSrNos((prev || []).filter(c => c.id !== id)));
        toast({ title: "Record Deleted", variant: 'destructive' });
    };

    const collectionsByYear = useMemo(() => {
        const grouped: { [year: number]: FilariaNightBloodSlideCollection[] } = {};
        const filtered = (collections || []).filter(c => 
            c.placeConduct.toLowerCase().includes(searchTerm.toLowerCase()) || 
            c.faliyaName?.toLowerCase().includes(searchTerm.toLowerCase())
        );
        filtered.forEach(c => {
            const year = c.year || getYear(parseISO(c.date));
            if (!grouped[year]) grouped[year] = [];
            grouped[year].push(c);
        });
        return Object.entries(grouped).sort(([yearA], [yearB]) => Number(yearB) - Number(yearA));
    }, [collections, searchTerm]);
    
    const handleExport = (formatType: 'pdf' | 'excel', collection?: FilariaNightBloodSlideCollection) => {
        const target = collection ? [collection] : collections;
        const filename = collection ? `NBS_AUDIT_${collection.id}` : `NBS_REGISTRY_${settings.aamCentreName.replace(/\s/g, '_')}`;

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
            doc.text("NIGHT BLOOD SLIDE COLLECTION LOG", pageWidth / 2, 15, { align: 'center' });
            doc.setFontSize(10).setFont('helvetica', 'normal').setTextColor(100);
            doc.text(`${settings.aamCentreName.toUpperCase()} | PHC: ${settings.phcName}`, pageWidth / 2, 22, { align: 'center' });

            (doc as any).autoTable({
                startY: 30,
                head: [['SR.', 'DATE', 'LOCATION', 'LOCAL', 'MIGRANT', 'TOTAL', 'POSITIVE']],
                body: target.map(c => [
                    c.srNo, 
                    format(parseISO(c.date), 'dd-MM-yy'), 
                    (c.generatedAddress || c.placeConduct).toUpperCase(),
                    c.localSlides, c.migrantSlides, c.totalSlides, c.positiveSlides
                ]),
                theme: 'grid',
                headStyles: { fillColor: [30, 41, 59], fontSize: 9, halign: 'center' },
                styles: { fontSize: 8, font: 'helvetica', halign: 'center' },
                columnStyles: { 2: { halign: 'left', cellWidth: 50 }, 6: { fontStyle: 'bold', textColor: [220, 38, 38] } }
            });
            doc.save(`${filename}.pdf`);
        } else {
            const worksheet = XLSX.utils.json_to_sheet(target.map(c => ({
                SR: c.srNo, DATE: format(parseISO(c.date), 'dd-MM-yyyy'), PLACE: c.placeConduct, LOCAL: c.localSlides, MIGRANT: c.migrantSlides, TOTAL: c.totalSlides, POSITIVE: c.positiveSlides
            })));
            const workbook = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(workbook, worksheet, "NBS_Log");
            XLSX.writeFile(workbook, `${filename}.xlsx`);
        }
        toast({ title: 'Export Successful' });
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
                        <h2 className="text-3xl font-black tracking-tighter uppercase text-slate-800 leading-none">NBS Portal</h2>
                        <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.3em] opacity-60 mt-0.5 leading-none">Night Blood Slide Documentation Registry</p>
                    </div>
                </div>
                <div className="flex gap-2 w-full md:w-auto">
                    <Badge variant="outline" className="h-11 px-4 border-2 border-primary/20 bg-white flex items-center gap-2">
                        <ShieldCheck className="h-4 w-4 text-primary" />
                        <span className="font-black text-[10px] uppercase tracking-widest text-slate-600">Protocol v5.0 Active</span>
                    </Badge>
                    <Button onClick={() => setEditingCollection('new')} className="font-black uppercase tracking-widest shadow-xl shadow-primary/30 h-11 px-8 rounded-2xl leading-none">
                        <PlusCircle className="mr-2 h-4 w-4"/>INDEX NEW ACTIVITY
                    </Button>
                </div>
            </div>

            <Card className="border-none shadow-xl rounded-[2rem] overflow-hidden bg-white">
                <CardHeader className="bg-slate-800 text-white p-8">
                    <div className="flex flex-col sm:flex-row justify-between items-center gap-6">
                        <div className="flex items-center gap-4">
                            <div className="h-14 w-14 rounded-2xl bg-primary/10 flex items-center justify-center text-primary border border-primary/20 shadow-inner">
                                <Activity className="h-8 w-8" />
                            </div>
                            <div>
                                <CardTitle className="text-2xl font-black uppercase tracking-tight">Activity Audit Log</CardTitle>
                                <CardDescription className="text-slate-400 font-bold uppercase text-[9px] tracking-widest mt-1">Official surveillance documentation ledger</CardDescription>
                            </div>
                        </div>
                        <div className="relative w-full sm:w-72">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                            <Input
                                placeholder="Filter by Location..."
                                className="pl-10 h-11 bg-slate-700/50 border-none text-white font-bold text-xs rounded-xl placeholder:text-slate-500 focus:ring-primary/20"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                        </div>
                    </div>
                </CardHeader>
                <CardContent className="p-0">
                    <div className="overflow-x-auto scrollbar-hide">
                        <Accordion type="multiple" className="w-full" defaultValue={collectionsByYear.length > 0 ? [String(collectionsByYear[0][0])] : []}>
                            {collectionsByYear.map(([year, yearCollections]) => (
                                <AccordionItem value={year} key={year} className="border-b last:border-0 border-slate-50">
                                    <AccordionTrigger className="hover:no-underline py-4 px-8 bg-slate-50 hover:bg-slate-100/50 transition-colors">
                                        <div className="flex items-center gap-4">
                                            <Badge className="bg-slate-800 text-white border-none font-black text-xs px-3">{year}</Badge>
                                            <span className="font-black text-xs uppercase tracking-widest text-slate-500">{yearCollections.length} RECORDS COMMITTED</span>
                                        </div>
                                    </AccordionTrigger>
                                    <AccordionContent className="p-0">
                                        <Table>
                                            <TableHeader className="bg-white/50">
                                                <TableRow className="h-10">
                                                    <TableHead className="w-16 text-center font-black text-[9px] uppercase border-r">SR.</TableHead>
                                                    <TableHead className="w-32 text-center font-black text-[9px] uppercase border-r">DATE</TableHead>
                                                    <TableHead className="font-black text-[9px] uppercase border-r min-w-[200px]">LOCALE IDENTITY</TableHead>
                                                    <TableHead className="text-center font-black text-[9px] uppercase border-r">SLIDES (L/M)</TableHead>
                                                    <TableHead className="text-center font-black text-[9px] uppercase border-r text-primary">TOTAL</TableHead>
                                                    <TableHead className="text-center font-black text-[9px] uppercase border-r text-rose-600">POS.</TableHead>
                                                    <TableHead className="text-right font-black text-[9px] uppercase pr-8">MANAGE</TableHead>
                                                </TableRow>
                                            </TableHeader>
                                            <TableBody className="bg-white">
                                                {yearCollections.map(collection => (
                                                    <TableRow key={collection.id} className="h-16 hover:bg-primary/5 transition-colors border-slate-50 group">
                                                        <TableCell className="text-center font-black text-slate-400 text-[10px] border-r">#{collection.srNo}</TableCell>
                                                        <TableCell className="text-center font-mono text-[10px] font-black text-slate-500 border-r leading-none">{format(parseISO(collection.date), 'dd-MM-yy')}</TableCell>
                                                        <TableCell className="border-r">
                                                            <div className="flex flex-col">
                                                                <span className="font-black text-xs uppercase text-slate-800 leading-none">{collection.placeConduct}</span>
                                                                <span className="text-[8px] font-bold text-slate-400 uppercase tracking-widest leading-none truncate max-w-[200px]">{collection.faliyaName}</span>
                                                            </div>
                                                        </TableCell>
                                                        <TableCell className="text-center font-bold text-[10px] border-r text-slate-600 leading-none">{collection.localSlides} / {collection.migrantSlides}</TableCell>
                                                        <TableCell className="text-center font-black text-[11px] border-r text-primary leading-none">{collection.totalSlides}</TableCell>
                                                        <TableCell className="text-center border-r">
                                                            <Badge className={cn(
                                                                "font-black text-[10px] h-5 border-none shadow-sm px-3",
                                                                collection.positiveSlides > 0 ? "bg-rose-600 text-white animate-pulse" : "bg-slate-100 text-slate-400"
                                                            )}>
                                                                {collection.positiveSlides}
                                                            </Badge>
                                                        </TableCell>
                                                        <TableCell className="text-right pr-6">
                                                            <div className="flex justify-end gap-1">
                                                                <Button variant="ghost" size="icon" className="h-8 w-8 text-primary hover:bg-primary/10 rounded-full" onClick={() => setViewingCollection(collection)}><Eye className="h-4 w-4"/></Button>
                                                                <Button variant="ghost" size="icon" className="h-8 w-8 text-green-600 hover:bg-green-50 rounded-full" onClick={() => handleExport('pdf', collection)}><FileDown className="h-4 w-4"/></Button>
                                                                <Button variant="ghost" size="icon" className="h-8 w-8 text-blue-600 hover:bg-blue-50 rounded-full" onClick={() => setEditingCollection(collection)}><Edit className="h-4 w-4"/></Button>
                                                                <AlertDialog>
                                                                    <AlertDialogTrigger asChild>
                                                                        <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:bg-destructive/10 rounded-full"><Trash2 className="h-4 w-4"/></Button>
                                                                    </AlertDialogTrigger>
                                                                    <AlertDialogContent className="rounded-3xl border-none shadow-2xl">
                                                                        <AlertDialogHeader>
                                                                            <AlertDialogTitle className="font-black uppercase tracking-tighter text-destructive text-xl leading-none">Purge Collection Record?</AlertDialogTitle>
                                                                            <AlertDialogDescription className="font-bold text-slate-600 pt-2 leading-relaxed">Permanently erase surveillance data for <span className="text-slate-900 font-black">"{collection.placeConduct}"</span>? This action is irreversible.</AlertDialogDescription>
                                                                        </AlertDialogHeader>
                                                                        <AlertDialogFooterComponent>
                                                                            <AlertDialogCancel className="font-bold rounded-xl">Cancel</AlertDialogCancel>
                                                                            <AlertDialogAction onClick={() => handleDelete(collection.id)} className="bg-destructive font-black rounded-xl uppercase text-[10px]">PURGE</AlertDialogAction>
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
                        {collections.length === 0 && (
                            <div className="text-center py-32 opacity-20 flex flex-col items-center">
                                <ScrollText className="h-20 w-20 mb-4" />
                                <p className="font-black text-xl uppercase tracking-tighter">No Activity Logged</p>
                            </div>
                        )}
                    </div>
                </CardContent>
                <CardFooter className="bg-slate-50 border-t p-6 flex justify-center">
                    <p className="text-[10px] font-black uppercase text-slate-400 tracking-[0.5em]">Official NBS Identification Protocol v5.0 Active</p>
                </CardFooter>
            </Card>

            {/* DIALOGS */}
            <Dialog open={!!editingCollection} onOpenChange={(v) => { if(!v) setEditingCollection(null); }}>
                <DialogContent className="max-w-3xl rounded-[2rem] border-none shadow-2xl overflow-hidden p-0 bg-white">
                    <DialogHeader className="bg-slate-800 text-white p-8">
                        <DialogTitleModal className="text-3xl font-black uppercase tracking-tighter leading-none">{editingCollection === 'new' ? 'New Audit Documentation' : 'Update Activity Record'}</DialogTitleModal>
                        <DialogDescription className="text-slate-400 font-bold uppercase text-[10px] tracking-widest mt-1">Official NBS Surveillance Entry Terminal</DialogDescription>
                    </DialogHeader>
                    <div className="p-8 pt-4">
                        <FilariaCollectionForm onSave={handleSave} onCancel={() => setEditingCollection(null)} collectionToEdit={typeof editingCollection === 'object' ? editingCollection : null} faliyas={faliyas} />
                    </div>
                </DialogContent>
            </Dialog>

            <Dialog open={!!viewingCollection} onOpenChange={() => setViewingCollection(null)}>
                <DialogContent className="max-w-4xl rounded-[2.5rem] border-none shadow-2xl p-0 overflow-hidden bg-white">
                    <DialogHeader className="bg-slate-800 text-white p-8 space-y-1 text-left">
                        <div className="flex justify-between items-start">
                            <div className="flex flex-col">
                                <p className="text-primary font-black uppercase text-[9px] tracking-[0.3em] leading-none">NBS SATELLITE AUDIT</p>
                                <DialogTitleModal className="text-3xl font-black uppercase tracking-tighter leading-none mt-2">{viewingCollection?.placeConduct}</DialogTitleModal>
                                <p className="text-primary font-bold uppercase text-xs tracking-widest mt-1">{viewingCollection?.date ? format(parseISO(viewingCollection.date), 'dd MMMM yyyy') : ''}</p>
                            </div>
                            <Button size="icon" variant="ghost" className="text-white hover:bg-white/10 rounded-full h-10 w-10" onClick={() => setViewingCollection(null)}><X/></Button>
                        </div>
                    </DialogHeader>
                    {viewingCollection && (
                        <div className="flex-1 h-full flex flex-col">
                            <ScrollArea className="max-h-[60vh] overflow-y-auto p-8 scrollbar-hide">
                                <div className="space-y-10">
                                    <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                                        <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 shadow-inner text-center space-y-1">
                                            <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest leading-none">LOCAL SLIDES</p>
                                            <p className="text-xl font-black text-slate-800 leading-none py-1">{viewingCollection.localSlides}</p>
                                        </div>
                                        <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 shadow-inner text-center space-y-1">
                                            <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest leading-none">MIGRANT SLIDES</p>
                                            <p className="text-xl font-black text-slate-800 leading-none py-1">{viewingCollection.migrantSlides}</p>
                                        </div>
                                        <div className="p-4 bg-primary/5 rounded-2xl border-2 border-primary/10 text-center space-y-1">
                                            <p className="text-[8px] font-black text-primary uppercase tracking-widest leading-none">GRAND TOTAL</p>
                                            <p className="text-2xl font-black text-primary leading-none py-1">{viewingCollection.totalSlides}</p>
                                        </div>
                                        <div className="p-4 bg-rose-50 rounded-2xl border-2 border-rose-100 text-center space-y-1">
                                            <p className="text-[8px] font-black text-rose-600 uppercase tracking-widest leading-none">POSITIVE DETECTED</p>
                                            <p className="text-xl font-black text-rose-600 leading-none py-1">{viewingCollection.positiveSlides}</p>
                                        </div>
                                    </div>

                                    <div className="p-6 bg-slate-50 rounded-[2rem] border border-slate-100 space-y-4">
                                        <h4 className="font-black text-xs uppercase tracking-widest text-slate-800 flex items-center gap-2 leading-none">
                                            <MapPinned className="h-4 w-4 text-primary" /> Locale Identification
                                        </h4>
                                        <p className="text-xs font-bold text-slate-700 leading-relaxed uppercase">{viewingCollection.generatedAddress}</p>
                                        {viewingCollection.remarks && (
                                            <>
                                                <Separator className="my-2 opacity-50" />
                                                <p className="text-[11px] font-medium text-slate-500 italic mt-2">"{viewingCollection.remarks}"</p>
                                            </>
                                        )}
                                    </div>

                                    <div className="space-y-4">
                                        <h4 className="font-black text-xs uppercase tracking-widest text-slate-800 flex items-center gap-2 leading-none">
                                            <ImageIcon className="h-4 w-4 text-primary" /> Verified Evidence Log
                                        </h4>
                                        {viewingCollection.photos && viewingCollection.photos.length > 0 ? (
                                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                                                {viewingCollection.photos.map(photo => (
                                                    <div key={photo.id} className="relative aspect-video rounded-3xl overflow-hidden border-4 border-white shadow-xl group">
                                                        <Image src={photo.dataUrl} alt="NBS Photo" fill className="object-cover transition-transform group-hover:scale-110 duration-500"/>
                                                        <div className="absolute inset-0 bg-slate-900/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center backdrop-blur-[2px]">
                                                            <Button size="icon" variant="secondary" className="rounded-full shadow-2xl h-8 w-8" onClick={() => {
                                                                const link = document.createElement('a');
                                                                link.href = photo.dataUrl;
                                                                link.download = `NBS_Evidence_${viewingCollection.placeConduct.replace(/\s/g, '_')}.jpg`;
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
                                <Button variant="outline" onClick={() => viewingCollection && handleExport('pdf', viewingCollection)} className="flex-1 font-black text-[9px] uppercase h-12 rounded-2xl border-2 shadow-sm leading-none"><FileDown className="mr-2 h-4 w-4 text-primary"/>EXPORT VOUCHER</Button>
                                <Button className="flex-1 font-black uppercase tracking-widest h-12 text-[10px] rounded-2xl shadow-xl shadow-primary/30 leading-none" onClick={() => setViewingCollection(null)}>CLOSE TERMINAL</Button>
                            </DialogFooter>
                        </div>
                    )}
                </DialogContent>
            </Dialog>
        </div>
    );
}
