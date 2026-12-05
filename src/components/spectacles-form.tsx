"use client";

import React, { useState, useRef, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { useToast } from '@/hooks/use-toast';
import type { Faliya, SpectacleBeneficiary } from '@/lib/types';
import { format, parseISO, differenceInYears, isValid } from 'date-fns';
import { FileUp, Camera, Upload, SwitchCamera } from 'lucide-react';
import Image from 'next/image';
import imageCompression from 'browser-image-compression';
import { Progress } from '@/components/ui/progress';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from './ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';

const spectaclesSchema = z.object({
    distributionDate: z.string({ required_error: "Date is required." }),
    name: z.string().min(2, "Beneficiary name is required."),
    dateOfBirth: z.string({ required_error: "Date of Birth is required." }),
    age: z.number().optional(),
    gender: z.enum(['Male', 'Female', 'Other']),
    faliya: z.string().min(1, "Faliya is required."),
    mobile: z.string().regex(/^\d{10}$/, "Mobile number must be 10 digits."),
    remarks: z.string().optional(),
    distributionPhoto: z.string().optional(),
});

type SpectaclesFormValues = z.infer<typeof spectaclesSchema>;

interface SpectaclesFormProps {
    onSubmit: (data: Omit<SpectacleBeneficiary, 'id' | 'srNo'>) => void;
    onFinished: () => void;
    beneficiaryToEdit: SpectacleBeneficiary | null;
    faliyas: Faliya[];
}

const CameraCapture = ({ onCapture, onCancel }: { onCapture: (dataUrl: string) => void, onCancel: () => void }) => {
    const videoRef = useRef<HTMLVideoElement>(null);
    const { toast } = useToast();
    const [facingMode, setFacingMode] = useState<'user' | 'environment'>('environment');

    useEffect(() => {
        let stream: MediaStream;
        const startCamera = async () => {
            try {
                stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode } });
                if (videoRef.current) {
                    videoRef.current.srcObject = stream;
                }
            } catch (err) {
                 toast({
                    variant: 'destructive',
                    title: 'Camera Error',
                    description: 'Could not access the camera. Please ensure permissions are granted.',
                });
                onCancel();
            }
        };
        startCamera();
        return () => {
            stream?.getTracks().forEach(track => track.stop());
        }
    }, [facingMode, onCancel, toast]);
    
    const capture = () => {
        if (videoRef.current) {
            const canvas = document.createElement('canvas');
            canvas.width = videoRef.current.videoWidth;
            canvas.height = videoRef.current.videoHeight;
            canvas.getContext('2d')?.drawImage(videoRef.current, 0, 0);
            const dataUrl = canvas.toDataURL('image/jpeg');
            onCapture(dataUrl);
        }
    };

    const toggleCamera = () => {
        setFacingMode(prev => prev === 'user' ? 'environment' : 'user');
    }
    
    return (
        <DialogContent className="sm:max-w-md">
            <DialogHeader>
                <DialogTitle>Take Photo</DialogTitle>
            </DialogHeader>
            <div className="relative">
                <video ref={videoRef} autoPlay playsInline className="w-full h-auto rounded-md" />
            </div>
            <DialogFooter className="justify-between">
                <div>
                     <Button variant="outline" size="icon" onClick={toggleCamera}><SwitchCamera/></Button>
                </div>
                <div className="flex gap-2">
                    <Button variant="outline" onClick={onCancel}>Cancel</Button>
                    <Button onClick={capture}><Camera className="mr-2"/>Capture</Button>
                </div>
            </DialogFooter>
        </DialogContent>
    )
};


export function SpectaclesForm({ onSubmit, onFinished, beneficiaryToEdit, faliyas }: SpectaclesFormProps) {
    const { toast } = useToast();
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [progress, setProgress] = useState(100);
    const [isCameraOpen, setIsCameraOpen] = useState(false);

    const form = useForm<SpectaclesFormValues>({
        resolver: zodResolver(spectaclesSchema),
        defaultValues: beneficiaryToEdit ? {
            ...beneficiaryToEdit,
            distributionDate: format(parseISO(beneficiaryToEdit.distributionDate), 'yyyy-MM-dd'),
            dateOfBirth: format(parseISO(beneficiaryToEdit.dateOfBirth), 'yyyy-MM-dd'),
            age: differenceInYears(new Date(beneficiaryToEdit.distributionDate), new Date(beneficiaryToEdit.dateOfBirth)),
        } : {
            distributionDate: format(new Date(), 'yyyy-MM-dd'),
            name: '',
            dateOfBirth: '',
            age: 0,
            gender: 'Female',
            faliya: '',
            mobile: '',
            remarks: '',
            distributionPhoto: '',
        },
    });

    const photoValue = form.watch('distributionPhoto');
    const dob = form.watch('dateOfBirth');
    const distDate = form.watch('distributionDate');

    useEffect(() => {
        if (dob && distDate) {
            const birthDate = new Date(dob);
            const distributionDate = new Date(distDate);
            if(isValid(birthDate) && isValid(distributionDate)) {
                const age = differenceInYears(distributionDate, birthDate);
                form.setValue('age', age);
            }
        }
    }, [dob, distDate, form]);
    
    const handlePhotoUpload = async (fileOrDataUrl: File | string) => {
        try {
            setProgress(0);
            const isDataUrl = typeof fileOrDataUrl === 'string';

            const fileToCompress = isDataUrl
                ? await imageCompression.dataUrltoFile(fileOrDataUrl, `capture-${Date.now()}.jpg`)
                : fileOrDataUrl;
            
            const compressedFile = await imageCompression(fileToCompress, {
                maxSizeMB: 1,
                maxWidthOrHeight: 1024,
                useWebWorker: true,
                onProgress: (p) => setProgress(p),
            });
            const dataUrl = await imageCompression.getDataUrlFromFile(compressedFile);
            form.setValue('distributionPhoto', dataUrl);
        } catch (error) {
            toast({ variant: 'destructive', title: 'Error', description: 'Could not process image.' });
        }
    };
    
    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) handlePhotoUpload(file);
        if (e.target) e.target.value = '';
    };

    const handleCameraCapture = (dataUrl: string) => {
        handlePhotoUpload(dataUrl);
        setIsCameraOpen(false);
    };

    const handleFormSubmit = (values: SpectaclesFormValues) => {
        onSubmit({ 
            ...values, 
            distributionDate: new Date(values.distributionDate).toISOString(),
            dateOfBirth: new Date(values.dateOfBirth).toISOString(),
        });
    }

    return (
        <Form {...form}>
            <form onSubmit={form.handleSubmit(handleFormSubmit)} className="space-y-4">
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField control={form.control} name="name" render={({ field }) => (
                        <FormItem>
                            <FormLabel>Beneficiary Name</FormLabel>
                            <FormControl><Input {...field} /></FormControl>
                            <FormMessage />
                        </FormItem>
                    )}/>
                     <FormField control={form.control} name="age" render={({ field }) => (
                        <FormItem>
                            <FormLabel>Age (at distribution)</FormLabel>
                            <FormControl><Input type="number" {...field} value={field.value || 0} disabled /></FormControl>
                            <FormMessage />
                        </FormItem>
                    )}/>
                </div>
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                     <FormField control={form.control} name="dateOfBirth" render={({ field }) => (
                        <FormItem>
                            <FormLabel>Date of Birth</FormLabel>
                            <FormControl><Input type="date" {...field} /></FormControl>
                            <FormMessage />
                        </FormItem>
                    )}/>
                    <FormField control={form.control} name="distributionDate" render={({ field }) => (
                        <FormItem>
                            <FormLabel>Distribution Date</FormLabel>
                            <FormControl><Input type="date" {...field} /></FormControl>
                            <FormMessage />
                        </FormItem>
                    )}/>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField control={form.control} name="gender" render={({ field }) => (
                        <FormItem><FormLabel>Gender</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl><SelectTrigger><SelectValue/></SelectTrigger></FormControl>
                            <SelectContent>
                                <SelectItem value="Female">Female</SelectItem>
                                <SelectItem value="Male">Male</SelectItem>
                                <SelectItem value="Other">Other</SelectItem>
                            </SelectContent>
                        </Select><FormMessage/></FormItem>
                    )}/>
                     <FormField control={form.control} name="mobile" render={({ field }) => (
                        <FormItem><FormLabel>Mobile</FormLabel><FormControl><Input type="tel" {...field} /></FormControl><FormMessage/></FormItem>
                    )}/>
                </div>
                 <FormField
                    control={form.control}
                    name="faliya"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>Faliya</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                                <FormControl>
                                <SelectTrigger>
                                    <SelectValue placeholder="Select a faliya" />
                                </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                {faliyas.map((faliya) => (
                                    <SelectItem key={faliya.id} value={faliya.name}>
                                    {faliya.name}
                                    </SelectItem>
                                ))}
                                </SelectContent>
                            </Select>
                            <FormMessage />
                        </FormItem>
                )}/>
                 <FormField control={form.control} name="remarks" render={({ field }) => (
                    <FormItem>
                        <FormLabel>Remarks</FormLabel>
                        <FormControl><Textarea {...field} /></FormControl>
                        <FormMessage />
                    </FormItem>
                )}/>

                <FormField control={form.control} name="distributionPhoto" render={({ field }) => (
                    <FormItem>
                        <FormLabel>Photo (Optional)</FormLabel>
                        <div className="flex items-center gap-4">
                            <Button type="button" variant="outline" size="sm" onClick={() => fileInputRef.current?.click()}><FileUp className="mr-2"/>Upload</Button>
                            <Button type="button" variant="outline" size="sm" onClick={() => setIsCameraOpen(true)}><Camera className="mr-2"/>Capture</Button>
                            <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={handleFileChange} />
                             {photoValue ? (
                                <Image src={photoValue} alt="Donation preview" width={64} height={64} className="rounded-md border object-cover" />
                            ) : progress < 100 && (
                                <div className="w-16"><Progress value={progress} /></div>
                            )}
                        </div>
                    </FormItem>
                )}/>

                <DialogFooter>
                    <Button type="button" variant="ghost" onClick={onFinished}>Cancel</Button>
                    <Button type="submit">Save Record</Button>
                </DialogFooter>
            </form>
             {isCameraOpen && (
                <Dialog open={isCameraOpen} onOpenChange={setIsCameraOpen}>
                    <CameraCapture onCapture={handleCameraCapture} onCancel={() => setIsCameraOpen(false)} />
                </Dialog>
            )}
        </Form>
    );
}
