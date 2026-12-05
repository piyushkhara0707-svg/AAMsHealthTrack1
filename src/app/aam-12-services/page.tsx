
"use client";

import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowLeft, HeartPulse, Baby, Users, Syringe, ShieldCheck, Activity, Brain, Eye, BriefcaseMedical, Smile, Leaf, Upload, Download, Trash2, Image as ImageIcon, Save, ClipboardList } from 'lucide-react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { useToast } from '@/hooks/use-toast';
import { Separator } from '@/components/ui/separator';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { format, parseISO } from 'date-fns';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { useAppContext } from '@/context/app-context';
import SetupScreen from '@/components/setup-screen';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import imageCompression from 'browser-image-compression';
import { addFontAndSet } from '@/lib/fonts/PTSans-Regular-normal';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Badge } from '@/components/ui/badge';


const servicesList = [
  { id: 1, title: "Maternal and Childbirth Care", icon: HeartPulse },
  { id: 2, title: "Newborn and Infant Health Care", icon: Baby },
  { id: 3, title: "Childhood and Adolescent Health Care", icon: Users },
  { id: 4, title: "Family Planning and Reproductive Health", icon: Users },
  { id: 5, title: "Infectious Disease Management", icon: Syringe },
  { id: 6, title: "Non-Communicable Disease Management", icon: ShieldCheck },
  { id: 7, title: "Mental Illness Screening", icon: Brain },
  { id: 8, title: "Eye and ENT Care", icon: Eye },
  { id: 9, title: "Geriatric and Palliative Care", icon: Users },
  { id: 10, title: "Emergency and First Aid Services", icon: BriefcaseMedical },
  { id: 11, title: "Oral Health Care", icon: Smile },
  { id: 12, title: "Yoga and Wellness", icon: Leaf },
];

const initialEntryState = {
    serviceId: 1,
    date: format(new Date(), 'yyyy-MM-dd'),
    details: '',
    photos: [] as string[]
};

export default function AAMServicesPage() {
    const router = useRouter();
    const { toast } = useToast();
    const { settings, isInitialSetup, updateAam12Services } = useAppContext();
    const [currentEntry, setCurrentEntry] = useState(initialEntryState);
    const [uploadProgress, setUploadProgress] = useState<Record<string, number>>({});
    const fileInputRef = useRef<HTMLInputElement>(null);

    const savedEntries = useMemo(() => settings.aam12Services || [], [settings.aam12Services]);

    const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = e.target.files;
        if (!files || files.length === 0) return;

        for (const file of Array.from(files)) {
            const tempId = `temp-${file.name}-${Date.now()}`;
            setUploadProgress(prev => ({...prev, [tempId]: 0}));
             try {
                const compressedFile = await imageCompression(file, { 
                    maxSizeMB: 0.5, 
                    maxWidthOrHeight: 1024,
                    useWebWorker: true,
                    onProgress: (p) => setUploadProgress(prev => ({ ...prev, [tempId]: p }))
                });
                const dataUrl = await imageCompression.getDataUrlFromFile(compressedFile);
                setCurrentEntry(prev => ({...prev, photos: [...prev.photos, dataUrl]}));
             } catch (error) {
                 console.error("Image compression error", error);
                 toast({title: "Upload Failed", description: `Could not process ${file.name}.`, variant: "destructive"});
             } finally {
                setUploadProgress(prev => {
                    const newProgress = {...prev};
                    delete newProgress[tempId];
                    return newProgress;
                });
             }
        }
        if(e.target) e.target.value = '';
    };
    
    const removePhoto = (index: number) => {
        setCurrentEntry(prev => ({ ...prev, photos: prev.photos.filter((_, i) => i !== index)}));
    };

    const handleSaveEntry = () => {
        const service = servicesList.find(s => s.id === currentEntry.serviceId);
        if (!service) {
            toast({ title: "Error", description: "Invalid service selected.", variant: "destructive" });
            return;
        }

        const newEntry = {
            id: `entry-${Date.now()}`,
            serviceId: service.id,
            serviceName: service.title,
            date: currentEntry.date,
            details: currentEntry.details,
            photos: currentEntry.photos
        };

        updateAam12Services(prev => [...(prev || []), newEntry].sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime()));
        setCurrentEntry(initialEntryState); 
        toast({ title: "Entry Saved" });
    };

    const handleDeleteEntry = (id: string) => {
        updateAam12Services(prev => prev.filter(entry => entry.id !== id));
        toast({ title: "Entry Deleted", variant: "destructive" });
    }

    const generatePdf = () => {
        const doc = new jsPDF();
        addFontAndSet(doc);
        const pageWidth = doc.internal.pageSize.getWidth();
        const pageHeight = doc.internal.pageSize.getHeight();
        
        doc.setFontSize(20);
        doc.setFont('helvetica', 'bold');
        doc.text("AAM 12 Package Services Report", pageWidth / 2, 20, { align: 'center' });
        doc.setFontSize(12);
        doc.text(settings.aamCentreName || '', pageWidth / 2, 28, { align: 'center' });
        
        let y = 40;
        savedEntries.forEach(entry => {
             if (y > 250) { doc.addPage(); y = 20; }
             
             doc.setFontSize(14);
             doc.setFont('helvetica', 'bold');
             doc.text(entry.serviceName, 15, y);
             y+=7;
             
             doc.setFontSize(10);
             doc.setFont('helvetica', 'normal');
             doc.text(`Date: ${format(parseISO(entry.date), 'PPP')}`, 15, y);
             y+=5;
             
             if(entry.details) {
                 const splitDetails = doc.splitTextToSize(entry.details, 180);
                 doc.text(splitDetails, 15, y);
                 y += (splitDetails.length * 4) + 5;
             }

            entry.photos.forEach(photo => {
                if (y > 220) { doc.addPage(); y = 20; }
                try {
                    doc.addImage(photo, 'JPEG', 15, y, 60, 45);
                    y+= 50;
                } catch(e) { console.error('Error adding image to PDF'); }
            });

            y+=5;
            doc.line(15, y, pageWidth - 15, y); // Separator line
            y += 5;
        });

        const footerText = "Generated By - AAM's Health Track Pro Application";
        doc.setFontSize(8);
        doc.text(footerText, pageWidth - 15, pageHeight - 10, { align: 'right' });
        doc.save("AAM_12_Services_Report.pdf");
    };
    
    if (isInitialSetup) return <SetupScreen />;

    return (
        <div className="flex-1 space-y-6 p-4 md:p-8 pt-6 page-aam-12-services bg-slate-50/50">
            <input type="file" ref={fileInputRef} onChange={handlePhotoUpload} accept="image/*" multiple className="hidden" />
             <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-2 text-left">
                <div className="flex items-center gap-4 text-left">
                    <Button variant="default" size="lg" className="h-12 w-12 p-0 shadow-lg" onClick={() => router.back()}>
                        <ArrowLeft className="h-6 w-6" />
                    </Button>
                    <div className="flex flex-col text-left">
                        <h2 className="text-3xl font-black tracking-tighter text-slate-800 uppercase leading-none text-left">12 Services</h2>
                        <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.3em] opacity-60 mt-1 leading-none text-left">આયુષ્માન આરોગ્ય મંદિર - ૧૨ પ્રકારની સેવાઓ</p>
                    </div>
                </div>
                 <div className="flex gap-2">
                    <Button variant="outline" className="font-bold border-2 h-11 bg-white" onClick={generatePdf} disabled={savedEntries.length === 0}><Download className="mr-2 h-4 w-4 text-primary"/> EXPORT REPORT</Button>
                 </div>
            </div>

            <Card className="shadow-xl rounded-[2.5rem] border-none overflow-hidden bg-white text-left">
                <CardHeader className="bg-slate-800 text-white p-8 text-left">
                    <CardTitle className="flex items-center gap-3 text-xl font-black uppercase tracking-tighter text-left leading-none">
                        <div className="p-2 bg-primary/20 rounded-xl text-primary text-left"><HeartPulse className="h-6 w-6 text-left"/></div>
                        New Activity Commitment
                    </CardTitle>
                    <CardDescription className="text-slate-400 font-bold uppercase text-[9px] mt-1 leading-none text-left">Record institutional healthcare services</CardDescription>
                </CardHeader>
                <CardContent className="p-8 space-y-8 text-left">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8 text-left">
                        <div className="space-y-1.5 text-left">
                            <Label className="text-[10px] font-black uppercase text-slate-500 ml-1">Service Classification *</Label>
                             <Select value={String(currentEntry.serviceId)} onValueChange={v => setCurrentEntry(p => ({...p, serviceId: Number(v)}))}>
                                <SelectTrigger className="h-12 font-black uppercase text-xs border-2 border-slate-100 rounded-2xl shadow-sm focus:border-primary transition-all text-left"><SelectValue placeholder="Select a service"/></SelectTrigger>
                                <SelectContent className="rounded-2xl border-none shadow-2xl text-left">
                                    {servicesList.map(s => <SelectItem key={s.id} value={String(s.id)} className="font-bold uppercase text-[10px] text-left">{s.title}</SelectItem>)}
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-1.5 text-left">
                            <Label className="text-[10px] font-black uppercase text-slate-500 ml-1">Engagement Date *</Label>
                            <Input type="date" value={currentEntry.date} onChange={e => setCurrentEntry(p => ({...p, date: e.target.value}))} className="h-12 font-bold border-2 border-slate-100 rounded-2xl shadow-sm focus:border-primary text-left" />
                        </div>
                    </div>
                    <div className="space-y-1.5 text-left">
                        <Label className="text-[10px] font-black uppercase text-slate-500 ml-1">Service Particulars / Audit Notes</Label>
                        <Textarea placeholder="Describe activity details, beneficiary impact or clinical outcomes..." value={currentEntry.details} onChange={e => setCurrentEntry(p => ({...p, details: e.target.value}))} className="font-medium min-h-[120px] rounded-2xl border-2 border-slate-100 shadow-inner text-left" />
                    </div>
                    <div className="space-y-4 text-left">
                         <div className="flex justify-between items-center px-1 text-left">
                            <Label className="text-[10px] font-black uppercase text-slate-500 tracking-widest leading-none text-left">Photographic Documentation</Label>
                            <Button variant="outline" className="font-black text-[9px] uppercase h-8 border-2 border-primary/20 text-primary hover:bg-primary/5 bg-white leading-none" onClick={() => fileInputRef.current?.click()}><Upload className="mr-2 h-3.5 w-3.5"/>ADD EVIDENCE</Button>
                         </div>
                         <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4 p-6 bg-slate-50 rounded-[2.5rem] border-2 border-slate-100 shadow-inner text-left">
                            {currentEntry.photos.map((photo, index) => (
                                <div key={index} className="relative aspect-square border-4 border-white rounded-3xl shadow-xl overflow-hidden group text-left">
                                    <Image src={photo} alt="preview" fill className="object-cover transition-transform group-hover:scale-110 duration-500"/>
                                    <div className="absolute inset-0 bg-slate-900/60 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity backdrop-blur-[2px]">
                                        <Button variant="destructive" size="icon" className="h-10 w-10 rounded-full shadow-2xl" onClick={() => removePhoto(index)}><Trash2 className="h-5 w-5"/></Button>
                                    </div>
                                </div>
                            ))}
                            {Object.entries(uploadProgress).map(([id, progress]) => (
                                <div key={id} className="aspect-square flex flex-col items-center justify-center bg-white rounded-3xl border-2 border-dashed border-slate-200 p-4 text-left">
                                    <Progress value={progress} className="h-1.5 w-full bg-slate-100" />
                                    <p className="text-[8px] font-black text-primary mt-2 uppercase tracking-widest leading-none">{progress.toFixed(0)}% SYNC</p>
                                </div>
                            ))}
                            {currentEntry.photos.length === 0 && Object.keys(uploadProgress).length === 0 && (
                                <div className="col-span-full py-10 flex flex-col items-center justify-center opacity-20 text-slate-400 text-left">
                                    <ImageIcon className="h-12 w-12 mb-2"/>
                                    <p className="font-black uppercase tracking-[0.2em] text-[9px] leading-none">Awaiting Visual Assets</p>
                                </div>
                            )}
                         </div>
                    </div>
                </CardContent>
                <CardFooter className="bg-slate-50 p-8 border-t flex justify-end text-left">
                    <Button onClick={handleSaveEntry} className="w-full sm:w-auto font-black uppercase tracking-widest h-14 px-16 shadow-2xl shadow-primary/30 rounded-[1.5rem] text-lg leading-none">
                        <Save className="mr-3 h-6 w-6"/>COMMIT TO MASTER REGISTER
                    </Button>
                </CardFooter>
            </Card>

            <Separator className="my-10 opacity-50" />

            <div className="space-y-6 text-left">
                <h3 className="text-2xl font-black tracking-tighter uppercase text-slate-800 px-2 flex items-center gap-3 text-left"><ClipboardList className="h-7 w-7 text-primary"/> Master Ledger Index</h3>
                {savedEntries.length === 0 ? (
                    <div className="text-center py-32 opacity-20 flex flex-col items-center border-2 border-dashed border-slate-200 rounded-[3rem] bg-white text-left">
                        <Activity className="h-20 w-20 mb-4" />
                        <p className="font-black text-xl uppercase tracking-[0.2em] leading-none">Registry Interface Standby</p>
                    </div>
                ) : (
                    <Accordion type="single" collapsible className="w-full space-y-4 text-left">
                        {savedEntries.map(entry => (
                            <Card key={entry.id} className="border-none shadow-xl rounded-3xl overflow-hidden bg-white hover:shadow-2xl transition-all group text-left">
                                <AccordionItem value={entry.id} className="border-b-0">
                                    <AccordionTrigger className="p-6 hover:no-underline text-left group-data-[state=open]:bg-primary group-data-[state=open]:text-white transition-colors">
                                         <div className="flex justify-between items-center w-full pr-4 text-left">
                                            <div className="flex items-center gap-4 text-left">
                                                 <div className="h-12 w-12 rounded-2xl bg-primary/10 flex items-center justify-center text-primary group-data-[state=open]:bg-white/20 group-data-[state=open]:text-white transition-colors shadow-inner text-left">
                                                     <HeartPulse className="h-6 w-6 text-left"/>
                                                </div>
                                                <div className="text-left">
                                                    <p className="font-black text-lg text-slate-800 group-data-[state=open]:text-white uppercase tracking-tighter leading-none text-left">{entry.serviceName}</p>
                                                    <p className="text-[10px] font-bold text-slate-400 group-data-[state=open]:text-white/60 uppercase tracking-widest mt-1.5 leading-none text-left">{format(parseISO(entry.date), 'dd MMMM yyyy')}</p>
                                                </div>
                                            </div>
                                            <Badge variant="outline" className="font-black text-[9px] uppercase border-primary/20 bg-white/10 group-data-[state=open]:border-white/20 leading-none">{entry.photos.length} ASSETS LOGGED</Badge>
                                        </div>
                                    </AccordionTrigger>
                                    <AccordionContent className="p-8 pt-2 bg-slate-50/50 text-left">
                                        <Separator className="mb-6 opacity-50 text-left"/>
                                        <div className="space-y-6 text-left">
                                            <div className="space-y-2 text-left">
                                                <p className="text-[9px] font-black uppercase text-slate-400 tracking-widest leading-none text-left">SERVICE PARTICULAR NARRATIVE</p>
                                                <p className="text-sm font-medium text-slate-700 leading-relaxed italic text-left">{entry.details || <span className="opacity-30">No clinical details provided.</span>}</p>
                                            </div>
                                            <div className="space-y-3 text-left">
                                                <p className="text-[9px] font-black uppercase text-slate-400 tracking-widest leading-none text-left">VERIFIED VISUAL EVIDENCE</p>
                                                <div className="flex flex-wrap gap-4 text-left">
                                                    {entry.photos.map((photo, index) => (
                                                        <div key={index} className="w-28 h-28 relative rounded-2xl overflow-hidden border-4 border-white shadow-lg group/img cursor-zoom-in text-left">
                                                            <Image src={photo} alt="evidence" fill className="object-cover transition-transform group-hover/img:scale-110 duration-500"/>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                            <Separator className="opacity-50 text-left" />
                                            <div className="text-right">
                                                <AlertDialog>
                                                    <AlertDialogTrigger asChild><Button variant="ghost" size="sm" className="font-black uppercase text-[10px] text-destructive hover:bg-destructive/10 rounded-xl px-6 h-9 leading-none"><Trash2 className="mr-2 h-4 w-4"/>DELETE RECORD</Button></AlertDialogTrigger>
                                                    <AlertDialogContent className="rounded-3xl border-none shadow-2xl text-left">
                                                        <AlertDialogHeader className="text-left">
                                                            <AlertDialogTitle className="font-black uppercase tracking-tighter text-destructive text-xl leading-none text-left">Confirm Record Deletion?</AlertDialogTitle>
                                                            <AlertDialogDescription className="font-bold text-slate-600 pt-2 leading-relaxed text-left">Permanently erase surveillance data for <span className="text-slate-900 font-black">"{entry.serviceName}"</span>? This action is irreversible.</AlertDialogDescription>
                                                        </AlertDialogHeader>
                                                        <AlertDialogFooter className="text-left"><AlertDialogCancel className="font-bold rounded-xl h-10">Cancel</AlertDialogCancel><AlertDialogAction onClick={() => handleDeleteEntry(entry.id)} className="bg-destructive font-black rounded-xl uppercase text-[10px] h-10 px-8">DELETE</AlertDialogAction></AlertDialogFooter>
                                                    </AlertDialogContent>
                                                </AlertDialog>
                                            </div>
                                        </div>
                                    </AccordionContent>
                                </AccordionItem>
                            </Card>
                        ))}
                    </Accordion>
                )}
            </div>
            
            <div className="text-center py-20 opacity-20 text-left">
                <p className="text-[10px] font-black uppercase tracking-[0.5em] leading-none text-center">Official AAM Package Register Network v5.0 Active</p>
            </div>
        </div>
    );
}
