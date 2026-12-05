
"use client";

import React, { useState, useEffect, useMemo, useRef, Suspense } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowLeft, PlusCircle, Trash2, Edit, Save, X, Eye, User, Camera, ShieldCheck, ClipboardList, TrendingUp, Search, MoreHorizontal, FileDown, CheckCircle2, AlertCircle, Info, Globe, ExternalLink, Skull } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useToast } from '@/hooks/use-toast';
import type { CataractPatient, CataractStatus, Gender, Faliya, DeathRecord, Patient } from '@/lib/types';
import { format, parseISO, differenceInYears, isValid, getYear } from 'date-fns';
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
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import Image from 'next/image';
import { Progress } from '@/components/ui/progress';
import imageCompression from 'browser-image-compression';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { useAppContext } from '@/context/app-context';
import { useTrash } from '@/hooks/use-trash';
import SetupScreen from '@/components/setup-screen';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { Loader } from '@/components/loader';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { addFontAndSet } from '@/lib/fonts/PTSans-Regular-normal';

const CataractPatientForm = ({ onSave, onCancel, patientToEdit, faliyas }: { onSave: (data: Omit<CataractPatient, 'id' | 'createdAt' | 'aamCentreId' | 'aamCentreName'>) => void, onCancel: () => void, patientToEdit?: CataractPatient | null, faliyas: Faliya[] }) => {
    const [formData, setFormData] = useState<Omit<CataractPatient, 'id' | 'createdAt' | 'aamCentreId' | 'aamCentreName'>>(patientToEdit ? { ...patientToEdit } : {
        name: '', age: 0, dateOfBirth: '', gender: 'Male', mobile: '', address: '', photo: '', status: 'Suspected', whichEye: 'Both Eye', coMorbidity: 'No', otherDetails: '',
    });
    
    const { toast } = useToast();
    const photoInputRef = useRef<HTMLInputElement>(null);
    const [uploadProgress, setUploadProgress] = useState(100);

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

    const handleSave = () => {
        if (!name || !dateOfBirth || !address) {
            toast({ variant: 'destructive', title: 'Missing Fields', description: 'Name, Date of Birth, and Address are required.' });
            return;
        }
        
        const birthDate = parseISO(dateOfBirth);
        if (!isValid(birthDate)) {
            toast({ variant: 'destructive', title: 'Invalid Date' });
            return;
        }

        onSave({ 
            ...formData,
            age: Number(formData.age),
            dateOfBirth: birthDate.toISOString(),
        });
    };

    const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        try {
            setUploadProgress(0);
            const compressedFile = await imageCompression(file, {
                maxSizeMB: 1, maxWidthOrHeight: 1024, useWebWorker: true,
                onProgress: p => setUploadProgress(p)
            });
            const dataUrl = await imageCompression.getDataUrlFromFile(compressedFile);
            setFormData(prev => ({ ...prev, photo: dataUrl }));
        } catch (error) {
            toast({ variant: 'destructive', title: 'Upload Error' });
        } finally { setUploadProgress(100); }
    };
    
    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value, type } = e.target;
        setFormData(prev => ({ ...prev, [name]: type === 'number' ? Number(value) : value }));
    };

    const { name, dateOfBirth, gender, mobile, address, photo, status, whichEye, coMorbidity, otherDetails } = formData;

    return (
        <div className="space-y-6 max-h-[75vh] overflow-y-auto p-1 pr-4 scrollbar-hide text-left">
            <div className="flex flex-col items-center gap-4 py-4 text-left">
                <div className="w-32 h-40 rounded-2xl border-4 border-white shadow-xl bg-slate-100 overflow-hidden relative flex items-center justify-center">
                    {photo ? <Image src={photo} alt="Profile" fill className="object-cover" /> : <User className="h-12 w-12 text-slate-300"/>}
                    {uploadProgress < 100 && (
                        <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm flex flex-col items-center justify-center p-4">
                            <Progress value={uploadProgress} className="h-1 w-full bg-white/20" />
                            <p className="text-[10px] font-black text-white mt-2 uppercase">SYNCING</p>
                        </div>
                    )}
                </div>
                <Button variant="outline" type="button" size="sm" className="font-black uppercase text-[10px] h-9 border-2" onClick={() => photoInputRef.current?.click()}><Camera className="mr-2 h-4 w-4 text-primary"/>UPLOAD PORTRAIT</Button>
                <input type="file" ref={photoInputRef} className="hidden" accept="image/*" onChange={handlePhotoUpload} />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-left">
                <div className="space-y-1.5 text-left">
                    <Label className="text-[10px] font-black uppercase text-slate-500 ml-1 leading-none">Patient Full Name *</Label>
                    <Input name="name" value={name} onChange={handleChange} className="h-11 font-black uppercase border-slate-200" placeholder="e.g., RAMESHBHAI PATEL" />
                </div>
                <div className="space-y-1.5 text-left">
                    <Label className="text-[10px] font-black uppercase text-slate-500 ml-1 leading-none">Date of Birth *</Label>
                    <Input name="dateOfBirth" type="date" value={dateOfBirth ? format(parseISO(dateOfBirth), 'yyyy-MM-dd') : ''} onChange={handleChange} className="h-11 font-bold border-slate-200" />
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-left">
                <div className="space-y-1.5 text-left">
                    <Label className="text-[10px] font-black uppercase text-slate-500 ml-1 leading-none">Current Age (Auto)</Label>
                    <Input value={formData.age} readOnly className="h-11 font-black text-primary bg-primary/5 border-primary/20" />
                </div>
                <div className="space-y-1.5 text-left">
                    <Label className="text-[10px] font-black uppercase text-slate-500 ml-1 leading-none">Gender</Label>
                    <Select value={gender} onValueChange={(v: Gender) => setFormData(p=>({...p, gender: v}))}>
                        <SelectTrigger className="h-11 font-bold border-slate-200"><SelectValue /></SelectTrigger>
                        <SelectContent className="rounded-xl">
                            <SelectItem value="Male" className="font-bold">MALE</SelectItem>
                            <SelectItem value="Female" className="font-bold">FEMALE</SelectItem>
                            <SelectItem value="Other" className="font-bold">OTHER</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
                <div className="space-y-1.5 text-left">
                    <Label className="text-[10px] font-black uppercase text-slate-500 ml-1 leading-none">Contact Number</Label>
                    <Input name="mobile" type="tel" value={mobile} onChange={handleChange} className="h-11 font-mono font-bold border-slate-200" placeholder="10-digit number" />
                </div>
            </div>

            <div className="space-y-1.5 text-left">
                <Label className="text-[10px] font-black uppercase text-slate-500 ml-1 leading-none">Residential Address</Label>
                <Textarea name="address" value={address} onChange={handleChange} className="font-medium min-h-[80px]" placeholder="Full address..." />
            </div>

            <Separator />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-left">
                <div className="space-y-1.5 text-left">
                    <Label className="text-[10px] font-black uppercase text-slate-500 ml-1 leading-none">Affected Eye(s)</Label>
                    <Select value={whichEye} onValueChange={(v: any) => setFormData(p=>({...p, whichEye: v}))}>
                        <SelectTrigger className="h-11 font-bold border-slate-200"><SelectValue /></SelectTrigger>
                        <SelectContent className="rounded-xl">
                            <SelectItem value="Right Eye" className="font-bold uppercase text-[10px]">RIGHT EYE</SelectItem>
                            <SelectItem value="Left Eye" className="font-bold uppercase text-[10px]">LEFT EYE</SelectItem>
                            <SelectItem value="Both Eye" className="font-bold uppercase text-[10px]">BOTH EYES</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
                <div className="space-y-2 text-left">
                    <Label className="text-[10px] font-black uppercase text-slate-500 ml-1 leading-none">Co-morbidity Presence</Label>
                    <RadioGroup value={coMorbidity} onValueChange={(v: any) => setFormData(p=>({...p, coMorbidity: v}))} className="flex gap-6 pt-2">
                        <div className="flex items-center space-x-2"><RadioGroupItem value="Yes" id="com-yes" /><Label htmlFor="com-yes" className="font-black text-xs cursor-pointer">YES</Label></div>
                        <div className="flex items-center space-x-2"><RadioGroupItem value="No" id="com-no" /><Label htmlFor="com-no" className="font-black text-xs cursor-pointer">NO</Label></div>
                    </RadioGroup>
                </div>
            </div>

            <div className="space-y-1.5 text-left">
                <Label className="text-[10px] font-black uppercase text-slate-500 ml-1 leading-none">Clinical Observations</Label>
                <Textarea name="otherDetails" value={otherDetails} onChange={handleChange} className="font-medium h-20" placeholder="Add diagnosis details..." />
            </div>

            <div className="space-y-1.5 p-6 bg-slate-50 rounded-[2rem] border-2 border-slate-100 text-left">
                <Label className="text-[10px] font-black uppercase text-primary tracking-widest ml-1 leading-none">Operational Status Hub</Label>
                <Select value={status} onValueChange={(v: CataractStatus) => setFormData(p=>({...p, status: v}))}>
                    <SelectTrigger className="h-12 font-black uppercase text-xs border-slate-200 bg-white mt-3"><SelectValue /></SelectTrigger>
                    <SelectContent className="rounded-xl">
                        <SelectItem value="Suspected" className="font-bold">SUSPECTED CASE</SelectItem>
                        <SelectItem value="ConfirmedNotWilling" className="font-bold">CONFIRMED (NON-WILLING)</SelectItem>
                        <SelectItem value="OTDone" className="font-bold text-green-600">POST-OPERATIVE (OT DONE)</SelectItem>
                    </SelectContent>
                </Select>
            </div>

            <DialogFooter className="bg-slate-50 p-6 -mx-6 -mb-6 border-t rounded-b-[2rem]">
                <Button variant="ghost" onClick={onCancel} className="font-black uppercase text-xs">Discard</Button>
                <Button onClick={handleSave} className="font-black uppercase tracking-widest shadow-xl shadow-primary/30 h-12 px-12 rounded-2xl leading-none">COMMIT TO REGISTER</Button>
            </DialogFooter>
        </div>
    );
};
