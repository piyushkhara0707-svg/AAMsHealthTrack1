
"use client";

import React, { useState, useMemo, useRef, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowLeft, PlusCircle, Save, Search, Eye, Edit, Trash2, ShieldCheck, ClipboardList, Activity, Waves, MapPin, CheckCircle2, AlertCircle, X, Archive, FileDown, MoreHorizontal, User, History, ChevronDown, Navigation, Camera, Upload, FolderOpen } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useToast } from '@/hooks/use-toast';
import { useAppContext } from '@/context/app-context';
import type { FishRelease, FishFollowUp, Faliya, MediaItem } from '@/lib/types';
import { format, parseISO, getYear, isValid } from 'date-fns';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle as DialogTitleModal, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { ScrollArea } from '@/components/ui/scroll-area';
import Image from 'next/image';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import { addFontAndSet } from '@/lib/fonts/PTSans-Regular-normal';
import { cn } from '@/lib/utils';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter as AlertDialogFooterComponent, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Loader } from '@/components/loader';
import Link from 'next/link';
import SetupScreen from '@/components/setup-screen';
import imageCompression from 'browser-image-compression';
import { Progress } from '@/components/ui/progress';
import Webcam from 'react-webcam';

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
                    <Button variant="ghost" className="text-white hover:bg-white/10" size="icon" onClick={() => setFacingMode(p => p === 'user' ? 'environment' : 'user')}><SwitchCamera className="h-5 w-5"/></Button>
                    <Button className="font-black uppercase tracking-widest bg-primary px-8" onClick={capture}>CAPTURE</Button>
                </div>
            </div>
        </DialogContent>
    )
};

const FishReleaseForm = ({ onSave, onCancel, releaseToEdit, faliyas }: { onSave: (data: any) => void, onCancel: () => void, releaseToEdit?: FishRelease | null, faliyas: Faliya[] }) => {
    const [formData, setFormData] = useState(releaseToEdit ? {
        ...releaseToEdit,
        releaseDate: format(parseISO(releaseToEdit.releaseDate), 'yyyy-MM-dd')
    } : {
        releaseDate: format(new Date(), 'yyyy-MM-dd'),
        faliyaName: '',
        address: '',
        latitude: '',
        longitude: '',
        photos: []
    });

    const [uploadProgress, setUploadProgress] = useState<Record<string, number>>({});
    const [showCamera, setShowCamera] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const { toast } = useToast();

    const handleGetLocation = () => {
        if (navigator.geolocation) {
            toast({ title: "Capturing Coordinates..." });
            navigator.geolocation.getCurrentPosition(
                (pos) => {
                    setFormData(prev => ({ ...prev, latitude: String(pos.coords.latitude), longitude: String(pos.coords.longitude) }));
                    toast({ title: "GPS Synced Successfully" });
                },
                (err) => toast({ variant: 'destructive', title: "GPS Error", description: "Could not fetch location automatically." })
            );
        }
    };

    const processPhoto = async (fileOrDataUrl: File | string) => {
        const tempId = `temp-${Date.now()}`;
        setUploadProgress(prev => ({ ...prev, [tempId]: 0 }));
        
        try {
            const isDataUrl = typeof fileOrDataUrl === 'string';
            const fileToCompress = isDataUrl ? await imageCompression.dataUrltoFile(fileOrDataUrl, `fish-${Date.now()}.jpg`) : fileOrDataUrl;

            const compressedFile = await imageCompression(fileToCompress, {
                maxSizeMB: 0.15, maxWidthOrHeight: 1024, useWebWorker: true,
                onProgress: p => setUploadProgress(prev => ({ ...prev, [tempId]: p }))
            });
            const dataUrl = await imageCompression.getDataUrlFromFile(compressedFile);
            const finalPhoto: MediaItem = { id: `photo-${Date.now()}-${Math.random()}`, type: 'image', dataUrl, updatedAt: new Date().toISOString() };
            
            setFormData(prev => ({ ...prev, photos: [...(prev.photos || []), finalPhoto] }));
        } catch (error) {
            toast({ variant: 'destructive', title: 'Upload Error' });
        } finally {
            setUploadProgress(prev => {
                const newState = { ...prev };
                delete newState[tempId];
                return newState;
            });
        }
    };

    const handleSave = () => {
        if (!formData.releaseDate || !formData.faliyaName) {
            toast({ variant: 'destructive', title: "Required Fields Missing" });
            return;
        }
        onSave({
            ...formData,
            releaseDate: new Date(formData.releaseDate).toISOString(),
            year: getYear(parseISO(formData.releaseDate))
        });
    };

    return (
        <div className="space-y-6 max-h-[75vh] overflow-y-auto p-1 pr-4 scrollbar-hide">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-1.5">
                    <Label className="text-[10px] font-black uppercase text-slate-500 ml-1">Release Date *</Label>
                    <Input type="date" value={formData.releaseDate} onChange={e => setFormData({...formData, releaseDate: e.target.value})} className="h-11 font-bold border-slate-200" />
                </div>
                <div className="space-y-1.5">
                    <Label className="text-[10px] font-black uppercase text-slate-500 ml-1">Regional Faliya *</Label>
                    <Select value={formData.faliyaName} onValueChange={v => setFormData({...formData, faliyaName: v})}>
                        <SelectTrigger className="h-11 font-bold border-slate-200"><SelectValue placeholder="Select Area" /></SelectTrigger>
                        <SelectContent className="rounded-xl">
                            {faliyas.map(f => <SelectItem key={f.id} value={f.name} className="font-bold uppercase text-[10px]">{f.name}</SelectItem>)}
                        </SelectContent>
                    </Select>
                </div>
            </div>
            
            <div className="space-y-1.5">
                <Label className="text-[10px] font-black uppercase text-slate-500 ml-1">Locale Description / Detailed Address</Label>
                <Textarea value={formData.address} onChange={e => setFormData({...formData, address: e.target.value})} placeholder="Describe the water body or exact location..." className="font-medium min-h-[80px]" />
            </div>

            <Separator />

            <div className="space-y-4 bg-slate-50 p-5 rounded-[2rem] border-2 border-slate-100 shadow-inner">
                <div className="flex items-center justify-between">
                    <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-primary flex items-center gap-2 leading-none">
                        <MapPin className="h-3.5 w-3.5" /> Geolocation Terminal
                    </h4>
                    <Button variant="outline" size="sm" className="h-8 font-black uppercase text-[9px] border-primary/20 bg-white" onClick={handleGetLocation}>SYNC CURRENT GPS</Button>
                </div>
                <div className="grid grid-cols-2 gap-6">
                    <div className="space-y-1.5">
                        <Label className="text-[9px] font-black uppercase text-slate-400">Latitude</Label>
                        <Input value={formData.latitude} onChange={e => setFormData({...formData, latitude: e.target.value})} placeholder="e.g., 20.2961" className="h-10 font-mono font-bold bg-white border-slate-200 text-xs" />
                    </div>
                    <div className="space-y-1.5">
                        <Label className="text-[9px] font-black uppercase text-slate-400">Longitude</Label>
                        <Input value={formData.longitude} onChange={e => setFormData({...formData, longitude: e.target.value})} placeholder="e.g., 73.0123" className="h-10 font-mono font-bold bg-white border-slate-200 text-xs" />
                    </div>
                </div>
            </div>

            <div className="space-y-4">
                <Label className="text-[10px] font-black uppercase text-slate-500 ml-1">Photographic Documentation</Label>
                <div className="flex gap-3">
                    <Button type="button" variant="outline" className="h-11 font-black uppercase text-[10px] flex-1 bg-white border-2" onClick={() => fileInputRef.current?.click()}><Upload className="mr-2 h-4 w-4 text-primary"/>Upload photos</Button>
                    <Button type="button" variant="outline" className="h-11 font-black uppercase text-[10px] flex-1 bg-white border-2" onClick={() => setShowCamera(true)}><Camera className="mr-2 h-4 w-4 text-primary"/>Live Capture</Button>
                </div>
                <input type="file" ref={fileInputRef} multiple className="hidden" accept="image/*" onChange={e => e.target.files && Array.from(e.target.files).forEach(processPhoto)} />
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mt-4">
                    {(formData.photos || []).map(photo => (
                        <div key={photo.id} className="relative aspect-video rounded-2xl overflow-hidden border-2 border-slate-100 shadow-sm bg-white p-1 group">
                            {photo.dataUrl ? (
                                <Image src={photo.dataUrl} alt="Evidence" fill className="object-cover rounded-xl" />
                            ) : (
                                <div className="flex flex-col items-center justify-center h-full gap-2"><Progress value={uploadProgress[photo.id] || 0} className="h-1 w-12" /><span className="text-[8px] font-black uppercase text-slate-400">Syncing</span></div>
                            )}
                            <Button size="icon" variant="destructive" className="absolute top-1 right-1 h-6 w-6 rounded-full shadow-xl opacity-0 group-hover:opacity-100 transition-opacity" onClick={() => setFormData(prev => ({...prev, photos: prev.photos.filter(it => it.id !== photo.id)}))}><Trash2 className="h-3 w-3"/></Button>
                        </div>
                    ))}
                </div>
            </div>

            <DialogFooter className="bg-slate-50 p-6 -mx-6 -mb-6 border-t rounded-b-3xl">
                <Button variant="ghost" onClick={onCancel} className="font-black uppercase text-xs">Discard</Button>
                <Button onClick={handleSave} className="font-black uppercase tracking-widest h-12 px-12 rounded-2xl shadow-xl shadow-primary/30 leading-none">COMMIT RELEASE</Button>
            </DialogFooter>

            {showCamera && <Dialog open={showCamera} onOpenChange={setShowCamera}><CameraCapture onCapture={processAndSet => { processPhoto(processAndSet); setShowCamera(false); }} onCancel={() => setShowCamera(false)} /></Dialog>}
        </div>
    );
};

const FollowUpForm = ({ onSave, onCancel }: { onSave: (data: any) => void, onCancel: () => void }) => {
    const [formData, setFormData] = useState({
        date: format(new Date(), 'yyyy-MM-dd'),
        fishStatus: 'Alive' as const,
        waterStatus: 'Available' as const,
        inspectorName: '',
        remarks: ''
    });

    return (
        <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-1.5">
                    <Label className="text-[10px] font-black uppercase text-slate-500">Inspection Date</Label>
                    <Input type="date" value={formData.date} onChange={e => setFormData({...formData, date: e.target.value})} className="h-11 font-bold" />
                </div>
                <div className="space-y-1.5">
                    <Label className="text-[10px] font-black uppercase text-slate-500">Inspector Identity</Label>
                    <Input value={formData.inspectorName} onChange={e => setFormData({...formData, inspectorName: e.target.value})} placeholder="Name of Official" className="h-11 font-bold uppercase text-xs" />
                </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-1.5">
                    <Label className="text-[10px] font-black uppercase text-slate-500">Biological Fish Status</Label>
                    <Select value={formData.fishStatus} onValueChange={(v: any) => setFormData({...formData, fishStatus: v})}>
                        <SelectTrigger className="h-11 font-black uppercase text-[10px]"><SelectValue /></SelectTrigger>
                        <SelectContent className="rounded-xl">
                            <SelectItem value="Alive" className="font-bold text-green-600">ALIVE (COMMITTED)</SelectItem>
                            <SelectItem value="Dead" className="font-bold text-rose-600">DEAD (DECEASED)</SelectItem>
                            <SelectItem value="Washed Away" className="font-bold text-blue-600">WASHED AWAY (RAIN)</SelectItem>
                            <SelectItem value="Not Found" className="font-bold">NOT DETECTED</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
                <div className="space-y-1.5">
                    <Label className="text-[10px] font-black uppercase text-slate-500">Environmental Water Status</Label>
                    <Select value={formData.waterStatus} onValueChange={(v: any) => setFormData({...formData, waterStatus: v})}>
                        <SelectTrigger className="h-11 font-black uppercase text-[10px]"><SelectValue /></SelectTrigger>
                        <SelectContent className="rounded-xl">
                            <SelectItem value="Available" className="font-bold text-green-600">AVAILABLE (SUFFICIENT)</SelectItem>
                            <SelectItem value="Dried Up" className="font-bold text-amber-600">DRIED UP (EVAPORATED)</SelectItem>
                            <SelectItem value="Overflowing" className="font-bold text-blue-600">OVERFLOWING (RAIN)</SelectItem>
                            <SelectItem value="Muddy" className="font-bold">MUDDY (CONTAMINATED)</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
            </div>
            <div className="space-y-1.5">
                <Label className="text-[10px] font-black uppercase text-slate-500">Field Observations</Label>
                <Textarea value={formData.remarks} onChange={e => setFormData({...formData, remarks: e.target.value})} placeholder="Add clinical or environmental notes..." className="font-medium h-20" />
            </div>
            <DialogFooter className="bg-slate-50 p-6 -mx-6 -mb-6 border-t rounded-b-3xl">
                <Button variant="ghost" onClick={onCancel} className="font-black uppercase text-xs">Discard</Button>
                <Button onClick={() => onSave({...formData, date: new Date(formData.date).toISOString()})} className="font-black uppercase tracking-widest shadow-xl shadow-primary/30 h-12 px-12 rounded-2xl leading-none">COMMIT FOLLOW-UP</Button>
            </DialogFooter>
        </div>
    );
};

export default function GambusiaRegisterPage() {
    const router = useRouter();
    const { toast } = useToast();
    const { settings, updateFishReleases, isInitialSetup } = useAppContext();
    const [searchTerm, setSearchTerm] = useState('');
    const [editingRelease, setEditingRelease] = useState<FishRelease | 'new' | null>(null);
    const [viewingRelease, setViewingRelease] = useState<FishRelease | null>(null);
    const [followingUpId, setFollowingUpId] = useState<string | null>(null);

    const releases = useMemo(() => {
        const list = (settings.fishReleases || []).filter(r => !r.isArchived);
        if (!searchTerm) return list;
        const term = searchTerm.toLowerCase();
        return list.filter(r => r.faliyaName.toLowerCase().includes(term) || r.address.toLowerCase().includes(term));
    }, [settings.fishReleases, searchTerm]);

    const handleSaveRelease = (data: any) => {
        if (editingRelease && typeof editingRelease === 'object') {
            updateFishReleases(prev => prev.map(r => r.id === editingRelease.id ? { ...editingRelease, ...data } : r));
            toast({ title: 'Record Updated' });
        } else {
            const newRelease: FishRelease = {
                ...data,
                id: `fish-${Date.now()}`,
                followUps: [],
                isArchived: false,
                aamCentreId: settings.aamCentreId!,
                aamCentreName: settings.aamCentreName,
                createdAt: new Date().toISOString()
            };
            updateFishReleases(prev => [...(prev || []), newRelease]);
            toast({ title: 'Release Indexed' });
        }
        setEditingRelease(null);
    };

    const handleSaveFollowup = (data: any) => {
        updateFishReleases(prev => prev.map(r => {
            if (r.id === followingUpId) {
                const newFollowUp: FishFollowUp = { ...data, id: `fup-${Date.now()}` };
                return { ...r, followUps: [...(r.followUps || []), newFollowUp] };
            }
            return r;
        }));
        setFollowingUpId(null);
        toast({ title: 'Interaction Recorded' });
    };

    const handleArchive = (id: string) => {
        updateFishReleases(prev => prev.map(r => r.id === id ? { ...r, isArchived: true } : r));
        toast({ title: 'Moved to Archive', description: 'Record is now saved in year-wise history.' });
    };

    const handleDelete = (id: string) => {
        updateFishReleases(prev => prev.filter(r => r.id !== id));
        toast({ title: 'Record Purged', variant: 'destructive' });
    };

    const generateVoucher = (r: FishRelease) => {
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
        doc.setFontSize(18).setFont('helvetica', 'bold').setTextColor(30, 41, 59);
        doc.text("GAMBUSIA FISH DEPLOYMENT VOUCHER", pageWidth / 2, 15, { align: 'center' });
        doc.setFontSize(10).setFont('helvetica', 'normal').setTextColor(100);
        doc.text(`${settings.aamCentreName.toUpperCase()} | Official Vector Control Audit`, pageWidth / 2, 22, { align: 'center' });
        
        doc.setFontSize(14).setFont('helvetica', 'bold').setTextColor(0);
        doc.text(`REGIONAL FALIYA: ${r.faliyaName.toUpperCase()}`, 15, 45);
        doc.line(15, 48, pageWidth - 15, 48);

        (doc as any).autoTable({
            startY: 55,
            margin: { left: 15, right: 15 },
            body: [
                ['Initial Release Date', format(parseISO(r.releaseDate), 'PPP')],
                ['Geographic Location', r.address.toUpperCase()],
                ['Deployment Coordinates', `${r.latitude || 'N/A'}, ${r.longitude || 'N/A'}`],
                ['Total Follow-ups Logged', (r.followUps || []).length.toString()],
            ],
            theme: 'grid',
            styles: { font: 'helvetica', fontSize: 11, cellPadding: 4 },
            columnStyles: { 0: { fontStyle: 'bold', cellWidth: 60, fillColor: [245, 247, 250] } }
        });

        if (r.followUps && r.followUps.length > 0) {
            doc.setFontSize(12).setFont('helvetica', 'bold').text("SURVEILLANCE HISTORY:", 15, (doc as any).lastAutoTable.finalY + 15);
            (doc as any).autoTable({
                startY: (doc as any).lastAutoTable.finalY + 20,
                head: [['DATE', 'FISH STATUS', 'WATER STATUS', 'INSPECTOR']],
                body: r.followUps.map(f => [format(parseISO(f.date), 'dd-MM-yy'), f.fishStatus.toUpperCase(), f.waterStatus.toUpperCase(), f.inspectorName.toUpperCase()]),
                theme: 'grid',
                headStyles: { fillColor: [30, 41, 59] },
                styles: { fontSize: 9 }
            });
        }

        const footerText = `Official Registry Record | ${format(new Date(), 'PPP p')}`;
        doc.setFontSize(7).setTextColor(150);
        doc.text(footerText, pageWidth - 15, pageHeight - 15, { align: 'right' });
        doc.save(`GAMBUSIA_AUDIT_${r.faliyaName.replace(/\s/g, '_')}.pdf`);
    };

    if (isInitialSetup) return <SetupScreen />;

    return (
        <div className="flex-1 space-y-6 p-4 md:p-8 pt-6 bg-slate-50/30 overflow-x-hidden max-w-full min-h-screen">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-2">
                <div className="flex items-center gap-4">
                    <Button variant="default" size="lg" className="h-12 w-12 p-0 shadow-lg" onClick={() => router.back()}>
                        <ArrowLeft className="h-6 w-6" />
                    </Button>
                    <div className="flex flex-col">
                        <h2 className="text-3xl font-black tracking-tighter uppercase text-slate-800 leading-none">Gambusia Registry</h2>
                        <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.3em] opacity-60 mt-1 leading-none">Biological Larvicidal Surveillance Terminal</p>
                    </div>
                </div>
                <div className="flex gap-2 w-full md:w-auto">
                    <Button asChild variant="outline" className="h-11 px-6 border-2 border-slate-900 bg-white text-slate-900 font-black uppercase text-[10px] rounded-2xl hover:bg-slate-900 hover:text-white transition-all">
                        <Link href="/gambusia-register/archive"><Archive className="mr-2 h-4 w-4"/>HISTORY ARCHIVE</Link>
                    </Button>
                    <Button onClick={() => setEditingRelease('new')} className="font-black uppercase tracking-widest shadow-xl shadow-primary/30 h-11 px-8 rounded-2xl leading-none">
                        <PlusCircle className="mr-2 h-4 w-4"/>INDEX NEW RELEASE
                    </Button>
                </div>
            </div>

            <Card className="border-none shadow-xl rounded-[2.5rem] overflow-hidden bg-white">
                <CardHeader className="bg-slate-800 text-white p-8">
                    <div className="flex flex-col sm:flex-row justify-between items-center gap-6">
                        <div className="flex items-center gap-4">
                            <div className="h-14 w-14 rounded-2xl bg-primary/10 flex items-center justify-center text-primary border border-primary/20 shadow-inner">
                                <Waves className="h-8 w-8" />
                            </div>
                            <div>
                                <CardTitle className="text-2xl font-black uppercase tracking-tight">Active Surveillance Index</CardTitle>
                                <CardDescription className="text-slate-400 font-bold uppercase text-[9px] tracking-widest mt-1">Real-time biological monitoring ledger</CardDescription>
                            </div>
                        </div>
                        <div className="relative w-full sm:w-72">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                            <Input
                                placeholder="Filter areas or address..."
                                className="pl-10 h-11 bg-slate-700/50 border-none text-white font-bold text-xs rounded-xl placeholder:text-slate-500 focus:ring-primary/20"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                        </div>
                    </div>
                </CardHeader>
                <CardContent className="p-0">
                    <div className="overflow-x-auto scrollbar-hide">
                        <Table>
                            <TableHeader className="bg-slate-50">
                                <TableRow className="h-12 hover:bg-transparent">
                                    <TableHead className="font-black text-[9px] uppercase border-r min-w-[220px]">DEPLOYMENT ENTITY</TableHead>
                                    <TableHead className="text-center font-black text-[9px] uppercase border-r">RELEASE DATE</TableHead>
                                    <TableHead className="text-center font-black text-[9px] uppercase border-r">LAST SYNC</TableHead>
                                    <TableHead className="text-center font-black text-[9px] uppercase border-r">FISH/WATER STATUS</TableHead>
                                    <TableHead className="text-right font-black text-[9px] uppercase pr-8">MANAGE</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {releases.length > 0 ? releases.map(r => {
                                    const lastFollowUp = r.followUps?.[r.followUps.length - 1];
                                    return (
                                        <TableRow key={r.id} className="h-24 hover:bg-primary/5 transition-colors border-slate-50 group">
                                            <TableCell className="border-r border-slate-50">
                                                <div className="flex items-center gap-3">
                                                    <div className="h-10 w-10 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-400 border shadow-sm">
                                                        <MapPin className="h-5 w-5" />
                                                    </div>
                                                    <div className="flex flex-col">
                                                        <span className="font-black text-sm uppercase text-slate-800 leading-none">{r.faliyaName}</span>
                                                        <span className="text-[8px] font-bold text-slate-400 mt-1.5 uppercase tracking-widest truncate max-w-[200px]">{r.address}</span>
                                                    </div>
                                                </div>
                                            </TableCell>
                                            <TableCell className="text-center border-r border-slate-50">
                                                <div className="flex flex-col items-center">
                                                    <span className="text-xs font-black text-slate-800 leading-none">{format(parseISO(r.releaseDate), 'dd MMM yyyy')}</span>
                                                    <Badge variant="outline" className="mt-1 h-4 text-[7px] font-black uppercase border-slate-200">INITIAL INDEX</Badge>
                                                </div>
                                            </TableCell>
                                            <TableCell className="text-center border-r border-slate-50">
                                                <div className="flex flex-col items-center">
                                                    <span className="text-xs font-black text-primary leading-none">{lastFollowUp ? format(parseISO(lastFollowUp.date), 'dd MMM yy') : 'PENDING'}</span>
                                                    <span className="text-[7px] font-black uppercase text-slate-400 mt-1">LAST AUDIT</span>
                                                </div>
                                            </TableCell>
                                            <TableCell className="text-center border-r border-slate-50">
                                                {lastFollowUp ? (
                                                    <div className="flex flex-col gap-1.5 items-center">
                                                        <Badge className={cn(
                                                            "font-black text-[8px] uppercase h-4 px-2 border-none leading-none",
                                                            lastFollowUp.fishStatus === 'Alive' ? "bg-green-600" : "bg-rose-600"
                                                        )}>FISH: {lastFollowUp.fishStatus}</Badge>
                                                        <Badge variant="outline" className="font-black text-[8px] uppercase h-4 px-2 border-slate-200 leading-none">WATER: {lastFollowUp.waterStatus}</Badge>
                                                    </div>
                                                ) : <span className="text-[8px] font-black text-slate-300">NO DATA POINTS</span>}
                                            </TableCell>
                                            <TableCell className="text-right pr-6">
                                                <div className="flex justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                                    <Button variant="ghost" size="icon" className="h-9 w-9 text-primary hover:bg-primary/10 rounded-full" onClick={() => setViewingRelease(r)}><Eye className="h-4 w-4"/></Button>
                                                    <Button variant="ghost" size="icon" className="h-9 w-9 text-blue-600 hover:bg-blue-50 rounded-full" onClick={() => { setEditingRelease(r); }}><Edit className="h-4 w-4"/></Button>
                                                    <DropdownMenu>
                                                        <DropdownMenuTrigger asChild>
                                                            <Button variant="ghost" size="icon" className="h-9 w-9 text-slate-400 hover:bg-slate-100 rounded-full"><MoreHorizontal className="h-4 w-4"/></Button>
                                                        </DropdownMenuTrigger>
                                                        <DropdownMenuContent align="end" className="rounded-xl border-none shadow-2xl">
                                                            <DropdownMenuItem onClick={() => setFollowingUpId(r.id)} className="font-bold text-xs uppercase tracking-tight text-primary"><Activity className="mr-2 h-4 w-4 text-primary"/>Commit Follow-up</DropdownMenuItem>
                                                            <DropdownMenuItem onClick={() => generateVoucher(r)} className="font-bold text-xs uppercase tracking-tight text-slate-700"><FileDown className="mr-2 h-4 w-4 text-blue-600"/>Registry Voucher</DropdownMenuItem>
                                                            <Separator className="my-1" />
                                                            <AlertDialog>
                                                                <AlertDialogTrigger asChild>
                                                                    <div className="relative flex cursor-default select-none items-center gap-2 rounded-sm px-2 py-1.5 text-xs outline-none transition-colors focus:bg-accent focus:text-accent-foreground text-amber-600 font-black uppercase w-full">
                                                                        <Archive className="mr-2 h-4 w-4"/>Archive Record
                                                                    </div>
                                                                </AlertDialogTrigger>
                                                                <AlertDialogContent className="rounded-3xl border-none shadow-2xl">
                                                                    <AlertDialogHeader>
                                                                        <AlertDialogTitle className="font-black uppercase tracking-tighter text-amber-600">Move to History Archive?</AlertDialogTitle>
                                                                        <AlertDialogDescription className="font-bold text-slate-600 pt-2 leading-relaxed">This will remove <span className="text-slate-900 font-black">"{r.faliyaName}"</span> from the active list and save it in year-wise history.</AlertDialogDescription>
                                                                    </AlertDialogHeader>
                                                                    <AlertDialogFooter><AlertDialogCancel className="font-bold rounded-xl">Cancel</AlertDialogCancel><AlertDialogAction onClick={() => handleArchive(r.id)} className="bg-amber-600 font-black rounded-xl uppercase text-[10px]">ARCHIVE</AlertDialogAction></AlertDialogFooter>
                                                                </AlertDialogContent>
                                                            </AlertDialog>
                                                            <AlertDialog>
                                                                <AlertDialogTrigger asChild>
                                                                    <div className="relative flex cursor-default select-none items-center gap-2 rounded-sm px-2 py-1.5 text-xs outline-none transition-colors focus:bg-accent focus:text-accent-foreground text-destructive font-black uppercase w-full">
                                                                        <Trash2 className="mr-2 h-4 w-4"/>Purge Permanently
                                                                    </div>
                                                                </AlertDialogTrigger>
                                                                <AlertDialogContent className="rounded-3xl border-none shadow-2xl">
                                                                    <AlertDialogHeader><AlertDialogTitle className="font-black uppercase text-destructive tracking-tighter text-xl">Purge Registry Record?</AlertDialogTitle><AlertDialogDescription className="font-bold text-slate-600 pt-2 leading-relaxed">Permanently erase audit trail for <span className="text-slate-900 font-black">"{r.faliyaName}"</span>? This cannot be undone.</AlertDialogDescription></AlertDialogHeader>
                                                                    <AlertDialogFooter><AlertDialogCancel className="font-bold rounded-xl">Cancel</AlertDialogCancel><AlertDialogAction onClick={() => handleDelete(r.id)} className="bg-destructive font-black rounded-xl uppercase text-[10px]">DELETE</AlertDialogAction></AlertDialogFooter>
                                                                </AlertDialogContent>
                                                            </AlertDialog>
                                                        </DropdownMenuContent>
                                                    </DropdownMenu>
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    )
                                }) : (
                                    <TableRow><TableCell colSpan={5} className="text-center py-32 italic opacity-20 uppercase font-black tracking-[0.2em] text-xs">Registry Index Standby: No Active Deployments</TableCell></TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </div>
                </CardContent>
                <CardFooter className="bg-slate-50 border-t p-6 flex justify-center">
                    <p className="text-[10px] font-black uppercase text-slate-400 tracking-[0.5em] leading-none">AAM Biological Control Registry Protocol v5.0 Active</p>
                </CardFooter>
            </Card>

            {/* Modal Terminals */}
            <Dialog open={!!editingRelease} onOpenChange={(v) => { if(!v) setEditingRelease(null); }}>
                <DialogContent className="max-w-3xl rounded-[2rem] border-none shadow-2xl overflow-hidden p-0 bg-white">
                    <DialogHeader className="bg-slate-800 text-white p-8">
                        <DialogTitleModal className="text-3xl font-black uppercase tracking-tighter leading-none">{editingRelease === 'new' ? 'New Release Commitment' : 'Update Deployment Data'}</DialogTitleModal>
                        <DialogDescription className="text-slate-400 font-bold uppercase text-[10px] tracking-widest mt-1">Official Biological Control Registry Terminal</DialogDescription>
                    </DialogHeader>
                    <div className="p-8 pt-4">
                        <FishReleaseForm onSave={handleSaveRelease} onCancel={() => setEditingRelease(null)} releaseToEdit={typeof editingRelease === 'object' ? editingRelease : null} faliyas={settings.faliyas}/>
                    </div>
                </DialogContent>
            </Dialog>

            <Dialog open={!!followingUpId} onOpenChange={(v) => { if(!v) setFollowingUpId(null); }}>
                <DialogContent className="max-w-2xl rounded-[2rem] border-none shadow-2xl overflow-hidden p-0 bg-white">
                    <DialogHeader className="bg-slate-800 text-white p-8">
                        <DialogTitleModal className="text-3xl font-black uppercase tracking-tighter leading-none">Follow-up Commitment</DialogTitleModal>
                        <DialogDescription className="text-slate-400 font-bold uppercase text-[10px] tracking-widest mt-1">Official Surveillance Audit Terminal</DialogDescription>
                    </DialogHeader>
                    <div className="p-8 pt-4">
                        <FollowUpForm onSave={handleSaveFollowup} onCancel={() => setFollowingUpId(null)} />
                    </div>
                </DialogContent>
            </Dialog>

            <Dialog open={!!viewingRelease} onOpenChange={() => setViewingRelease(null)}>
                <DialogContent className="max-w-2xl rounded-[2.5rem] border-none shadow-2xl p-0 overflow-hidden bg-white">
                    <DialogHeader className="bg-slate-800 text-white p-8 space-y-1 text-left">
                        <div className="flex justify-between items-start">
                            <div className="flex flex-col">
                                <p className="text-primary font-black uppercase text-[9px] tracking-[0.3em] leading-none">BIOLOGICAL AUDIT RECORD</p>
                                <DialogTitleModal className="text-3xl font-black uppercase tracking-tighter leading-none mt-2">{viewingRelease?.faliyaName}</DialogTitleModal>
                            </div>
                            <Badge className="bg-white/20 text-white border-none font-black text-[10px] py-1 px-3">RECORD AUDIT</Badge>
                        </div>
                    </DialogHeader>
                    <ScrollArea className="max-h-[70vh] overflow-y-auto scrollbar-hide">
                        {viewingRelease && (
                            <div className="p-8 space-y-8 bg-white">
                                <div className="grid grid-cols-2 gap-6">
                                    <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 shadow-inner space-y-1 text-center">
                                        <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest leading-none">INITIAL RELEASE</p>
                                        <p className="text-sm font-black text-slate-800 uppercase leading-none mt-1">{format(parseISO(viewingRelease.releaseDate), 'dd MMM yyyy')}</p>
                                    </div>
                                    <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 shadow-inner space-y-1 text-center">
                                        <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest leading-none">TOTAL AUDITS</p>
                                        <p className="text-sm font-black text-primary leading-none mt-1">{(viewingRelease.followUps || []).length}</p>
                                    </div>
                                </div>

                                {viewingRelease.latitude && viewingRelease.longitude && (
                                    <div className="p-6 bg-slate-900 rounded-[2rem] text-white flex flex-col items-center gap-6 shadow-2xl relative overflow-hidden">
                                        <div className="flex flex-col sm:flex-row items-center justify-center gap-8 relative z-10 w-full text-center sm:text-left">
                                            <div className="p-3 bg-white rounded-2xl shadow-inner border-2 border-slate-800">
                                                <Image src={`https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=https://www.google.com/maps?q=${viewingRelease.latitude},${viewingRelease.longitude}`} alt="GPS QR" width={120} height={120} className="rounded-lg" />
                                            </div>
                                            <div className="space-y-4 flex-1">
                                                <div className="space-y-1">
                                                    <p className="text-[8px] font-black text-slate-500 uppercase tracking-[0.2em] leading-none">GPS TERMINAL SIGNATURE</p>
                                                    <p className="text-xl font-mono font-black tracking-tighter text-primary leading-none mt-1.5">{viewingRelease.latitude}, {viewingRelease.longitude}</p>
                                                </div>
                                                <Button asChild className="w-full bg-primary hover:bg-primary/90 font-black text-[10px] uppercase h-11 rounded-xl shadow-xl shadow-primary/20 leading-none">
                                                    <a href={`https://www.google.com/maps?q=${viewingRelease.latitude},${viewingRelease.longitude}`} target="_blank" rel="noopener noreferrer">
                                                        <Navigation className="mr-2 h-4 w-4"/> INITIALIZE NAVIGATION
                                                    </a>
                                                </Button>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {viewingRelease.photos && viewingRelease.photos.length > 0 && (
                                    <div className="space-y-4">
                                        <h4 className="font-black text-xs uppercase tracking-widest text-slate-800 flex items-center gap-2 leading-none">
                                            <ImageIcon className="h-4 w-4 text-primary" /> Visual Documentation Log
                                        </h4>
                                        <div className="grid grid-cols-2 gap-4">
                                            {viewingRelease.photos.map(photo => (
                                                <div key={photo.id} className="relative aspect-video rounded-3xl overflow-hidden border-4 border-slate-100 shadow-xl group">
                                                    <Image src={photo.dataUrl} alt="Evidence" fill className="object-cover transition-transform group-hover:scale-110 duration-500"/>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                <div className="space-y-4">
                                    <h4 className="font-black text-xs uppercase tracking-widest text-slate-800 flex items-center gap-2 leading-none">
                                        <History className="h-4 w-4 text-primary" /> Historical Surveillance Logs
                                    </h4>
                                    <div className="space-y-3">
                                        {(viewingRelease.followUps || []).sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime()).map(f => (
                                            <div key={f.id} className="p-4 bg-slate-50 rounded-2xl border border-slate-100 shadow-sm relative overflow-hidden group">
                                                <div className="absolute top-0 right-0 p-2 opacity-5 group-hover:opacity-10 transition-opacity"><CheckCircle2 className="h-12 w-12"/></div>
                                                <div className="flex justify-between items-start mb-3">
                                                    <p className="font-black text-[10px] text-primary uppercase">{format(parseISO(f.date), 'dd MMM yyyy')}</p>
                                                    <Badge variant="outline" className="text-[7px] h-4 font-black bg-white">{f.inspectorName.toUpperCase()}</Badge>
                                                </div>
                                                <div className="grid grid-cols-2 gap-4">
                                                    <div className="flex flex-col gap-1">
                                                        <span className="text-[8px] font-black text-slate-400 uppercase">FISH STATUS</span>
                                                        <span className={cn("text-[10px] font-bold uppercase", f.fishStatus === 'Alive' ? "text-green-600" : "text-rose-600")}>{f.fishStatus}</span>
                                                    </div>
                                                    <div className="flex flex-col gap-1">
                                                        <span className="text-[8px] font-black text-slate-400 uppercase">WATER LEVEL</span>
                                                        <span className="text-[10px] font-bold text-slate-700 uppercase">{f.waterStatus}</span>
                                                    </div>
                                                </div>
                                                {f.remarks && <p className="mt-3 text-[10px] font-medium text-slate-500 italic leading-relaxed">"{f.remarks}"</p>}
                                            </div>
                                        ))}
                                        {(viewingRelease.followUps || []).length === 0 && (
                                            <div className="p-10 text-center border-2 border-dashed rounded-[2.5rem] opacity-20 font-black uppercase text-[10px] tracking-widest">No Surveillance History</div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        )}
                    </ScrollArea>
                    <DialogFooter className="p-4 bg-slate-50 border-t rounded-b-[2.5rem]">
                        <Button className="w-full font-black uppercase tracking-widest h-12 text-[10px] rounded-2xl shadow-xl shadow-primary/30 leading-none" onClick={() => setViewingRelease(null)}>CLOSE ARCHIVE TERMINAL</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            <div className="text-center py-10 opacity-20">
                <p className="text-[10px] font-black uppercase tracking-[0.5em] leading-none text-muted-foreground">AAM Biological Surveillance Protocol Active</p>
            </div>
        </div>
    );
}
