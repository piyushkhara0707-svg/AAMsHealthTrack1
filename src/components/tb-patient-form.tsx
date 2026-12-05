
"use client";

import { useMemo, useEffect, useState, useRef } from 'react';
import { useToast } from '@/hooks/use-toast';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import type { Patient, Faliya, TptFamilyMember } from '@/lib/types';
import { Textarea } from './ui/textarea';
import { Label } from './ui/label';
import { format, parseISO, differenceInYears, isValid, addMonths, isBefore } from 'date-fns';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { PlusCircle, Trash2, MapPin, CreditCard, IdCard, User, Camera, Upload } from 'lucide-react';
import Image from 'next/image';
import imageCompression from 'browser-image-compression';
import { Progress } from './ui/progress';
import { ImageCropDialog } from './image-crop-dialog';

const tptMemberSchema = z.object({
    id: z.string(),
    name: z.string().min(1, 'Name is required'),
    dateOfBirth: z.string().optional().nullable(),
    age: z.number().optional().nullable(),
    gender: z.enum(['Male', 'Female', 'Other']).optional().default('Male'),
    relation: z.enum(['Spouse', 'Child', 'Parent', 'Sibling', 'Other']).optional().default('Child'),
    tptStartDate: z.string().optional().nullable(),
});

const patientSchema = z.object({
  profilePhotoUri: z.string().optional(),
  patientType: z.enum(['New', 'Old']).optional(),
  name: z.string().min(2, "Name must be at least 2 characters."),
  dateOfBirth: z.string().optional().nullable(),
  ageAtIdentification: z.coerce.number().optional().nullable(),
  gender: z.enum(['Male', 'Female', 'Transgender', 'Other']).optional().nullable(),
  faliya: z.string().min(1, "Pada/Faliya is required."),
  address: z.string().optional().nullable(),
  generatedAddress: z.string().optional().nullable(),
  mobile: z.string().optional().nullable(),
  
  aadharCardNumber: z.string().optional().nullable(),
  abhaId: z.string().optional().nullable(),

  headOfFamily: z.string().optional().nullable(),
  totalFamilyMembers: z.coerce.number().optional().nullable(),
  childrenUnder5: z.coerce.number().optional().nullable(),
  childrenUnder5Medicated: z.coerce.number().optional().nullable(),
  tptFamilyMembers: z.array(tptMemberSchema).optional().default([]),

  nikshayId: z.string().optional().nullable(),
  dateOfResult: z.string({ required_error: "Date of Result is required."}),
  ipStartDate: z.string().optional().nullable(),
  ipEndDate: z.string().optional().nullable(),
  cpStartDate: z.string().optional().nullable(),
  extensionDates: z.array(z.string()).optional().default([]),
  treatmentEndDate: z.string().optional().nullable(),
  
  followUp6mo: z.string().optional().nullable(),
  followUp12mo: z.string().optional().nullable(),
  followUp18mo: z.string().optional().nullable(),
  followUp24mo: z.string().optional().nullable(),
  additionalFollowUps: z.array(z.string()).optional().default([]),
  
  finalStatus: z.enum(['Cured', 'Defaulted', 'Married', 'Migrate Out', 'Death', 'Unknown']).optional().nullable(),
  status: z.string().optional().nullable(),
  latitude: z.string().optional().nullable(),
  longitude: z.string().optional().nullable(),
  tbType: z.enum(['DSTB', 'DRTB']).optional().nullable(),
  dstbType: z.enum(['Pulmonary TB', 'Extra Pulmonary']).optional().nullable(),
  drtbType: z.enum(['MDR', 'TDR', 'XDR']).optional().nullable(),
  caseDetectionYear: z.coerce.number().optional().nullable(),
  caseType: z.enum(['Adult Case', 'Child Case']).optional().nullable(),
});

type PatientFormValues = z.infer<typeof patientSchema>;

interface TBPatientFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (data: Omit<Patient, "id" | "records" | "createdAt" | "caseId">) => void;
  faliyas: Faliya[];
  patientToEdit?: Patient | null;
  isOldPatientForm?: boolean;
}

const DateField = ({ name, label, control, required = false }: { name: keyof PatientFormValues, label: string, control: any, required?: boolean }) => (
    <FormField
        control={control}
        name={name}
        render={({ field }) => (
            <FormItem className="text-left">
                <FormLabel className="text-[10px] font-black uppercase text-slate-500">{label}{required && ' *'}</FormLabel>
                <FormControl>
                  <Input type="date" {...field} value={field.value ?? ''} className="font-bold h-11" />
                </FormControl>
                <FormMessage />
            </FormItem>
        )}
    />
);


export function TBPatientForm({ open, onOpenChange, onSubmit, faliyas, patientToEdit, isOldPatientForm = false }: TBPatientFormProps) {
    const { toast } = useToast();
    const photoInputRef = useRef<HTMLInputElement>(null);
    const [uploadProgress, setUploadProgress] = useState(100);
    const [cropImage, setCropImage] = useState<string | null>(null);

    const defaultValues = useMemo(() => {
        const baseDefaults: Partial<PatientFormValues> = {
            patientType: isOldPatientForm ? 'Old' : 'New',
            gender: 'Male',
            faliya: faliyas[0]?.name || '',
            tptFamilyMembers: [],
            extensionDates: [],
            additionalFollowUps: [],
            finalStatus: isOldPatientForm ? 'Cured' : undefined,
        };
        if (patientToEdit) {
            const formatted: any = { ...patientToEdit };
            ['dateOfBirth', 'dateOfResult', 'ipStartDate', 'ipEndDate', 'cpStartDate', 'treatmentEndDate', 'followUp6mo', 'followUp12mo', 'followUp18mo', 'followUp24mo'].forEach(key => {
                if (formatted[key] && isValid(parseISO(formatted[key]))) {
                    formatted[key] = format(parseISO(formatted[key]), 'yyyy-MM-dd');
                } else {
                    formatted[key] = undefined;
                }
            });
            formatted.profilePhotoUri = patientToEdit.photo;
            return {
                ...baseDefaults,
                ...formatted,
            }
        }
        return baseDefaults;
    }, [patientToEdit, isOldPatientForm, faliyas]);

    const form = useForm<PatientFormValues>({
        resolver: zodResolver(patientSchema),
        defaultValues,
    });
    
    useEffect(() => {
        if (open) form.reset(defaultValues);
    }, [open, defaultValues, form]);

    const { fields, append, remove } = useFieldArray({
        control: form.control,
        name: "tptFamilyMembers"
    });
    
    const { fields: extensionFields, append: appendExtension, remove: removeExtension } = useFieldArray({
        control: form.control,
        name: "extensionDates"
    });
    
    const watchDob = form.watch("dateOfBirth");
    const watchDiagnosisDate = form.watch("dateOfResult");
    const watchTbType = form.watch('tbType');

    useEffect(() => {
        if (watchDob && watchDiagnosisDate) {
            try {
                const birthDate = parseISO(watchDob);
                const diagDate = parseISO(watchDiagnosisDate);
                if (isValid(birthDate) && isValid(diagDate)) {
                    const ageDiag = differenceInYears(diagDate, birthDate);
                    if (!isNaN(ageDiag) && ageDiag >= 0) {
                        if (form.getValues('ageAtIdentification') !== ageDiag) {
                            form.setValue('ageAtIdentification', ageDiag);
                        }
                    }
                }
            } catch (e) {}
        }
    }, [watchDob, watchDiagnosisDate, form]);

    const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => setCropImage(reader.result as string);
        reader.readAsDataURL(file);
        if (e.target) e.target.value = '';
    };

    const onCropComplete = async (croppedUri: string) => {
        setUploadProgress(0);
        try {
            const res = await fetch(croppedUri);
            const blob = await res.blob();
            const file = new File([blob], 'profile.jpg', { type: 'image/jpeg' });
            
            const compressedFile = await imageCompression(file, {
                maxSizeMB: 0.2,
                maxWidthOrHeight: 800,
                useWebWorker: true,
                onProgress: (p) => setUploadProgress(p)
            });
            const finalDataUrl = await imageCompression.getDataUrlFromFile(compressedFile);
            form.setValue('profilePhotoUri', finalDataUrl);
        } catch (error) {
            toast({ variant: 'destructive', title: 'Processing Error' });
        } finally {
            setUploadProgress(100);
            setCropImage(null);
        }
    };

    const handleFormSubmit = (values: PatientFormValues) => {
        const dataToSubmit: any = { ...values };
        ['dateOfBirth', 'dateOfResult', 'ipStartDate', 'ipEndDate', 'cpStartDate', 'treatmentEndDate', 'followUp6mo', 'followUp12mo', 'followUp18mo', 'followUp24mo'].forEach(key => {
            if (dataToSubmit[key]) dataToSubmit[key] = new Date(dataToSubmit[key]).toISOString();
        });
        onSubmit(dataToSubmit as Omit<Patient, "id" | "records" | "createdAt" | "caseId">);
    };
    
    const watchAddress = form.watch('address');
    const watchFaliya = form.watch('faliya');

    useEffect(() => {
        const addressParts = [];
        if (watchAddress) addressParts.push(watchAddress);
        if (watchFaliya) addressParts.push(watchFaliya);
        const newAddress = addressParts.join(', ');
        if(form.getValues('generatedAddress') !== newAddress) {
            form.setValue('generatedAddress', newAddress);
        }
    }, [watchAddress, watchFaliya, form]);

    const watchLatitude = form.watch('latitude');
    const watchLongitude = form.watch('longitude');
    
    const qrCodeUrl = useMemo(() => {
        if (watchLatitude && watchLongitude) {
            return `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=https://www.google.com/maps?q=${watchLatitude},${watchLongitude}`;
        }
        return null;
    }, [watchLatitude, watchLongitude]);

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent 
                className="max-w-3xl"
                onInteractOutside={(e) => { e.preventDefault(); }}
            >
                <DialogHeader>
                    <DialogTitle>{patientToEdit ? 'Edit Patient Record' : (isOldPatientForm ? 'Add Old Case' : 'Add New TB Patient')}</DialogTitle>
                </DialogHeader>
                <Form {...form}>
                    <form onSubmit={form.handleSubmit(handleFormSubmit)} className="space-y-6 max-h-[80vh] overflow-y-auto p-4 scrollbar-hide text-left">
                        
                        <FormField
                            control={form.control}
                            name="profilePhotoUri"
                            render={({ field }) => (
                                <FormItem className="flex flex-col items-center gap-2">
                                     <div className="w-32 h-40 rounded-2xl border-4 border-white shadow-xl bg-slate-100 overflow-hidden relative flex items-center justify-center">
                                        {field.value ? <Image src={field.value} alt="Profile" width={128} height={160} className="w-full h-full object-cover" /> : <User className="h-16 w-16 text-slate-300" />}
                                        {uploadProgress < 100 && (
                                            <div className="absolute inset-0 bg-black/60 backdrop-blur-sm flex flex-col items-center justify-center p-4">
                                                <Progress value={uploadProgress} className="h-1 w-full bg-white/20" />
                                                <p className="text-[10px] font-black text-white mt-2 uppercase">{uploadProgress.toFixed(0)}% SYNC</p>
                                            </div>
                                        )}
                                    </div>
                                     <div className="flex gap-2">
                                        <Button type="button" size="sm" variant="outline" className="h-10 font-black uppercase text-[10px] border-2" onClick={() => photoInputRef.current?.click()}><Upload className="mr-2 h-4 w-4 text-primary"/>UPLOAD</Button>
                                    </div>
                                    <input type="file" ref={photoInputRef} className="hidden" accept="image/*" onChange={handleFileSelect} />
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        <h3 className="text-sm font-black uppercase tracking-[0.2em] text-primary border-b-2 border-primary/10 pb-1.5 flex items-center gap-2 text-left">
                            <User className="h-4 w-4" /> 1. Patient Metadata
                        </h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <FormField control={form.control} name="name" render={({ field }) => (
                                <FormItem className="text-left"><FormLabel className="text-[10px] font-black uppercase text-slate-500">Full Legal Name *</FormLabel><FormControl><Input {...field} value={field.value ?? ''} className="h-11 font-bold uppercase" /></FormControl><FormMessage /></FormItem>
                            )} />
                            <FormField control={form.control} name="nikshayId" render={({ field }) => (
                                <FormItem className="text-left"><FormLabel className="text-[10px] font-black uppercase text-slate-500">Nikshay ID (Portal)</FormLabel><FormControl><Input {...field} value={field.value ?? ''} className="h-11 font-mono font-bold" /></FormControl><FormMessage /></FormItem>
                            )} />
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <DateField name="dateOfBirth" label="Birth Date" control={form.control} />
                            <FormField control={form.control} name="ageAtIdentification" render={({ field }) => (
                                <FormItem className="text-left"><FormLabel className="text-[10px] font-black uppercase text-slate-500">Age (Diagnosis)</FormLabel><FormControl><Input type="number" {...field} value={field.value ?? ''} readOnly className="h-11 font-black text-primary bg-primary/5" /></FormControl></FormItem>
                            )} />
                        </div>
                         <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <FormField control={form.control} name="gender" render={({ field }) => (
                                <FormItem className="text-left"><FormLabel className="text-[10px] font-black uppercase text-slate-500">Gender Identity</FormLabel>
                                    <Select onValueChange={field.onChange} value={field.value ?? undefined}>
                                        <FormControl><SelectTrigger className="font-bold h-11"><SelectValue/></SelectTrigger></FormControl>
                                        <SelectContent className="rounded-xl">
                                            <SelectItem value="Male" className="font-bold">MALE</SelectItem>
                                            <SelectItem value="Female" className="font-bold">FEMALE</SelectItem>
                                            <SelectItem value="Transgender" className="font-bold">TRANSGENDER</SelectItem>
                                            <SelectItem value="Other" className="font-bold">OTHER</SelectItem>
                                        </SelectContent>
                                    </Select><FormMessage />
                                </FormItem>
                            )} />
                             <FormField control={form.control} name="mobile" render={({ field }) => (
                                <FormItem className="text-left"><FormLabel className="text-[10px] font-black uppercase text-slate-500">Contact Number</FormLabel><FormControl><Input type="tel" maxLength={10} {...field} value={field.value ?? ''} className="h-11 font-bold" /></FormControl><FormMessage/></FormItem>
                            )} />
                        </div>

                        <div className="space-y-6">
                            <h3 className="text-xs font-black uppercase tracking-[0.2em] text-primary border-b-2 border-primary/10 pb-1.5 flex items-center gap-2 text-left">
                                <CreditCard className="h-4 w-4" /> 2. Identity & Contact
                            </h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <FormField control={form.control} name="aadharCardNumber" render={({ field }) => (
                                    <FormItem className="text-left"><FormLabel className="text-[10px] font-black uppercase text-slate-500">Aadhar Number</FormLabel><FormControl><Input maxLength={12} placeholder="12-digit UID" {...field} value={field.value ?? ''} className="h-11 font-bold" /></FormControl><FormMessage /></FormItem>
                                )} />
                                <FormField control={form.control} name="abhaId" render={({ field }) => (
                                    <FormItem className="text-left"><FormLabel className="text-[10px] font-black uppercase text-slate-500">ABHA ID (Digital Health)</FormLabel><FormControl><Input placeholder="14-digit ABHA Number" {...field} value={field.value ?? ''} className="h-11 font-bold" /></FormControl><FormMessage /></FormItem>
                                )} />
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <FormField control={form.control} name="faliya" render={({ field }) => (
                                    <FormItem className="text-left"><FormLabel className="text-[10px] font-black uppercase text-slate-500">Residential Faliya *</FormLabel>
                                    <Select onValueChange={field.onChange} value={field.value || undefined}>
                                        <FormControl><SelectTrigger className="font-bold h-11"><SelectValue placeholder="Select Area"/></SelectTrigger></FormControl>
                                        <SelectContent className="rounded-xl">
                                            {faliyas.map(f => <SelectItem key={f.id} value={f.name} className="font-bold uppercase">{f.name}</SelectItem>)}
                                        </SelectContent>
                                    </Select>
                                    </FormItem>
                                )} />
                            </div>
                            <FormField control={form.control} name="address" render={({ field }) => (
                                <FormItem className="text-left"><FormLabel className="text-[10px] font-black uppercase text-slate-500">Local Landmark / Address</FormLabel><FormControl><Textarea {...field} value={field.value ?? ''} className="font-bold text-xs min-h-[80px]" /></FormControl></FormItem>
                            )} />
                        </div>

                        <div className="space-y-6">
                            <h3 className="text-xs font-black uppercase tracking-[0.2em] text-primary border-b-2 border-primary/10 pb-1.5 flex items-center gap-2 text-left">
                                <PlusCircle className="h-4 w-4" /> 3. Clinical Data
                            </h3>
                            {isOldPatientForm && (
                                <FormField control={form.control} name="finalStatus" render={({ field }) => (
                                    <FormItem className="text-left">
                                        <FormLabel className="text-[10px] font-black uppercase text-slate-500">Record Final Status (Closed Reason)</FormLabel>
                                        <Select onValueChange={field.onChange} value={field.value ?? undefined}>
                                            <FormControl><SelectTrigger className="h-11 font-black border-2 border-slate-900 bg-slate-50"><SelectValue /></SelectTrigger></FormControl>
                                            <SelectContent className="rounded-xl">
                                                <SelectItem value="Cured" className="font-bold text-green-600">CURED</SelectItem>
                                                <SelectItem value="Defaulted" className="font-bold text-orange-600">DEFAULTED</SelectItem>
                                                <SelectItem value="Migrate Out" className="font-bold text-amber-600">MIGRATE OUT</SelectItem>
                                                <SelectItem value="Death" className="font-bold text-slate-900">DECEASED</SelectItem>
                                                <SelectItem value="Married" className="font-bold text-pink-600">MARRIED</SelectItem>
                                                <SelectItem value="Unknown" className="font-bold">UNKNOWN</SelectItem>
                                            </SelectContent>
                                        </Select>
                                        <FormMessage />
                                    </FormItem>
                                )} />
                            )}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <FormField control={form.control} name="tbType" render={({ field }) => (
                                    <FormItem className="text-left"><FormLabel className="text-[10px] font-black uppercase">TB Classification</FormLabel>
                                    <Select onValueChange={field.onChange} value={field.value ?? undefined}>
                                        <FormControl><SelectTrigger className="font-bold h-11"><SelectValue placeholder="Select Type"/></SelectTrigger></FormControl>
                                        <SelectContent className="rounded-xl">
                                            <SelectItem value="DSTB" className="font-bold">DSTB (Drug Sensitive)</SelectItem>
                                            <SelectItem value="DRTB" className="font-bold">DRTB (Drug Resistant)</SelectItem>
                                        </SelectContent>
                                    </Select>
                                    </FormItem>
                                )} />
                                {watchTbType === 'DSTB' && (
                                    <FormField control={form.control} name="dstbType" render={({ field }) => (
                                        <FormItem className="text-left"><FormLabel className="text-[10px] font-black uppercase">Clinical Site</FormLabel>
                                        <Select onValueChange={field.onChange} value={field.value ?? undefined}>
                                            <FormControl><SelectTrigger className="font-bold h-11"><SelectValue placeholder="Select Site"/></SelectTrigger></FormControl>
                                            <SelectContent className="rounded-xl">
                                                <SelectItem value="Pulmonary TB" className="font-bold">PULMONARY (LUNGS)</SelectItem>
                                                <SelectItem value="Extra Pulmonary" className="font-bold">EXTRA PULMONARY</SelectItem>
                                            </SelectContent>
                                        </Select>
                                        </FormItem>
                                    )}/>
                                )}
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                <DateField name="dateOfResult" label="Diagnosis Date *" required={true} control={form.control} />
                                <DateField name="ipStartDate" label="IP Start Date" control={form.control} />
                                <DateField name="treatmentEndDate" label="Treatment End" control={form.control} />
                            </div>
                        </div>

                        <div className="flex justify-end gap-2 pt-4">
                            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)} className="font-bold uppercase text-xs">Discard</Button>
                            <Button type="submit" className="font-black uppercase tracking-widest shadow-xl shadow-primary/30 h-12 px-12 rounded-2xl">COMMIT PATIENT RECORD</Button>
                        </div>
                    </form>
                </Form>
                {cropImage && (
                    <ImageCropDialog 
                        imgSrc={cropImage} 
                        onCancel={() => setCropImage(null)} 
                        onSave={onCropComplete} 
                        aspect={3/4}
                    />
                )}
            </DialogContent>
        </Dialog>
    );
}
