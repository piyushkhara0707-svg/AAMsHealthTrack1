
"use client";

import { useState, useRef, useEffect, useMemo } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { MapPin, QrCode, User, Upload, Camera, PlusCircle, Trash2, CreditCard, IdCard, SwitchCamera } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { Chawl, Patient, Faliya } from '@/lib/types';
import { Textarea } from './ui/textarea';
import { Checkbox } from './ui/checkbox';
import QRCode from 'qrcode';
import { Label } from './ui/label';
import { useToast } from '@/hooks/use-toast';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';
import { format, parseISO, differenceInYears, isValid, getYear } from 'date-fns';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from './ui/dialog';
import Image from 'next/image';
import imageCompression from 'browser-image-compression';
import { Progress } from './ui/progress';
import { ImageCropDialog } from './image-crop-dialog';


const patientSchema = z.object({
  profilePhotoUri: z.string().optional(),
  patientType: z.enum(['New', 'Old']).optional(),
  disease: z.string().min(1, "Disease is required."),
  name: z.string().min(2, "Name must be at least 2 characters."),
  dateOfBirth: z.string().optional().nullable(),
  ageAtIdentification: z.coerce.number().optional().nullable(),
  gender: z.enum(['Male', 'Female', 'Transgender', 'Other']).optional().nullable(),
  faliya: z.string().min(1, "Pada/Faliya is required."),
  address: z.string().optional().nullable(),
  generatedAddress: z.string().optional().nullable(),
  mobile: z.string().optional().nullable(),
  
  // Identity Fields
  aadharCardNumber: z.string().optional().nullable(),
  abhaId: z.string().optional().nullable(),

  dateOfDiagnosis: z.string().optional().nullable(),
  dateOfResult: z.string().optional().nullable(),
  caseDetectionYear: z.coerce.number().optional().nullable(),
  status: z.enum(['On Treatment', 'Cured', 'Not Taken', 'Defaulted', 'Under Treatment', 'RFT', 'Death']).optional().nullable(),
  treatmentStartDate: z.string().optional().nullable(),
  remarks: z.string().optional().nullable(),
  latitude: z.coerce.number().optional().nullable(),
  longitude: z.coerce.number().optional().nullable(),
  // Family
  totalFamilyMembers: z.coerce.number().optional().nullable(),
  // Sickle Cell specific fields
  sickleCellGenotype: z.enum(['AA', 'AS', 'SS']).optional().nullable(),
  lastCrisisDate: z.string().optional().nullable(),
  bloodTransfusionCount: z.coerce.number().optional().nullable(),
  hydroxyureaTherapy: z.boolean().optional().nullable(),
  folicAcidSupplement: z.boolean().optional().nullable(),
  penicillinProphylaxis: z.boolean().optional().nullable(),
  followUpDate: z.string().optional().nullable(),
  additionalFollowUps: z.array(z.string()).optional().default([]),
  headOfFamily: z.string().optional().nullable(),
  generatedAddress: z.string().optional().nullable(),
  childrenUnder5: z.coerce.number().optional().nullable(),
  childrenUnder5Medicated: z.coerce.number().optional().nullable(),
}).refine(data => data.dateOfResult || data.dateOfDiagnosis, {
    message: "At least one date (Diagnosis or Result) is required",
    path: ["dateOfResult"]
});

type PatientFormValues = z.infer<typeof patientSchema>;

interface PatientFormProps {
  onSubmit: (data: Omit<Patient, "id" | "records" | "createdAt" | "caseId">) => void;
  onFinished: () => void;
  patientToEdit?: Partial<Patient> | null;
  faliyas: Faliya[];
  commonDiseases: string[];
}

export function PatientForm({ onSubmit, onFinished, patientToEdit, faliyas, commonDiseases }: PatientFormProps) {
    const { toast } = useToast();
    const photoInputRef = useRef<HTMLInputElement>(null);
    const [uploadProgress, setUploadProgress] = useState(100);
    const [cropImage, setCropImage] = useState<string | null>(null);
    
     const defaultValues = useMemo(() => {
        const baseDefaults: Partial<PatientFormValues> = {
            patientType: 'New',
            disease: commonDiseases[0],
            name: '',
            dateOfBirth: '',
            gender: 'Male',
            faliya: faliyas[0]?.name || '',
            address: '',
            generatedAddress: '',
            mobile: '',
            aadharCardNumber: '',
            abhaId: '',
            dateOfDiagnosis: '',
            dateOfResult: '',
            status: 'On Treatment',
            treatmentStartDate: '',
            remarks: '',
            headOfFamily: '',
            additionalFollowUps: [],
            profilePhotoUri: '',
        };

        if (patientToEdit) {
            const formattedPatient: any = { ...patientToEdit };
            const dateFields: (keyof Patient)[] = ['dateOfBirth', 'dateOfDiagnosis', 'dateOfResult', 'treatmentStartDate', 'lastCrisisDate', 'followUpDate'];
            dateFields.forEach(field => {
                if (formattedPatient[field] && isValid(parseISO(formattedPatient[field]))) {
                    formattedPatient[field] = format(parseISO(formattedPatient[field]), 'yyyy-MM-dd');
                } else {
                     formattedPatient[field] = '';
                }
            });
            formattedPatient.profilePhotoUri = patientToEdit.photo || '';
            return { ...baseDefaults, ...formattedPatient };
        }
        
        return baseDefaults;
    }, [patientToEdit, faliyas, commonDiseases]);

    const form = useForm<PatientFormValues>({
        resolver: zodResolver(patientSchema),
        defaultValues,
    });
    
    useEffect(() => {
        form.reset(defaultValues);
    }, [defaultValues, form]);

    const { fields: additionalFollowUpFields, append: appendFollowUp, remove: removeFollowUp } = useFieldArray({
        control: form.control,
        name: "additionalFollowUps"
    });

    const watchAllFields = form.watch();
    const disease = form.watch('disease');
    const faliya = form.watch('faliya');
    const address = form.watch('address');
    const diagnosisDate = form.watch('dateOfDiagnosis');
    const resultDate = form.watch('dateOfResult');
    const watchDob = form.watch('dateOfBirth');

    const [qrCodeDataUrl, setQrCodeDataUrl] = useState('');

    useEffect(() => {
      const activeDate = resultDate || diagnosisDate;
      if (activeDate && isValid(new Date(activeDate))) {
        form.setValue('caseDetectionYear', getYear(new Date(activeDate)));
      }
    }, [diagnosisDate, resultDate, form]);

    // Automatic Age Calculation
    useEffect(() => {
        if (watchDob) {
            try {
                const birthDate = parseISO(watchDob);
                const activeDateString = resultDate || diagnosisDate;
                const referenceDate = (activeDateString && isValid(parseISO(activeDateString))) 
                    ? parseISO(activeDateString) 
                    : new Date();
                
                if (isValid(birthDate) && isValid(referenceDate)) {
                    const calculatedAge = differenceInYears(referenceDate, birthDate);
                    if (!isNaN(calculatedAge) && calculatedAge >= 0) {
                        if (form.getValues('ageAtIdentification') !== calculatedAge) {
                            form.setValue('ageAtIdentification', calculatedAge, { shouldValidate: true });
                        }
                    }
                }
            } catch (e) {}
        }
    }, [watchDob, resultDate, diagnosisDate, form]);
    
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
                onProgress: p => setUploadProgress(p)
            });
            const dataUrl = await imageCompression.getDataUrlFromFile(compressedFile);
            form.setValue('profilePhotoUri', dataUrl);
        } catch (error) {
            toast({ variant: 'destructive', title: 'Upload Error' });
        } finally {
            setUploadProgress(100);
            setCropImage(null);
        }
    };


    useEffect(() => {
      const addressParts = [];
      if (address) {
         addressParts.push(address);
      }
      if (faliya && !address?.includes(faliya)) {
         addressParts.push(faliya);
      }
      
      const newAddress = addressParts.join(', ');
      if (form.getValues('address') !== newAddress) {
          form.setValue('address', newAddress);
      }
    }, [faliya, address, form]);

    useEffect(() => {
        const generateQrCode = async () => {
            try {
                const { name, gender, mobile, dateOfResult, dateOfDiagnosis } = form.getValues();
                const activeDate = dateOfResult || dateOfDiagnosis;
                const qrData = JSON.stringify({
                    patientId: patientToEdit?.patientId || 'N/A', 
                    name: name || "Not Provided",
                    gender: gender || "Not Provided",
                    mobile: mobile || "Not Provided",
                    date: activeDate ? activeDate : "Not Provided",
                });
                
                const url = await QRCode.toDataURL(qrData, {
                    errorCorrectionLevel: 'M',
                    margin: 2,
                    scale: 4,
                });
                setQrCodeDataUrl(url);
            } catch (err: any) {
                console.error('Error generating QR Code.', err);
            }
        };

        const handler = setTimeout(() => {
            generateQrCode();
        }, 500); 

        return () => {
            clearTimeout(handler);
        };
    }, [watchAllFields.name, watchAllFields.gender, watchAllFields.mobile, watchAllFields.dateOfResult, watchAllFields.dateOfDiagnosis, form, patientToEdit]);
    
    const getLocation = () => {
        if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition((position) => {
                form.setValue('latitude', position.coords.latitude.toString());
                form.setValue('longitude', position.coords.longitude.toString());
            }, (error) => {
                toast({ variant: 'destructive', title: "Location Error" });
            });
        }
    };

    const handleFormSubmit = (values: PatientFormValues) => {
        const dataToSubmit: any = {
            ...values,
            dateOfResult: values.dateOfResult || values.dateOfDiagnosis,
            photo: values.profilePhotoUri,
            dateOfBirth: values.dateOfBirth ? new Date(values.dateOfBirth).toISOString() : undefined,
            dateOfDiagnosis: values.dateOfDiagnosis ? new Date(values.dateOfDiagnosis).toISOString() : undefined,
            treatmentStartDate: values.treatmentStartDate ? new Date(values.treatmentStartDate).toISOString() : undefined,
            additionalFollowUps: values.additionalFollowUps?.filter(d => d).map(d => new Date(d).toISOString()),
        };
        onSubmit(dataToSubmit as Omit<Patient, "id" | "records" | "createdAt" | "caseId">);
    };
    
    const DateField = ({ name, label, control, required = false }: { name: keyof PatientFormValues, label: string, control: any, required?: boolean }) => (
        <FormField
            control={control}
            name={name}
            render={({ field }) => (
                <FormItem className="flex flex-col text-left">
                    <FormLabel className="text-[10px] font-black uppercase text-slate-500 mb-1">{label}{required && ' *'}</FormLabel>
                    <FormControl>
                      <Input 
                        type="date" 
                        {...field} 
                        value={(field.value && isValid(parseISO(field.value))) ? format(parseISO(field.value), 'yyyy-MM-dd') : ''} 
                        className="font-bold h-11 w-full max-w-xs"
                      />
                    </FormControl>
                    <FormMessage />
                </FormItem>
            )}
    />
);


    return (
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
                                        <p className="text-[10px] font-black text-white mt-2 uppercase">{uploadProgress.toFixed(0)}% SYNCING</p>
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
                
                <h3 className="text-sm font-black uppercase tracking-widest text-primary border-b pb-1 text-left">Basic Information</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-left">
                     <FormField control={form.control} name="disease" render={({ field }) => (
                        <FormItem className="text-left">
                            <FormLabel className="text-[10px] font-black uppercase text-slate-500">Disease *</FormLabel>
                            <Select onValueChange={field.onChange} value={field.value ?? ''}>
                                <FormControl><SelectTrigger className="font-bold"><SelectValue /></SelectTrigger></FormControl>
                                <SelectContent className="rounded-xl">
                                    {commonDiseases.map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}
                                    <SelectItem value="Sickle Cell Disease">Sickle Cell Disease</SelectItem>
                                </SelectContent>
                            </Select>
                            <FormMessage />
                        </FormItem>
                    )} />
                    <FormField control={form.control} name="name" render={({ field }) => (
                        <FormItem className="text-left">
                            <FormLabel className="text-[10px] font-black uppercase text-slate-500">Full Name *</FormLabel>
                            <FormControl><Input placeholder="Patient's full name" {...field} value={field.value ?? ''} className="font-bold h-11" /></FormControl>
                            <FormMessage />
                        </FormItem>
                    )} />
                </div>
                 <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-left">
                    <DateField name="dateOfBirth" label="Date of Birth" control={form.control} />
                     <FormField control={form.control} name="ageAtIdentification" render={({ field }) => (
                       <FormItem className="text-left">
                           <FormLabel className="text-[10px] font-black uppercase text-slate-500">Age (Auto-calculated)</FormLabel>
                           <FormControl><Input type="number" placeholder="Calculated from DOB" {...field} value={field.value ?? ''} className="font-black h-11 w-full max-w-xs text-primary bg-primary/5 border-primary/20" /></FormControl>
                       </FormItem>
                   )} />
                   <FormField control={form.control} name="gender" render={({ field }) => (
                       <FormItem className="text-left">
                           <FormLabel className="text-[10px] font-black uppercase text-slate-500">Gender Identity</FormLabel>
                           <Select onValueChange={field.onChange} value={field.value ?? ''}>
                               <FormControl><SelectTrigger className="font-bold h-11 w-full max-w-xs"><SelectValue /></SelectTrigger></FormControl>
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
                 <h3 className="text-sm font-black uppercase tracking-widest text-primary border-b pb-1 text-left">Identity & Documents</h3>
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-left">
                    <FormField control={form.control} name="aadharCardNumber" render={({ field }) => (
                        <FormItem className="text-left"><FormLabel className="text-[10px] font-black uppercase text-slate-500">Aadhar Number</FormLabel><FormControl><Input maxLength={12} placeholder="12-digit UID" {...field} value={field.value ?? ''} className="font-bold" /></FormControl></FormItem>
                    )} />
                    <FormField control={form.control} name="abhaId" render={({ field }) => (
                        <FormItem className="text-left"><FormLabel className="text-[10px] font-black uppercase text-slate-500">ABHA ID Number</FormLabel><FormControl><Input placeholder="14-digit ABHA" {...field} value={field.value ?? ''} className="font-bold" /></FormControl></FormItem>
                    )} />
                 </div>
                 <h3 className="text-sm font-black uppercase tracking-widest text-primary border-b pb-1 text-left">Address & Contact</h3>
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-left">
                     <FormField control={form.control} name="faliya" render={({ field }) => (
                        <FormItem className="text-left">
                            <FormLabel className="text-[10px] font-black uppercase text-slate-500">Pada / Faliya *</FormLabel>
                            <Select onValueChange={field.onChange} value={field.value ?? ''}>
                                <FormControl><SelectTrigger className="font-bold h-11"><SelectValue placeholder="Select Area"/></SelectTrigger></FormControl>
                                <SelectContent className="rounded-xl">
                                    {faliyas.map(f => <SelectItem key={f.id} value={f.name}>{f.name}</SelectItem>)}
                                </SelectContent>
                            </Select>
                        </FormItem>
                    )} />
                    <FormField control={form.control} name="mobile" render={({ field }) => (
                        <FormItem className="text-left">
                            <FormLabel className="text-[10px] font-black uppercase text-slate-500">Mobile Number</FormLabel>
                            <FormControl><Input type="tel" maxLength={10} placeholder="10-digit number" {...field} value={field.value ?? ''} className="font-bold h-11" /></FormControl>
                        </FormItem>
                    )} />
                </div>
                 <FormField control={form.control} name="address" render={({ field }) => (
                    <FormItem className="text-left">
                        <FormLabel className="text-[10px] font-black uppercase text-slate-500">Residential Address</FormLabel>
                        <FormControl><Textarea {...field} value={field.value ?? ''} className="font-medium text-xs h-11 border-slate-200" /></FormControl>
                    </FormItem>
                )} />

                <h3 className="text-sm font-black uppercase tracking-widest text-primary border-b pb-1 text-left">Medical Details</h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-left">
                    <DateField name="dateOfResult" label="Diagnosis / Result Date *" control={form.control} required />
                    <FormField control={form.control} name="caseDetectionYear" render={({ field }) => (
                        <FormItem className="text-left">
                            <FormLabel className="text-[10px] font-black uppercase text-slate-500">Detection Year</FormLabel>
                            <FormControl><Input type="number" {...field} value={field.value ?? ''} readOnly className="bg-slate-50 font-bold h-11 w-full max-w-xs" /></FormControl>
                        </FormItem>
                    )} />
                </div>

                <FormField control={form.control} name="status" render={({ field }) => (
                    <FormItem className="text-left">
                        <FormLabel className="text-[10px] font-black uppercase text-slate-500">Treatment Status</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value ?? undefined}>
                            <FormControl><SelectTrigger className="font-bold h-11 w-full max-w-xs"><SelectValue /></SelectTrigger></FormControl>
                            <SelectContent className="rounded-xl">
                                <SelectItem value="On Treatment" className="font-bold">ON TREATMENT</SelectItem>
                                <SelectItem value="Cured" className="font-bold">CURED</SelectItem>
                                <SelectItem value="Defaulted" className="font-bold">DEFAULTED</SelectItem>
                                <SelectItem value="Not Taken" className="font-bold">NOT TAKEN</SelectItem>
                                <SelectItem value="Death" className="font-bold">DECEASED</SelectItem>
                            </SelectContent>
                        </Select>
                        <FormMessage />
                    </FormItem>
                )} />

                {disease === 'Sickle Cell Disease' && (
                    <div className="p-4 bg-muted/30 rounded-2xl border border-muted/50 space-y-4 text-left">
                        <h4 className="text-xs font-black uppercase tracking-widest text-primary">Sickle Cell Specifics</h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <FormField control={form.control} name="sickleCellGenotype" render={({ field }) => (
                               <FormItem className="text-left">
                                   <FormLabel className="text-[10px] font-black">Genotype</FormLabel>
                                   <Select onValueChange={field.onChange} value={field.value ?? undefined}>
                                       <FormControl><SelectTrigger className="font-bold text-xs h-9"><SelectValue /></SelectTrigger></FormControl>
                                       <SelectContent className="rounded-xl">
                                           <SelectItem value="AA" className="font-bold">AA (NORMAL)</SelectItem>
                                           <SelectItem value="AS" className="font-bold">AS (CARRIER/TRAIT)</SelectItem>
                                           <SelectItem value="SS" className="font-bold">SS (DISEASE)</SelectItem>
                                       </SelectContent>
                                   </Select>
                               </FormItem>
                           )} />
                             <DateField name="lastCrisisDate" label="Last Crisis Date" control={form.control} />
                        </div>
                         <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-left">
                            <FormField control={form.control} name="bloodTransfusionCount" render={({ field }) => (
                                <FormItem className="text-left">
                                    <FormLabel className="text-[10px] font-black">Blood Transfusions</FormLabel>
                                    <FormControl><Input type="number" {...field} value={field.value ?? ''} className="font-bold text-xs h-9" /></FormControl>
                                </FormItem>
                            )} />
                        </div>
                        <div className="flex flex-wrap gap-4 text-left">
                           <FormField control={form.control} name="hydroxyureaTherapy" render={({ field }) => (<FormItem className="flex flex-row items-center space-x-2 space-y-0"><FormControl><Checkbox checked={!!field.value} onCheckedChange={field.onChange} /></FormControl><Label className="text-xs font-bold">On Hydroxyurea Therapy</Label></FormItem>)} />
                           <FormField control={form.control} name="folicAcidSupplement" render={({ field }) => (<FormItem className="flex flex-row items-center space-x-2 space-y-0"><FormControl><Checkbox checked={!!field.value} onCheckedChange={field.onChange} /></FormControl><Label className="text-xs font-bold">On Folic Acid</Label></FormItem>)} />
                           <FormField control={form.control} name="penicillinProphylaxis" render={({ field }) => (<FormItem className="flex flex-row items-center space-x-2 space-y-0"><FormControl><Checkbox checked={!!field.value} onCheckedChange={field.onChange} /></FormControl><Label className="text-xs font-bold">On Penicillin</Label></FormItem>)} />
                        </div>
                    </div>
                )}
                 <h3 className="text-lg font-semibold pt-4 border-b text-left">Follow-up</h3>
                 <div className="space-y-4 text-left">
                    <DateField name="followUpDate" label="Next Follow-up Date" control={form.control} />
                     <div className="text-left">
                        <Label className="text-[10px] font-black uppercase text-slate-500">Additional Follow-up Dates</Label>
                        {additionalFollowUpFields.map((field, index) => (
                            <div key={field.id} className="flex items-center gap-2 mt-2 text-left">
                                <Input
                                    type="date"
                                    {...form.register(`additionalFollowUps.${index}` as const)}
                                    defaultValue={field.value ? field.value : ''}
                                    className="font-bold h-10 w-full max-w-xs"
                                />
                                <Button type="button" variant="destructive" size="icon" className="rounded-xl h-10 w-10 flex-shrink-0 shadow-lg" onClick={() => removeFollowUp(index)}><Trash2 className="h-4 w-4" /></Button>
                            </div>
                        ))}
                        <Button type="button" variant="outline" size="sm" className="mt-3 font-black text-[9px] uppercase border-2 h-9 rounded-xl" onClick={() => appendFollowUp('')}><PlusCircle className="mr-2 h-3.5 w-3.5"/>Add Another Follow-up</Button>
                    </div>
                </div>

                 <h3 className="text-sm font-black uppercase tracking-widest text-primary border-b pb-1 text-left">Family Information</h3>
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-left">
                     <FormField control={form.control} name="headOfFamily" render={({ field }) => ( <FormItem className="text-left"><FormLabel className="text-[10px] font-black">Head of Family</FormLabel><FormControl><Input {...field} value={field.value ?? ''} className="font-bold h-11" /></FormControl></FormItem> )} />
                     <FormField control={form.control} name="totalFamilyMembers" render={({ field }) => ( <FormItem className="text-left"><FormLabel className="text-[10px] font-black">Total Family Members (excl. patient)</FormLabel><FormControl><Input type="number" {...field} value={field.value ?? ''} className="font-bold h-11" /></FormControl></FormItem> )} />
                 </div>
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-left">
                    <FormField control={form.control} name="childrenUnder5" render={({ field }) => ( <FormItem className="text-left"><FormLabel className="text-[10px] font-black">Children under 5</FormLabel><FormControl><Input type="number" {...field} value={field.value ?? ''} className="font-bold h-11" /></FormControl></FormItem> )} />
                    <FormField control={form.control} name="childrenUnder5Medicated" render={({ field }) => ( <FormItem className="text-left"><FormLabel className="text-[10px] font-black">Children Medicated</FormLabel><FormControl><Input type="number" {...field} value={field.value ?? ''} className="font-bold h-11" /></FormControl></FormItem> )} />
                 </div>

                 <h3 className="text-sm font-black uppercase tracking-widest text-primary border-b pb-1 text-left">Location & QR Code</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-end text-left">
                    <div className="grid grid-cols-2 gap-4 flex-1 text-left">
                        <FormField control={form.control} name="latitude" render={({ field }) => ( <FormItem className="text-left"><FormLabel className="text-[10px] font-black">Lat</FormLabel><FormControl><Input {...field} value={field.value?.toString() ?? ''} className="font-bold h-11" /></FormControl></FormItem> )} />
                        <FormField control={form.control} name="longitude" render={({ field }) => ( <FormItem className="text-left"><FormLabel className="text-[10px] font-black">Lon</FormLabel><FormControl><Input {...field} value={field.value?.toString() ?? ''} className="font-bold h-11" /></FormControl></FormItem> )} />
                    </div>
                     <Button type="button" onClick={getLocation} variant="outline" className="mt-6 h-11 font-black uppercase text-[10px] border-2 shadow-sm"><MapPin className="h-4 w-4 text-primary mr-2"/>Sync GPS</Button>
                </div>
                 <div className="flex flex-col items-center gap-4 bg-slate-50 p-8 rounded-[2rem] border-2 border-dashed border-slate-200 shadow-inner text-left">
                    {qrCodeDataUrl ? (
                        <div className="bg-white p-4 rounded-3xl shadow-2xl border-4 border-primary/10">
                            <Image src={qrCodeDataUrl} alt="Patient Data QR Code" width={192} height={192} />
                        </div>
                        ) : (
                        <div className="w-48 h-48 bg-muted rounded-3xl flex items-center justify-center text-[10px] font-black uppercase text-slate-400 text-center px-6">
                            QR Code Hub Standby
                        </div>
                    )}
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] text-center">Protocol Active Sync</p>
                </div>

                 <FormField control={form.control} name="remarks" render={({ field }) => ( <FormItem className="text-left"><FormLabel className="text-[10px] font-black">Official Remarks</FormLabel><FormControl><Textarea {...field} value={field.value ?? ''} className="font-medium text-xs h-11 border-slate-200" /></FormControl></FormItem> )} />
                
                <div className="pt-8 bg-slate-50 -mx-6 px-8 -mb-6 pb-8 border-t flex justify-end gap-3 text-left">
                    <Button type="button" variant="ghost" onClick={onFinished} className="font-bold uppercase text-xs">Discard</Button>
                    <Button type="submit" className="font-black uppercase tracking-widest shadow-xl shadow-primary/30 h-12 px-12 rounded-2xl">COMMIT PATIENT RECORD</Button>
                </div>
            </form>
            {cropImage && (
                <ImageCropDialog 
                    imgSrc={cropImage} 
                    onCancel={() => setCropImage(null)} 
                    onSave={onCropComplete} 
                    aspect={3/4}
                />
            )}
        </Form>
    );
}
