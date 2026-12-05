
"use client";

import { useState, useRef, useEffect, useMemo } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Camera, Upload, SwitchCamera, PlusCircle, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { Chawl, Patient } from '@/lib/types';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from './ui/checkbox';
import QRCode from 'qrcode';
import { Label } from './ui/label';
import { useToast } from '@/hooks/use-toast';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';
import { format, parseISO, isValid, differenceInYears } from 'date-fns';
import imageCompression from 'browser-image-compression';
import { Progress } from '@/components/ui/progress';
import Image from 'next/image';
import { ImageCropDialog } from './image-crop-dialog';


const symptomsList = [
    { id: 'fever', label: 'Fever' },
    { id: 'headache', label: 'Headache' },
    { id: 'pain-behind-eye', label: 'Pain behind eye' },
    { id: 'joint-pain', label: 'Joint Pain' },
    { id: 'muscles-pain', label: 'Muscles Pain' },
    { id: 'rash', label: 'Rash' },
    { id: 'fever-with-rash', label: 'Fever with Rash' },
    { id: 'nausea', label: 'Nausea' },
    { id: 'vomiting', label: 'Vomiting' },
    { id: 'bleeding', label: 'Bleeding' },
    { id: 'other', label: 'Other' },
];

const patientSchema = z.object({
  profilePhotoUri: z.string().optional(),
  patientType: z.enum(['New', 'Old'], { required_error: "Patient type is required." }),
  name: z.string().min(2, "Name must be at least 2 characters."),
  dateOfBirth: z.string().optional().nullable(),
  ageAtIdentification: z.coerce.number().optional().nullable(),
  gender: z.enum(['Male', 'Female', 'Transgender'], { required_error: "Gender is required." }),
  faliya: z.string().min(1, "Pada/Faliya is required."),
  localityType: z.enum(['Individual House', 'Chawl', 'Society', 'Hostel', 'Hotel', 'Guest House', 'Other']).optional().nullable(),
  chawlRoomNo: z.string().optional().nullable(),
  chawlName: z.string().optional().nullable(),
  societyRoomNo: z.string().optional().nullable(),
  societyName: z.string().optional().nullable(),
  hostelType: z.enum(['Government', 'Private']).optional().nullable(),
  hostelRoomNo: z.string().optional().nullable(),
  hostelName: z.string().optional().nullable(),
  hotelRoomNo: z.string().optional().nullable(),
  hotelName: z.string().optional().nullable(),
  guestHouseRoomNo: z.string().optional().nullable(),
  guestHouseName: z.string().optional().nullable(),
  otherLocality: z.string().optional().nullable(),
  address: z.string().optional().nullable(),
  headOfFamily: z.string().optional().nullable(),
  mobile: z.string().optional().nullable(),
  abhaId: z.string().optional().nullable(),
  aadharCardNumber: z.string().optional().nullable(),
  totalFamilyMembers: z.coerce.number().optional().nullable(),
  hasChildrenUnder5: z.enum(['yes', 'no']).optional().nullable(),
  totalChildren: z.coerce.number().optional().nullable(),
  childrenWithSymptoms: z.coerce.number().optional().nullable(),
  alcoholIntake: z.enum(['yes', 'no']).optional().nullable(),
  natureOfWork: z.string().optional().nullable(),
  placeOfWork: z.string().optional().nullable(),
  residencyStatus: z.enum(['Local', 'Migrate']).optional().nullable(),
  migrationDays: z.coerce.number().optional().nullable(),
  migrationPlaceFrom: z.string().optional().nullable(),
  latitude: z.coerce.number().optional().nullable(),
  longitude: z.coerce.number().optional().nullable(),
  symptoms: z.array(z.string()).optional().default([]),
  otherSymptom: z.string().optional().nullable(),
  dateOfSampling: z.string().optional().nullable(),
  dateOfResult: z.string({ required_error: "Date of Result is required."}),
  treatmentLocationType: z.enum(['Home', 'Hospital']).optional().nullable(),
  hospitalType: z.enum(['Private', 'Government']).optional().nullable(),
  hospitalName: z.string().optional().nullable(),
  hospitalAddress: z.string().optional().nullable(),
  dengueTest: z.string().optional().nullable(),
  treatmentEndDate: z.string().optional().nullable(),
  followUpDate: z.string().optional().nullable(),
  followUpType: z.enum(['3_day', '7_day', '14_day', 'monthly']).optional().nullable(),
  followUpEmail: z.string().email().optional().nullable(),
  remarks: z.string().optional().nullable(),
  additionalFollowUps: z.array(z.string()).optional().default([]),
});

type PatientFormValues = z.infer<typeof patientSchema>;

interface DenguePatientFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (data: Omit<Patient, "id" | "records" | "createdAt" | "caseId" | "patientId" | "status" | "aamCentreId" | "aamCentreName" | "phc">) => void;
  faliyas: string[];
  chawls: Chawl[];
  patientToEdit?: Patient | null;
}

export function DenguePatientForm({ open, onOpenChange, onSubmit, faliyas, chawls, patientToEdit }: DenguePatientFormProps) {
    const { toast } = useToast();
    
    const defaultValues = useMemo(() => {
        const base: Partial<PatientFormValues> = {
            patientType: 'New',
            name: '',
            gender: 'Male',
            mobile: '',
            faliya: faliyas[0] || '',
            symptoms: [],
            additionalFollowUps: [],
        };

        if (patientToEdit) {
            const formatted: any = { ...patientToEdit };
            ['dateOfBirth', 'dateOfSampling', 'dateOfResult', 'treatmentEndDate', 'followUpDate'].forEach(key => {
                if (formatted[key] && isValid(parseISO(formatted[key]))) {
                    formatted[key] = format(parseISO(formatted[key]), 'yyyy-MM-dd');
                }
            });
            formatted.profilePhotoUri = patientToEdit.photo;
            return { ...base, ...formatted };
        }
        return base;
    }, [patientToEdit, faliyas]);

    const form = useForm<PatientFormValues>({
        resolver: zodResolver(patientSchema),
        defaultValues,
    });

    useEffect(() => {
        if (open) form.reset(defaultValues);
    }, [open, defaultValues, form]);

    const { fields, append, remove } = useFieldArray({
        control: form.control,
        name: "additionalFollowUps"
    });


    const [qrCodeDataUrl, setQrCodeDataUrl] = useState('');
    const videoRef = useRef<HTMLVideoElement>(null);
    const [isCameraOn, setIsCameraOn] = useState(false);
    const [hasCameraPermission, setHasCameraPermission] = useState<boolean | null>(null);
    const [facingMode, setFacingMode] = useState<'user' | 'environment'>('user');
    const [uploadProgress, setUploadProgress] = useState(100);
    const [cropImage, setCropImage] = useState<string | null>(null);

    
    const watchAllFields = form.watch();
    const localityType = form.watch('localityType');
    const hasChildren = form.watch('hasChildrenUnder5');
    const residencyStatus = form.watch('residencyStatus');
    const treatmentLocation = form.watch('treatmentLocationType');
    const symptoms = form.watch('symptoms');
    const watchDob = form.watch('dateOfBirth');
    const watchResultDate = form.watch('dateOfResult');


    const handleFormSubmit = (values: PatientFormValues) => {
        const dataToSubmit: any = {
            ...values,
            address: getGeneratedAddress(),
            dateOfBirth: values.dateOfBirth ? new Date(values.dateOfBirth).toISOString() : undefined,
            dateOfSampling: values.dateOfSampling ? new Date(values.dateOfSampling).toISOString() : undefined,
            dateOfResult: new Date(values.dateOfResult).toISOString(),
            treatmentEndDate: values.treatmentEndDate ? new Date(values.treatmentEndDate).toISOString() : undefined,
            followUpDate: values.followUpDate ? new Date(values.followUpDate).toISOString() : undefined,
            additionalFollowUps: values.additionalFollowUps?.filter(d => d).map(d => new Date(d).toISOString()),
        };
        onSubmit(dataToSubmit);
    };
    
    const getGeneratedAddress = useMemo(() => {
        return () => {
            const { localityType, chawlName, chawlRoomNo, societyName, societyRoomNo, hostelName, hostelRoomNo, hotelName, hotelRoomNo, guestHouseName, guestHouseRoomNo, otherLocality, faliya } = form.getValues();
            let addressParts: string[] = [];
            
            if (localityType === 'Chawl' && chawlRoomNo && chawlName) {
                addressParts.push(`Room ${chawlRoomNo}, ${chawlName}`);
            } else if (localityType === 'Society' && societyRoomNo && societyName) {
                addressParts.push(`Room ${societyRoomNo}, ${societyName}`);
            } else if (localityType === 'Hostel' && hostelRoomNo && hostelName) {
                addressParts.push(`Room ${hostelRoomNo}, ${hostelName}`);
            } else if (localityType === 'Hotel' && hotelRoomNo && hotelName) {
                addressParts.push(`Room ${hotelRoomNo}, ${hotelName}`);
            } else if (localityType === 'Guest House' && guestHouseRoomNo && guestHouseName) {
                addressParts.push(`Room ${guestHouseRoomNo}, ${guestHouseName}`);
            } else if (localityType === 'Other' && otherLocality) {
                addressParts.push(otherLocality);
            }
            
            if (faliya) {
                addressParts.push(faliya);
            }
            
            return addressParts.join(', ');
        }
    }, [form]);

    useEffect(() => {
        const generateQrCode = async () => {
            try {
                const { name, gender, mobile, dateOfResult } = form.getValues();
                const qrData = JSON.stringify({
                    patientId: patientToEdit?.patientId || 'N/A', 
                    name: name || "Not Provided",
                    gender: gender || "Not Provided",
                    mobile: mobile || "Not Provided",
                    dateOfResult: dateOfResult ? dateOfResult : "Not Provided",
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
    }, [watchAllFields.name, watchAllFields.gender, watchAllFields.mobile, watchAllFields.dateOfResult, form, patientToEdit]);


    useEffect(() => {
        form.setValue('address', getGeneratedAddress());
    }, [watchAllFields.faliya, watchAllFields.localityType, watchAllFields.chawlName, watchAllFields.chawlRoomNo, watchAllFields.societyName, watchAllFields.societyRoomNo, watchAllFields.hostelName, watchAllFields.hostelRoomNo, watchAllFields.hotelName, watchAllFields.hotelRoomNo, watchAllFields.guestHouseName, watchAllFields.guestHouseRoomNo, watchAllFields.otherLocality, form, getGeneratedAddress]);

    // Age Calculation
    useEffect(() => {
        if (watchDob && watchResultDate) {
            try {
                const age = differenceInYears(new Date(watchResultDate), new Date(watchDob));
                if (!isNaN(age) && age >= 0) form.setValue('ageAtIdentification', age);
            } catch (e) {}
        }
    }, [watchDob, watchResultDate, form]);

    const getLocation = () => {
        if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition((position) => {
                form.setValue('latitude', position.coords.latitude);
                form.setValue('longitude', position.coords.longitude);
            }, (error) => {
                console.error("Error getting location", error);
                toast({ variant: 'destructive', title: "Location Error", description: "Could not get location. Please enter manually." });
            });
        } else {
            toast({ variant: 'destructive', title: "Location Error", description: "Geolocation is not supported by this browser." });
        }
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
          setHasCameraPermission(true);
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
            videoRef.current.onloadedmetadata = () => {
                videoRef.current?.play();
            };
          }
        } catch (error) {
          console.error('Error accessing camera:', error);
          setHasCameraPermission(false);
          toast({
            variant: 'destructive',
            title: 'Camera Access Denied',
            description: 'Please enable camera permissions in your browser settings.',
          });
          setIsCameraOn(false);
        }
    };

    const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => setCropImage(reader.result as string);
        reader.readAsDataURL(file);
        if (e.target) e.target.value = '';
    };

    useEffect(() => {
      return () => {
        stopCamera();
      };
    }, []);

    const handleSwitchCamera = () => {
        setFacingMode(prev => prev === 'user' ? 'environment' : 'user');
    };

    useEffect(() => {
        if (isCameraOn) {
            startCamera();
        }
    }, [facingMode]);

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
    }
    
    const DateField = ({ name, label, required = false }: { name: "dateOfBirth" | "dateOfSampling" | "dateOfResult" | "treatmentEndDate" | "followUpDate", label: string, required?: boolean }) => (
        <FormField
            control={form.control}
            name={name}
            render={({ field }) => (
                <FormItem>
                    <FormLabel className="text-[10px] font-black uppercase text-slate-500">{label}{required && ' *'}</FormLabel>
                    <FormControl>
                        <Input type="date" {...field} value={field.value || ''} onChange={(e) => field.onChange(e.target.value)} className="font-bold h-11" />
                    </FormControl>
                    <FormMessage />
                </FormItem>
            )}
        />
    );


    const LocalityFields = ({ type }: { type: 'Society' | 'Hostel' | 'Hotel' | 'Guest House' }) => {
        const roomNoField = `${type.toLowerCase().replace(' ', '')}RoomNo` as keyof PatientFormValues;
        const nameField = `${type.toLowerCase().replace(' ', '')}Name` as keyof PatientFormValues;

        return (
            <div className="grid grid-cols-3 gap-4">
                <FormField
                    control={form.control}
                    name={roomNoField}
                    render={({ field }) => (
                        <FormItem className="col-span-1">
                            <FormLabel className="text-[10px] font-black">Room No.</FormLabel>
                            <FormControl><Input maxLength={4} {...field} value={field.value ?? ''} className="font-bold h-11" /></FormControl>
                        </FormItem>
                    )}
                />
                <FormField
                    control={form.control}
                    name={nameField}
                    render={({ field }) => (
                        <FormItem className="col-span-2">
                            <FormLabel className="text-[10px] font-black">{type} Name</FormLabel>
                            <FormControl><Input {...field} value={field.value ?? ''} className="font-bold h-11" /></FormControl>
                        </FormItem>
                    )}
                />
            </div>
        );
    };


    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent 
                className="max-w-4xl"
                onInteractOutside={(e) => {
                    e.preventDefault();
                }}
            >
                <DialogHeader>
                    <DialogTitle>{patientToEdit ? `Modify Record: ${patientToEdit.name}` : 'New Case Enrollment'}</DialogTitle>
                    <DialogDescription>Enter the details for the patient. Fields marked with * are required.</DialogDescription>
                </DialogHeader>
                <Form {...form}>
                    <form onSubmit={form.handleSubmit(handleFormSubmit)} className="space-y-6 max-h-[80vh] overflow-y-auto p-4 scroll-smooth scrollbar-hide">
                        
                        <FormField
                            control={form.control}
                            name="profilePhotoUri"
                            render={({ field }) => (
                                <FormItem className="flex flex-col items-center gap-4">
                                    <FormLabel className="text-[10px] font-black uppercase tracking-widest text-slate-500">Patient Profile Evidence</FormLabel>
                                    <div className="w-32 h-40 rounded-2xl border-4 border-white shadow-xl bg-slate-100 overflow-hidden relative flex items-center justify-center">
                                        {field.value ? (
                                            <Image src={field.value} alt="Profile" fill className="object-cover" />
                                        ) : (
                                            <Camera className="h-10 w-10 text-slate-300" />
                                        )}
                                        {uploadProgress < 100 && (
                                            <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm flex flex-col items-center justify-center p-4">
                                                <Progress value={uploadProgress} className="h-1 w-full bg-white/20" />
                                                <p className="text-[10px] font-black text-white mt-2 uppercase">{uploadProgress.toFixed(0)}% SYNC</p>
                                            </div>
                                        )}
                                    </div>
                                    
                                    <div className="w-full max-w-sm space-y-2">
                                        <video ref={videoRef} className={cn("w-full aspect-video rounded-xl bg-slate-900 shadow-inner", !isCameraOn && "hidden")} autoPlay muted playsInline />
                                        
                                        {hasCameraPermission === false && (
                                            <Alert variant="destructive" className="rounded-xl border-none">
                                                <AlertTitle className="text-xs font-black uppercase">Camera Access Denied</AlertTitle>
                                                <AlertDescription className="text-xs font-bold">
                                                    Please allow camera access in your browser settings.
                                                </AlertDescription>
                                            </Alert>
                                        )}

                                        <div className="flex gap-2 justify-center">
                                            {!isCameraOn ? (
                                                <Button type="button" size="sm" variant="outline" className="h-10 font-black uppercase text-[10px] border-2" onClick={startCamera}><Camera className="mr-2 h-4 w-4 text-primary"/>OPEN CAMERA</Button>
                                            ) : (
                                                <>
                                                    <Button type="button" size="sm" className="h-10 font-black uppercase text-[10px]" onClick={takePicture}>CAPTURE</Button>
                                                    <Button type="button" variant="outline" size="icon" className="h-10 w-10 border-2" onClick={handleSwitchCamera}><SwitchCamera/></Button>
                                                    <Button type="button" variant="ghost" size="sm" className="h-10 font-black uppercase text-[10px]" onClick={stopCamera}>STOP</Button>
                                                </>
                                            )}
                                             <Button type="button" variant="outline" size="sm" className="h-10 font-black uppercase text-[10px] border-2" onClick={() => document.getElementById('photo-upload')?.click()}><Upload className="mr-2 h-4 w-4 text-primary"/>UPLOAD</Button>
                                            <input id="photo-upload" type="file" accept="image/*" className="hidden" onChange={handleFileSelect} />
                                        </div>
                                    </div>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />


                        <h3 className="text-sm font-black uppercase tracking-widest text-primary border-b pb-1">Basic Information</h3>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <FormItem>
                                <FormLabel className="text-[10px] font-black uppercase text-slate-500">Disease Name</FormLabel>
                                <FormControl><Input defaultValue="Dengue" disabled className="bg-slate-50 font-bold" /></FormControl>
                            </FormItem>
                            <FormField control={form.control} name="patientType" render={({ field }) => (
                                <FormItem>
                                    <FormLabel className="text-[10px] font-black uppercase text-slate-500">Patient Type *</FormLabel>
                                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                                        <FormControl><SelectTrigger className="font-bold h-11"><SelectValue placeholder="Select type" /></SelectTrigger></FormControl>
                                        <SelectContent className="rounded-xl">
                                            <SelectItem value="New" className="font-bold">NEW CASE</SelectItem>
                                            <SelectItem value="Old" className="font-bold">OLD CASE</SelectItem>
                                        </SelectContent>
                                    </Select>
                                    <FormMessage />
                                </FormItem>
                            )} />
                            <FormField control={form.control} name="name" render={({ field }) => (
                                <FormItem>
                                    <FormLabel className="text-[10px] font-black uppercase text-slate-500">Full Name *</FormLabel>
                                    <FormControl><Input placeholder="Patient's full name" {...field} value={field.value ?? ''} className="font-bold h-11" /></FormControl>
                                    <FormMessage />
                                </FormItem>
                            )} />
                        </div>

                         <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <DateField name="dateOfBirth" label="Date of Birth" />
                             <FormField control={form.control} name="ageAtIdentification" render={({ field }) => (
                                <FormItem>
                                    <FormLabel className="text-[10px] font-black uppercase text-slate-500">Age at Identification</FormLabel>
                                    <FormControl><Input type="number" placeholder="Calculated from DOB" {...field} value={field.value ?? ''} readOnly className="bg-slate-50 font-bold h-11" /></FormControl>
                                </FormItem>
                            )} />
                            <FormField control={form.control} name="gender" render={({ field }) => (
                                <FormItem>
                                    <FormLabel className="text-[10px] font-black uppercase text-slate-500">Gender *</FormLabel>
                                    <Select onValueChange={field.onChange} defaultValue={field.value}>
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
                        </div>
                        
                        <h3 className="text-sm font-black uppercase tracking-widest text-primary border-b pb-1">Identity & Documents</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <FormField control={form.control} name="aadharCardNumber" render={({ field }) => (
                                <FormItem>
                                    <FormLabel className="text-[10px] font-black uppercase text-slate-500">Aadhar Card Number (Optional)</FormLabel>
                                    <FormControl><Input maxLength={12} placeholder="12-digit number" {...field} value={field.value ?? ''} className="font-bold" /></FormControl>
                                    <FormMessage />
                                </FormItem>
                            )} />
                             <FormField control={form.control} name="abhaId" render={({ field }) => (
                                <FormItem>
                                    <FormLabel className="text-[10px] font-black uppercase text-slate-500">ABHA ID Number (Optional)</FormLabel>
                                    <FormControl><Input placeholder="14-digit number" {...field} value={field.value ?? ''} className="font-bold" /></FormControl>
                                    <FormMessage />
                                </FormItem>
                            )} />
                        </div>

                        <h3 className="text-sm font-black uppercase tracking-widest text-primary border-b pb-1">Address & Contact</h3>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <FormField control={form.control} name="faliya" render={({ field }) => (
                                <FormItem>
                                    <FormLabel className="text-[10px] font-black uppercase text-slate-500">Pada / Faliya *</FormLabel>
                                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                                        <FormControl><SelectTrigger className="font-bold h-11"><SelectValue placeholder="Select Faliya" /></SelectTrigger></FormControl>
                                        <SelectContent className="rounded-xl">
                                            {faliyas.map(f => <SelectItem key={f} value={f} className="font-bold uppercase">{f}</SelectItem>)}
                                        </SelectContent>
                                    </Select>
                                    <FormMessage />
                                </FormItem>
                            )} />
                             <FormField control={form.control} name="mobile" render={({ field }) => (
                                <FormItem>
                                    <FormLabel className="text-[10px] font-black uppercase text-slate-500">Mobile Number (Optional)</FormLabel>
                                    <FormControl><Input type="tel" maxLength={10} placeholder="10-digit number" {...field} value={field.value ?? ''} className="font-bold h-11" /></FormControl>
                                    <FormMessage />
                                </FormItem>
                            )} />
                        </div>
                        
                        <FormField control={form.control} name="localityType" render={({ field }) => (
                            <FormItem>
                                <FormLabel className="text-[10px] font-black uppercase text-slate-500">Locality Type</FormLabel>
                                <Select onValueChange={field.onChange} defaultValue={field.value ?? undefined}>
                                    <FormControl><SelectTrigger className="font-bold h-11"><SelectValue placeholder="Select locality type" /></SelectTrigger></FormControl>
                                    <SelectContent className="rounded-xl">
                                        <SelectItem value="Individual House" className="font-bold">INDIVIDUAL HOUSE</SelectItem>
                                        <SelectItem value="Chawl" className="font-bold">CHAWL</SelectItem>
                                        <SelectItem value="Society" className="font-bold">SOCIETY</SelectItem>
                                        <SelectItem value="Hostel" className="font-bold">HOSTEL</SelectItem>
                                        <SelectItem value="Hotel" className="font-bold">HOTEL</SelectItem>
                                        <SelectItem value="Guest House" className="font-bold">GUEST HOUSE</SelectItem>
                                        <SelectItem value="Other" className="font-bold">OTHER</SelectItem>
                                    </SelectContent>
                                </Select>
                            </FormItem>
                        )} />

                        {localityType === 'Chawl' && (
                            <div className="grid grid-cols-3 gap-4">
                                <FormField
                                    control={form.control}
                                    name="chawlRoomNo"
                                    render={({ field }) => (
                                        <FormItem className="col-span-1">
                                            <FormLabel className="text-[10px] font-black">Room No.</FormLabel>
                                            <FormControl><Input maxLength={4} {...field} value={field.value ?? ''} className="font-bold h-11" /></FormControl>
                                        </FormItem>
                                    )}
                                />
                                <FormField
                                    control={form.control}
                                    name="chawlName"
                                    render={({ field }) => (
                                        <FormItem className="col-span-2">
                                            <FormLabel className="text-[10px] font-black">Chawl Name</FormLabel>
                                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                                                <FormControl>
                                                    <SelectTrigger className="font-bold h-11">
                                                        <SelectValue placeholder="Select Chawl" />
                                                    </SelectTrigger>
                                                </FormControl>
                                                <SelectContent className="rounded-xl">
                                                    {chawls.map(chawl => (
                                                        <SelectItem key={chawl.id} value={chawl.name} className="font-bold uppercase">{chawl.name}</SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                        </FormItem>
                                    )}
                                />
                            </div>
                        )}
                        {localityType === 'Society' && <LocalityFields type="Society" />}
                        {localityType === 'Hostel' && (
                            <div className="space-y-4 p-4 bg-slate-50 rounded-2xl border border-slate-100">
                                <FormField control={form.control} name="hostelType" render={({ field }) => (
                                    <FormItem>
                                        <FormLabel className="text-[10px] font-black">Hostel Type</FormLabel>
                                        <Select onValueChange={field.onChange} defaultValue={field.value ?? undefined}>
                                            <FormControl><SelectTrigger className="font-bold h-9 text-xs"><SelectValue/></SelectTrigger></FormControl>
                                            <SelectContent className="rounded-xl">
                                                <SelectItem value="Government" className="font-bold">GOVERNMENT</SelectItem>
                                                <SelectItem value="Private" className="font-bold">PRIVATE</SelectItem>
                                            </SelectContent>
                                        </Select>
                                    </FormItem>
                                )} />
                                <LocalityFields type="Hostel" />
                            </div>
                        )}
                        {localityType === 'Hotel' && <LocalityFields type="Hotel" />}
                        {localityType === 'Guest House' && <LocalityFields type="Guest House" />}
                        {localityType === 'Other' && (
                            <FormField control={form.control} name="otherLocality" render={({ field }) => ( <FormItem><FormLabel className="text-[10px] font-black">Specify Other</FormLabel><FormControl><Input {...field} value={field.value ?? ''} className="font-bold h-11" /></FormControl></FormItem> )} />
                        )}
                        
                        <FormField control={form.control} name="address" render={({ field }) => (
                            <FormItem>
                                <FormLabel className="text-[10px] font-black uppercase text-slate-500">Generated Address</FormLabel>
                                <FormControl><Textarea {...field} readOnly value={field.value ?? ''} className="bg-slate-50 font-bold text-xs h-11" /></FormControl>
                            </FormItem>
                        )} />

                        <h3 className="text-sm font-black uppercase tracking-widest text-primary border-b pb-1">Family & Personal Details</h3>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <FormField control={form.control} name="headOfFamily" render={({ field }) => ( <FormItem><FormLabel className="text-[10px] font-black">Head of Family</FormLabel><FormControl><Input {...field} value={field.value ?? ''} className="font-bold h-11" /></FormControl></FormItem> )} />
                            <FormField control={form.control} name="totalFamilyMembers" render={({ field }) => ( <FormItem><FormLabel className="text-[10px] font-black">Total Family Members</FormLabel><FormControl><Input type="number" {...field} value={field.value ?? ''} className="font-bold h-11" /></FormControl></FormItem> )} />
                             <FormField control={form.control} name="alcoholIntake" render={({ field }) => (
                                <FormItem><FormLabel className="text-[10px] font-black">Alcohol Intake?</FormLabel>
                                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                                        <FormControl><SelectTrigger className="font-bold h-11"><SelectValue/></SelectTrigger></FormControl>
                                        <SelectContent className="rounded-xl">
                                            <SelectItem value="yes" className="font-bold">YES</SelectItem>
                                            <SelectItem value="no" className="font-bold">NO</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </FormItem>
                            )} />
                        </div>
                        
                        <FormField control={form.control} name="hasChildrenUnder5" render={({ field }) => (
                            <FormItem><FormLabel className="text-[10px] font-black">Children under 5 in family?</FormLabel>
                                <Select onValueChange={field.onChange} defaultValue={field.value}>
                                    <FormControl><SelectTrigger className="font-bold h-11"><SelectValue/></SelectTrigger></FormControl>
                                    <SelectContent className="rounded-xl">
                                        <SelectItem value="yes" className="font-bold">YES</SelectItem>
                                        <SelectItem value="no" className="font-bold">NO</SelectItem>
                                    </SelectContent>
                                </Select>
                            </FormItem>
                        )} />
                        {hasChildren === 'yes' && (
                            <div className="grid grid-cols-2 gap-4">
                                <FormField control={form.control} name="totalChildren" render={({ field }) => ( <FormItem><FormLabel className="text-[10px] font-black">Total Children</FormLabel><FormControl><Input type="number" {...field} value={field.value ?? ''} className="font-bold h-11" /></FormControl></FormItem> )} />
                                <FormField control={form.control} name="childrenWithSymptoms" render={({ field }) => ( <FormItem><FormLabel className="text-[10px] font-black">Children with Symptoms</FormLabel><FormControl><Input type="number" {...field} value={field.value ?? ''} className="font-bold h-11" /></FormControl></FormItem> )} />
                            </div>
                        )}
                        
                        <h3 className="text-sm font-black uppercase tracking-widest text-primary border-b pb-1">Work & Residency</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                             <FormField control={form.control} name="natureOfWork" render={({ field }) => ( <FormItem><FormLabel className="text-[10px] font-black">Nature of Work</FormLabel><FormControl><Input {...field} value={field.value ?? ''} className="font-bold h-11" /></FormControl></FormItem> )} />
                              <FormField control={form.control} name="placeOfWork" render={({ field }) => ( <FormItem><FormLabel className="text-[10px] font-black">Place of Work</FormLabel><FormControl><Input {...field} value={field.value ?? ''} className="font-bold h-11" /></FormControl></FormItem> )} />
                        </div>

                        <FormField control={form.control} name="residencyStatus" render={({ field }) => (
                            <FormItem><FormLabel className="text-[10px] font-black">Residency Status</FormLabel>
                                <Select onValueChange={field.onChange} defaultValue={field.value}>
                                    <FormControl><SelectTrigger className="font-bold h-11"><SelectValue/></SelectTrigger></FormControl>
                                    <SelectContent className="rounded-xl">
                                        <SelectItem value="Local" className="font-bold">LOCAL</SelectItem>
                                        <SelectItem value="Migrate" className="font-bold">MIGRATE</SelectItem>
                                    </SelectContent>
                                </Select>
                            </FormItem>
                        )} />
                        {residencyStatus === 'Migrate' && (
                             <div className="grid grid-cols-2 gap-4">
                                <FormField control={form.control} name="migrationDays" render={({ field }) => ( <FormItem><FormLabel className="text-[10px] font-black">Days Migrated</FormLabel><FormControl><Input type="number" {...field} value={field.value ?? ''} className="font-bold h-11" /></FormControl></FormItem> )} />
                                <FormField control={form.control} name="migrationPlaceFrom" render={({ field }) => ( <FormItem><FormLabel className="text-[10px] font-black">Migrated From</FormLabel><FormControl><Input {...field} value={field.value ?? ''} className="font-bold h-11" /></FormControl></FormItem> )} />
                            </div>
                        )}

                        <h3 className="text-sm font-black uppercase tracking-widest text-primary border-b pb-1">Location & Symptoms</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
                            <FormField control={form.control} name="latitude" render={({ field }) => ( <FormItem><FormLabel className="text-[10px] font-black">Latitude</FormLabel><FormControl><Input type="number" placeholder="e.g., 20.2961" {...field} value={field.value ?? ''} className="font-bold h-11" /></FormControl></FormItem> )} />
                            <FormField control={form.control} name="longitude" render={({ field }) => ( <FormItem><FormLabel className="text-[10px] font-black">Longitude</FormLabel><FormControl><Input type="number" placeholder="e.g., 85.8245" {...field} value={field.value ?? ''} className="font-bold h-11" /></FormControl></FormItem> )} />
                             <Button type="button" onClick={getLocation} variant="outline" className="mt-6 font-black uppercase text-[10px] border-2 h-10 shadow-sm">Get Current Location</Button>
                        </div>

                         <FormField
                            control={form.control}
                            name="symptoms"
                            render={() => (
                                <FormItem>
                                    <FormLabel className="text-[10px] font-black">Symptoms</FormLabel>
                                    <div className="grid grid-cols-2 md:grid-cols-3 gap-3 p-4 bg-slate-50 rounded-2xl border border-slate-100 shadow-inner">
                                        {symptomsList.map((item) => (
                                            <FormField
                                                key={item.id}
                                                control={form.control}
                                                name="symptoms"
                                                render={({ field }) => (
                                                    <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                                                        <FormControl>
                                                            <Checkbox
                                                                checked={field.value?.includes(item.id)}
                                                                onCheckedChange={(checked) => {
                                                                    return checked
                                                                        ? field.onChange([...(field.value || []), item.id])
                                                                        : field.onChange(field.value?.filter((value) => value !== item.id));
                                                                }}
                                                            />
                                                        </FormControl>
                                                        <FormLabel className="font-bold text-xs uppercase tracking-tight text-slate-600">{item.label}</FormLabel>
                                                    </FormItem>
                                                )}
                                            />
                                        ))}
                                    </div>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        {symptoms?.includes('other') && (
                             <FormField control={form.control} name="otherSymptom" render={({ field }) => ( <FormItem><FormLabel className="text-[10px] font-black">Specify Other Symptom</FormLabel><FormControl><Input {...field} value={field.value ?? ''} className="font-bold h-11" /></FormControl></FormItem> )} />
                        )}

                        <h3 className="text-sm font-black uppercase tracking-widest text-primary border-b pb-1">Medical Details</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <DateField name="dateOfSampling" label="Date of Sampling"/>
                            <DateField name="dateOfResult" label="Date of Result (Identification) *" required={true} />
                        </div>

                         <FormField control={form.control} name="treatmentLocationType" render={({ field }) => (
                            <FormItem><FormLabel className="text-[10px] font-black">Treatment Location</FormLabel>
                                <Select onValueChange={field.onChange} defaultValue={field.value ?? undefined}>
                                    <FormControl><SelectTrigger className="font-bold h-11"><SelectValue/></SelectTrigger></FormControl>
                                    <SelectContent className="rounded-xl">
                                        <SelectItem value="Home" className="font-bold">HOME</SelectItem>
                                        <SelectItem value="Hospital" className="font-bold">HOSPITAL</SelectItem>
                                    </SelectContent>
                                </Select>
                            </FormItem>
                        )} />
                        {treatmentLocation === 'Hospital' && (
                            <div className="p-4 bg-muted/30 rounded-2xl border border-muted/50 space-y-4">
                             <FormField control={form.control} name="hospitalType" render={({ field }) => (
                                <FormItem><FormLabel className="text-[10px] font-black">Hospital Type</FormLabel>
                                    <Select onValueChange={field.onChange} defaultValue={field.value ?? undefined}>
                                        <FormControl><SelectTrigger className="font-bold text-xs h-9"><SelectValue/></SelectTrigger></FormControl>
                                        <SelectContent className="rounded-xl">
                                            <SelectItem value="Government" className="font-bold">GOVERNMENT</SelectItem>
                                            <SelectItem value="Private" className="font-bold">PRIVATE</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </FormItem>
                            )} />
                             <div className="grid grid-cols-2 gap-4">
                                <FormField control={form.control} name="hospitalName" render={({ field }) => ( <FormItem><FormLabel className="text-[10px] font-black">Hospital Name</FormLabel><FormControl><Input {...field} value={field.value ?? ''} className="font-bold text-xs h-9" /></FormControl></FormItem> )} />
                                <FormField control={form.control} name="hospitalAddress" render={({ field }) => ( <FormItem><FormLabel className="text-[10px] font-black">Hospital Address</FormLabel><FormControl><Input {...field} value={field.value ?? ''} className="font-bold h-9 text-xs" /></FormControl></FormItem> )} />
                            </div>
                            </div>
                        )}
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                           <FormField control={form.control} name="dengueTest" render={({ field }) => (
                                <FormItem><FormLabel className="text-[10px] font-black">Dengue Test</FormLabel>
                                    <Select onValueChange={field.onChange} value={field.value ?? ''}>
                                        <FormControl><SelectTrigger className="font-bold h-11"><SelectValue/></SelectTrigger></FormControl>
                                        <SelectContent className="rounded-xl">
                                            <SelectItem value="NS1" className="font-bold">NS1</SelectItem>
                                            <SelectItem value="IgM" className="font-bold">IgM</SelectItem>
                                            <SelectItem value="IgG" className="font-bold">IgG</SelectItem>
                                            <SelectItem value="Not Applicable" className="font-bold">NOT APPLICABLE</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </FormItem>
                            )} />
                            <DateField name="treatmentEndDate" label="Treatment End Date (Optional)" />
                        </div>
                        
                        <h3 className="text-sm font-black uppercase tracking-widest text-primary border-b pb-1">Follow-up</h3>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <DateField name="followUpDate" label="Follow-up Date" />
                            <FormField control={form.control} name="followUpType" render={({ field }) => (
                                <FormItem><FormLabel className="text-[10px] font-black">Follow-up Type</FormLabel>
                                    <Select onValueChange={field.onChange} defaultValue={field.value ?? undefined}>
                                        <FormControl><SelectTrigger className="font-bold h-11"><SelectValue/></SelectTrigger></FormControl>
                                        <SelectContent className="rounded-xl">
                                            <SelectItem value="3_day" className="font-bold uppercase text-[10px]">3 DAY</SelectItem>
                                            <SelectItem value="7_day" className="font-bold uppercase text-[10px]">7 DAY</SelectItem>
                                            <SelectItem value="14_day" className="font-bold uppercase text-[10px]">14 DAY</SelectItem>
                                            <SelectItem value="monthly" className="font-bold uppercase text-[10px]">MONTHLY</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </FormItem>
                            )} />
                             <FormField control={form.control} name="followUpEmail" render={({ field }) => ( <FormItem><FormLabel className="text-[10px] font-black">Follow-up Email</FormLabel><FormControl><Input type="email" {...field} value={field.value ?? ''} className="font-bold h-11" /></FormControl></FormItem> )} />
                        </div>
                        <div>
                            <Label className="text-[10px] font-black uppercase text-slate-500">Additional Follow-ups</Label>
                            {fields.map((field, index) => (
                                <FormField
                                    key={field.id}
                                    control={form.control}
                                    name={`additionalFollowUps.${index}`}
                                    render={({ field: f }) => (
                                        <FormItem className="flex items-center gap-2 mt-2">
                                            <FormControl>
                                                <Input type="date" {...f} value={f.value ? f.value : ''} className="font-bold h-10" />
                                            </FormControl>
                                            <Button type="button" variant="destructive" size="icon" className="rounded-xl h-10 w-10 flex-shrink-0 shadow-lg" onClick={() => remove(index)}><Trash2 className="h-4 w-4" /></Button>
                                        </FormItem>
                                    )}
                                />
                            ))}
                            <Button type="button" variant="outline" size="sm" className="mt-3 font-black text-[9px] uppercase border-2 h-9 rounded-xl" onClick={() => append('')}><PlusCircle className="mr-2 h-3.5 w-3.5"/>Add Another Date</Button>
                        </div>
                         <FormField control={form.control} name="remarks" render={({ field }) => ( <FormItem><FormLabel className="text-[10px] font-black">Official Remarks</FormLabel><FormControl><Textarea {...field} value={field.value ?? ''} className="font-medium text-xs h-11" /></FormControl></FormItem> )} />
                        
                        <h3 className="text-sm font-black uppercase tracking-widest text-primary border-b pb-1">Identification QR</h3>
                        <div className="flex flex-col items-center gap-4 bg-slate-50 p-8 rounded-[2rem] border-2 border-dashed border-slate-200 shadow-inner">
                            {qrCodeDataUrl ? (
                                <div className="bg-white p-4 rounded-3xl shadow-2xl border-4 border-primary/10">
                                    <Image src={qrCodeDataUrl} alt="QR Code" width={192} height={192} />
                                </div>
                             ) : (
                                <div className="w-48 h-48 bg-muted rounded-3xl flex items-center justify-center text-[10px] font-black uppercase text-slate-400 text-center px-6">
                                    QR Code Hub Standby
                                </div>
                             )}
                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] text-center">Sync Verified Active</p>
                        </div>


                        <DialogFooter className="pt-8 bg-slate-50 -mx-6 px-8 -mb-6 pb-8 border-t">
                            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)} className="font-bold uppercase text-xs">Discard</Button>
                            <Button type="submit" className="font-black uppercase tracking-widest h-12 px-12 rounded-2xl shadow-xl shadow-primary/30 h-12">COMMIT PATIENT RECORD</Button>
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
