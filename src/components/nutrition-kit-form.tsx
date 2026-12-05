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
import type { NutritionKitBeneficiary } from '@/lib/types';
import { format, parseISO } from 'date-fns';
import { FileUp, Camera, Upload, SwitchCamera, MapPin } from 'lucide-react';
import Image from 'next/image';
import imageCompression from 'browser-image-compression';
import { Progress } from '@/components/ui/progress';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from './ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';

const formSchema = z.object({
    distributionDate: z.string({ required_error: "Date is required." }),
    name: z.string().min(2, "Beneficiary name is required."),
    dateOfBirth: z.string({ required_error: "Date of Birth is required." }),
    gender: z.enum(['Male', 'Female', 'Other']),
    address: z.string().min(1, "Address is required."),
    mobile: z.string().regex(/^\d{10}$/, "Mobile number must be 10 digits."),
    csrName: z.string().optional(),
    diseaseName: z.enum(['TB', 'Leprosy'], { required_error: "Disease is required." }),
    diseaseType: z.enum(['Communicable', 'Non-Communicable']),
    tbType: z.enum(['DSTB', 'DRTB']).optional(),
    dstbType: z.enum(['Pulmonary TB', 'Extra Pulmonary']).optional(),
    drtbType: z.enum(['MDR', 'TDR', 'XDR']).optional(),
    leprosyType: z.enum(['Leprosy New Case', 'Leprosy 0 Case']).optional(),
    leprosyCaseType: z.enum(['PB Leprosy', 'MB Leprosy']).optional(),
    caseType: z.enum(['Adult Case', 'Child Case']).optional(),
    latitude: z.string().optional(),
    longitude: z.string().optional(),
    photo: z.string().optional(),
    distributionPhoto: z.string().optional(),
});

type FormValues = z.infer<typeof formSchema>;

interface NutritionKitFormProps {
    onSubmit: (data: Omit<NutritionKitBeneficiary, 'id' | 'monthlySrNo'>) => void;
    onFinished: () => void;
    beneficiaryToEdit?: NutritionKitBeneficiary;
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


export function NutritionKitForm({ onSubmit, onFinished, beneficiaryToEdit }: NutritionKitFormProps) {
    const { toast } = useToast();
    const [progress, setProgress] = useState(100);
    const [isCameraOpen, setIsCameraOpen] = useState(false);
    const [activeCameraFor, setActiveCameraFor] = useState<'profile' | 'distribution' | null>(null);

    const form = useForm<FormValues>({
        resolver: zodResolver(formSchema),
        defaultValues: beneficiaryToEdit ? {
            ...beneficiaryToEdit,
            distributionDate: format(parseISO(beneficiaryToEdit.distributionDate), 'yyyy-MM-dd'),
            dateOfBirth: format(parseISO(beneficiaryToEdit.dateOfBirth), 'yyyy-MM-dd'),
        } : {
            distributionDate: format(new Date(), 'yyyy-MM-dd'),
            name: '',
            dateOfBirth: '',
            gender: 'Female',
            address: '',
            mobile: '',
            csrName: '',
            diseaseType: 'Communicable',
            photo: '',
            distributionPhoto: '',
        },
    });

    const photoValue = form.watch('photo');
    const distributionPhotoValue = form.watch('distributionPhoto');
    const diseaseName = form.watch('diseaseName');
    const tbType = form.watch('tbType');
    const leprosyType = form.watch('leprosyType');
    
    const handlePhotoUpload = async (fileOrDataUrl: File | string, type: 'profile' | 'distribution') => {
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
            
            if (type === 'profile') {
                form.setValue('photo', dataUrl);
            } else {
                form.setValue('distributionPhoto', dataUrl);
            }
        } catch (error) {
            toast({ variant: 'destructive', title: 'Error', description: 'Could not process image.' });
        }
    };
    
    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, type: 'profile' | 'distribution') => {
        const file = e.target.files?.[0];
        if (file) handlePhotoUpload(file, type);
        if (e.target) e.target.value = '';
    };

    const handleCameraCapture = (dataUrl: string) => {
        if(activeCameraFor) {
            handlePhotoUpload(dataUrl, activeCameraFor);
        }
        setIsCameraOpen(false);
        setActiveCameraFor(null);
    };

    const handleFormSubmit = (values: FormValues) => {
        onSubmit({ 
            ...values, 
            distributionDate: new Date(values.distributionDate).toISOString(),
            dateOfBirth: new Date(values.dateOfBirth).toISOString(),
        });
    }
    
    const getLocation = () => {
        if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition((position) => {
                form.setValue('latitude', String(position.coords.latitude));
                form.setValue('longitude', String(position.coords.longitude));
            }, (error) => {
                toast({ variant: 'destructive', title: "Location Error", description: "Could not get location. Please enter manually." });
            });
        } else {
            toast({ variant: 'destructive', title: "Location Error", description: "Geolocation is not supported by this browser." });
        }
    };

    return (
        <Form {...form}>
            <form onSubmit={form.handleSubmit(handleFormSubmit)} className="space-y-4">
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField control={form.control} name="name" render={({ field }) => (
                        <FormItem><FormLabel>Beneficiary Name</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                    )}/>
                    <FormField control={form.control} name="dateOfBirth" render={({ field }) => (
                        <FormItem><FormLabel>Date of Birth</FormLabel><FormControl><Input type="date" {...field} /></FormControl><FormMessage /></FormItem>
                    )}/>
                </div>
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                     <FormField control={form.control} name="gender" render={({ field }) => (
                        <FormItem><FormLabel>Gender</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl><SelectTrigger><SelectValue/></SelectTrigger></FormControl>
                            <SelectContent><SelectItem value="Female">Female</SelectItem><SelectItem value="Male">Male</SelectItem><SelectItem value="Other">Other</SelectItem></SelectContent>
                        </Select><FormMessage/></FormItem>
                    )}/>
                     <FormField control={form.control} name="mobile" render={({ field }) => (
                        <FormItem><FormLabel>Mobile</FormLabel><FormControl><Input type="tel" {...field} /></FormControl><FormMessage/></FormItem>
                    )}/>
                 </div>
                 <FormField control={form.control} name="address" render={({ field }) => (
                    <FormItem><FormLabel>Address</FormLabel><FormControl><Textarea {...field} /></FormControl><FormMessage /></FormItem>
                )}/>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField control={form.control} name="diseaseName" render={({ field }) => (
                        <FormItem><FormLabel>Disease</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl><SelectTrigger><SelectValue/></SelectTrigger></FormControl>
                            <SelectContent><SelectItem value="TB">TB</SelectItem><SelectItem value="Leprosy">Leprosy</SelectItem></SelectContent>
                        </Select><FormMessage/></FormItem>
                    )}/>
                    {diseaseName === 'TB' && (
                        <FormField control={form.control} name="tbType" render={({ field }) => (
                            <FormItem><FormLabel>TB Type</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                                <FormControl><SelectTrigger><SelectValue/></SelectTrigger></FormControl>
                                <SelectContent><SelectItem value="DSTB">DSTB</SelectItem><SelectItem value="DRTB">DRTB</SelectItem></SelectContent>
                            </Select><FormMessage/></FormItem>
                        )}/>
                    )}
                     {diseaseName === 'Leprosy' && (
                        <FormField control={form.control} name="leprosyType" render={({ field }) => (
                            <FormItem><FormLabel>Leprosy Type</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                                <FormControl><SelectTrigger><SelectValue/></SelectTrigger></FormControl>
                                <SelectContent><SelectItem value="Leprosy New Case">Leprosy New Case</SelectItem><SelectItem value="Leprosy 0 Case">Leprosy 0 Case</SelectItem></SelectContent>
                            </Select><FormMessage/></FormItem>
                        )}/>
                    )}
                </div>
                 {diseaseName === 'TB' && tbType === 'DSTB' && (
                    <FormField control={form.control} name="dstbType" render={({ field }) => (
                        <FormItem><FormLabel>DSTB Type</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl><SelectTrigger><SelectValue/></SelectTrigger></FormControl>
                            <SelectContent><SelectItem value="Pulmonary TB">Pulmonary TB</SelectItem><SelectItem value="Extra Pulmonary">Extra Pulmonary</SelectItem></SelectContent>
                        </Select><FormMessage/></FormItem>
                    )}/>
                )}
                 {diseaseName === 'TB' && tbType === 'DRTB' && (
                    <FormField control={form.control} name="drtbType" render={({ field }) => (
                        <FormItem><FormLabel>DRTB Type</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl><SelectTrigger><SelectValue/></SelectTrigger></FormControl>
                            <SelectContent><SelectItem value="MDR">MDR</SelectItem><SelectItem value="TDR">TDR</SelectItem><SelectItem value="XDR">XDR</SelectItem></SelectContent>
                        </Select><FormMessage/></FormItem>
                    )}/>
                )}
                {diseaseName === 'Leprosy' && (leprosyType === 'Leprosy New Case' || leprosyType === 'Leprosy 0 Case') && (
                     <FormField control={form.control} name="leprosyCaseType" render={({ field }) => (
                        <FormItem><FormLabel>Leprosy Case Type</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl><SelectTrigger><SelectValue/></SelectTrigger></FormControl>
                            <SelectContent><SelectItem value="PB Leprosy">PB Leprosy</SelectItem><SelectItem value="MB Leprosy">MB Leprosy</SelectItem></SelectContent>
                        </Select><FormMessage/></FormItem>
                    )}/>
                )}
                 <FormField control={form.control} name="caseType" render={({ field }) => (
                    <FormItem><FormLabel>Case Type</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl><SelectTrigger><SelectValue/></SelectTrigger></FormControl>
                        <SelectContent><SelectItem value="Adult Case">Adult Case</SelectItem><SelectItem value="Child Case">Child Case</SelectItem></SelectContent>
                    </Select><FormMessage/></FormItem>
                )}/>


                 <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField control={form.control} name="csrName" render={({ field }) => (
                        <FormItem><FormLabel>CSR Name (Optional)</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                    )}/>
                    <FormField control={form.control} name="distributionDate" render={({ field }) => (
                        <FormItem><FormLabel>Distribution Date</FormLabel><FormControl><Input type="date" {...field} /></FormControl><FormMessage /></FormItem>
                    )}/>
                </div>
                
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField control={form.control} name="latitude" render={({ field }) => ( <FormItem><FormLabel>Latitude</FormLabel><FormControl><Input {...field} /></FormControl></FormItem> )} />
                    <FormField control={form.control} name="longitude" render={({ field }) => ( <FormItem><FormLabel>Longitude</FormLabel><FormControl><Input {...field} /></FormControl></FormItem> )} />
                     <Button type="button" onClick={getLocation} variant="outline" className="mt-6 flex items-center gap-2"><MapPin/>Get Current Location</Button>
                </div>
                
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-4">
                    <FormField control={form.control} name="photo" render={({ field }) => (
                        <FormItem><FormLabel>Beneficiary Photo</FormLabel>
                            <div className="flex items-center gap-2">
                                <Button type="button" variant="outline" size="sm" onClick={() => (document.getElementById('profile-photo-upload') as HTMLInputElement).click()}><FileUp className="mr-2"/>Upload</Button>
                                <Button type="button" variant="outline" size="sm" onClick={() => {setActiveCameraFor('profile'); setIsCameraOpen(true)}}><Camera className="mr-2"/>Capture</Button>
                                <input type="file" id="profile-photo-upload" className="hidden" accept="image/*" onChange={(e) => handleFileChange(e, 'profile')} />
                            </div>
                            {photoValue ? ( <div className="w-32 h-40 relative"><Image src={photoValue} alt="Profile preview" fill className="rounded-md border object-cover" /></div> ) : progress < 100 && activeCameraFor === 'profile' && ( <div className="w-24"><Progress value={progress} /></div> )}
                        </FormItem>
                    )}/>
                    <FormField control={form.control} name="distributionPhoto" render={({ field }) => (
                        <FormItem><FormLabel>Distribution Photo</FormLabel>
                            <div className="flex items-center gap-2">
                                <Button type="button" variant="outline" size="sm" onClick={() => (document.getElementById('dist-photo-upload') as HTMLInputElement).click()}><FileUp className="mr-2"/>Upload</Button>
                                <Button type="button" variant="outline" size="sm" onClick={() => {setActiveCameraFor('distribution'); setIsCameraOpen(true)}}><Camera className="mr-2"/>Capture</Button>
                                <input type="file" id="dist-photo-upload" className="hidden" accept="image/*" onChange={(e) => handleFileChange(e, 'distribution')} />
                            </div>
                            {distributionPhotoValue ? ( <div className="w-32 h-40 relative"><Image src={distributionPhotoValue} alt="Distribution preview" fill className="rounded-md border object-cover" /></div> ) : progress < 100 && activeCameraFor === 'distribution' && ( <div className="w-24"><Progress value={progress} /></div> )}
                        </FormItem>
                    )}/>
                </div>

                <DialogFooter>
                    <Button type="button" variant="ghost" onClick={onFinished}>Cancel</Button>
                    <Button type="submit">Save Record</Button>
                </DialogFooter>
            </form>
             {isCameraOpen && (
                <Dialog open={isCameraOpen} onOpenChange={(open) => { if(!open) setIsCameraOpen(false) }}>
                    <CameraCapture onCapture={handleCameraCapture} onCancel={() => setIsCameraOpen(false)} />
                </Dialog>
            )}
        </Form>
    );
}
