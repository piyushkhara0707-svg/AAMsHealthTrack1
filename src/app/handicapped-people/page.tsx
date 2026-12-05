
"use client";

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ArrowLeft, PlusCircle, Trash2, Edit, Save, X, FileDown, Eye, Download, Camera, User, Search, Image as ImageIcon, FolderOpen, ShieldCheck, Accessibility, ClipboardList, Activity, CheckCircle2, MapPinned, Info } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useToast } from '@/hooks/use-toast';
import type { HandicappedPerson, Gender, Faliya } from '@/lib/types';
import { format, parseISO, differenceInYears, isValid } from 'date-fns';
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
import Image from 'next/image';
import { Progress } from '@/components/ui/progress';
import imageCompression from 'browser-image-compression';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import { useAppContext } from '@/context/app-context';
import { useTrash } from '@/hooks/use-trash';
import SetupScreen from '@/components/setup-screen';
import { cn } from '@/lib/utils';
import { addFontAndSet } from '@/lib/fonts/PTSans-Regular-normal';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';

const handicapTypes = [
    "Locomotor Disability",
    "Visual Impairment",
    "Hearing Impairment",
    "Speech and Language Disability",
    "Intellectual Disability",
    "Mental Illness",
    "Chronic Neurological Conditions",
    "Blood Disorder",
    "Other",
];

const genderOptions: Gender[] = ["Male", "Female", "Other", "Transgender"];

const HandicappedPersonForm = ({ onSave, onCancel, personToEdit, allFaliyas }: { onSave: (data: Omit<HandicappedPerson, 'id' | 'srNo' | 'createdAt' | 'aamCentreId' | 'aamCentreName'>) => void; onCancel: () => void; personToEdit?: HandicappedPerson | null; allFaliyas: Faliya[] }) => {
    const [formData, setFormData] = useState<Omit<HandicappedPerson, 'id' | 'srNo' | 'createdAt' | 'aamCentreId' | 'aamCentreName'>>(personToEdit ? { ...personToEdit } : {
        name: '', age: 0, dateOfBirth: '', gender: 'Male', address: '', mobile: '', handicapType: '',
        handicapDetails: '', certificateAvailable: 'No', area: '',
    });
    const { toast } = useToast();
    const photoInputRef = useRef<HTMLInputElement>(null);
    const handicapPhotoRef = useRef<HTMLInputElement>(null);
    const [uploadProgress, setUploadProgress] = useState({ profile: 100, handicap: 100 });
    
    // Automatic Age Calculation - Today based Protocol v5.8
    useEffect(() => {
        if (formData.dateOfBirth) {
            try {
                const birthDate = parseISO(formData.dateOfBirth);
                if (isValid(birthDate)) {
                    const calculatedAge = differenceInYears(new Date(), birthDate);
                    if (!isNaN(calculatedAge) && calculatedAge >= 0) {
                        if (formData.age !== calculatedAge) {
                            setFormData(prev => ({ ...prev, age: calculatedAge }));
                        }
                    }
                }
            } catch (e) {}
        }
    }, [formData.dateOfBirth, formData.age]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value, type } = e.target;
        setFormData(prev => ({ ...prev, [name]: type === 'number' ? Number(value) : value }));
    };

    const handleSelectChange = (name: string, value: string) => {
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const processPhoto = async (file: File, field: 'photo' | 'handicapPartPhoto') => {
        try {
            setUploadProgress(prev => ({ ...prev, [field === 'photo' ? 'profile' : 'handicap']: 0 }));
            const compressedFile = await imageCompression(file, {
                maxSizeMB: 1, maxWidthOrHeight: 800, useWebWorker: true,
                onProgress: p => setUploadProgress(prev => ({ ...prev, [field === 'photo' ? 'profile' : 'handicap']: p }))
            });
            const dataUrl = await imageCompression.getDataUrlFromFile(compressedFile);
            setFormData(prev => ({ ...prev, [field]: dataUrl }));
        } catch (error) {
            toast({ variant: 'destructive', title: 'Upload Error' });
        } finally {
            setUploadProgress(prev => ({ ...prev, [field === 'photo' ? 'profile' : 'handicap']: 100 }));
        }
    };
    
    const handleSave = () => {
        if (!formData.name || !formData.dateOfBirth || !formData.address) {
            toast({ title: 'Error', description: 'Name, Birth Date, and Address are required.', variant: 'destructive' });
            return;
        }
        onSave(formData);
    };

    return (
        <div className="space-y-6 max-h-[75vh] overflow-y-auto p-1 pr-4 scrollbar-hide">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="space-y-4">
                    <Label className="text-[10px] font-black uppercase tracking-widest text-slate-500 ml-1">Profile Identity</Label>
                    <div className="flex items-center gap-6">
                        <div className="w-32 h-40 rounded-2xl border-4 border-white shadow-xl bg-slate-100 overflow-hidden relative flex items-center justify-center">
                            {formData.photo ? <Image src={formData.photo} alt="Profile" fill className="object-cover" /> : <User className="h-12 w-12 text-slate-300"/>}
                            {uploadProgress.profile < 100 && (
                                <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm flex flex-col items-center justify-center p-4">
                                    <Progress value={uploadProgress.profile} className="h-1 w-full bg-white/20" />
                                    <p className="text-[10px] font-black text-white mt-2 uppercase">SYNCING</p>
                                </div>
                            )}
                        </div>
                        <div className="flex flex-col gap-2">
                            <Button variant="outline" size="sm" className="font-black uppercase text-[10px] h-9 border-2" onClick={() => photoInputRef.current?.click()}><Camera className="mr-2 h-4 w-4 text-primary"/>UPLOAD PORTRAIT</Button>
                            <Button variant="ghost" size="sm" className="font-black uppercase text-[10px] h-9 text-rose-500" onClick={() => setFormData(p=>({...p, photo: ''}))} disabled={!formData.photo}>REMOVE</Button>
                        </div>
                    </div>
                    <input type="file" ref={photoInputRef} className="hidden" accept="image/*" onChange={e => e.target.files && processPhoto(e.target.files[0], 'photo')} />
                </div>

                <div className="space-y-4">
                    <Label className="text-[10px] font-black uppercase tracking-widest text-slate-500 ml-1">Clinical Evidence</Label>
                    <div className="flex items-center gap-6">
                        <div className="w-32 h-40 rounded-2xl border-4 border-white shadow-xl bg-slate-100 overflow-hidden relative flex items-center justify-center">
                            {formData.handicapPartPhoto ? <Image src={formData.handicapPartPhoto} alt="Disability" fill className="object-cover" /> : <ImageIcon className="h-12 w-12 text-slate-300"/>}
                            {uploadProgress.handicap < 100 && (
                                <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm flex flex-col items-center justify-center p-4">
                                    <Progress value={uploadProgress.handicap} className="h-1 w-full bg-white/20" />
                                    <p className="text-[10px] font-black text-white mt-2 uppercase">SYNCING</p>
                                </div>
                            )}
                        </div>
                        <div className="flex flex-col gap-2">
                            <Button variant="outline" size="sm" className="font-black uppercase text-[10px] h-9 border-2" onClick={() => handicapPhotoRef.current?.click()}><Camera className="mr-2 h-4 w-4 text-primary"/>UPLOAD PART PHOTO</Button>
                            <Button variant="ghost" size="sm" className="font-black uppercase text-[10px] h-9 text-rose-500" onClick={() => setFormData(p=>({...p, handicapPartPhoto: ''}))} disabled={!formData.handicapPartPhoto}>REMOVE</Button>
                        </div>
                    </div>
                    <input type="file" ref={handicapPhotoRef} className="hidden" accept="image/*" onChange={e => e.target.files && processPhoto(e.target.files[0], 'handicapPartPhoto')} />
                </div>
            </div>

            <Separator />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-1.5 text-left">
                    <Label className="text-[10px] font-black uppercase text-slate-500 ml-1 leading-none">Legal Name *</Label>
                    <Input name="name" value={formData.name} onChange={handleChange} className="h-11 font-black uppercase border-slate-200" placeholder="e.g., RAMESHBHAI PATEL" />
                </div>
                <div className="space-y-1.5 text-left">
                    <Label className="text-[10px] font-black uppercase text-slate-500 ml-1 leading-none">Date of Birth *</Label>
                    <Input name="dateOfBirth" type="date" value={formData.dateOfBirth ? format(parseISO(formData.dateOfBirth), 'yyyy-MM-dd') : ''} onChange={handleChange} className="h-11 font-bold border-slate-200" />
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-left">
                <div className="space-y-1.5 text-left">
                    <Label className="text-[10px] font-black uppercase text-slate-500 ml-1 leading-none">Current Age (Auto)</Label>
                    <Input name="age" type="number" value={formData.age || ''} readOnly className="h-11 font-black text-primary bg-primary/5 border-primary/20" />
                </div>
                <div className="space-y-1.5 text-left">
                    <Label className="text-[10px] font-black uppercase text-slate-500 ml-1 leading-none">Gender Identity</Label>
                    <Select value={formData.gender} onValueChange={(v: Gender) => handleSelectChange('gender', v)}>
                        <SelectTrigger className="h-11 font-bold border-slate-200"><SelectValue/></SelectTrigger>
                        <SelectContent className="rounded-xl">{genderOptions.map(g => <SelectItem key={g} value={g} className="font-bold">{g.toUpperCase()}</SelectItem>)}</SelectContent>
                    </Select>
                </div>
                <div className="space-y-1.5 text-left">
                    <Label className="text-[10px] font-black uppercase text-slate-500 ml-1 leading-none">Official Mobile</Label>
                    <Input name="mobile" type="tel" value={formData.mobile} onChange={handleChange} className="h-11 font-mono font-bold border-slate-200" placeholder="10-digit number" />
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-1.5 text-left">
                    <Label className="text-[10px] font-black uppercase text-slate-500 ml-1 leading-none">Regional Faliya</Label>
                    <Select value={formData.area} onValueChange={(val) => handleSelectChange('area', val)}>
                        <SelectTrigger className="h-11 font-bold border-slate-200"><SelectValue placeholder="Select Area"/></SelectTrigger>
                        <SelectContent className="rounded-xl">
                            {allFaliyas.map(f => <SelectItem key={f.id} value={f.name} className="font-bold">{f.name.toUpperCase()}</SelectItem>)}
                        </SelectContent>
                    </Select>
                </div>
                <div className="space-y-1.5 text-left">
                    <Label className="text-[10px] font-black uppercase text-slate-500 ml-1 leading-none">Residential Address *</Label>
                    <Input name="address" value={formData.address} onChange={handleChange} className="h-11 font-medium" placeholder="Specific house/room info..." />
                </div>
            </div>

            <Separator />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-1.5">
                    <Label className="text-[10px] font-black uppercase text-slate-500 ml-1 leading-none">Clinical Handicap Type</Label>
                    <Select value={formData.handicapType} onValueChange={(val) => handleSelectChange('handicapType', val)}>
                        <SelectTrigger className="h-11 font-bold border-slate-200"><SelectValue placeholder="Select type"/></SelectTrigger>
                        <SelectContent className="rounded-xl">{handicapTypes.map(t => <SelectItem key={t} value={t} className="font-bold uppercase text-[10px]">{t}</SelectItem>)}</SelectContent>
                    </Select>
                </div>
                <div className="space-y-1.5">
                    <Label className="text-[10px] font-black uppercase text-slate-500 ml-1 leading-none">Diagnostic Details</Label>
                    <Input name="handicapDetails" value={formData.handicapDetails} onChange={handleChange} className="h-11 font-bold" placeholder="Specific condition..." />
                </div>
            </div>

            <div className="p-6 bg-slate-50 rounded-[2rem] border-2 border-slate-100 grid grid-cols-1 md:grid-cols-2 gap-6 shadow-inner">
                <div className="space-y-3">
                    <Label className="text-[10px] font-black uppercase text-slate-500 tracking-widest leading-none ml-1">Certificate Authority Status</Label>
                    <RadioGroup value={formData.certificateAvailable} onValueChange={(v: 'Yes'|'No') => handleSelectChange('certificateAvailable', v)} className="flex gap-8">
                        <div className="flex items-center space-x-2"><RadioGroupItem value="Yes" id="cert-yes" /><Label htmlFor="cert-yes" className="font-black text-xs cursor-pointer">CERTIFIED</Label></div>
                        <div className="flex items-center space-x-2"><RadioGroupItem value="No" id="cert-no" /><Label htmlFor="cert-no" className="font-black text-xs cursor-pointer">PENDING</Label></div>
                    </RadioGroup>
                </div>
                {formData.certificateAvailable === 'Yes' && (
                    <div className="space-y-1.5 animate-in slide-in-from-top-1">
                        <Label className="text-[10px] font-black uppercase text-primary ml-1 leading-none">Disability Percentage (%)</Label>
                        <Input name="handicapPercentage" type="number" value={formData.handicapPercentage || ''} onChange={handleChange} className="h-11 font-black text-lg bg-white border-primary/20 text-primary shadow-inner" />
                    </div>
                )}
            </div>

            <div className="space-y-1.5">
                <Label className="text-[10px] font-black uppercase text-slate-500 ml-1 leading-none">Operational Remarks</Label>
                <Textarea name="remarks" value={formData.remarks || ''} onChange={handleChange} className="font-medium h-20" placeholder="Add internal case notes..." />
            </div>

            <DialogFooter className="bg-slate-50 p-6 -mx-6 -mb-6 border-t rounded-b-[2rem]">
                <Button variant="ghost" onClick={onCancel} className="font-black uppercase text-xs">Discard</Button>
                <Button onClick={handleSave} className="font-black uppercase tracking-widest shadow-xl shadow-primary/30 h-12 px-12 rounded-2xl leading-none">COMMIT TO REGISTER</Button>
            </DialogFooter>
        </div>
    );
};


export default function HandicappedPeoplePage() {
    const router = useRouter();
    const { toast } = useToast();
    const { settings, updateHandicappedPeople, isInitialSetup } = useAppContext();
    const [searchTerm, setSearchTerm] = useState('');
    const [showForm, setShowForm] = useState(false);
    const [editingPerson, setEditingPerson] = useState<HandicappedPerson | null>(null);
    const [viewingPerson, setViewingPerson] = useState<HandicappedPerson | null>(null);
    const { addToTrash } = useTrash();

    const allPeople = useMemo(() => settings.handicappedPeople || [], [settings.handicappedPeople]);

    const sortedPeople = useMemo(() => {
        return [...allPeople].sort((a,b) => (a.srNo || 0) - (b.srNo || 0));
    }, [allPeople]);

    const filteredPeople = useMemo(() => {
        if (!searchTerm) return sortedPeople;
        const term = searchTerm.toLowerCase();
        return sortedPeople.filter(p => 
            p.name.toLowerCase().includes(term) ||
            p.address.toLowerCase().includes(term) ||
            p.handicapType.toLowerCase().includes(term)
        );
    }, [sortedPeople, searchTerm]);
    
    const stats = useMemo(() => {
        return {
            total: allPeople.length,
            certified: allPeople.filter(p => p.certificateAvailable === 'Yes').length,
            pending: allPeople.filter(p => p.certificateAvailable === 'No').length,
            male: allPeople.filter(p => p.gender === 'Male').length,
            female: allPeople.filter(p => p.gender === 'Female').length,
        };
    }, [allPeople]);

    const handleSave = (data: Omit<HandicappedPerson, 'id' | 'srNo' | 'createdAt' | 'aamCentreId' | 'aamCentreName'>) => {
        if (!settings.aamCentreId) return;
        const isEditing = !!editingPerson;
        const id = isEditing ? editingPerson.id : `hp-${Date.now()}`;
        const srNo = isEditing ? editingPerson.srNo : (allPeople.length || 0) + 1;
        
        const newPerson: HandicappedPerson = {
            ...data,
            id,
            srNo,
            createdAt: isEditing ? editingPerson.createdAt : new Date().toISOString(),
            aamCentreId: settings.aamCentreId,
            aamCentreName: settings.aamCentreName,
        };
        
        let updatedList;
        if (isEditing) {
            updatedList = allPeople.map(p => p.id === id ? newPerson : p);
            toast({ title: 'Audit Updated' });
        } else {
            updatedList = [...allPeople, newPerson];
            toast({ title: 'Record Indexed' });
        }
        updateHandicappedPeople(updatedList);
        setShowForm(false);
        setEditingPerson(null);
    };

    const handleDelete = (person: HandicappedPerson) => {
        const updatedList = allPeople.filter(p => p.id !== person.id);
        updateHandicappedPeople(updatedList);
        addToTrash({
            id: person.id,
            dataType: 'handicappedPeople',
            deletedAt: new Date().toISOString(),
            aamCentreId: person.aamCentreId,
            data: person,
        });
        toast({ title: 'Record Purged', variant: 'destructive' });
    };

    const handleDownloadPdf = (person: HandicappedPerson) => {
        const doc = new jsPDF();
        addFontAndSet(doc);
        const pageWidth = doc.internal.pageSize.getWidth();
        const pageHeight = doc.internal.pageSize.getHeight();

        // Professional Border
        doc.setDrawColor(30, 41, 59);
        doc.setLineWidth(0.5);
        doc.rect(5, 5, pageWidth - 10, pageHeight - 10);
        doc.setLineWidth(0.1);
        doc.rect(6, 6, pageWidth - 12, pageHeight - 12);

        doc.setFontSize(18).setFont('helvetica', 'bold');
        doc.text("HANDICAPPED PERSON SURVEILLANCE AUDIT", pageWidth / 2, 15, { align: 'center' });
        doc.setFontSize(10).setFont('helvetica', 'normal').setTextColor(100);
        doc.text(`Official Clinical Record | ${settings.aamCentreName}`, pageWidth / 2, 22, { align: 'center' });
        
        doc.setFontSize(24).setFont('helvetica', 'bold').setTextColor(0);
        doc.text(person.name.toUpperCase(), 15, 45);
        doc.setDrawColor(200);
        doc.line(15, 48, pageWidth - 15, 48);

        (doc as any).autoTable({
             startY: 55,
             head: [['DATA ATTRIBUTE', 'REGISTRY INFORMATION']],
             body: [
                 ['SR. Identification', `HP-${person.srNo}`],
                 ['Full Legal Name', person.name.toUpperCase()],
                 ['Demographics', `${person.age} Years / ${person.gender}`],
                 ['Residential Area', (person.area || 'N/A').toUpperCase()],
                 ['Contact Channel', person.mobile || 'N/A'],
                 ['Disability Category', person.handicapType.toUpperCase()],
                 ['Clinical Details', person.handicapDetails || 'N/A'],
                 ['Certification', `${person.certificateAvailable} (${person.handicapPercentage || '0'}%)`],
                 ['Official Remarks', person.remarks || 'None recorded.'],
             ],
             theme: 'grid',
             styles: { font: 'helvetica', fontSize: 11, cellPadding: 4 },
             columnStyles: { 0: { fontStyle: 'bold', cellWidth: 60, fillColor: [245, 247, 250] } }
         });

        const footerText = `System Generated Satellite Report | ${format(new Date(), 'PPP')}`;
        doc.setFontSize(7).setTextColor(150);
        doc.text(footerText, pageWidth - 15, pageHeight - 15, { align: 'right' });
        doc.save(`HANDICAP_AUDIT_${person.name.replace(/\s/g, '_')}.pdf`);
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
                        <h2 className="text-3xl font-black tracking-tighter uppercase text-slate-800 leading-none">Handicap Portal</h2>
                        <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.3em] opacity-60 mt-0.5 leading-none text-left">Disability Surveillance Register</p>
                    </div>
                </div>
                <div className="flex gap-2 w-full md:w-auto">
                    <Badge variant="outline" className="h-11 px-4 border-2 border-primary/20 bg-white flex items-center gap-2">
                        <ShieldCheck className="h-4 w-4 text-primary" />
                        <span className="font-black text-[10px] uppercase tracking-widest text-slate-600">Protocol v5.0 Active</span>
                    </Badge>
                    <Button onClick={() => { setEditingPerson(null); setShowForm(true); }} className="font-black uppercase tracking-widest shadow-xl shadow-primary/30 h-11 px-8 rounded-2xl leading-none">
                        <PlusCircle className="mr-2 h-4 w-4"/>INDEX NEW CASE
                    </Button>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 text-left">
                <Card className="border-none shadow-xl rounded-3xl bg-slate-800 text-white p-8 relative overflow-hidden h-full text-left">
                    <Accessibility className="absolute -right-4 -bottom-4 h-24 w-24 opacity-10" />
                    <p className="text-[9px] font-black uppercase text-slate-400 tracking-widest leading-none text-left">Total Registered Population</p>
                    <p className="text-5xl font-black tracking-tighter mt-2 leading-none text-left">{stats.total}</p>
                    <div className="flex gap-4 mt-6 pt-6 border-t border-white/10 text-left">
                        <div className="flex flex-col text-left"><span className="text-[8px] font-black text-slate-400 uppercase leading-none">CERTIFIED</span><span className="text-sm font-black text-primary leading-none mt-1">{stats.certified}</span></div>
                        <div className="w-px h-8 bg-white/10 self-center" />
                        <div className="flex flex-col text-left"><span className="text-[8px] font-black text-slate-400 uppercase leading-none">PENDING</span><span className="text-sm font-black text-rose-400 leading-none mt-1">{stats.pending}</span></div>
                    </div>
                </Card>

                <div className="lg:col-span-3 grid grid-cols-1 sm:grid-cols-3 gap-6 text-left">
                    <Card className="border-none shadow-xl rounded-3xl bg-white p-6 flex flex-col justify-center text-center group hover:bg-primary/5 transition-colors text-left">
                        <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest leading-none text-left">Gender Segmentation</p>
                        <div className="flex items-center justify-center gap-4 mt-2">
                            <div className="flex flex-col"><span className="text-2xl font-black text-blue-600 leading-none">{stats.male}</span><span className="text-[7px] font-bold text-slate-400 uppercase">MALE</span></div>
                            <Separator orientation="vertical" className="h-8" />
                            <div className="flex flex-col"><span className="text-2xl font-black text-rose-600 leading-none">{stats.female}</span><span className="text-[7px] font-bold text-slate-400 uppercase">FEMALE</span></div>
                        </div>
                    </Card>
                    <Card className="md:col-span-2 border-none shadow-xl rounded-3xl bg-white flex flex-col justify-center p-6 text-left">
                        <div className="space-y-1.5 text-left">
                            <Label className="text-[10px] font-black uppercase text-slate-500 ml-1 leading-none text-left">Registry Intelligence Query</Label>
                            <div className="relative text-left">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                                <Input 
                                    placeholder="Filter by Name, Address or Handicap Type..." 
                                    className="pl-10 h-12 border-2 border-slate-100 font-bold text-xs rounded-2xl focus:border-primary transition-all shadow-inner placeholder:text-slate-400 text-left"
                                    value={searchTerm}
                                    onChange={e => setSearchTerm(e.target.value)}
                                />
                            </div>
                        </div>
                    </Card>
                </div>
            </div>
            
            <Card className="border-none shadow-xl rounded-[2.5rem] overflow-hidden bg-white text-left">
                <CardHeader className="bg-slate-800 text-white p-8 text-left">
                    <div className="flex items-center gap-4 text-left">
                        <div className="h-14 w-14 rounded-2xl bg-primary/10 flex items-center justify-center text-primary border border-primary/20 shadow-inner">
                            <ClipboardList className="h-8 w-8" />
                        </div>
                        <div className="flex flex-col text-left">
                            <CardTitle className="text-2xl font-black uppercase tracking-tight leading-none text-left">Master Register index</CardTitle>
                            <CardDescription className="text-slate-400 font-bold uppercase text-[9px] tracking-widest mt-2 leading-none text-left">Official clinical documentation log</CardDescription>
                        </div>
                    </div>
                </CardHeader>
                <CardContent className="p-0 text-left">
                    <div className="overflow-x-auto scrollbar-hide text-left">
                        <Table>
                            <TableHeader className="bg-slate-50 text-left">
                                <TableRow className="h-12 hover:bg-transparent text-left">
                                    <TableHead className="w-16 text-center font-black text-[10px] text-slate-500 border-r">SR.</TableHead>
                                    <TableHead className="font-black text-[10px] text-slate-500 border-r min-w-[200px] text-left">PATIENT ENTITY</TableHead>
                                    <TableHead className="text-center font-black text-[10px] text-slate-500 border-r">CATEGORY</TableHead>
                                    <TableHead className="text-center font-black text-[10px] text-slate-500 border-r">CERTIFICATION</TableHead>
                                    <TableHead className="text-right font-black text-[10px] text-slate-500 pr-8">MANAGE</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody className="text-left">
                                {filteredPeople.length > 0 ? filteredPeople.map(person => (
                                    <TableRow key={person.id} className="h-20 hover:bg-primary/5 transition-colors border-slate-50 group text-left">
                                        <TableCell className="text-center font-black text-slate-400 text-[10px] border-r">#{person.srNo}</TableCell>
                                        <TableCell className="border-r text-left">
                                            <div className="flex items-center gap-3 text-left">
                                                <div className="h-10 w-10 rounded-2xl border-2 border-white shadow-md overflow-hidden relative bg-slate-100 flex items-center justify-center">
                                                    {person.photo ? <Image src={person.photo} alt="sig" fill className="object-cover" /> : <User className="h-5 w-5 text-slate-300" />}
                                                </div>
                                                <div className="flex flex-col text-left">
                                                    <span className="font-black text-sm uppercase text-slate-800 leading-none text-left" onClick={() => setViewingPerson(person)}>{person.name}</span>
                                                    <span className="text-[8px] font-bold text-slate-400 mt-1 uppercase tracking-widest leading-none text-left">{person.area || 'UNASSIGNED AREA'} | {person.address}</span>
                                                </div>
                                            </div>
                                        </TableCell>
                                        <TableCell className="text-center border-r text-left">
                                            <Badge variant="secondary" className="font-black text-[8px] uppercase h-5 px-3 border-none bg-slate-100 text-slate-600 leading-none">{person.handicapType}</Badge>
                                        </TableCell>
                                        <TableCell className="text-center border-r text-left">
                                            <div className="flex flex-col items-center gap-1.5 text-left">
                                                <Badge className={cn(
                                                    "font-black text-[9px] uppercase border-none h-5 px-3 leading-none",
                                                    person.certificateAvailable === 'Yes' ? "bg-green-600 shadow-sm" : "bg-slate-200 text-slate-500"
                                                )}>
                                                    {person.certificateAvailable === 'Yes' ? 'CERTIFIED' : 'PENDING'}
                                                </Badge>
                                                {person.certificateAvailable === 'Yes' && <span className="text-[10px] font-black text-primary leading-none">{person.handicapPercentage}%</span>}
                                            </div>
                                        </TableCell>
                                        <TableCell className="text-right pr-6">
                                            <div className="flex justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                                <Button variant="ghost" size="icon" className="h-9 w-9 text-primary hover:bg-primary/10 rounded-full" onClick={() => setViewingPerson(person)}><Eye className="h-4 w-4"/></Button>
                                                <Button variant="ghost" size="icon" className="h-9 w-9 text-blue-600 hover:bg-blue-50 rounded-full" onClick={() => { setEditingPerson(person); setShowForm(true); }}><Edit className="h-4 w-4"/></Button>
                                                <Button variant="ghost" size="icon" className="h-9 w-9 text-green-600 hover:bg-green-50 rounded-full" onClick={() => handleDownloadPdf(person)}><FileDown className="h-4 w-4"/></Button>
                                                <AlertDialog>
                                                    <AlertDialogTrigger asChild>
                                                        <Button variant="ghost" size="icon" className="h-9 w-9 text-destructive hover:bg-destructive/5 rounded-full"><Trash2 className="h-4 w-4"/></Button>
                                                    </AlertDialogTrigger>
                                                    <AlertDialogContent className="rounded-3xl border-none shadow-2xl">
                                                        <AlertDialogHeader>
                                                            <AlertDialogTitle className="font-black uppercase text-destructive tracking-tighter text-xl leading-none text-left">Purge Record?</AlertDialogTitle>
                                                            <AlertDialogDescription className="font-bold text-slate-600 pt-2 leading-relaxed text-left">Permanently erase clinical records for <span className="text-slate-900 font-black">"{person.name}"</span>?</AlertDialogDescription>
                                                        </AlertDialogHeader>
                                                        <AlertDialogFooterComponent><AlertDialogCancel className="font-bold rounded-xl">Cancel</AlertDialogCancel><AlertDialogAction onClick={() => handleDelete(person)} className="bg-destructive font-black rounded-xl uppercase text-[10px] leading-none">COMMIT PURGE</AlertDialogAction></AlertDialogFooterComponent>
                                                    </AlertDialogContent>
                                                </AlertDialog>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                )) : (
                                    <TableRow><TableCell colSpan={5} className="text-center py-32 opacity-20 uppercase font-black tracking-[0.2em] leading-none">Register interface Idle: No Clinical Data Points</TableCell></TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </div>
                </CardContent>
                <CardFooter className="bg-slate-50 border-t p-6 flex justify-center">
                    <p className="text-[10px] font-black uppercase text-slate-400 tracking-[0.5em] leading-none">AAM Clinical Register Protocol v5.0 Active</p>
                </CardFooter>
            </Card>

            <Dialog open={showForm} onOpenChange={(open) => { if (!open) { setShowForm(false); setEditingPerson(null); }}}>
                <DialogContent className="max-w-4xl rounded-[2.5rem] border-none shadow-2xl overflow-hidden p-0 bg-white">
                    <DialogHeader className="bg-slate-800 text-white p-8">
                        <DialogTitleModal className="text-3xl font-black uppercase tracking-tighter leading-none">{editingPerson ? 'Update Register Points' : 'New Clinical Commitment'}</DialogTitleModal>
                        <DialogDescription className="text-slate-400 font-bold uppercase text-[10px] tracking-widest mt-1">Official Clinical Metadata Entry Terminal</DialogDescription>
                    </DialogHeader>
                    <div className="p-8">
                        <HandicappedPersonForm onSave={handleSave} onCancel={() => setShowForm(false)} personToEdit={editingPerson} allFaliyas={settings.faliyas}/>
                    </div>
                </DialogContent>
            </Dialog>

            <Dialog open={!!viewingPerson} onOpenChange={() => setViewingPerson(null)}>
                <DialogContent className="max-w-xl rounded-[2.5rem] border-none shadow-2xl p-0 overflow-hidden bg-white text-left">
                    <DialogHeader className="bg-slate-800 text-white p-8 space-y-1 text-left">
                        <div className="flex justify-between items-start text-left">
                            <div className="flex flex-col text-left">
                                <p className="text-primary font-black uppercase text-[9px] tracking-[0.3em] leading-none text-left">PATIENT PROFILE AUDIT</p>
                                <DialogTitleModal className="text-3xl font-black uppercase tracking-tighter leading-none mt-2 text-left">{viewingPerson?.name}</DialogTitleModal>
                            </div>
                            <Badge className="bg-white/20 text-white border-none font-black text-[10px] py-1 px-3 leading-none">RECORD AUDIT</Badge>
                        </div>
                    </DialogHeader>
                    {viewingPerson && (
                        <div className="p-8 space-y-8 bg-white text-left max-h-[70vh] overflow-y-auto scrollbar-hide">
                            <div className="flex justify-center text-left">
                                <div className="w-32 h-40 relative rounded-3xl overflow-hidden border-4 border-slate-100 shadow-2xl p-1 bg-white relative text-left">
                                    <Image src={viewingPerson.photo || '/placeholder.svg'} alt="Portrait" fill className="object-cover rounded-2xl" />
                                </div>
                            </div>
                            <div className="grid grid-cols-2 gap-6 text-left">
                                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 shadow-inner space-y-1 text-center">
                                    <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest leading-none">REGISTRY SR.</p>
                                    <p className="text-sm font-black text-slate-800 uppercase leading-none mt-1">HP-{viewingPerson.srNo}</p>
                                </div>
                                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 shadow-inner space-y-1 text-center">
                                    <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest leading-none">CERTIFICATION</p>
                                    <Badge className={cn(
                                        "font-black text-[9px] uppercase border-none h-5 leading-none px-3 mt-1",
                                        viewingPerson.certificateAvailable === 'Yes' ? "bg-green-600 shadow-sm" : "bg-slate-200 text-slate-500"
                                    )}>
                                        {viewingPerson.certificateAvailable === 'Yes' ? `${viewingPerson.handicapPercentage}% CERTIFIED` : 'PENDING'}
                                    </Badge>
                                </div>
                            </div>
                            <div className="space-y-4 text-left">
                                <div className="flex items-start gap-3 text-left">
                                    <div className="h-9 w-9 rounded-2xl bg-primary/10 flex items-center justify-center text-primary shadow-sm text-left"><User className="h-4 w-4"/></div>
                                    <div className="text-left"><p className="text-[8px] font-black text-slate-400 uppercase leading-none text-left">PATIENT SEGMENTATION</p><p className="text-xs font-bold text-slate-700 uppercase mt-1 leading-none text-left">{viewingPerson.age} YEARS | {viewingPerson.gender}</p></div>
                                </div>
                                <div className="flex items-start gap-3 text-left">
                                    <div className="h-9 w-9 rounded-2xl bg-primary/10 flex items-center justify-center text-primary shadow-sm text-left"><MapPin className="h-4 w-4"/></div>
                                    <div className="text-left"><p className="text-[8px] font-black text-slate-400 uppercase leading-none text-left">RESIDENTIAL DATA</p><p className="text-xs font-bold text-slate-700 uppercase mt-1 leading-relaxed text-left">{viewingPerson.address}</p></div>
                                </div>
                                <div className="flex items-start gap-3 text-left">
                                    <div className="h-9 w-9 rounded-2xl bg-primary/10 flex items-center justify-center text-primary shadow-sm text-left"><Activity className="h-4 w-4"/></div>
                                    <div className="text-left"><p className="text-[8px] font-black text-slate-400 uppercase leading-none text-left">CLINICAL CATEGORY</p><p className="text-xs font-bold text-slate-700 uppercase mt-1 leading-none text-left">{viewingPerson.handicapType}</p></div>
                                </div>
                                {viewingPerson.remarks && (
                                    <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 italic text-[11px] font-medium text-slate-600 leading-relaxed shadow-inner text-left">
                                        "{viewingPerson.remarks}"
                                    </div>
                                )}
                            </div>
                        </div>
                    )}
                    <DialogFooter className="p-4 bg-slate-50 border-t flex flex-row gap-2 rounded-b-[2.5rem]"><Button variant="outline" onClick={() => viewingPerson && handleDownloadPdf(viewingPerson)} className="flex-1 font-black text-[9px] uppercase h-11 border-2 bg-white shadow-sm leading-none"><FileDown className="mr-2 h-4 w-4 text-primary"/>EXPORT VOUCHER</Button><Button className="flex-1 font-black uppercase tracking-widest h-11 text-[10px] leading-none" onClick={() => setViewingPerson(null)}>CLOSE TERMINAL</Button></DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
