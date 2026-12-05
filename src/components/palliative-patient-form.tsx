
"use client";

import React, { useState, useRef, useEffect } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Camera, Upload, MapPin, PlusCircle, Trash2, ShieldCheck, Heart, User, Clock } from 'lucide-react';
import type { PalliativePatient, MediaItem, Gender } from '@/lib/types';
import { format, parseISO, differenceInYears, isValid } from 'date-fns';
import imageCompression from 'browser-image-compression';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { Card } from '@/components/ui/card';
import Image from 'next/image';

const palliativeConditions = [
    "Cancer", "End-stage Organ Failure", "Neurological Condition", 
    "HIV/AIDS", "Advanced Chronic Illness", "Other"
];

const patientSchema = z.object({
    name: z.string().min(2, "Name is required."),
    dateOfBirth: z.string().min(1, "DOB is required."),
    gender: z.enum(['Male', 'Female', 'Other', 'Transgender']),
    address: z.string().min(1, "Address is required."),
    mobile: z.string().regex(/^\d{10}$/, "Mobile must be 10 digits."),
    condition: z.enum(['Cancer', 'End-stage Organ Failure', 'Neurological Condition', 'HIV/AIDS', 'Advanced Chronic Illness', 'Other']),
    otherConditionDetails: z.string().optional(),
    durationYears: z.coerce.number().min(0),
    durationMonths: z.coerce.number().min(0).max(11),
    treatmentStatus: z.enum(['On Treatment', 'Not on Treatment']),
    hasComorbidity: z.boolean(),
    comorbidityDetails: z.string().optional(),
    latitude: z.string().optional(),
    longitude: z.string().optional(),
    photo: z.string().optional(),
    status: z.enum(['Active', 'Death']).default('Active'),
    age: z.number().optional(),
});

type FormValues = z.infer<typeof patientSchema>;

interface PalliativePatientFormProps {
    onSubmit: (data: Omit<PalliativePatient, 'id' | 'createdAt' | 'aamCentreId' | 'aamCentreName' | 'records' | 'followUpPhotos'>) => void;
    onCancel: () => void;
    patientToEdit?: PalliativePatient | null;
}

export function PalliativePatientForm({ onSubmit, onCancel, patientToEdit }: PalliativePatientFormProps) {
    const [progress, setProgress] = useState(100);
    const photoInputRef = useRef<HTMLInputElement>(null);

    const form = useForm<FormValues>({
        resolver: zodResolver(patientSchema),
        defaultValues: patientToEdit ? {
            name: patientToEdit.name || '',
            dateOfBirth: patientToEdit.dateOfBirth ? format(parseISO(patientToEdit.dateOfBirth), 'yyyy-MM-dd') : '',
            gender: patientToEdit.gender || 'Male',
            address: patientToEdit.address || '',
            mobile: patientToEdit.mobile || '',
            condition: patientToEdit.condition || 'Cancer',
            otherConditionDetails: patientToEdit.otherConditionDetails || '',
            durationYears: patientToEdit.durationYears || 0,
            durationMonths: patientToEdit.durationMonths || 0,
            treatmentStatus: patientToEdit.treatmentStatus || 'On Treatment',
            hasComorbidity: !!patientToEdit.hasComorbidity,
            comorbidityDetails: patientToEdit.comorbidityDetails || '',
            latitude: patientToEdit.latitude || '',
            longitude: patientToEdit.longitude || '',
            photo: patientToEdit.photo || '',
            status: patientToEdit.status || 'Active',
            age: patientToEdit.age || 0,
        } : {
            name: '',
            dateOfBirth: '',
            gender: 'Male',
            address: '',
            mobile: '',
            condition: 'Cancer',
            otherConditionDetails: '',
            durationYears: 0,
            durationMonths: 0,
            treatmentStatus: 'On Treatment',
            hasComorbidity: false,
            comorbidityDetails: '',
            latitude: '',
            longitude: '',
            photo: '',
            status: 'Active',
            age: 0,
        },
    });

    const watchCondition = form.watch('condition');
    const watchHasComorbidity = form.watch('hasComorbidity');
    const photoValue = form.watch('photo');
    const watchDob = form.watch('dateOfBirth');

    // Real-time Age Calculation logic - Today based
    useEffect(() => {
        if (watchDob) {
            try {
                const birthDate = parseISO(watchDob);
                if (isValid(birthDate)) {
                    const calculatedAge = differenceInYears(new Date(), birthDate);
                    if (!isNaN(calculatedAge) && calculatedAge >= 0) {
                        form.setValue('age', calculatedAge);
                    }
                }
            } catch (e) {}
        }
    }, [watchDob, form]);

    const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        try {
            setProgress(0);
            const compressed = await imageCompression(file, { maxSizeMB: 0.2, maxWidthOrHeight: 800, onProgress: p => setProgress(p) });
            const dataUrl = await imageCompression.getDataUrlFromFile(compressed);
            form.setValue('photo', dataUrl);
        } catch (error) { console.error(error); }
        finally { setProgress(100); }
    };

    const getLocation = () => {
        if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(
                (pos) => {
                    form.setValue('latitude', String(pos.coords.latitude));
                    form.setValue('longitude', String(pos.coords.longitude));
                }
            );
        }
    };

    return (
        <Form {...form}>
            <form onSubmit={form.handleSubmit(v => onSubmit(v as any))} className="space-y-8 max-h-[75vh] overflow-y-auto p-1 pr-4 scrollbar-hide">
                
                <div className="flex flex-col items-center gap-4 py-4">
                    <div className="w-32 h-40 rounded-[2rem] border-4 border-white shadow-2xl bg-slate-100 overflow-hidden relative flex items-center justify-center">
                        {photoValue ? <Image src={photoValue} alt="Profile" fill className="object-cover" /> : <User className="h-12 w-12 text-slate-300"/>}
                        {progress < 100 && (
                            <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm flex flex-col items-center justify-center p-4">
                                <Progress value={progress} className="h-1 w-full bg-white/20" />
                                <p className="text-[10px] font-black text-white mt-2 uppercase">Syncing</p>
                            </div>
                        )}
                    </div>
                    <Button type="button" variant="outline" size="sm" className="font-black uppercase text-[10px] h-9 border-2" onClick={() => photoInputRef.current?.click()}><Camera className="mr-2 h-4 w-4 text-primary"/>UPLOAD PHOTO</Button>
                    <input type="file" ref={photoInputRef} className="hidden" accept="image/*" onChange={handlePhotoUpload} />
                </div>

                <div className="space-y-6">
                    <h3 className="text-xs font-black uppercase tracking-[0.2em] text-primary border-b-2 border-primary/10 pb-1.5 flex items-center gap-2">
                        <User className="h-4 w-4" /> 1. Personal Identity
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <FormField control={form.control} name="name" render={({ field }) => (
                            <FormItem><FormLabel className="text-[10px] font-black uppercase text-slate-500">Legal Name *</FormLabel><FormControl><Input {...field} value={field.value ?? ''} className="h-11 font-black uppercase" /></FormControl><FormMessage /></FormItem>
                        )} />
                        <FormField control={form.control} name="dateOfBirth" render={({ field }) => (
                            <FormItem><FormLabel className="text-[10px] font-black uppercase text-slate-500">Date of Birth *</FormLabel><FormControl><Input type="date" {...field} value={field.value ?? ''} className="h-11 font-bold" /></FormControl><FormMessage /></FormItem>
                        )} />
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <FormField control={form.control} name="age" render={({ field }) => (
                            <FormItem><FormLabel className="text-[10px] font-black uppercase text-slate-500">Current Age (Auto)</FormLabel><FormControl><Input {...field} value={field.value ?? ''} readOnly className="h-11 font-black text-primary bg-primary/5 border-primary/20" /></FormControl></FormItem>
                        )} />
                        <FormField control={form.control} name="gender" render={({ field }) => (
                            <FormItem className="md:col-span-2"><FormLabel className="text-[10px] font-black uppercase text-slate-500">Gender Identity</FormLabel>
                                <Select onValueChange={field.onChange} value={field.value || undefined}>
                                    <FormControl><SelectTrigger className="font-bold h-11"><SelectValue /></SelectTrigger></FormControl>
                                    <SelectContent className="rounded-xl">
                                        <SelectItem value="Male" className="font-bold">MALE</SelectItem>
                                        <SelectItem value="Female" className="font-bold">FEMALE</SelectItem>
                                        <SelectItem value="Transgender" className="font-bold">TRANSGENDER</SelectItem>
                                        <SelectItem value="Other" className="font-bold">OTHER</SelectItem>
                                    </SelectContent>
                                </Select>
                            </FormItem>
                        )} />
                    </div>
                    <FormField control={form.control} name="mobile" render={({ field }) => (
                        <FormItem><FormLabel className="text-[10px] font-black uppercase text-slate-500">Contact Number *</FormLabel><FormControl><Input type="tel" maxLength={10} {...field} value={field.value ?? ''} className="h-11 font-mono font-bold" /></FormControl><FormMessage /></FormItem>
                    )} />
                    <FormField control={form.control} name="address" render={({ field }) => (
                        <FormItem><FormLabel className="text-[10px] font-black uppercase text-slate-500">Residential Address *</FormLabel><FormControl><Textarea {...field} value={field.value ?? ''} className="font-medium min-h-[80px]" /></FormControl><FormMessage /></FormItem>
                    )} />
                </div>

                <div className="space-y-6">
                    <h3 className="text-xs font-black uppercase tracking-[0.2em] text-primary border-b-2 border-primary/10 pb-1.5 flex items-center gap-2">
                        <Heart className="h-4 w-4" /> 2. Clinical Condition
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <FormField control={form.control} name="condition" render={({ field }) => (
                            <FormItem><FormLabel className="text-[10px] font-black uppercase text-slate-500">Primary Condition *</FormLabel>
                                <Select onValueChange={field.onChange} value={field.value || undefined}>
                                    <FormControl><SelectTrigger className="font-bold h-11"><SelectValue /></SelectTrigger></FormControl>
                                    <SelectContent className="rounded-xl">
                                        {palliativeConditions.map(c => <SelectItem key={c} value={c} className="font-bold">{c.toUpperCase()}</SelectItem>)}
                                    </SelectContent>
                                </Select>
                            </FormItem>
                        )} />
                        {watchCondition === 'Other' && (
                            <FormField control={form.control} name="otherConditionDetails" render={({ field }) => (
                                <FormItem><FormLabel className="text-[10px] font-black uppercase text-slate-500">Specify Condition</FormLabel><FormControl><Input {...field} value={field.value ?? ''} className="h-11 font-bold" /></FormControl></FormItem>
                            )} />
                        )}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-2">
                            <Label className="text-[10px] font-black uppercase text-slate-500">Duration in Palliative Care</Label>
                            <div className="grid grid-cols-2 gap-3">
                                <FormField control={form.control} name="durationYears" render={({ field }) => (
                                    <FormItem><FormControl><Input type="number" placeholder="Years" {...field} value={field.value ?? ''} className="h-11 font-black text-center" /></FormControl></FormItem>
                                )} />
                                <FormField control={form.control} name="durationMonths" render={({ field }) => (
                                    <FormItem><FormControl><Input type="number" placeholder="Months" {...field} value={field.value ?? ''} className="h-11 font-black text-center" /></FormControl></FormItem>
                                )} />
                            </div>
                        </div>
                        <FormField control={form.control} name="treatmentStatus" render={({ field }) => (
                            <FormItem><FormLabel className="text-[10px] font-black uppercase text-slate-500">Treatment Registry Status</FormLabel>
                                <Select onValueChange={field.onChange} value={field.value || undefined}>
                                    <FormControl><SelectTrigger className="h-11 font-black uppercase text-xs shadow-sm"><SelectValue /></SelectTrigger></FormControl>
                                    <SelectContent className="rounded-xl">
                                        <SelectItem value="On Treatment" className="font-bold">ON TREATMENT</SelectItem>
                                        <SelectItem value="Not on Treatment" className="font-bold">NOT ON TREATMENT</SelectItem>
                                    </SelectContent>
                                </Select>
                            </FormItem>
                        )} />
                    </div>

                    <div className="p-6 bg-slate-50 rounded-[2rem] border-2 border-slate-100 space-y-4">
                        <div className="flex items-center justify-between">
                            <Label className="text-[10px] font-black uppercase tracking-widest text-slate-500">Comorbidity Presence?</Label>
                            <div className="flex items-center gap-2">
                                <Switch checked={watchHasComorbidity} onCheckedChange={v => form.setValue('hasComorbidity', v)} className="scale-75" />
                                <span className="text-[10px] font-black text-slate-400">{watchHasComorbidity ? 'YES' : 'NO'}</span>
                            </div>
                        </div>
                        {watchHasComorbidity && (
                            <FormField control={form.control} name="comorbidityDetails" render={({ field }) => (
                                <FormItem className="animate-in slide-in-from-top-1"><FormControl><Input {...field} value={field.value || ''} placeholder="Enter comorbidity details..." className="h-11 font-bold bg-white border-primary/20" /></FormControl></FormItem>
                            )} />
                        )}
                    </div>
                </div>

                <div className="space-y-6">
                    <h3 className="text-xs font-black uppercase tracking-[0.2em] text-primary border-b-2 border-primary/10 pb-1.5 flex items-center gap-2">
                        <MapPin className="h-4 w-4" /> 3. Geolocation Data
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-end">
                        <div className="grid grid-cols-2 gap-4 flex-1">
                            <FormField control={form.control} name="latitude" render={({ field }) => (
                                <FormItem><FormLabel className="text-[10px] font-black uppercase text-slate-400">Lat</FormLabel><FormControl><Input {...field} value={field.value || ''} className="h-10 font-mono font-bold" /></FormControl></FormItem>
                            )} />
                            <FormField control={form.control} name="longitude" render={({ field }) => (
                                <FormItem><FormLabel className="text-[10px] font-black uppercase text-slate-400">Lon</FormLabel><FormControl><Input {...field} value={field.value || ''} className="h-10 font-mono font-bold" /></FormControl></FormItem>
                            )} />
                        </div>
                        <Button type="button" variant="outline" className="h-10 border-2 font-black uppercase text-[10px]" onClick={getLocation}>SYNC CURRENT GPS</Button>
                    </div>
                </div>

                <DialogFooter className="bg-slate-50 p-6 -mx-6 -mb-6 border-t flex justify-end gap-3 rounded-b-3xl">
                    <Button type="button" variant="ghost" onClick={onCancel} className="font-black uppercase text-xs">Discard</Button>
                    <Button type="submit" className="font-black uppercase tracking-widest h-12 px-12 rounded-2xl shadow-xl shadow-primary/30">COMMIT RECORD</Button>
                </DialogFooter>
            </form>
        </Form>
    );
}
