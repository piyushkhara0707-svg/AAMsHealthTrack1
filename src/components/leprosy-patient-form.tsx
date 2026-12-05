
"use client";

import { useState, useRef, useEffect, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Camera, Upload, User, SwitchCamera } from 'lucide-react';
import type { Chawl, Patient } from '@/lib/types';
import { Textarea } from './ui/textarea';
import { Label } from './ui/label';
import { useToast } from '@/hooks/use-toast';
import { format, parseISO, differenceInYears, isValid, addMonths, isBefore } from 'date-fns';
import Image from 'next/image';
import imageCompression from 'browser-image-compression';
import { Progress } from './ui/progress';
import { ImageCropDialog } from './image-crop-dialog';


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
  abhaId: z.string().optional().nullable(),
  aadharCardNumber: z.string().optional().nullable(),
  dateOfResult: z.string({ required_error: "Date of Result is required."}), 
  remarks: z.string().optional().nullable(),
  leprosyCaseType: z.enum(['PB', 'MB']).optional().nullable(),
  caseType: z.enum(['Adult Case', 'Child Case']).optional().nullable(),
  registrationNumber: z.string().optional().nullable(),
  rftDate: z.string().optional().nullable(),
  status: z.string().optional().nullable(),
});

type PatientFormValues = z.infer<typeof patientSchema>;

interface LeprosyPatientFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (data: Omit<Patient, "id" | "records" | "createdAt" | "caseId">) => void;
  faliyas: string[];
  chawls: Chawl[];
  patientToEdit?: Patient | null;
  isOldPatientForm?: boolean;
}

export function LeprosyPatientForm({ open, onOpenChange, onSubmit, faliyas, chawls, patientToEdit, isOldPatientForm = false }: LeprosyPatientFormProps) {
    const { toast } = useToast();
    const photoInputRef = useRef<HTMLInputElement>(null);
    const [uploadProgress, setUploadProgress] = useState(100);
    const [cropImage, setCropImage] = useState<string | null>(null);
    const videoRef = useRef<HTMLVideoElement>(null);
    const [isCameraOn, setIsCameraOn] = useState(false);
    const [facingMode, setFacingMode] = useState<'user' | 'environment'>('user');
    
    const defaultValues = useMemo(() => {
        const baseDefaults: Partial<PatientFormValues> = {
            patientType: isOldPatientForm ? 'Old' : 'New',
            gender: 'Male',
            faliya: faliyas[0] || '',
            name: '',
            ageAtIdentification: undefined,
            mobile: '',
            address: '',
            registrationNumber: '',
            leprosyCaseType: undefined,
            caseType: 'Adult Case',
            remarks: '',
            profilePhotoUri: '',
            dateOfResult: undefined,
            dateOfBirth: undefined,
            rftDate: undefined,
            status: undefined,
        };
        if (patientToEdit) {
            const formatted: any = { ...patientToEdit };
            const dateFields: (keyof Patient)[] = ['dateOfResult', 'rftDate', 'dateOfBirth'];
            dateFields.forEach(field => {
                if (formatted[field] && isValid(parseISO(formatted[field]))) {
                    formatted[field] = format(parseISO(formatted[field]), 'yyyy-MM-dd');
                } else {
                    formatted[field] = undefined;
                }
            });
            formatted.profilePhotoUri = patientToEdit.photo;
            return { ...baseDefaults, ...formatted };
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
    
    const watchFaliya = form.watch('faliya');
    const watchAddress = form.watch('address');
    const watchDob = form.watch('dateOfBirth');
    const watchResultDate = form.watch('dateOfResult');

    useEffect(() => {
        if (watchDob) {
            try {
                const birthDate = parseISO(watchDob);
                const referenceDate = (watchResultDate && isValid(parseISO(watchResultDate))) 
                    ? parseISO(watchResultDate) 
                    : new Date();
                
                if (isValid(birthDate) && isValid(referenceDate)) {
                    const calculatedAge = differenceInYears(referenceDate, birthDate);
                    if (!isNaN(calculatedAge) && calculatedAge >= 0) {
                        if (form.getValues('ageAtIdentification') !== calculatedAge) {
                            form.setValue('ageAtIdentification', calculatedAge);
                        }
                    }
                }
            } catch (e) {}
        }
    }, [watchDob, watchResultDate, form]);

    useEffect(() => {
        const addressParts = [];
        if (watchAddress) addressParts.push(watchAddress);
        if (watchFaliya) addressParts.push(watchFaliya);
        const newAddress = addressParts.join(', ');
        if(form.getValues('generatedAddress') !== newAddress) {
            form.setValue('generatedAddress', newAddress);
        }
    }, [watchAddress, watchFaliya, form]);

    const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => setCropImage(reader.result as string);
        reader.readAsDataURL(file);
        if (e.target) e.target.value = '';
    };

    const stopCamera = () => {
        if(videoRef.current && videoRef.current.srcObject) {
            const stream = videoRef.current.srcObject as MediaStream;
            stream.getTracks().forEach(track => track.stop());
            videoRef.current.srcObject = null;
        }
        setIsCameraOn(false);
    };
    
    const startCamera = async () => {
        stopCamera(); 
        setIsCameraOn(true);
        try {
          const stream = await navigator.mediaDevices.getUserMedia({ 
            video: { 
                facingMode: facingMode,
                width: { ideal: 1280 },
                height: { ideal: 720 }
            } 
          });
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
            videoRef.current.onloadedmetadata = () => {
                videoRef.current?.play();
            };
          }
        } catch (error) {
          setIsCameraOn(false);
          toast({ variant: 'destructive', title: 'Camera Blocked' });
        }
    };

    const takePicture = async () => {
        if(videoRef.current && videoRef.current.readyState === 4) {
            const canvas = document.createElement('canvas');
            canvas.width = videoRef.current.videoWidth;
            canvas.height = videoRef.current.videoHeight;
            const context = canvas.getContext('2d');
            if(context) {
                context.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
                const dataUri = canvas.toDataURL('image/jpeg', 0.8);
                setCropImage(dataUri);
                stopCamera();
            }
        }
    };

    const onCropComplete = async (croppedUri: string) => {
        setUploadProgress(0);
        try {
            const blob = await imageCompression.dataUrltoFile(croppedUri, 'profile.jpg');
            const compressedFile = await imageCompression(blob, {
                maxSizeMB: 0.1,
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
    }

    const handleFormSubmit = (values: PatientFormValues) => {
        if (values.rftDate && values.dateOfResult && values.leprosyCaseType) {
            const firstDoseDate = parseISO(values.dateOfResult);
            const rftDate = parseISO(values.rftDate);
            const requiredMonths = values.leprosyCaseType === 'PB' ? 6 : 12;
            const minimumRftDate = addMonths(firstDoseDate, requiredMonths);

            if (isBefore(rftDate, minimumRftDate)) {
                 toast({
                    variant: 'destructive',
                    title: 'Invalid RFT Date',
                    description: `For ${values.leprosyCaseType} case, RFT date must be at least ${requiredMonths} months after the first dose.`,
                });
                return;
            }
        }

        const dataToSubmit: any = {
            ...values,
            photo: values.profilePhotoUri,
            dateOfBirth: values.dateOfBirth ? new Date(values.dateOfBirth).toISOString() : undefined,
            dateOfResult: new Date(values.dateOfResult).toISOString(),
            rftDate: values.rftDate ? new Date(values.rftDate).toISOString() : undefined,
        };
        
        if (values.rftDate) {
            dataToSubmit.patientType = 'Old';
            dataToSubmit.status = dataToSubmit.status || 'Cured';
        }

        onSubmit(dataToSubmit as Omit<Patient, "id" | "records" | "createdAt" | "caseId">);
    };
    
    const DateField = ({ name, label, required = false }: { name: "dateOfResult" | "rftDate" | "dateOfBirth", label: string, required?: boolean }) => (
        <FormField
            control={form.control}
            name={name}
            render={({ field }) => (
                <FormItem>
                    <FormLabel className="text-[10px] font-black uppercase text-slate-500">{label}{required && ' *'}</FormLabel>
                    <FormControl>
                      <Input type="date" {...field} value={field.value ?? ''} className="font-bold h-11" />
                    </FormControl>
                    <FormMessage />
                </FormItem>
            )}
        />
    );


    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent 
                className="max-w-2xl"
                onInteractOutside={(e) => { e.preventDefault(); }}
            >
                <DialogHeader>
                    <DialogTitle>{patientToEdit ? 'Update Case Record' : (isOldPatientForm ? 'Add Old Case' : 'New Case Enrollment')}</DialogTitle>
                    <DialogDescription>Enter the details for the patient. Fields marked with * are required.</DialogDescription>
                </DialogHeader>
                <Form {...form}>
                    <form onSubmit={form.handleSubmit(handleFormSubmit)} className="space-y-6 max-h-[80vh] overflow-y-auto p-4 scrollbar-hide">
                        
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
                                                <p className="text-[10px] font-black text-white mt-2 uppercase">{uploadProgress.toFixed(0)}% SYNCING</p>
                                            </div>
                                        )}
                                    </div>
                                     <div className="flex gap-2">
                                        {!isCameraOn ? (
                                            <Button type="button" size="sm" variant="outline" className="h-10 font-black uppercase text-[10px] border-2" onClick={startCamera}><Camera className="mr-2 h-4 w-4 text-primary"/>CAMERA</Button>
                                        ) : (
                                            <>
                                                <Button type="button" size="sm" className="h-10 font-black uppercase text-[10px]" onClick={takePicture}>CAPTURE</Button>
                                                <Button type="button" variant="outline" size="icon" className="h-10 w-10 border-2" onClick={() => setFacingMode(p => p === 'user' ? 'environment' : 'user')}><SwitchCamera/></Button>
                                                <Button type="button" variant="ghost" size="sm" className="h-10 font-black uppercase text-[10px]" onClick={stopCamera}>STOP</Button>
                                            </>
                                        )}
                                        <Button type="button" size="sm" variant="outline" className="h-10 font-black uppercase text-[10px] border-2" onClick={() => photoInputRef.current?.click()}><Upload className="mr-2 h-4 w-4 text-primary"/>UPLOAD</Button>
                                    </div>
                                    {isCameraOn && <video ref={videoRef} className="w-full aspect-video rounded-xl bg-slate-900 shadow-inner mt-4" autoPlay muted playsInline />}
                                    <input type="file" ref={photoInputRef} className="hidden" accept="image/*" onChange={handleFileSelect} />
                                    <FormMessage />
                                </FormItem>
                            )}
                        />


                        <h3 className="text-sm font-black uppercase tracking-widest text-primary border-b pb-1">Basic Information</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <FormField control={form.control} name="name" render={({ field }) => (
                                <FormItem>
                                    <FormLabel className="text-[10px] font-black uppercase text-slate-500">Full Name *</FormLabel>
                                    <FormControl><Input placeholder="Patient's full name" {...field} value={field.value ?? ''} className="font-bold h-11" /></FormControl>
                                    <FormMessage />
                                </FormItem>
                            )} />
                            <FormField control={form.control} name="ageAtIdentification" render={({ field }) => (
                                <FormItem>
                                    <FormLabel className="text-[10px] font-black uppercase text-slate-500">Age at Identification (Auto)</FormLabel>
                                    <FormControl><Input type="number" placeholder="Calculated from DOB" {...field} value={field.value ?? ''} className="font-black text-primary bg-primary/5 h-11 border-primary/20" /></FormControl>
                                </FormItem>
                            )} />
                            <FormField control={form.control} name="gender" render={({ field }) => (
                                <FormItem>
                                    <FormLabel className="text-[10px] font-black uppercase text-slate-500">Gender Identity</FormLabel>
                                    <Select onValueChange={field.onChange} value={field.value || undefined}>
                                        <FormControl><SelectTrigger className="font-bold h-11"><SelectValue placeholder="Select gender" /></SelectTrigger></FormControl>
                                        <SelectContent className="rounded-xl">
                                            <SelectItem value="Male" className="font-bold">MALE</SelectItem>
                                            <SelectItem value="Female" className="font-bold">FEMALE</SelectItem>
                                            <SelectItem value="Transgender" className="font-bold">TRANSGENDER</SelectItem>
                                        </SelectContent>
                                    </Select>
                                    <FormMessage />
                                </FormItem>
                            )} />
                            <FormField control={form.control} name="mobile" render={({ field }) => (
                                <FormItem>
                                    <FormLabel className="text-[10px] font-black uppercase text-slate-500">Mobile Number</FormLabel>
                                    <FormControl><Input type="tel" maxLength={10} placeholder="10-digit number" {...field} value={field.value ?? ''} className="font-bold h-11" /></FormControl>
                                    <FormMessage />
                                </FormItem>
                            )} />
                        </div>

                        <h3 className="text-sm font-black uppercase tracking-widest text-primary border-b pb-1">Identity & Documents</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <FormField control={form.control} name="aadharCardNumber" render={({ field }) => (
                                <FormItem>
                                    <FormLabel className="text-[10px] font-black uppercase text-slate-500">Aadhar Card Number (Optional)</FormLabel>
                                    <FormControl><Input maxLength={12} placeholder="12-digit UID" {...field} value={field.value ?? ''} className="font-bold h-11" /></FormControl>
                                    <FormMessage />
                                </FormItem>
                            )} />
                             <FormField control={form.control} name="abhaId" render={({ field }) => (
                                <FormItem>
                                    <FormLabel className="text-[10px] font-black uppercase text-slate-500">ABHA ID Number (Optional)</FormLabel>
                                    <FormControl><Input placeholder="14-digit ABHA Number" {...field} value={field.value ?? ''} className="font-bold h-11" /></FormControl>
                                    <FormMessage />
                                </FormItem>
                            )} />
                        </div>

                        <FormField control={form.control} name="address" render={({ field }) => (
                            <FormItem>
                                <FormLabel className="text-[10px] font-black uppercase text-slate-500">Address</FormLabel>
                                <FormControl><Textarea {...field} value={field.value ?? ''} className="font-medium text-xs h-11" /></FormControl>
                            </FormItem>
                        )} />
                        
                         <FormField control={form.control} name="faliya" render={({ field }) => (
                            <FormItem>
                                <FormLabel className="text-[10px] font-black uppercase text-slate-500">Pada / Faliya *</FormLabel>
                                <Select onValueChange={field.onChange} value={field.value || undefined}>
                                    <FormControl><SelectTrigger className="font-bold h-11"><SelectValue placeholder="Select Faliya" /></SelectTrigger></FormControl>
                                    <SelectContent className="rounded-xl">
                                        {faliyas.map(f => <SelectItem key={f} value={f} className="font-bold uppercase">{f}</SelectItem>)}
                                    </SelectContent>
                                </Select>
                                <FormMessage />
                            </FormItem>
                        )} />
                        
                        <FormField control={form.control} name="generatedAddress" render={({ field }) => (
                            <FormItem>
                                <FormLabel className="text-[10px] font-black uppercase text-slate-500">Generated Address</FormLabel>
                                <FormControl><Textarea {...field} readOnly value={field.value ?? ''} className="bg-slate-50 font-bold text-xs h-11" /></FormControl>
                            </FormItem>
                        )} />

                        <h3 className="text-sm font-black uppercase tracking-widest text-primary border-b pb-1">Medical Details</h3>

                         <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <FormField control={form.control} name="registrationNumber" render={({ field }) => (
                                <FormItem>
                                    <FormLabel className="text-[10px] font-black">Registration No.</FormLabel>
                                    <FormControl><Input {...field} value={field.value ?? ''} className="font-bold h-11" /></FormControl>
                                </FormItem>
                            )} />
                            <FormField control={form.control} name="leprosyCaseType" render={({ field }) => (
                                <FormItem>
                                    <FormLabel className="text-[10px] font-black">Classification (PB/MB)</FormLabel>
                                    <Select onValueChange={field.onChange} value={field.value || undefined}>
                                        <FormControl><SelectTrigger className="font-bold h-11"><SelectValue placeholder="Select Case Type" /></SelectTrigger></FormControl>
                                        <SelectContent className="rounded-xl">
                                            <SelectItem value="PB" className="font-bold">PB (Paucibacillary)</SelectItem>
                                            <SelectItem value="MB" className="font-bold">MB (Multibacillary)</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </FormItem>
                            )} />
                        </div>
                        <FormField control={form.control} name="caseType" render={({ field }) => (
                            <FormItem>
                                <FormLabel className="text-[10px] font-black uppercase text-slate-500">Age Category</FormLabel>
                                <Select onValueChange={field.onChange} value={field.value || undefined}>
                                    <FormControl><SelectTrigger className="font-bold h-11"><SelectValue placeholder="Select Category" /></SelectTrigger></FormControl>
                                    <SelectContent className="rounded-xl">
                                        <SelectItem value="Adult Case" className="font-bold">ADULT CASE</SelectItem>
                                        <SelectItem value="Child Case" className="font-bold">CHILD CASE (UNDER 14)</SelectItem>
                                    </SelectContent>
                                </Select>
                            </FormItem>
                        )} />
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <DateField name="dateOfBirth" label="Date of Birth" />
                            <DateField name="dateOfResult" label="First Dose Date *" required={true} />
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <DateField name="rftDate" label="RFT Date (Treatment End)" />
                             {isOldPatientForm && (
                                <FormField control={form.control} name="status" render={({ field }) => (
                                    <FormItem>
                                        <FormLabel className="text-[10px] font-black">RFT Status</FormLabel>
                                        <Select onValueChange={field.onChange} value={field.value || undefined}>
                                            <FormControl><SelectTrigger className="font-bold h-11"><SelectValue placeholder="Select Status" /></SelectTrigger></FormControl>
                                            <SelectContent className="rounded-xl">
                                                <SelectItem value="Cured" className="font-bold">CURED</SelectItem>
                                                <SelectItem value="Defaulted" className="font-bold">DEFAULTED</SelectItem>
                                            </SelectContent>
                                        </Select>
                                    </FormItem>
                                )} />
                             )}
                        </div>

                         <FormField control={form.control} name="remarks" render={({ field }) => ( <FormItem><FormLabel className="text-[10px] font-black">Official Remarks</FormLabel><FormControl><Textarea {...field} value={field.value ?? ''} className="font-medium text-xs h-11" /></FormControl></FormItem> )} />

                        <DialogFooter className="pt-8 bg-slate-50 -mx-6 px-8 -mb-6 pb-8 border-t">
                            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)} className="font-bold uppercase text-xs">Discard</Button>
                            <Button type="submit" className="font-black uppercase tracking-widest shadow-xl shadow-primary/30 h-12 px-12 rounded-2xl">COMMIT PATIENT RECORD</Button>
                        </DialogFooter>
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
