
"use client";

import React, { useState, useMemo, useRef, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { ArrowLeft, PlusCircle, Trash2, Edit, Save, X, FileUp, Download, Eye, ScrollText, Camera, FolderOpen, SwitchCamera, Upload, Search, Calendar, ChevronRight, FileDown, MoreHorizontal } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useToast } from '@/hooks/use-toast';
import type { OrderCopy, MediaItem } from '@/lib/types';
import { format, parseISO } from 'date-fns';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter as AlertDialogFooterComponent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Dialog, DialogContent, DialogHeader, DialogTitle as DialogTitleModal, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import Image from 'next/image';
import imageCompression from 'browser-image-compression';
import { Progress } from '@/components/ui/progress';
import Webcam from 'react-webcam';
import { useAppContext } from '@/context/app-context';
import { addFontAndSet } from '@/lib/fonts/PTSans-Regular-normal';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import { cn } from '@/lib/utils';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';

const CameraCapture = ({ onCapture, onCancel }: { onCapture: (dataUrl: string) => void, onCancel: () => void }) => {
    const webcamRef = useRef<Webcam>(null);
    const { toast } = useToast();
    const [facingMode, setFacingMode] = useState<'user' | 'environment'>('environment');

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
                <DialogTitleModal>Camera Capture</DialogTitleModal>
                <DialogDescription>Use your camera to capture a photo of the order copy.</DialogDescription>
            </DialogHeader>
            <Webcam audio={false} ref={webcamRef} screenshotFormat="image/jpeg" videoConstraints={{ facingMode }} className="w-full h-auto" />
            <div className="p-6 bg-slate-900 flex justify-between gap-4">
                <Button variant="outline" className="text-white border-white/20 font-bold" onClick={onCancel}>Cancel</Button>
                <div className="flex gap-2">
                    <Button variant="ghost" className="text-white" onClick={() => setFacingMode(p => p === 'user' ? 'environment' : 'user')}><SwitchCamera/></Button>
                    <Button className="font-black uppercase tracking-widest bg-primary px-8" onClick={capture}>CAPTURE</Button>
                </div>
            </div>
        </DialogContent>
    )
};

const OrderCopyForm = ({ onSave, onCancel, orderToEdit }: { onSave: (data: Omit<OrderCopy, 'id' | 'createdAt' | 'aamCentreId'>) => void, onCancel: () => void, orderToEdit?: OrderCopy | null }) => {
    const [programName, setProgramName] = useState(orderToEdit?.programName || '');
    const [date, setDate] = useState(orderToEdit?.date ? format(parseISO(orderToEdit.date), 'yyyy-MM-dd') : format(new Date(), 'yyyy-MM-dd'));
    const [remarks, setRemarks] = useState(orderToEdit?.remarks || '');
    const [photos, setPhotos] = useState<MediaItem[]>(orderToEdit?.photos || []);
    const [uploadProgress, setUploadProgress] = useState<Record<string, number>>({});
    const [isCameraOpen, setIsCameraOpen] = useState(false);
    
    const fileInputRef = useRef<HTMLInputElement>(null);
    const { toast } = useToast();

    const processPhoto = async (fileOrDataUrl: File | string) => {
        const tempId = `temp-${Date.now()}`;
        setUploadProgress(prev => ({ ...prev, [tempId]: 0 }));
        const placeholder: MediaItem = { id: tempId, type: 'image', dataUrl: '', updatedAt: new Date().toISOString(), progress: 0 };
        setPhotos(prev => [...prev, placeholder]);

        try {
            const isDataUrl = typeof fileOrDataUrl === 'string';
            const fileToCompress = isDataUrl ? await imageCompression.dataUrltoFile(fileOrDataUrl, `order-${Date.now()}.jpg`) : fileOrDataUrl;

            const compressedFile = await imageCompression(fileToCompress, {
                maxSizeMB: 1, maxWidthOrHeight: 1280, useWebWorker: true,
                onProgress: p => setUploadProgress(prev => ({ ...prev, [tempId]: p }))
            });
            const dataUrl = await imageCompression.getDataUrlFromFile(compressedFile);
            const finalPhoto: MediaItem = { ...placeholder, id: `photo-${Date.now()}-${Math.random()}`, dataUrl, progress: 100 };
            setPhotos(prev => prev.map(p => p.id === tempId ? finalPhoto : p));
        } catch (error) {
            toast({ variant: 'destructive', title: 'Error', description: 'Could not process image' });
            setPhotos(prev => prev.filter(p => p.id !== tempId));
        }
    };

    const handleSave = () => {
        if (!programName || !date) {
            toast({ variant: 'destructive', title: 'Required Fields', description: 'Program Name and Date are mandatory.' });
            return;
        }
        onSave({ programName, date: new Date(date).toISOString(), remarks, photos: photos.filter(p => !!p.dataUrl) });
    };

    return (
        <div className="space-y-6 max-h-[80vh] overflow-y-auto p-1 pr-4 scrollbar-hide">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                    <Label className="text-[10px] font-black uppercase text-slate-500">Program / Order Name *</Label>
                    <Input value={programName} onChange={e => setProgramName(e.target.value)} className="font-bold h-11" placeholder="e.g., Dengue Drive Order" />
                </div>
                <div className="space-y-1.5">
                    <Label className="text-[10px] font-black uppercase text-slate-500">Order Date *</Label>
                    <Input type="date" value={date} onChange={e => setDate(e.target.value)} className="font-bold h-11" />
                </div>
            </div>

            <div className="space-y-1.5">
                <Label className="text-[10px] font-black uppercase text-slate-500">Remarks / Description (Optional)</Label>
                <Textarea value={remarks} onChange={e => setRemarks(e.target.value)} placeholder="Add any details about the order..." className="font-medium" />
            </div>

            <div className="space-y-4">
                <div className="flex items-center justify-between">
                    <Label className="text-[10px] font-black uppercase text-slate-500 tracking-widest">Order Copy Photos (Multiple)</Label>
                    <span className="text-[9px] font-black text-primary bg-primary/5 px-2 py-0.5 rounded-full border border-primary/10">{photos.length} SLIDES</span>
                </div>
                
                <div className="flex gap-2">
                    <Button type="button" variant="outline" className="h-10 font-black uppercase text-[10px] flex-1 bg-white border-2" onClick={() => fileInputRef.current?.click()}>
                        <Upload className="mr-2 h-4 w-4 text-primary"/>Upload Orders
                    </Button>
                    <Button type="button" variant="outline" className="h-10 font-black uppercase text-[10px] flex-1 bg-white border-2" onClick={() => setIsCameraOpen(true)}>
                        <Camera className="mr-2 h-4 w-4 text-primary"/>Capture Copy
                    </Button>
                </div>
                <input type="file" ref={fileInputRef} multiple className="hidden" accept="image/*" onChange={e => e.target.files && Array.from(e.target.files).forEach(processPhoto)} />

                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 mt-4">
                    {photos.map(photo => (
                        <div key={photo.id} className="relative aspect-[3/4] group border-2 border-slate-100 rounded-2xl overflow-hidden shadow-sm bg-white p-1">
                            {photo.dataUrl ? (
                                <Image src={photo.dataUrl} alt="Order" fill className="object-cover rounded-xl" />
                            ) : (
                                <div className="flex flex-col items-center justify-center h-full gap-2">
                                    <Progress value={uploadProgress[photo.id] || 0} className="h-1 w-12" />
                                    <span className="text-[8px] font-black uppercase text-slate-400">Syncing</span>
                                </div>
                            )}
                            <Button size="icon" variant="destructive" className="absolute top-1 right-1 h-6 w-6 rounded-full shadow-xl opacity-0 group-hover:opacity-100 transition-opacity" onClick={() => setPhotos(p => p.filter(it => it.id !== photo.id))}><Trash2 className="h-3 w-3"/></Button>
                        </div>
                    ))}
                </div>
            </div>

            <DialogFooter className="border-t pt-6 bg-slate-50 -mx-6 px-6 -mb-6 pb-6">
                <Button variant="ghost" onClick={onCancel} className="font-black uppercase text-xs">Cancel</Button>
                <Button onClick={handleSave} className="font-black uppercase tracking-widest shadow-xl shadow-primary/30 h-12 px-12">SAVE TO REGISTRY</Button>
            </DialogFooter>

            {isCameraOpen && <Dialog open={isCameraOpen} onOpenChange={setIsCameraOpen}><CameraCapture onCapture={processAndSet => { processPhoto(processAndSet); setIsCameraOpen(false); }} onCancel={() => setIsCameraOpen(false)} /></Dialog>}
        </div>
    );
};

export default function OrderCopiesPage() {
    const router = useRouter();
    const { toast } = useToast();
    const { settings, updateOrderCopies } = useAppContext();
    const [searchTerm, setSearchTerm] = useState('');
    const [showForm, setShowForm] = useState(false);
    const [editingOrder, setEditingOrder] = useState<OrderCopy | null>(null);
    const [viewingOrder, setViewingOrder] = useState<OrderCopy | null>(null);

    const orders = useMemo(() => settings.orderCopies || [], [settings.orderCopies]);

    const filteredOrders = useMemo(() => {
        const sorted = [...orders].sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime());
        if (!searchTerm) return sorted;
        return sorted.filter(o => o.programName.toLowerCase().includes(searchTerm.toLowerCase()));
    }, [orders, searchTerm]);

    const handleSave = (data: Omit<OrderCopy, 'id' | 'createdAt' | 'aamCentreId'>) => {
        if (editingOrder) {
            updateOrderCopies(prev => (prev || []).map(o => o.id === editingOrder.id ? ({ ...editingOrder, ...data } as OrderCopy) : o));
            toast({ title: "Order Updated" });
        } else {
            const newOrder: OrderCopy = {
                ...data,
                id: `order-${Date.now()}`,
                createdAt: new Date().toISOString(),
                aamCentreId: settings.aamCentreId!,
            };
            updateOrderCopies(prev => [newOrder, ...(prev || [])]);
            toast({ title: "Order Saved to Registry" });
        }
        setShowForm(false);
        setEditingOrder(null);
    };

    const handleDelete = (id: string) => {
        updateOrderCopies(prev => prev.filter(o => o.id !== id));
        toast({ title: "Entry Removed", variant: 'destructive' });
    };

    const downloadPdf = (order: OrderCopy) => {
        const doc = new jsPDF();
        addFontAndSet(doc);
        const pageWidth = doc.internal.pageSize.getWidth();
        const pageHeight = doc.internal.pageSize.getHeight();

        doc.setFontSize(20).setFont('helvetica', 'bold');
        doc.text("Order Copy Record", pageWidth / 2, 20, { align: 'center' });
        doc.setFontSize(12).setFont('helvetica', 'normal');
        doc.text(settings.aamCentreName.toUpperCase(), pageWidth / 2, 28, { align: 'center' });

        (doc as any).autoTable({
            startY: 35,
            head: [['Field', 'Details']],
            body: [
                ['Program Name', order.programName],
                ['Order Date', format(parseISO(order.date), 'PPP')],
                ['Remarks', order.remarks || 'N/A'],
                ['Total Pages', order.photos.length.toString()],
            ],
            theme: 'grid',
            headStyles: { fillColor: [30, 41, 59] }
        });

        let currentY = (doc as any).lastAutoTable.finalY + 15;

        order.photos.forEach((photo, idx) => {
            if (currentY + 100 > pageHeight) {
                doc.addPage();
                currentY = 20;
            }
            doc.setFontSize(10).text(`Page ${idx + 1}`, 15, currentY);
            try {
                doc.addImage(photo.dataUrl, 'JPEG', 15, currentY + 5, 180, 140, undefined, 'FAST');
                currentY += 155;
            } catch (e) {}
        });

        doc.save(`${order.programName.replace(/\s/g, '_')}_Order.pdf`);
        toast({ title: "PDF Export Complete" });
    };

    return (
        <div className="flex-1 space-y-6 p-4 md:p-8 pt-6 bg-slate-50/30 overflow-x-hidden max-w-full min-h-screen">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                    <Button variant="default" size="lg" className="h-12 w-12 p-0 shadow-lg" onClick={() => router.back()}>
                        <ArrowLeft className="h-6 w-6" />
                    </Button>
                    <div>
                        <h2 className="text-3xl font-black tracking-tighter uppercase text-slate-800 flex items-center gap-3">
                            <ScrollText className="text-primary h-8 w-8"/> Order Copies
                        </h2>
                        <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.3em] opacity-60">Official Directives Repository</p>
                    </div>
                </div>
                <Button onClick={() => setShowForm(true)} className="font-black uppercase tracking-widest shadow-xl shadow-primary/30 h-11 px-8 rounded-2xl">
                    <PlusCircle className="mr-2 h-4 w-4"/>ADD NEW ORDER
                </Button>
            </div>

            <Card className="border-none shadow-xl rounded-3xl overflow-hidden bg-white">
                <CardHeader className="bg-slate-800 text-white p-6">
                    <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
                        <CardTitle className="text-sm font-black uppercase tracking-widest">Order Registry Index</CardTitle>
                        <div className="relative w-full sm:w-72">
                            <Search className="absolute left-3 top-3 h-4 w-4 text-slate-500" />
                            <Input 
                                placeholder="Search by name..." 
                                className="pl-10 h-10 bg-slate-700 border-none text-white font-bold text-xs rounded-xl"
                                value={searchTerm}
                                onChange={e => setSearchTerm(e.target.value)}
                            />
                        </div>
                    </div>
                </CardHeader>
                <CardContent className="p-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {filteredOrders.length > 0 ? filteredOrders.map(order => (
                            <Card key={order.id} className="border-2 border-slate-50 hover:border-primary/20 shadow-sm hover:shadow-xl transition-all rounded-3xl overflow-hidden group">
                                <CardHeader className="p-5 pb-2">
                                    <div className="flex justify-between items-start">
                                        <div className="bg-primary/10 h-10 w-10 rounded-2xl flex items-center justify-center text-primary mb-3">
                                            <ScrollText className="h-5 w-5"/>
                                        </div>
                                        <Badge variant="outline" className="text-[8px] font-black uppercase border-slate-200">
                                            {order.photos.length} PAGES
                                        </Badge>
                                    </div>
                                    <CardTitle className="text-lg font-black uppercase tracking-tight text-slate-800 leading-none group-hover:text-primary transition-colors">
                                        {order.programName}
                                    </CardTitle>
                                    <CardDescription className="flex items-center gap-1.5 font-bold text-[10px] mt-2 uppercase tracking-widest">
                                        <Calendar className="h-3 w-3 text-primary"/> {format(parseISO(order.date), 'dd MMMM yyyy')}
                                    </CardDescription>
                                </CardHeader>
                                <CardContent className="p-5 pt-2">
                                    <p className="text-xs text-slate-500 font-medium line-clamp-2 min-h-[2.5rem]">
                                        {order.remarks || 'No additional remarks provided.'}
                                    </p>
                                    <div className="flex items-center gap-2 mt-4 pt-4 border-t border-slate-50">
                                        <Button variant="outline" size="sm" className="flex-1 font-black text-[10px] uppercase rounded-xl border-2 h-9" onClick={() => setViewingOrder(order)}>
                                            <Eye className="mr-1.5 h-3.5 w-3.5"/> OPEN COPY
                                        </Button>
                                        <DropdownMenu>
                                            <DropdownMenuTrigger asChild>
                                                <Button variant="ghost" size="icon" className="h-9 w-9 rounded-xl hover:bg-slate-100">
                                                    <MoreHorizontal className="h-4 w-4"/>
                                                </Button>
                                            </DropdownMenuTrigger>
                                            <DropdownMenuContent align="end" className="rounded-xl border-none shadow-2xl">
                                                <DropdownMenuItem onClick={() => { setEditingOrder(order); setShowForm(true); }} className="font-bold text-xs uppercase"><Edit className="mr-2 h-4 w-4 text-blue-600"/>Edit Data</DropdownMenuItem>
                                                <DropdownMenuItem onClick={() => downloadPdf(order)} className="font-bold text-xs uppercase"><Download className="mr-2 h-4 w-4 text-green-600"/>Export as PDF</DropdownMenuItem>
                                                <AlertDialog>
                                                    <AlertDialogTrigger asChild>
                                                        <div className="relative flex cursor-default select-none items-center gap-2 rounded-sm px-2 py-1.5 text-xs outline-none transition-colors focus:bg-accent focus:text-accent-foreground text-destructive font-black uppercase w-full">
                                                            <Trash2 className="mr-2 h-4 w-4"/>Delete Permanently
                                                        </div>
                                                    </AlertDialogTrigger>
                                                    <AlertDialogContent className="rounded-3xl">
                                                        <AlertDialogHeader>
                                                            <AlertDialogTitle className="font-black uppercase text-destructive tracking-tighter">Remove Order Copy?</AlertDialogTitle>
                                                            <AlertDialogDescription className="font-bold text-slate-600">This will erase the digital archive for "{order.programName}". This action is irreversible.</AlertDialogDescription>
                                                        </AlertDialogHeader>
                                                        <AlertDialogFooterComponent>
                                                            <AlertDialogCancel className="font-bold rounded-xl">Cancel</AlertDialogCancel>
                                                            <AlertDialogAction onClick={() => handleDelete(order.id)} className="bg-destructive font-black rounded-xl uppercase text-[10px]">DELETE</AlertDialogAction>
                                                        </AlertDialogFooterComponent>
                                                    </AlertDialogContent>
                                                </AlertDialog>
                                            </DropdownMenuContent>
                                        </DropdownMenu>
                                    </div>
                                </CardContent>
                            </Card>
                        )) : (
                            <div className="col-span-full py-20 flex flex-col items-center justify-center opacity-20 text-slate-400">
                                <ScrollText className="h-20 w-20 mb-4" />
                                <p className="text-xl font-black uppercase tracking-tighter">No Order Copies Logged</p>
                            </div>
                        )}
                    </div>
                </CardContent>
            </Card>

            <Dialog open={showForm} onOpenChange={(v) => { if (!v) { setShowForm(false); setEditingOrder(null); } }}>
                <DialogContent className="max-w-4xl w-[95vw] rounded-[2rem] border-none shadow-2xl overflow-hidden p-0">
                    <DialogHeader className="bg-slate-800 text-white p-8">
                        <DialogTitleModal className="text-2xl font-black uppercase tracking-tighter">{editingOrder ? 'Update Order Record' : 'New Order Commitment'}</DialogTitleModal>
                        <DialogDescription className="text-slate-400 font-bold uppercase text-[10px] tracking-widest mt-1">Official Directive Digitization Protocol</DialogDescription>
                    </DialogHeader>
                    <div className="p-8 pt-4">
                        <OrderCopyForm onSave={handleSave} onCancel={() => { setShowForm(false); setEditingOrder(null); }} orderToEdit={editingOrder} />
                    </div>
                </DialogContent>
            </Dialog>

            <Dialog open={!!viewingOrder} onOpenChange={() => setViewingOrder(null)}>
                <DialogContent className="max-w-5xl w-[95vw] h-[90vh] rounded-[2.5rem] border-none shadow-2xl overflow-hidden p-0 bg-white">
                    <DialogHeader className="bg-slate-800 text-white p-8 space-y-1">
                        <div className="flex justify-between items-start">
                            <div>
                                <DialogTitleModal className="text-3xl font-black tracking-tighter uppercase leading-none">{viewingOrder?.programName}</DialogTitleModal>
                                <p className="text-primary font-bold uppercase text-xs tracking-widest mt-2">{viewingOrder?.date ? format(parseISO(viewingOrder.date), 'dd MMMM yyyy') : ''}</p>
                            </div>
                            <Button size="icon" variant="ghost" className="text-white hover:bg-white/10 rounded-full h-10 w-10" onClick={() => setViewingOrder(null)}><X/></Button>
                        </div>
                    </DialogHeader>
                    <div className="flex-1 h-full overflow-hidden flex flex-col">
                        <ScrollArea className="flex-1 p-8">
                            <div className="space-y-8">
                                {viewingOrder?.remarks && (
                                    <div className="bg-slate-50 p-6 rounded-3xl border border-slate-100">
                                        <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Internal Remarks</h4>
                                        <p className="text-sm font-medium text-slate-700 leading-relaxed whitespace-pre-wrap">{viewingOrder.remarks}</p>
                                    </div>
                                )}
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    {viewingOrder?.photos.map((photo, i) => (
                                        <div key={photo.id} className="space-y-3">
                                            <div className="relative aspect-[3/4] w-full rounded-3xl overflow-hidden border-4 border-slate-100 shadow-xl group">
                                                <Image src={photo.dataUrl} alt={`Order page ${i+1}`} fill className="object-contain bg-white" />
                                                <div className="absolute inset-0 bg-slate-900/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2 backdrop-blur-[2px]">
                                                    <Button variant="secondary" size="sm" className="font-black text-[10px] uppercase rounded-xl" onClick={() => {
                                                        const link = document.createElement('a');
                                                        link.href = photo.dataUrl;
                                                        link.download = `Page_${i+1}_${viewingOrder.programName}.jpg`;
                                                        link.click();
                                                    }}>DOWNLOAD PAGE</Button>
                                                </div>
                                            </div>
                                            <p className="text-center text-[10px] font-black uppercase text-slate-400">COPY PAGE {i+1}</p>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </ScrollArea>
                        <div className="p-6 bg-slate-50 border-t border-slate-100 flex justify-between items-center">
                            <p className="text-[9px] font-black uppercase text-slate-400 tracking-[0.2em]">Official AAM Record Archive</p>
                            <Button onClick={() => viewingOrder && downloadPdf(viewingOrder)} className="font-black uppercase tracking-widest rounded-2xl h-11 px-8">
                                <FileDown className="mr-2 h-4 w-4"/>DOWNLOAD FULL PDF
                            </Button>
                        </div>
                    </div>
                </DialogContent>
            </Dialog>
        </div>
    );
}
