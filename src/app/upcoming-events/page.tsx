
"use client";

import React, { useState, useMemo, useRef, useEffect, Suspense } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ArrowLeft, PlusCircle, Trash2, CalendarIcon, Edit, Eye, Upload, Camera, SwitchCamera, FolderOpen, MoreHorizontal, X, CalendarClock, ShieldCheck } from 'lucide-react';
import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import { useToast } from '@/hooks/use-toast';
import { useAppContext } from '@/context/app-context';
import type { UpcomingProgram, MediaItem } from '@/lib/types';
import { format, parseISO, isValid } from 'date-fns';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Dialog, DialogContent, DialogHeader, DialogTitle as DialogTitleModal, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import Image from 'next/image';
import imageCompression from 'browser-image-compression';
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from '@/components/ui/carousel';
import { Progress } from '@/components/ui/progress';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Loader } from '@/components/loader';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import Webcam from 'react-webcam';

const CameraCapture = ({ onCapture, onCancel }: { onCapture: (dataUrl: string) => void, onCancel: () => void }) => {
    const webcamRef = useRef<Webcam>(null);
    const { toast } = useToast();
    const [facingMode, setFacingMode] = useState<'user' | 'environment'>('environment');

    const videoConstraints = {
        width: 1280,
        height: 720,
        facingMode: facingMode
    };

    const capture = () => {
        const imageSrc = webcamRef.current?.getScreenshot();
        if (imageSrc) {
            onCapture(imageSrc);
        } else {
             toast({ variant: 'destructive', title: 'Camera Error' });
        }
    };

    return (
        <DialogContent className="sm:max-w-md p-0 overflow-hidden border-none shadow-2xl rounded-3xl">
            <DialogHeader className="sr-only">
                <DialogTitleModal>Take Photo</DialogTitleModal>
            </DialogHeader>
            <div className="relative">
                <Webcam 
                    audio={false} 
                    ref={webcamRef} 
                    screenshotFormat="image/jpeg" 
                    videoConstraints={videoConstraints} 
                    className="w-full h-auto" 
                    onUserMediaError={() => toast({ variant: 'destructive', title: 'Camera Access Denied'})}
                />
            </div>
            <DialogFooter className="justify-between bg-slate-900 p-6">
                <div>
                     <Button variant="ghost" className="text-white hover:bg-white/10" size="icon" onClick={() => setFacingMode(p => p === 'user' ? 'environment' : 'user')}><SwitchCamera/></Button>
                </div>
                <div className="flex gap-2">
                    <Button variant="outline" className="text-white border-white/20 font-bold" onClick={onCancel}>Cancel</Button>
                    <Button className="font-black uppercase tracking-widest bg-primary px-8" onClick={capture}>CAPTURE</Button>
                </div>
            </DialogFooter>
        </DialogContent>
    )
};


const ProgramForm = ({ onSave, onCancel, programToEdit, initialCategory }: { onSave: (program: Omit<UpcomingProgram, 'id'>) => void, onCancel: () => void, programToEdit?: UpcomingProgram | null, initialCategory: 'Active Program' | 'Upcoming Program' }) => {
    const [name, setName] = useState(programToEdit?.name || '');
    const [startDate, setStartDate] = useState(programToEdit?.startDate ? format(parseISO(programToEdit.startDate), 'yyyy-MM-dd') : '');
    const [endDate, setEndDate] = useState(programToEdit?.endDate ? format(parseISO(programToEdit.endDate), 'yyyy-MM-dd') : '');
    const [category, setCategory] = useState<'Active Program' | 'Upcoming Program'>(programToEdit?.category || initialCategory);
    const [media, setMedia] = useState<MediaItem[]>(programToEdit?.media || []);
    const fileInputRef = React.useRef<HTMLInputElement>(null);
    const { toast } = useToast();
    const [isCameraOpen, setIsCameraOpen] = useState(false);

    const handlePhotoUpload = async (fileOrDataUrl: File | string) => {
        const tempId = `temp-${Date.now()}`;
        const placeholder: MediaItem = { id: tempId, type: 'image', dataUrl: '', caption: '', updatedAt: new Date().toISOString(), progress: 0 };
        setMedia(prev => [...prev, placeholder]);

        try {
            const isDataUrl = typeof fileOrDataUrl === 'string';
            const fileToCompress = isDataUrl ? await imageCompression.dataUrltoFile(fileOrDataUrl, `prog-${Date.now()}.jpg`) : fileOrDataUrl;

            const compressedFile = await imageCompression(fileToCompress, {
                maxSizeMB: 0.15, maxWidthOrHeight: 1024, useWebWorker: true,
                onProgress: (p) => setMedia(prev => prev.map(item => item.id === tempId ? { ...item, progress: p } : item))
            });
            const dataUrl = await imageCompression.getDataUrlFromFile(compressedFile);
            const finalMedia: MediaItem = { ...placeholder, id: `media-${Date.now()}-${Math.random()}`, dataUrl, progress: 100 };
            setMedia(prev => prev.map(p => p.id === tempId ? finalMedia : p));
        } catch (error) {
            toast({ variant: 'destructive', title: 'Upload Error' });
            setMedia(prev => prev.filter(p => p.id !== tempId));
        }
    };

    const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = e.target.files;
        if (!files) return;
        for (const file of Array.from(files)) {
            await handlePhotoUpload(file);
        }
        if (e.target) e.target.value = '';
    };
    
    const handleCameraCapture = async (dataUrl: string) => {
        setIsCameraOpen(false);
        await handlePhotoUpload(dataUrl);
    };


    const handleSave = () => {
        if (!name || !startDate) {
            toast({ variant: 'destructive', title: 'Missing Fields', description: 'Program Name and Start Date are required.' });
            return;
        }

        const parsedStartDate = new Date(startDate);
        if (!isValid(parsedStartDate)) {
            toast({ variant: 'destructive', title: 'Invalid Start Date' });
            return;
        }

        let parsedEndDate = undefined;
        if (endDate) {
            const tempEnd = new Date(endDate);
            if (isValid(tempEnd)) {
                parsedEndDate = tempEnd.toISOString();
            }
        }

        onSave({ 
            name, 
            startDate: parsedStartDate.toISOString(), 
            endDate: parsedEndDate, 
            media, 
            category 
        });
    };

    return (
        <Card className="border-none shadow-2xl rounded-[2rem] overflow-hidden bg-white">
            <CardHeader className="bg-slate-800 text-white p-8">
                <CardTitle className="text-2xl font-black uppercase tracking-tighter flex items-center gap-3 leading-none">
                    <PlusCircle className={cn(initialCategory === 'Active Program' ? "text-primary" : "text-accent")}/>
                    {programToEdit ? 'Update Program Entry' : `Add New ${initialCategory}`}
                </CardTitle>
                <CardDescription className="text-slate-400 font-bold uppercase text-[9px] tracking-widest mt-0.5 leading-none">Official Project Entry Interface</CardDescription>
            </CardHeader>
            <CardContent className="space-y-8 p-8">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                        <Label className="text-[10px] font-black uppercase text-slate-500 ml-1">Program / Survey Name *</Label>
                        <Input value={name} onChange={e => setName(e.target.value)} className="h-12 font-bold text-lg border-slate-200 shadow-sm" placeholder="e.g., Monthly Malaria Screening" />
                    </div>
                    <div className="space-y-2">
                        <Label className="text-[10px] font-black uppercase text-slate-500 ml-1">Category (Locked)</Label>
                        <div className="h-12 flex items-center px-4 bg-slate-50 rounded-xl border border-slate-200 font-black text-xs uppercase tracking-tight text-slate-600">
                            {initialCategory}
                        </div>
                    </div>
                </div>
                <div className="grid grid-cols-2 gap-6">
                    <div className="space-y-2">
                        <Label className="text-[10px] font-black uppercase text-slate-500 ml-1">Start Date *</Label>
                        <Input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} className="h-12 font-bold border-slate-200 shadow-sm" />
                    </div>
                    <div className="space-y-2">
                        <Label className="text-[10px] font-black uppercase text-slate-500 ml-1">End Date (Optional)</Label>
                        <Input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} className="h-12 font-bold border-slate-200 shadow-sm" />
                    </div>
                </div>
                <div className="space-y-4">
                    <Label className="text-[10px] font-black uppercase text-slate-500 tracking-widest ml-1">Evidence Log (Photos)</Label>
                    <div className="flex gap-3">
                        <Button type="button" variant="outline" className="h-11 font-black uppercase text-[10px] px-6 border-2 border-slate-200" onClick={() => fileInputRef.current?.click()}><Upload className="mr-2 h-4 w-4 text-primary"/>Upload from Disk</Button>
                        <Button type="button" variant="outline" className="h-11 font-black uppercase text-[10px] px-6 border-2 border-slate-200" onClick={() => setIsCameraOpen(true)}><Camera className="mr-2 h-4 w-4 text-primary"/>Live Capture</Button>
                        <input type="file" ref={fileInputRef} className="hidden" multiple accept="image/*" onChange={handleFileChange} />
                    </div>
                     <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4 mt-6">
                        {media.map(item => (
                           <Card key={item.id} className="p-2 relative group rounded-2xl overflow-hidden border-2 border-slate-100 shadow-sm">
                                {item.progress !== undefined && item.progress < 100 ? (
                                    <div className="flex flex-col items-center justify-center aspect-video">
                                        <Progress value={item.progress} className="h-1.5 w-full bg-slate-100" />
                                        <p className="text-[8px] font-black text-slate-400 mt-2 uppercase">Syncing...</p>
                                    </div>
                                ) : (
                                   <div className="aspect-video relative rounded-xl overflow-hidden shadow-inner">
                                        {item.dataUrl && <Image src={item.dataUrl} alt="Program Evidence" fill className="object-cover" />}
                                   </div>
                                )}
                               <Button size="icon" variant="destructive" className="absolute top-1 right-1 h-6 w-6 rounded-full shadow-xl opacity-0 group-hover:opacity-100 transition-opacity" onClick={() => setMedia(prev => prev.filter(m => m.id !== item.id))}><Trash2 className="h-3 w-3"/></Button>
                           </Card>
                        ))}
                    </div>
                </div>
            </CardContent>
            <CardFooter className="bg-slate-50 p-8 flex justify-between border-t border-slate-100">
                <Button variant="ghost" onClick={onCancel} className="font-black uppercase tracking-tight text-slate-500">Discard Entry</Button>
                <Button onClick={handleSave} className="font-black uppercase tracking-widest shadow-xl shadow-primary/30 h-12 px-12 rounded-2xl">COMMIT PROGRAM TO CLOUD</Button>
            </CardFooter>
             <Dialog open={isCameraOpen} onOpenChange={setIsCameraOpen}>
                <CameraCapture onCapture={handleCameraCapture} onCancel={() => setIsCameraOpen(false)} />
            </Dialog>
        </Card>
    );
};

const ProgramCard = ({ program, setFormState, handleDeleteProgram, setViewingProgram }: {
    program: UpcomingProgram,
    setFormState: (state: any) => void,
    handleDeleteProgram: (id: string) => void,
    setViewingProgram: (p: UpcomingProgram) => void
}) => {
    return (
        <Card key={program.id} className="p-4 border-slate-100 shadow-sm hover:shadow-md transition-shadow flex items-start gap-6 rounded-2xl group bg-white">
            <div className="text-center bg-slate-50 p-3 rounded-2xl min-w-[70px] border border-slate-100 shadow-inner">
                <p className="text-3xl font-black text-primary tracking-tighter leading-none">{format(parseISO(program.startDate), 'dd')}</p>
                <p className="text-[10px] font-black text-slate-400 uppercase mt-1">{format(parseISO(program.startDate), 'MMM')}</p>
            </div>
            <div className="flex-grow pt-1">
                <p className="font-black text-slate-800 uppercase tracking-tight leading-none mb-1">{program.name}</p>
                <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest leading-none">
                    Ends: {program.endDate ? format(parseISO(program.endDate), 'dd MMM, yyyy') : 'Indefinite'}
                </p>
                <div className="flex gap-2 mt-4">
                     {program.media && program.media.length > 0 && (
                        <Button variant="outline" size="sm" className="h-7 text-[9px] font-black uppercase rounded-lg border-2" onClick={() => setViewingProgram(program)}><Eye className="mr-1.5 h-3.5 w-3.5"/>View Media ({program.media.length})</Button>
                    )}
                    <Button variant="ghost" size="sm" className="h-7 text-[9px] font-black uppercase rounded-lg hover:bg-primary/5 hover:text-primary" onClick={() => setFormState({ mode: 'edit', programToEdit: program, initialCategory: program.category })}>Edit</Button>
                    <AlertDialog>
                        <AlertDialogTrigger asChild><Button variant="ghost" size="sm" className="h-7 text-[9px] font-black uppercase text-destructive hover:bg-destructive/5 rounded-lg">Delete</Button></AlertDialogTrigger>
                        <AlertDialogContent className="rounded-2xl border-none shadow-2xl">
                            <AlertDialogHeader><AlertDialogTitle className="font-black uppercase tracking-tighter text-xl">Remove Program Entry?</AlertDialogTitle><AlertDialogDescription className="font-bold text-slate-600 pt-2 leading-relaxed">This will permanently delete the program and all its linked evidence from the register.</AlertDialogDescription></AlertDialogHeader>
                            <AlertDialogFooter><AlertDialogCancel className="font-bold rounded-xl">Cancel</AlertDialogCancel><AlertDialogAction onClick={() => handleDeleteProgram(program.id)} className="bg-destructive font-black rounded-xl uppercase text-[10px] leading-none">DELETE</AlertDialogAction></AlertDialogFooter>
                        </AlertDialogContent>
                    </AlertDialog>
                </div>
            </div>
        </Card>
    )
}

function UpcomingEventsContent() {
    const router = useRouter();
    const { settings, updateUpcomingPrograms } = useAppContext();
    const pathname = usePathname();
    const searchParams = useSearchParams();
    
    const [viewingProgram, setViewingProgram] = useState<UpcomingProgram | null>(null);
    const [formState, setFormState] = useState<{ mode: 'add' | 'edit'; programToEdit?: UpcomingProgram | null; initialCategory: 'Active Program' | 'Upcoming Program' } | null>(null);
    const { toast } = useToast();

    useEffect(() => {
        const addAction = searchParams.get('add');
        if (addAction === 'active') {
            setFormState({ mode: 'add', initialCategory: 'Active Program' });
            router.replace(pathname, { scroll: false });
        } else if (addAction === 'upcoming') {
            setFormState({ mode: 'add', initialCategory: 'Upcoming Program' });
            router.replace(pathname, { scroll: false });
        }
    }, [searchParams, router, pathname]);

    const handleSaveProgram = (programData: Omit<UpcomingProgram, 'id'>) => {
        updateUpcomingPrograms(prev => {
            const current = prev || [];
            if (formState?.mode === 'edit' && formState.programToEdit) {
                return current.map(p => p.id === formState.programToEdit!.id ? { ...p, ...programData } : p);
            } else {
                return [...current, { ...programData, id: `prog-${Date.now()}` }];
            }
        });
        setFormState(null);
        toast({ title: "Registry Updated" });
    };

    const handleDeleteProgram = (id: string) => {
        updateUpcomingPrograms(prev => (prev || []).filter(p => p.id !== id));
        toast({ title: "Entry Deleted", variant: 'destructive' });
    };

    const { activePrograms, upcomingPrograms } = useMemo(() => {
        const programs = settings.upcomingPrograms || [];
        const sorted = [...programs].sort((a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime());
        return {
            activePrograms: sorted.filter(p => p.category === 'Active Program'),
            upcomingPrograms: sorted.filter(p => p.category === 'Upcoming Program')
        };
    }, [settings.upcomingPrograms]);

    if(formState){
        return (
             <div className="flex-1 space-y-6 p-4 md:p-8 pt-6 bg-slate-50/30 min-h-screen">
                <Button variant="ghost" onClick={() => setFormState(null)} className="font-black text-xs uppercase mb-4 text-slate-500 hover:text-primary leading-none"><ArrowLeft className="mr-2 h-4 w-4"/>Back to Management</Button>
                <ProgramForm
                    onSave={handleSaveProgram}
                    onCancel={() => setFormState(null)}
                    programToEdit={formState.programToEdit}
                    initialCategory={formState.initialCategory}
                />
            </div>
        )
    }

    return (
        <div className="flex-1 space-y-6 p-4 md:p-8 pt-6 bg-slate-50/30 overflow-x-hidden max-w-full min-h-screen">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-2">
                <div className="flex items-center gap-4">
                    <Button variant="default" size="lg" className="h-12 p-0 shadow-lg" onClick={() => router.back()}>
                        <ArrowLeft className="h-6 w-6" />
                    </Button>
                     <div>
                        <h2 className="text-3xl font-black tracking-tighter uppercase text-slate-800 leading-none">Command Hub</h2>
                        <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.3em] opacity-60 mt-0.5 leading-none">Timeline & Operational Registry</p>
                    </div>
                </div>
                <Badge variant="outline" className="h-8 px-3 border-2 border-primary/20 bg-white flex items-center gap-2">
                    <ShieldCheck className="h-3.5 w-3.5 text-primary" />
                    <span className="font-black text-[9px] uppercase tracking-widest text-slate-600 leading-none">Protocol v5.0 Active</span>
                </Badge>
            </div>
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mt-6">
                <section className="space-y-4">
                    <div className="flex items-center justify-between px-2">
                        <h3 className="font-black text-xl uppercase tracking-tighter text-slate-800 flex items-center gap-2"><span className="h-3 w-3 bg-primary rounded-full animate-pulse"/> Active Programs</h3>
                        <Button size="sm" variant="outline" className="font-black text-[9px] uppercase border-2 h-8 bg-white" onClick={() => setFormState({ mode: 'add', initialCategory: 'Active Program' })}><PlusCircle className="mr-1.5 h-3 w-3"/>ADD ACTIVE</Button>
                    </div>
                    <div className="space-y-4">
                        {activePrograms.length > 0 ? (
                            activePrograms.map(program => (
                                <ProgramCard key={program.id} program={program} setViewingProgram={setViewingProgram} setFormState={setFormState} handleDeleteProgram={handleDeleteProgram} />
                            ))
                        ) : <div className="p-16 text-center border-2 border-dashed rounded-[2rem] opacity-20 font-black uppercase text-xs tracking-widest leading-none">No Active Programs Logged</div>}
                    </div>
                </section>

                <section className="space-y-4">
                    <div className="flex items-center justify-between px-2">
                        <h3 className="font-black text-xl uppercase tracking-tighter text-slate-800 flex items-center gap-2"><span className="h-3 w-3 bg-accent rounded-full"/> Upcoming Queue</h3>
                        <Button size="sm" variant="outline" className="font-black text-[9px] uppercase border-2 h-8 bg-white" onClick={() => setFormState({ mode: 'add', initialCategory: 'Upcoming Program' })}><PlusCircle className="mr-1.5 h-3 w-3"/>ADD UPCOMING</Button>
                    </div>
                    <div className="space-y-4">
                        {upcomingPrograms.length > 0 ? (
                            upcomingPrograms.map(program => (
                                <ProgramCard key={program.id} program={program} setViewingProgram={setViewingProgram} setFormState={setFormState} handleDeleteProgram={handleDeleteProgram}/>
                            ))
                        ) : <div className="p-16 text-center border-2 border-dashed rounded-[2rem] opacity-20 font-black uppercase text-xs tracking-widest leading-none">Schedule Queue Empty</div>}
                    </div>
                </section>
            </div>

            <Dialog open={!!viewingProgram} onOpenChange={() => setViewingProgram(null)}>
                <DialogContent className="max-w-3xl w-[95vw] rounded-[2.5rem] border-none shadow-2xl overflow-hidden p-0 bg-white">
                    <DialogHeader className="bg-slate-800 text-white p-8">
                        <div className="flex justify-between items-start">
                            <div className="flex flex-col">
                                <p className="text-primary font-black uppercase text-[9px] tracking-[0.3em] leading-none">REGISTRY AUDIT VIEW</p>
                                <DialogTitleModal className="text-3xl font-black uppercase tracking-tighter leading-none mt-2">{viewingProgram?.name}</DialogTitleModal>
                            </div>
                            <Badge className="bg-white/20 text-white border-none font-black text-[10px] py-1 px-3 leading-none">RECORD AUDIT</Badge>
                        </div>
                        <DialogDescription className="text-slate-400 font-bold uppercase text-[10px] tracking-widest mt-2 leading-none">Media Assets for Program Evidence</DialogDescription>
                    </DialogHeader>
                    <div className="p-8">
                        {viewingProgram?.media && viewingProgram.media.length > 0 ? (
                            <Carousel className="w-full">
                                <CarouselContent>
                                    {viewingProgram.media.map((photo: any) => (
                                        <CarouselItem key={photo.id}>
                                            <div className="p-1">
                                                <Card className="border-none shadow-none bg-transparent">
                                                    <CardContent className="flex aspect-video items-center justify-center p-0 rounded-3xl overflow-hidden shadow-inner bg-slate-100 border-4 border-white">
                                                        {photo.dataUrl && <Image src={photo.dataUrl} alt="Evidence" width={800} height={450} className="object-cover w-full h-full"/>}
                                                    </CardContent>
                                                </Card>
                                            </div>
                                        </CarouselItem>
                                    ))}
                                </CarouselContent>
                                <CarouselPrevious className="left-4 bg-white/90" />
                                <CarouselNext className="right-4 bg-white/90" />
                            </Carousel>
                        ) : <p className="text-center py-20 text-[10px] font-black uppercase text-slate-400 border-2 border-dashed rounded-3xl leading-none">No Media Assets Logged</p>}
                    </div>
                    <DialogFooter className="bg-slate-50 p-4 border-t flex justify-end">
                        <Button variant="ghost" onClick={() => setViewingProgram(null)} className="font-black text-[10px] uppercase h-10 px-8 leading-none">Close Terminal</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
            <div className="text-center py-10 opacity-20">
                <p className="text-[10px] font-black uppercase tracking-[0.5em] leading-none">AAM Program Registry Protocol Active</p>
            </div>
        </div>
    );
}

export default function UpcomingEventsPage() {
    return (
        <Suspense fallback={<div className="p-20 flex justify-center"><Loader /></div>}>
            <UpcomingEventsContent />
        </Suspense>
    );
}
