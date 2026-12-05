
"use client";

import React, { useState, useRef, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { useToast } from '@/hooks/use-toast';
import type { Donation } from '@/lib/types';
import { format, parseISO } from 'date-fns';
import { FileUp, Camera, Upload, SwitchCamera } from 'lucide-react';
import Image from 'next/image';
import imageCompression from 'browser-image-compression';
import { Progress } from '@/components/ui/progress';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from './ui/dialog';

const donationSchema = z.object({
    date: z.string({ required_error: "Date is required." }),
    recipientName: z.string().min(2, "Recipient name is required."),
    csrName: z.string().min(2, "CSR partner name is required."),
    itemDonated: z.string().min(2, "Item description is required."),
    remarks: z.string().optional(),
    photo: z.string().optional(),
});

type DonationFormValues = z.infer<typeof donationSchema>;

interface DonationFormProps {
    onSubmit: (data: Omit<Donation, 'id'>) => void;
    onFinished: () => void;
    donationToEdit: Donation | null;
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


export function DonationForm({ onSubmit, onFinished, donationToEdit }: DonationFormProps) {
    const { toast } = useToast();
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [progress, setProgress] = useState(100);
    const [isCameraOpen, setIsCameraOpen] = useState(false);

    const form = useForm<DonationFormValues>({
        resolver: zodResolver(donationSchema),
        defaultValues: donationToEdit ? {
            ...donationToEdit,
            date: format(parseISO(donationToEdit.date), 'yyyy-MM-dd'),
        } : {
            date: format(new Date(), 'yyyy-MM-dd'),
            recipientName: '',
            csrName: '',
            itemDonated: '',
            remarks: '',
            photo: '',
        },
    });

    const photoValue = form.watch('photo');
    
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
            form.setValue('photo', dataUrl);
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

    const handleFormSubmit = (values: DonationFormValues) => {
        onSubmit({ ...values, date: new Date(values.date).toISOString() });
    }

    return (
        <Form {...form}>
            <form onSubmit={form.handleSubmit(handleFormSubmit)} className="space-y-4">
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField control={form.control} name="recipientName" render={({ field }) => (
                        <FormItem>
                            <FormLabel>Recipient Name</FormLabel>
                            <FormControl><Input {...field} /></FormControl>
                            <FormMessage />
                        </FormItem>
                    )}/>
                     <FormField control={form.control} name="csrName" render={({ field }) => (
                        <FormItem>
                            <FormLabel>Donated By (CSR Partner)</FormLabel>
                            <FormControl><Input {...field} /></FormControl>
                            <FormMessage />
                        </FormItem>
                    )}/>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField control={form.control} name="itemDonated" render={({ field }) => (
                        <FormItem>
                            <FormLabel>Item Donated</FormLabel>
                            <FormControl><Input {...field} /></FormControl>
                            <FormMessage />
                        </FormItem>
                    )}/>
                    <FormField control={form.control} name="date" render={({ field }) => (
                        <FormItem>
                            <FormLabel>Date of Donation</FormLabel>
                            <FormControl>
                                <Input type="date" {...field} />
                            </FormControl>
                            <FormMessage />
                        </FormItem>
                    )}/>
                </div>
                 <FormField control={form.control} name="remarks" render={({ field }) => (
                    <FormItem>
                        <FormLabel>Remarks</FormLabel>
                        <FormControl><Textarea {...field} /></FormControl>
                        <FormMessage />
                    </FormItem>
                )}/>

                <FormField control={form.control} name="photo" render={({ field }) => (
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

    