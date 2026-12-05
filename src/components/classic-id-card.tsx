"use client";

import React, { useRef, useState } from 'react';
import type { Patient, PatientStatus } from '@/lib/types';
import { format, differenceInYears, isValid, parseISO } from 'date-fns';
import { Button } from './ui/button';
import { Download, Phone, MapPin, Calendar, HeartPulse, ShieldCheck, User, Camera, Save, IdCard, CreditCard } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import Image from 'next/image';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { ChildIcon, WomanIcon } from './icons';
import ReactCrop, { centerCrop, makeAspectCrop, type Crop } from 'react-image-crop';
import 'react-image-crop/dist/ReactCrop.css';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import imageCompression from 'browser-image-compression';
import { Input } from './ui/input';

interface ClassicIdCardProps {
    patient: Patient;
    onPhotoChange: (photoDataUrl: string) => void;
    onStatusChange: (newStatus: PatientStatus) => void;
    onSave: () => void;
}

function centerAspectCrop(
  mediaWidth: number,
  mediaHeight: number,
  aspect: number,
) {
  return centerCrop(
    makeAspectCrop(
      {
        unit: '%',
        width: 90,
      },
      aspect,
      mediaWidth,
      mediaHeight,
    ),
    mediaWidth,
    mediaHeight,
  )
}

const ImageCropDialog = ({
  imgSrc,
  onSave,
  onCancel,
}: {
  imgSrc: string
  onSave: (croppedImgSrc: string) => void
  onCancel: () => void
}) => {
  const [crop, setCrop] = useState<Crop>()
  const imgRef = useRef<HTMLImageElement>(null)
  const [completedCrop, setCompletedCrop] = useState<Crop>()

  function onImageLoad(e: React.SyntheticEvent<HTMLImageElement>) {
    const { width, height } = e.currentTarget
    setCrop(centerAspectCrop(width, height, 3 / 4))
  }

  const handleSave = () => {
    const image = imgRef.current
    if (!image || !completedCrop) {
      return
    }

    const canvas = document.createElement('canvas')
    const scaleX = image.naturalWidth / image.width
    const scaleY = image.naturalHeight / image.height

    canvas.width = completedCrop.width * scaleX
    canvas.height = completedCrop.height * scaleY

    const ctx = canvas.getContext('2d')
    if (!ctx) {
      return
    }

    ctx.drawImage(
      image,
      completedCrop.x * scaleX,
      completedCrop.y * scaleY,
      completedCrop.width * scaleX,
      completedCrop.height * scaleY,
      0,
      0,
      canvas.width,
      canvas.height
    )

    onSave(canvas.toDataURL('image/jpeg'))
  }

  return (
    <Dialog open={!!imgSrc} onOpenChange={(open) => !open && onCancel()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Adjust and Crop Image</DialogTitle>
        </DialogHeader>
        <div className="flex justify-center">
          <ReactCrop
            crop={crop}
            onChange={(_, percentCrop) => setCrop(percentCrop)}
            onComplete={(c) => setCompletedCrop(c)}
            aspect={3 / 4}
          >
            <img ref={imgRef} src={imgSrc} onLoad={onImageLoad} alt="Crop preview" className="max-h-[60vh]"/>
          </ReactCrop>
        </div>
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={onCancel}>
            Cancel
          </Button>
          <Button onClick={handleSave}>Save Cropped Image</Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}

export const ClassicIdCard = ({ patient, onPhotoChange, onStatusChange, onSave }: ClassicIdCardProps) => {
    const cardRef = useRef<HTMLDivElement>(null);
    const photoInputRef = useRef<HTMLInputElement>(null);
    const [cropImageSrc, setCropImageSrc] = useState<string | null>(null);
    const { toast } = useToast();

    const getStatusOptions = (disease: string): PatientStatus[] => {
        const lowerCaseDisease = disease.toLowerCase();
        if (lowerCaseDisease === 'tb' || lowerCaseDisease === 'leprosy') {
            return ["Cured", "Under Treatment", "On Treatment", "Defaulted", "RFT"] as PatientStatus[];
        }
        if (['dengue', 'malaria', 'filaria'].includes(lowerCaseDisease)) {
            return ["On Treatment", "Cured", "Treatment On Hold"] as PatientStatus[];
        }
        return ["On Treatment", "Not Taken"] as PatientStatus[];
    };
    
    const statusOptions = getStatusOptions(patient.disease);

    const handleDownload = async () => {
        if (!cardRef.current) return;
        toast({ title: 'Generating PDF...' });
        try {
            const canvas = await html2canvas(cardRef.current, { scale: 4, backgroundColor: null });
            const dataUrl = canvas.toDataURL('image/png');
            
            const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: [85, 155] }); 
            const pdfWidth = pdf.internal.pageSize.getWidth();
            const pdfHeight = pdf.internal.pageSize.getHeight();

            pdf.addImage(dataUrl, 'PNG', 0, 0, pdfWidth, pdfHeight);
            
            const footerText = "Generated By - AAM's Health Track Pro Application";
            pdf.setFontSize(5);
            pdf.text(footerText, pdf.internal.pageSize.getWidth() - 2, pdfHeight - 2, { align: 'right' });

            pdf.save(`ID-Card-Classic-${patient.name.replace(/\s/g, '_')}.pdf`);

            toast({ title: 'ID Card Downloaded!' });
        } catch (error) {
            console.error("Error generating ID Card PDF: ", error);
            toast({ title: 'Error generating ID Card', variant: 'destructive'});
        }
    };

    const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        try {
            const compressedFile = await imageCompression(file, { maxSizeMB: 1, maxWidthOrHeight: 1024 });
            const dataUrl = await imageCompression.getDataUrlFromFile(compressedFile);
            setCropImageSrc(dataUrl);
        } catch (error) {
            toast({ variant: 'destructive', title: 'Upload Error', description: 'Could not process image.' });
        } finally {
            if (e.target) e.target.value = '';
        }
    };
    
    const detectionDate = patient.dateOfDiagnosis || patient.dateOfResult || patient.treatmentStartDate;
    const age = patient.ageAtIdentification ?? (patient.dateOfBirth && isValid(parseISO(patient.dateOfBirth)) ? differenceInYears(new Date(), parseISO(patient.dateOfBirth)) : 'N/A');

    const DefaultIcon = () => {
        const numericAge = typeof age === 'number' ? age : 0;
        if (numericAge <= 12) return <ChildIcon className="h-24 w-24 text-muted-foreground" />;
        if (patient.gender === 'Female') return <WomanIcon className="h-24 w-24 text-muted-foreground" />;
        return <User className="h-24 w-24 text-muted-foreground" />;
    };
    
     const qrCodeData = `Patient ID: ${patient.patientId}\nName: ${patient.name}\nABHA ID: ${patient.abhaId || 'N/A'}\nAadhaar: ${patient.aadharCardNumber || 'N/A'}\nDisease: ${patient.disease}\nStatus: ${patient.status}`;


    return (
        <div>
            {cropImageSrc && (
                 <ImageCropDialog
                    imgSrc={cropImageSrc}
                    onCancel={() => setCropImageSrc(null)}
                    onSave={(croppedImgSrc) => {
                        onPhotoChange(croppedImgSrc);
                        setCropImageSrc(null);
                    }}
                />
            )}
             <input
                type="file"
                ref={photoInputRef}
                onChange={handlePhotoUpload}
                accept="image/*"
                className="hidden"
            />
            <div 
                ref={cardRef} 
                className="bg-white rounded-xl shadow-2xl font-sans overflow-hidden border-4 border-blue-900 flex flex-col mx-auto"
                style={{ width: '8.5cm', height: '15.5cm' }} 
            >
                <div className="bg-blue-800 text-white text-center py-2">
                    <h3 className="font-bold text-lg">AAM's Health Track Pro</h3>
                    <p className="text-xs -mt-1">Patient Identity Card</p>
                </div>

                <div className="flex-grow p-3 flex flex-col justify-between">
                    <div className="text-center">
                        <div 
                            className="w-32 h-40 mx-auto rounded-md border-4 border-blue-200 p-1 bg-white shadow-lg flex items-center justify-center overflow-hidden cursor-pointer group relative"
                            onClick={() => photoInputRef.current?.click()}
                        >
                            {patient.photo ? (
                                <div className="relative w-full h-full rounded-md overflow-hidden">
                                    <Image src={patient.photo} alt={patient.name} fill className="object-cover" />
                                </div>
                            ) : (
                                <DefaultIcon />
                            )}
                             <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity rounded-md">
                                <Camera className="h-8 w-8 text-white" />
                            </div>
                        </div>
                        <h2 className="text-xl font-bold mt-2 leading-tight">{patient.name}</h2>
                        <p className="text-base text-muted-foreground">{age} yrs / {patient.gender}</p>
                    </div>

                    <div className="space-y-2 text-xs">
                        <div className="flex items-center gap-2"><strong>ID:</strong> <span className="font-bold text-blue-700">{patient.patientId}</span></div>
                        <div className="flex items-center gap-2"><CreditCard className="h-4 w-4 text-gray-600 flex-shrink-0"/> <p><strong>Aadhaar:</strong> <span className="font-semibold">{patient.aadharCardNumber || 'N/A'}</span></p></div>
                        <div className="flex items-center gap-2"><IdCard className="h-4 w-4 text-gray-600 flex-shrink-0"/> <p><strong>ABHA ID:</strong> <span className="font-semibold">{patient.abhaId || 'N/A'}</span></p></div>
                        <div className="flex items-center gap-2"><HeartPulse className="h-4 w-4 text-red-500 flex-shrink-0"/> <p><strong>Disease:</strong> <span className="font-bold text-red-600">{patient.disease}</span></p></div>
                        <div className="flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-green-600 flex-shrink-0"/><p><strong>Status:</strong></p>
                             <Select value={patient.status} onValueChange={(value) => onStatusChange(value as PatientStatus)}>
                                <SelectTrigger className="h-6 px-2 text-xs border-dashed focus:ring-0 [&>svg]:hidden w-32">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent side="left">
                                    {statusOptions.map(option => (<SelectItem key={option} value={option}>{option}</SelectItem>))}
                                </SelectContent>
                            </Select>
                        </div>
                        {detectionDate && isValid(parseISO(detectionDate as string)) && (
                            <div className="flex items-center gap-2"><Calendar className="h-4 w-4 text-gray-600 flex-shrink-0"/> <p><strong>Detection:</strong> <span className="font-bold">{format(parseISO(detectionDate as string), 'dd-MM-yy')}</span></p></div>
                        )}
                         <div className="flex items-start gap-2"><MapPin className="h-4 w-4 text-gray-600 mt-0.5 flex-shrink-0"/><p className="text-[10px] leading-snug"><strong>Address:</strong> <span className="font-semibold">{patient.address}</span></p></div>
                        <div className="flex items-center gap-2"><Phone className="h-4 w-4 text-gray-600 flex-shrink-0"/> <p><strong>Mobile:</strong> <span className="font-semibold">{patient.mobile}</span></p></div>
                    </div>
                     <div className="w-full flex justify-center pt-2">
                        <Image
                          src={`https://api.qrserver.com/v1/create-qr-code/?size=80x80&data=${encodeURIComponent(qrCodeData)}`}
                          alt="Patient QR Code"
                          width={80}
                          height={80}
                          className="object-contain border p-0.5 rounded-md shadow-md"
                        />
                     </div>
                </div>
            </div>
             <div className="flex justify-center gap-2 mt-4">
                <Button size="sm" onClick={handleDownload}><Download className="mr-2"/>Download</Button>
                <Button size="sm" onClick={onSave}><Save className="mr-2"/>Save to List</Button>
            </div>
        </div>
    );
};