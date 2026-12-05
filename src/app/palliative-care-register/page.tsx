
"use client";

import React, { useState, useMemo, Suspense, lazy, useRef, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useRouter, useSearchParams } from 'next/navigation';
import { useToast } from '@/hooks/use-toast';
import { useAppContext } from '@/context/app-context';
import type { PalliativePatient, MedicalRecord, MediaItem, DeathRecord, Patient } from '@/lib/types';
import { format, parseISO, isBefore, startOfDay, getYear } from 'date-fns';
import { ArrowLeft, PlusCircle, Save, Search, Eye, Edit, Trash2, ShieldCheck, ClipboardList, Activity, Pill, User, Camera, Trash, FileDown, MoreHorizontal, Skull, CheckCircle2, MapPin, Upload, ImageIcon, X, AlertTriangle } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Loader } from '@/components/loader';
import { PalliativePatientForm } from '@/components/palliative-patient-form';
import { PatientDetailsDialog } from '@/components/patient-details-dialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Dialog, DialogContent, DialogHeader, DialogTitle as DialogTitleModal, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import Image from 'next/image';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import { addFontAndSet } from '@/lib/fonts/PTSans-Regular-normal';
import imageCompression from 'browser-image-compression';
import { Progress } from '@/components/ui/progress';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { ScrollArea } from '@/components/ui/scroll-area';
import Link from 'next/link';
import { useTrash } from '@/hooks/use-trash';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import SetupScreen from '@/components/setup-screen';
import { cn } from '@/lib/utils';

const FollowUpPhotosForm = ({ patient, onSave, onCancel }: { patient: PalliativePatient, onSave: (photos: MediaItem[]) => void, onCancel: () => void }) => {
    const [photos, setPhotos] = useState<MediaItem[]>(patient.followUpPhotos || []);
    const [progress, setProgress] = useState<Record<string, number>>({});
    const fileInputRef = useRef<HTMLInputElement>(null);
    const { toast } = useToast();

    const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = e.target.files;
        if (!files) return;
        for (const file of Array.from(files)) {
            const tempId = `p-${Date.now()}`;
            const placeholder: MediaItem = { id: tempId, type: 'image', dataUrl: '', updatedAt: new Date().toISOString() };
            setPhotos(prev => [...prev, placeholder]);
            try {
                const compressed = await imageCompression(file, { maxSizeMB: 0.1, maxWidthOrHeight: 800, onProgress: p => setProgress(prev => ({...prev, [tempId]: p})) });
                const url = await imageCompression.getDataUrlFromFile(compressed);
                setPhotos(prev => prev.map(it => it.id === tempId ? { ...it, dataUrl: url, id: `photo-${Date.now()}` } : it));
            } catch (err) { toast({ variant: 'destructive', title: 'Upload Failed' }); }
        }
    };

    return (
        <DialogContent className="max-w-2xl rounded-[2rem] border-none shadow-2xl overflow-hidden p-0">
            <DialogHeader className="bg-slate-800 text-white p-8">
                <DialogTitleModal className="text-2xl font-black uppercase tracking-tighter text-left">Clinical Evidence Log</DialogTitleModal>
                <p className="text-primary font-bold text-[9px] uppercase tracking-widest mt-1 text-left">Patient: {patient.name}</p>
            </DialogHeader>
            <div className="p-8 space-y-6 bg-white max-h-[60vh] overflow-y-auto scrollbar-hide text-left">
                <div className="flex gap-3">
                    <Button onClick={() => fileInputRef.current?.click()} className="flex-1 font-black uppercase text-[10px] h-11 rounded-xl"><Upload className="mr-2 h-4 w-4"/>UPLOAD FOLLOW-UP PHOTOS</Button>
                    <input type="file" ref={fileInputRef} className="hidden" multiple accept="image/*" onChange={handleUpload} />
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                    {photos.map(p => (
                        <div key={p.id} className="relative aspect-video rounded-2xl overflow-hidden border-2 border-slate-100 shadow-sm group bg-slate-50">
                            {p.dataUrl ? <Image src={p.dataUrl} alt="log" fill className="object-cover" /> : <div className="p-4"><Progress value={progress[p.id] || 0} /></div>}
                            <Button size="icon" variant="destructive" className="absolute top-1 right-1 h-6 w-6 rounded-full opacity-0 group-hover:opacity-100" onClick={() => setPhotos(prev => prev.filter(it => it.id !== p.id))}><Trash2 className="h-3 w-3"/></Button>
                        </div>
                    ))}
                </div>
            </div>
            <DialogFooter className="bg-slate-50 p-6 border-t rounded-b-[2rem]">
                <Button variant="ghost" onClick={onCancel} className="font-bold">Discard</Button>
                <Button onClick={() => onSave(photos)} className="font-black uppercase tracking-widest shadow-xl shadow-primary/30 h-12 px-12 rounded-2xl">COMMIT EVIDENCE</Button>
            </DialogFooter>
        </DialogContent>
    );
}

const GlobalFollowUpForm = ({ patient, onSave, onCancel }: { patient: PalliativePatient, onSave: (records: MedicalRecord[]) => void, onCancel: () => void }) => {
    const [date, setDate] = useState(format(new Date(), 'yyyy-MM-dd'));
    const [notes, setNotes] = useState('');
    const { toast } = useToast();

    const handleSave = () => {
        if (!date || !notes) {
            toast({ variant: 'destructive', title: 'Missing fields' });
            return;
        }
        const newRecord: MedicalRecord = { id: `rec-${Date.now()}`, date, notes };
        onSave([...(patient.records || []), newRecord]);
    };

    return (
        <DialogContent className="max-w-xl rounded-[2rem] border-none shadow-2xl overflow-hidden p-0">
            <DialogHeader className="bg-slate-800 text-white p-8">
                <DialogTitleModal className="text-2xl font-black uppercase tracking-tighter text-left">New Interaction Entry</DialogTitleModal>
                <p className="text-primary font-bold text-[10px] uppercase tracking-widest mt-1 text-left">Surveillance Log: {patient.name}</p>
            </DialogHeader>
            <div className="p-8 space-y-6 bg-white text-left">
                <div className="space-y-1.5 text-left">
                    <Label className="text-[10px] font-black uppercase text-slate-500 ml-1">Visit Date</Label>
                    <Input type="date" value={date} onChange={e => setDate(e.target.value)} className="h-11 font-bold border-slate-200 shadow-sm" />
                </div>
                <div className="space-y-1.5 text-left">
                    <Label className="text-[10px] font-black uppercase text-slate-500 ml-1">Subjective Observations</Label>
                    <Textarea value={notes} onChange={e => setNotes(e.target.value)} placeholder="Enter details of patient condition, counseling or drugs given..." className="font-medium min-h-[120px]" />
                </div>
            </div>
            <DialogFooter className="bg-slate-50 p-6 border-t rounded-b-[2rem]">
                <Button variant="ghost" onClick={onCancel} className="font-bold">Discard</Button>
                <Button onClick={handleSave} className="font-black uppercase tracking-widest shadow-xl shadow-primary/30 h-12 px-12 rounded-2xl">COMMIT INTERACTION</Button>
            </DialogFooter>
        </DialogContent>
    );
};

const MortalityForm = ({ patient, onSave, onCancel }: { patient: PalliativePatient, onSave: (date: string, place: 'Home' | 'Hospital' | 'On the way', remarks: string) => void, onCancel: () => void }) => {
    const [date, setDate] = useState(format(new Date(), 'yyyy-MM-dd'));
    const [place, setPlace] = useState<'Home' | 'Hospital' | 'On the way'>('Home');
    const [remarks, setRemarks] = useState('');

    return (
        <DialogContent className="rounded-3xl border-none shadow-2xl overflow-hidden p-0">
            <DialogHeader className="bg-slate-900 text-white p-8">
                <DialogTitleModal className="text-2xl font-black uppercase tracking-tighter flex items-center gap-3 text-left leading-none"><Skull className="text-rose-500"/> Report Mortality</DialogTitleModal>
                <p className="text-slate-400 font-bold text-[10px] uppercase tracking-widest mt-2 leading-none text-left">Closing Case: {patient.name}</p>
            </DialogHeader>
            <div className="p-8 space-y-6 bg-white text-left">
                <div className="space-y-1.5 text-left">
                    <Label className="text-[10px] font-black uppercase text-slate-500">Date of Death *</Label>
                    <Input type="date" value={date} onChange={e => setDate(e.target.value)} className="h-11 font-bold border-slate-200 shadow-inner" />
                </div>
                <div className="space-y-1.5 text-left">
                    <Label className="text-[10px] font-black uppercase text-slate-500">Place of Death *</Label>
                    <Select value={place} onValueChange={(v: any) => setPlace(v)}>
                        <SelectTrigger className="h-11 font-bold border-slate-200"><SelectValue /></SelectTrigger>
                        <SelectContent className="rounded-xl">
                            <SelectItem value="Home" className="font-bold uppercase text-[10px]">HOME (DOMICILIARY)</SelectItem>
                            <SelectItem value="Hospital" className="font-bold uppercase text-[10px]">HOSPITAL (INSTITUTIONAL)</SelectItem>
                            <SelectItem value="On the way" className="font-bold uppercase text-[10px]">TRANSIT (ON THE WAY)</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
                <div className="space-y-1.5 text-left">
                    <Label className="text-[10px] font-black uppercase text-slate-500">Official Remarks</Label>
                    <Textarea value={remarks} onChange={e => setRemarks(e.target.value)} placeholder="Enter details..." className="min-h-[100px] border-slate-200" />
                </div>
            </div>
            <DialogFooter className="bg-slate-50 p-6 border-t rounded-b-[2rem]">
                <Button variant="ghost" onClick={onCancel} className="font-black uppercase text-xs">Discard</Button>
                <Button onClick={() => onSave(date, place, remarks)} className="bg-destructive hover:bg-destructive/90 font-black uppercase tracking-widest h-12 px-12 rounded-2xl shadow-xl shadow-primary/30 leading-none">COMMIT TO DEATH REGISTER</Button>
            </DialogFooter>
        </DialogContent>
    );
};


export default function PalliativeCareRegisterPage() {
    const { settings, updatePalliativePatients, isInitialSetup, updateDeathRecords } = useAppContext();
    const { addToTrash } = useTrash();
    const [searchTerm, setSearchTerm] = useState('');
    const [showForm, setShowForm] = useState(false);
    const [editingPatient, setEditingPatient] = useState<PalliativePatient | null>(null);
    const [viewingPatient, setViewingPatient] = useState<PalliativePatient | null>(null);
    const [followingUpPatient, setFollowingUpPatient] = useState<PalliativePatient | null>(null);
    const [loggingPhotosFor, setLoggingPhotosFor] = useState<PalliativePatient | null>(null);
    const [reportingDeathFor, setReportingDeathFor] = useState<PalliativePatient | null>(null);
    
    const { toast } = useToast();
    const router = useRouter();
    const searchParams = useSearchParams();

    const patients = useMemo(() => {
        const list = (settings.palliativePatients || []).filter(p => p.status === 'Active');
        if (!searchTerm) return list;
        const term = searchTerm.toLowerCase();
        return list.filter(p => p.name.toLowerCase().includes(term) || p.address.toLowerCase().includes(term));
    }, [settings.palliativePatients, searchTerm]);

    useEffect(() => {
        const followUpId = searchParams.get('followUpId');
        if (followUpId && settings.palliativePatients && settings.palliativePatients.length > 0) {
            const patient = settings.palliativePatients.find(p => p.id === followUpId);
            if (patient) {
                setFollowingUpPatient(patient);
                const newUrl = window.location.pathname;
                window.history.replaceState({}, '', newUrl);
            }
        }
    }, [searchParams, settings.palliativePatients]);

    const isFollowUpDue = (patient: PalliativePatient) => {
        if (!patient.followUpDate) return false;
        const today = startOfDay(new Date());
        const dueDate = startOfDay(parseISO(patient.followUpDate));
        return !isBefore(today, dueDate);
    };

    const handleSavePatient = (data: any) => {
        if (!settings.aamCentreId) return;
        let updatedList;
        if (editingPatient) {
            updatedList = (settings.palliativePatients || []).map(p => p.id === editingPatient.id ? { ...editingPatient, ...data } : p);
            toast({ title: 'Register Updated' });
        } else {
            const newPatient: PalliativePatient = {
                ...data,
                id: `pal-${Date.now()}`,
                createdAt: new Date().toISOString(),
                status: 'Active',
                aamCentreId: settings.aamCentreId,
                aamCentreName: settings.aamCentreName,
                records: [],
                followUpPhotos: [],
            };
            updatedList = [newPatient, ...(settings.palliativePatients || [])];
            toast({ title: 'New Case Indexed' });
        }
        updatePalliativePatients(updatedList as PalliativePatient[]);
        setShowForm(false);
        setEditingPatient(null);
    };

    const handleMortalitySave = (date: string, place: 'Home' | 'Hospital' | 'On the way', remarks: string) => {
        if (!reportingDeathFor) return;

        const deathRecord: DeathRecord = {
            id: `death-${Date.now()}`,
            srNo: (settings.deathRecords?.length || 0) + 1,
            year: getYear(parseISO(date)),
            name: reportingDeathFor.name,
            age: reportingDeathFor.age || 0,
            deathDate: date,
            deathPlace: place,
            faliya: reportingDeathFor.address || 'N/A',
            remarks: `[PALLIATIVE CASE] ${remarks}`,
            aamCentreId: settings.aamCentreId!,
            aamCentreName: settings.aamCentreName
        };

        updateDeathRecords(prev => [...(prev || []), deathRecord]);
        updatePalliativePatients(prev => prev.map(p => p.id === reportingDeathFor.id ? { ...p, status: 'Death', deathDate: date, deathPlace: place } : p));
        
        setReportingDeathFor(null);
        toast({ title: 'Record Closed', description: 'Patient moved to official Death Register.' });
    };

    const handleSaveFollowup = (records: MedicalRecord[]) => {
        if (!followingUpPatient) return;
        const updatedList = (settings.palliativePatients || []).map(p => p.id === followingUpPatient.id ? { ...p, records } : p);
        updatePalliativePatients(updatedList as PalliativePatient[]);
        setFollowingUpPatient(null);
        toast({ title: 'Follow-up Committed' });
    };

    const handleSavePhotos = (photos: MediaItem[]) => {
        if (!loggingPhotosFor) return;
        const updatedList = (settings.palliativePatients || []).map(p => p.id === loggingPhotosFor.id ? { ...p, followUpPhotos: photos } : p);
        updatePalliativePatients(updatedList as PalliativePatient[]);
        setLoggingPhotosFor(null);
        toast({ title: 'Visual Evidence Synced' });
    };

    const generateVoucher = (p: PalliativePatient) => {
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
        doc.text("PALLIATIVE CARE CLINICAL VOUCHER", pageWidth / 2, 15, { align: 'center' });
        doc.setFontSize(10).setFont('helvetica', 'normal').setTextColor(100);
        doc.text(`${settings.aamCentreName.toUpperCase()} | PHC: ${settings.phcName}`, pageWidth / 2, 22, { align: 'center' });
        
        doc.setFontSize(24).setFont('helvetica', 'bold').setTextColor(0);
        doc.text(p.name.toUpperCase(), 15, 45);
        doc.setDrawColor(200);
        doc.line(15, 48, pageWidth - 15, 48);

        (doc as any).autoTable({
            startY: 55,
            margin: { left: 15, right: 15 },
            body: [
                ['Register ID', p.id.split('-').pop()?.toUpperCase()],
                ['Age / Gender', `${p.age} Yrs / ${p.gender}`],
                ['Diagnosis Condition', p.condition.toUpperCase()],
                ['Treatment Status', p.treatmentStatus.toUpperCase()],
                ['Comorbidity', p.hasComorbidity ? `YES (${p.comorbidityDetails})` : 'NONE RECORDED'],
                ['Duration in Care', `${p.durationYears} Years, ${p.durationMonths} Months`],
                ['Official Address', p.address.toUpperCase()],
                ['Contact Number', p.mobile],
            ],
            theme: 'grid',
            styles: { font: 'helvetica', fontSize: 10, cellPadding: 4 },
            columnStyles: { 0: { fontStyle: 'bold', cellWidth: 60, fillColor: [245, 247, 250] } }
        });

        if (p.latitude && p.longitude) {
            const qrY = (doc as any).lastAutoTable.finalY + 15;
            const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=https://www.google.com/maps?q=${p.latitude},${p.longitude}`;
            doc.setFontSize(10).setTextColor(0).text("Home Location Identification (QR):", 15, qrY);
            doc.addImage(qrUrl, 'PNG', 15, qrY + 5, 40, 40);
        }

        const footerText = `Official Health Track Pro Record | ${format(new Date(), 'PPP p')}`;
        doc.setFontSize(7).setTextColor(150);
        doc.text(footerText, pageWidth - 15, pageHeight - 15, { align: 'right' });
        doc.save(`PALLIATIVE_VOUCHER_${p.name.replace(/\s/g, '_')}.pdf`);
    };

    if (isInitialSetup) return <SetupScreen />;

    return (
        <div className="flex-1 space-y-6 p-4 md:p-8 pt-6 bg-slate-50/30 overflow-x-hidden max-w-full min-h-screen text-left">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-2 text-left">
                <div className="flex items-center gap-4 text-left">
                    <Button variant="default" size="lg" className="h-12 w-12 p-0 shadow-lg" onClick={() => router.back()}>
                        <ArrowLeft className="h-6 w-6" />
                    </Button>
                    <div className="flex flex-col text-left">
                        <h2 className="text-3xl font-black tracking-tighter uppercase text-slate-800 leading-none">Palliative Command</h2>
                        <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.3em] opacity-60 mt-1 leading-none text-left">Supportive Care & Chronic Register</p>
                    </div>
                </div>
                <div className="flex gap-2 w-full md:w-auto">
                    <Button asChild variant="outline" className="h-11 px-6 border-2 border-slate-900 bg-white text-slate-900 font-black uppercase text-[10px] rounded-2xl hover:bg-slate-900 hover:text-white transition-all">
                        <Link href="/palliative-care-register/death-archive"><Skull className="mr-2 h-4 w-4"/>DEATH ARCHIVE</Link>
                    </Button>
                    <Button onClick={() => { setEditingPatient(null); setShowForm(true); }} className="font-black uppercase tracking-widest shadow-xl shadow-primary/30 h-11 px-8 rounded-2xl leading-none">
                        <PlusCircle className="mr-2 h-4 w-4"/>INDEX NEW CASE
                    </Button>
                </div>
            </div>

            <Card className="border-none shadow-xl rounded-[2.5rem] overflow-hidden bg-white text-left">
                <CardHeader className="bg-slate-800 text-white p-8 text-left">
                    <div className="flex flex-col sm:flex-row justify-between items-center gap-6 text-left">
                        <div className="flex items-center gap-4 text-left">
                            <div className="h-14 w-14 rounded-2xl bg-primary/10 flex items-center justify-center text-primary border border-primary/20 shadow-inner">
                                <Activity className="h-8 w-8" />
                            </div>
                            <div className="text-left">
                                <CardTitle className="text-2xl font-black uppercase tracking-tight text-left">Active Surveillance Index</CardTitle>
                                <CardDescription className="text-slate-400 font-bold uppercase text-[9px] tracking-widest mt-1 text-left">Live Clinical Monitoring Hub</CardDescription>
                            </div>
                        </div>
                        <div className="relative w-full sm:w-72">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                            <Input
                                placeholder="Search by name or condition..."
                                className="pl-10 h-11 bg-slate-700/50 border-none text-white font-bold text-xs rounded-xl placeholder:text-slate-500 focus:ring-primary/20"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                        </div>
                    </div>
                </CardHeader>
                <CardContent className="p-0 text-left">
                    <div className="overflow-x-auto scrollbar-hide text-left">
                        <Table>
                            <TableHeader className="bg-slate-50 text-left">
                                <TableRow className="h-12 hover:bg-transparent text-left">
                                    <TableHead className="font-black text-[9px] uppercase border-r min-w-[220px] text-left">PATIENT IDENTITY</TableHead>
                                    <TableHead className="font-black text-[9px] uppercase border-r min-w-[180px] text-left">CLINICAL CONDITION</TableHead>
                                    <TableHead className="text-center font-black text-[9px] uppercase border-r">DURATION</TableHead>
                                    <TableHead className="text-center font-black text-[9px] uppercase border-r">FOLLOW-UPS</TableHead>
                                    <TableHead className="text-right font-black text-[9px] uppercase pr-8">MANAGE</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody className="text-left">
                                {patients.length > 0 ? patients.map(p => {
                                    const due = isFollowUpDue(p);
                                    return (
                                        <TableRow key={p.id} className={cn("h-20 hover:bg-primary/5 transition-colors border-slate-50 group text-left", due && "bg-rose-50/30")}>
                                            <TableCell className="border-r border-slate-50 text-left">
                                                <div className="flex items-center gap-3 text-left">
                                                    <div className="h-10 w-10 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-400 border shadow-sm relative overflow-hidden">
                                                        {p.photo ? <Image src={p.photo} alt="p" fill className="object-cover" /> : <User className="h-5 w-5" />}
                                                    </div>
                                                    <div className="flex flex-col text-left">
                                                        <span className="font-black text-sm uppercase text-slate-800 leading-none text-left">{p.name}</span>
                                                        <span className="text-[8px] font-bold text-slate-400 mt-1.5 uppercase tracking-widest text-left">{p.gender} | {p.age} Yrs</span>
                                                    </div>
                                                </div>
                                            </TableCell>
                                            <TableCell className="border-r border-slate-50 text-left">
                                                <div className="flex flex-col text-left">
                                                    <Badge variant="secondary" className="w-fit font-black text-[8px] uppercase bg-slate-800 text-white border-none leading-none h-4 px-2">{p.condition}</Badge>
                                                    <span className="text-[10px] font-bold text-slate-500 mt-1 uppercase truncate max-w-[150px] text-left">{p.address}</span>
                                                </div>
                                            </TableCell>
                                            <TableCell className="text-center border-r border-slate-50">
                                                <div className="flex flex-col items-center">
                                                    <span className="text-xs font-black text-slate-800 leading-none">{p.durationYears}Y {p.durationMonths}M</span>
                                                    <span className="text-[7px] font-black uppercase text-slate-400 mt-1">REGISTER TIME</span>
                                                </div>
                                            </TableCell>
                                            <TableCell className="text-center border-r border-slate-50">
                                                <div className="flex flex-col items-center gap-1.5">
                                                    <Badge variant="outline" className="font-black text-[9px] border-primary/20 text-primary uppercase h-5">{p.records?.length || 0} LOGS</Badge>
                                                    {due && <Button onClick={() => setFollowingUpPatient(p)} size="sm" variant="destructive" className="h-6 px-2 text-[8px] font-black uppercase tracking-tighter shadow-lg animate-pulse"><AlertTriangle className="h-2 w-2 mr-1"/>ACTION REQUIRED</Button>}
                                                </div>
                                            </TableCell>
                                            <TableCell className="text-right pr-6">
                                                <div className="flex justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                                    <Button variant="ghost" size="icon" className="h-9 w-9 text-primary hover:bg-primary/10 rounded-full" onClick={() => setViewingPatient(p)}><Eye className="h-4 w-4"/></Button>
                                                    <Button variant="ghost" size="icon" className="h-9 w-9 text-blue-600 hover:bg-blue-50 rounded-full" onClick={() => { setEditingPatient(p); setShowForm(true); }}><Edit className="h-4 w-4"/></Button>
                                                    <DropdownMenu>
                                                        <DropdownMenuTrigger asChild>
                                                            <Button variant="ghost" size="icon" className="h-9 w-9 text-slate-400 hover:bg-slate-100 rounded-full"><MoreHorizontal className="h-4 w-4"/></Button>
                                                        </DropdownMenuTrigger>
                                                        <DropdownMenuContent align="end" className="rounded-xl border-none shadow-2xl">
                                                            <DropdownMenuItem onClick={() => setFollowingUpPatient(p)} className="font-bold text-xs uppercase tracking-tight text-primary"><ClipboardList className="mr-2 h-4 w-4 text-primary"/>Add Interaction Log</DropdownMenuItem>
                                                            <DropdownMenuItem onClick={() => setLoggingPhotosFor(p)} className="font-bold text-xs uppercase tracking-tight"><Camera className="mr-2 h-4 w-4 text-blue-600"/>Upload Case Photos</DropdownMenuItem>
                                                            <DropdownMenuItem onClick={() => generateVoucher(p)} className="font-bold text-xs uppercase tracking-tight text-slate-700"><FileDown className="mr-2 h-4 w-4"/>Download Voucher</DropdownMenuItem>
                                                            <Separator className="my-1"/>
                                                            <DropdownMenuItem onClick={() => setReportingDeathFor(p)} className="font-bold text-xs uppercase tracking-tight text-rose-600"><Skull className="mr-2 h-4 w-4"/>Report Mortality</DropdownMenuItem>
                                                            <Separator className="my-1"/>
                                                            <AlertDialog>
                                                                <AlertDialogTrigger asChild>
                                                                    <div className="relative flex cursor-default select-none items-center gap-2 rounded-sm px-2 py-1.5 text-xs outline-none transition-colors focus:bg-accent focus:text-accent-foreground text-destructive font-black uppercase w-full opacity-40">
                                                                        <Trash2 className="mr-2 h-4 w-4"/>Hard Purge Case
                                                                    </div>
                                                                </AlertDialogTrigger>
                                                                <AlertDialogContent className="rounded-3xl border-none shadow-2xl">
                                                                    <AlertDialogHeader><AlertDialogTitle className="font-black uppercase text-destructive tracking-tighter">Hard Purge Case File?</AlertDialogTitle><AlertDialogDescription className="font-bold text-slate-600 pt-2 text-left leading-relaxed">Permanently erase ALL data for <span className="text-slate-900 font-black">"{p.name}"</span>? This cannot be undone.</AlertDialogDescription></AlertDialogHeader>
                                                                    <AlertDialogFooter><AlertDialogCancel className="font-bold rounded-xl">Cancel</AlertDialogCancel><AlertDialogAction onClick={() => updatePalliativePatients(settings.palliativePatients?.filter(it=>it.id!==p.id) || [])} className="bg-destructive font-black rounded-xl uppercase text-[10px]">PURGE</AlertDialogAction></AlertDialogFooter>
                                                                </AlertDialogContent>
                                                            </AlertDialog>
                                                        </DropdownMenuContent>
                                                    </DropdownMenu>
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    );
                                }) : (
                                    <TableRow><TableCell colSpan={5} className="text-center py-24 italic opacity-20 uppercase font-black tracking-[0.2em] text-xs">Register Idle: No Active Cases</TableCell></TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </div>
                </CardContent>
                <CardFooter className="bg-slate-50 border-t p-6 flex justify-center">
                    <p className="text-[10px] font-black uppercase text-slate-400 tracking-[0.5em] leading-none">AAM Palliative Register Protocol Active</p>
                </CardFooter>
            </Card>

            {/* Modal Terminals */}
            <Dialog open={showForm || !!editingPatient} onOpenChange={(v) => { if(!v) { setShowForm(false); setEditingPatient(null); } }}>
                <DialogContent className="max-w-4xl rounded-[2.5rem] border-none shadow-2xl overflow-hidden p-0 bg-white">
                    <DialogHeader className="bg-slate-800 text-white p-8 text-left">
                        <DialogTitleModal className="text-3xl font-black uppercase tracking-tighter leading-none text-left">{editingPatient ? 'Update Case Record' : 'Register Entry Terminal'}</DialogTitleModal>
                        <DialogDescription className="text-slate-400 font-bold uppercase text-[9px] tracking-widest mt-1 text-left">Official Palliative commitment interface</DialogDescription>
                    </DialogHeader>
                    <div className="p-8 pt-4">
                        <PalliativePatientForm onSubmit={handleSavePatient} onCancel={() => { setShowForm(false); setEditingPatient(null); }} patientToEdit={editingPatient} />
                    </div>
                </DialogContent>
            </Dialog>

            {followingUpPatient && (
                <Dialog open={!!followingUpPatient} onOpenChange={() => setFollowingUpPatient(null)}>
                    <GlobalFollowUpForm patient={followingUpPatient} onSave={handleSaveFollowup} onCancel={() => setFollowingUpPatient(null)} />
                </Dialog>
            )}

            {loggingPhotosFor && (
                <Dialog open={!!loggingPhotosFor} onOpenChange={() => setLoggingPhotosFor(null)}>
                    <FollowUpPhotosForm patient={loggingPhotosFor} onSave={handleSavePhotos} onCancel={() => setLoggingPhotosFor(null)} />
                </Dialog>
            )}

            {viewingPatient && (
                <Dialog open={!!viewingPatient} onOpenChange={() => setViewingPatient(null)}>
                    <DialogContent className="max-w-2xl rounded-[2.5rem] border-none shadow-2xl p-0 overflow-hidden bg-white text-left">
                        <DialogHeader className="bg-slate-800 text-white p-8 space-y-1 text-left">
                            <div className="flex justify-between items-start text-left">
                                <div className="flex flex-col text-left">
                                    <p className="text-primary font-black uppercase text-[9px] tracking-[0.3em] leading-none text-left">PATIENT PROFILE AUDIT</p>
                                    <DialogTitleModal className="text-3xl font-black uppercase tracking-tighter leading-none mt-2 text-left">{viewingPatient.name}</DialogTitleModal>
                                </div>
                                <Badge className="bg-white/20 text-white border-none font-black text-[10px] py-1 px-3 leading-none">RECORD AUDIT</Badge>
                            </div>
                        </DialogHeader>
                        <ScrollArea className="max-h-[70vh] overflow-y-auto pr-2 scrollbar-hide text-left">
                            <div className="p-8 space-y-8 bg-white text-left">
                                <div className="flex justify-center text-left">
                                    <div className="w-32 h-40 rounded-3xl overflow-hidden border-4 border-slate-100 shadow-2xl p-1 bg-white relative text-left">
                                        {viewingPatient.photo ? <Image src={viewingPatient.photo} alt="Portrait" fill className="object-cover rounded-2xl" /> : <User className="h-12 w-12 text-slate-200 m-auto"/>}
                                    </div>
                                </div>
                                
                                <div className="grid grid-cols-2 gap-6 text-left">
                                    <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 shadow-inner space-y-1 text-center">
                                        <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest leading-none">CLINICAL CATEGORY</p>
                                        <p className="text-sm font-black text-slate-800 uppercase leading-none mt-1">{viewingPatient.condition}</p>
                                    </div>
                                    <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 shadow-inner space-y-1 text-center">
                                        <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest leading-none">REGISTER DURATION</p>
                                        <p className="text-sm font-black text-slate-800 uppercase leading-none mt-1">{viewingPatient.durationYears}Y {viewingPatient.durationMonths}M</p>
                                    </div>
                                </div>

                                <div className="space-y-4 text-left">
                                    <div className="flex items-start gap-3 text-left">
                                        <div className="h-9 w-9 rounded-2xl bg-primary/10 flex items-center justify-center text-primary shadow-sm text-left"><User className="h-4 w-4"/></div>
                                        <div className="text-left"><p className="text-[8px] font-black text-slate-400 uppercase leading-none text-left">PATIENT SEGMENTATION</p><p className="text-xs font-bold text-slate-700 uppercase mt-1 leading-none text-left">{viewingPatient.age} YEARS | {viewingPatient.gender}</p></div>
                                    </div>
                                    <div className="flex items-start gap-3 text-left">
                                        <div className="h-9 w-9 rounded-2xl bg-primary/10 flex items-center justify-center text-primary shadow-sm text-left"><MapPin className="h-4 w-4"/></div>
                                        <div className="text-left"><p className="text-[8px] font-black text-slate-400 uppercase leading-none text-left">RESIDENTIAL DATA</p><p className="text-xs font-bold text-slate-700 uppercase mt-1 leading-relaxed text-left">{viewingPatient.address}</p></div>
                                    </div>
                                    <div className="flex items-start gap-3 text-left">
                                        <div className="h-9 w-9 rounded-2xl bg-primary/10 flex items-center justify-center text-primary shadow-sm text-left"><Activity className="h-4 w-4"/></div>
                                        <div className="text-left"><p className="text-[8px] font-black text-slate-400 uppercase leading-none text-left">CO-MORBIDITY PROFILE</p><p className="text-xs font-bold text-slate-700 uppercase mt-1 leading-none text-left">{viewingPatient.hasComorbidity ? viewingPatient.comorbidityDetails : 'NONE RECORDED'}</p></div>
                                    </div>
                                </div>

                                {viewingPatient.records && viewingPatient.records.length > 0 && (
                                    <div className="space-y-4 text-left">
                                        <h4 className="font-black text-xs uppercase tracking-tighter text-slate-800 flex items-center gap-2 text-left">
                                            <ClipboardList className="h-4 w-4 text-primary" /> Historical Interaction Log
                                        </h4>
                                        <div className="space-y-3 text-left">
                                            {viewingPatient.records.map(record => (
                                                <div key={record.id} className="p-4 bg-slate-50 rounded-2xl border border-slate-100 shadow-sm text-left">
                                                    <div className="flex justify-between items-center mb-2 text-left">
                                                        <p className="font-black text-[10px] text-primary uppercase text-left">{format(parseISO(record.date), 'dd MMMM yyyy')}</p>
                                                        {record.medicineGiven && <Badge variant="outline" className="text-[8px] font-black uppercase bg-green-50 border-green-200 text-green-600">MEDICINE DISPENSED</Badge>}
                                                    </div>
                                                    <p className="text-xs font-bold text-slate-700 leading-relaxed text-left">"{record.notes || 'Routine check-up completed.'}"</p>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>
                        </ScrollArea>
                        <DialogFooter className="p-4 bg-slate-50 border-t flex flex-row gap-2 rounded-b-[2.5rem]">
                            <Button variant="outline" onClick={() => viewingPatient && generateVoucher(viewingPatient)} className="flex-1 font-black text-[9px] uppercase h-11 border-2 bg-white shadow-sm leading-none"><FileDown className="mr-2 h-4 w-4 text-primary"/>EXPORT VOUCHER</Button>
                            <Button className="flex-1 font-black uppercase tracking-widest h-11 text-[10px] rounded-2xl shadow-xl shadow-primary/30 leading-none" onClick={() => setViewingPatient(null)}>CLOSE TERMINAL</Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
            )}

            {reportingDeathFor && (
                <Dialog open={!!reportingDeathFor} onOpenChange={() => setReportingDeathFor(null)}>
                    <MortalityForm patient={reportingDeathFor} onSave={handleMortalitySave} onCancel={() => setReportingDeathFor(null)} />
                </Dialog>
            )}

            <div className="text-center py-10 opacity-20 text-left">
                <p className="text-[10px] font-black uppercase tracking-[0.5em] leading-none text-muted-foreground text-center">AAM Health Track Intelligence Hub Active</p>
            </div>
        </div>
    );
}
