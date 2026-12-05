
"use client";

import React, { useState, useMemo, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { ArrowLeft, QrCode, Download, Save, Trash2, Eye, Search, FileText, MapPin, Link as LinkIcon, Navigation } from 'lucide-react';
import { useRouter } from 'next/navigation';
import QRCode from 'qrcode';
import Image from 'next/image';
import { useAppContext } from '@/context/app-context';
import { useToast } from '@/hooks/use-toast';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import { addFontAndSet } from '@/lib/fonts/PTSans-Regular-normal';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { format, parseISO } from 'date-fns';
import { cn } from '@/lib/utils';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Dialog, DialogContent, DialogHeader, DialogTitle as DialogTitleModal, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

export default function QrCodeGeneratorPage() {
    const router = useRouter();
    const { settings, updateGeneratedForms } = useAppContext();
    const { toast } = useToast();
    
    const [qrName, setQrName] = useState('');
    const [text, setText] = useState('');
    const [lat, setLat] = useState('');
    const [lon, setLon] = useState('');
    const [qrCodeDataUrl, setQrCodeDataUrl] = useState('');
    const [viewingQr, setViewingQr] = useState<any | null>(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [activeTab, setActiveTab] = useState('text');

    const savedQrs = useMemo(() => {
        return (settings.generatedForms || []).filter(f => f.disease === 'QR Code');
    }, [settings.generatedForms]);

    const filteredQrs = useMemo(() => {
        if (!searchTerm) return savedQrs;
        return savedQrs.filter(q => q.name.toLowerCase().includes(searchTerm.toLowerCase()));
    }, [savedQrs, searchTerm]);

    const handleGetLocation = () => {
        if (navigator.geolocation) {
            toast({ title: "Requesting GPS...", description: "Please allow location access." });
            navigator.geolocation.getCurrentPosition(
                (position) => {
                    setLat(position.coords.latitude.toString());
                    setLon(position.coords.longitude.toString());
                    toast({ title: "Location Captured" });
                },
                (error) => {
                    toast({ variant: 'destructive', title: 'Location Error', description: 'Could not fetch current location.' });
                }
            );
        } else {
            toast({ variant: 'destructive', title: 'Not Supported', description: 'Geolocation is not supported by your browser.' });
        }
    };

    const generateQrCode = async () => {
        if (!qrName) {
            toast({ variant: 'destructive', title: 'Name Required', description: 'Please enter a label for the QR code.' });
            return;
        }

        let content = '';
        if (activeTab === 'text') {
            if (!text) {
                toast({ variant: 'destructive', title: 'Content Required', description: 'Please enter a link or text.' });
                return;
            }
            content = text;
        } else {
            if (!lat || !lon) {
                toast({ variant: 'destructive', title: 'Coordinates Required', description: 'Please enter both Latitude and Longitude.' });
                return;
            }
            content = `https://www.google.com/maps?q=${lat},${lon}`;
        }

        try {
            const url = await QRCode.toDataURL(content, {
                errorCorrectionLevel: 'H',
                type: 'image/png',
                quality: 0.98,
                margin: 1,
                width: 400,
            });
            setQrCodeDataUrl(url);
            toast({ title: "QR Code Generated" });
        } catch (err) {
            console.error(err);
            toast({ variant: 'destructive', title: 'Generation Failed' });
        }
    };
    
    const downloadAsPdf = (dataUrl: string, name: string, content: string) => {
        const doc = new jsPDF();
        addFontAndSet(doc);
        const pageWidth = doc.internal.pageSize.getWidth();
        const pageHeight = doc.internal.pageSize.getHeight();

        // Border Frame
        doc.setDrawColor(30, 41, 59);
        doc.setLineWidth(0.5);
        doc.rect(5, 5, pageWidth - 10, pageHeight - 10);
        doc.setLineWidth(0.1);
        doc.rect(6, 6, pageWidth - 12, pageHeight - 12);

        doc.setFontSize(20).setFont('helvetica', 'bold');
        doc.text("OFFICIAL QR CODE DOCUMENT", pageWidth / 2, 20, { align: 'center' });
        
        doc.setFontSize(14).setFont('helvetica', 'bold');
        doc.text(`LABEL: ${name.toUpperCase()}`, pageWidth / 2, 35, { align: 'center' });
        
        doc.setFontSize(10).setFont('helvetica', 'normal').setTextColor(100);
        const splitText = doc.splitTextToSize(`Content: ${content}`, pageWidth - 40);
        doc.text(splitText, pageWidth / 2, 42, { align: 'center' });

        const qrCodeSize = 100;
        const qrCodeX = (pageWidth - qrCodeSize) / 2;
        const qrCodeY = 55;
        
        doc.setDrawColor(200);
        doc.rect(qrCodeX - 2, qrCodeY - 2, qrCodeSize + 4, qrCodeSize + 4, 'S');
        doc.addImage(dataUrl, 'PNG', qrCodeX, qrCodeY, qrCodeSize, qrCodeSize);

        const footerText = "Generated By - AAM's Health Track Pro Application";
        doc.setFontSize(8).text(footerText, pageWidth - 15, pageHeight - 15, { align: 'right' });

        doc.save(`QR_${name.replace(/\s/g, '_')}.pdf`);
        toast({ title: "PDF Exported" });
    }

    const saveQrCode = () => {
        if (!qrCodeDataUrl || !qrName) return;

        const content = activeTab === 'text' ? text : `https://www.google.com/maps?q=${lat},${lon}`;

        const newQr = {
            id: `qr-${Date.now()}`,
            name: qrName,
            disease: 'QR Code', 
            dataUri: qrCodeDataUrl,
            address: content, 
            createdAt: new Date().toISOString(),
        };

        updateGeneratedForms(prev => [newQr, ...(prev || [])]);
        
        toast({
            title: "QR Code Saved",
            description: `"${qrName}" has been added to the registry.`
        });
        
        // Reset generator
        setQrName('');
        setText('');
        setLat('');
        setLon('');
        setQrCodeDataUrl('');
    }

    const handleDelete = (id: string) => {
        updateGeneratedForms(prev => (prev || []).filter(f => f.id !== id));
        toast({ title: "Record Deleted", variant: 'destructive' });
    }

    return (
        <div className="flex-1 space-y-6 p-4 md:p-8 pt-6 bg-slate-50/30 overflow-x-hidden max-w-full">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                    <Button variant="default" size="lg" className="h-12 w-12 p-0 shadow-lg" onClick={() => router.back()}>
                        <ArrowLeft className="h-6 w-6" />
                    </Button>
                    <div>
                        <h2 className="text-3xl font-black tracking-tighter text-slate-800 uppercase">QR Hub</h2>
                        <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground opacity-60">Identification & Location Management</p>
                    </div>
                </div>
            </div>
            
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
                {/* Generator Section */}
                <Card className="xl:col-span-5 shadow-xl rounded-3xl border-none bg-white overflow-hidden flex flex-col h-fit">
                    <CardHeader className="bg-slate-800 text-white">
                        <CardTitle className="flex items-center gap-2 font-black text-lg uppercase tracking-tight">
                            <QrCode className="text-primary h-5 w-5"/>
                            Generator Terminal
                        </CardTitle>
                        <CardDescription className="text-slate-400 text-[10px] font-bold uppercase tracking-widest">Create customized QR identifiers</CardDescription>
                    </CardHeader>
                    <CardContent className="p-6 space-y-6">
                        <div className="space-y-1.5">
                            <Label className="text-[10px] font-black uppercase text-slate-500 ml-1">1. Assign Name / Label *</Label>
                            <Input
                                value={qrName}
                                onChange={(e) => setQrName(e.target.value)}
                                placeholder="e.g., PHC Feedback Form"
                                className="h-12 font-bold text-lg border-2 border-slate-100 rounded-2xl focus:border-primary transition-all"
                            />
                        </div>

                        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                            <TabsList className="grid w-full grid-cols-2 bg-slate-100 p-1 rounded-xl h-12">
                                <TabsTrigger value="text" className="rounded-lg font-black uppercase text-[10px] data-[state=active]:bg-white data-[state=active]:shadow-sm">
                                    <LinkIcon className="mr-2 h-3.5 w-3.5"/> LINK / TEXT
                                </TabsTrigger>
                                <TabsTrigger value="location" className="rounded-lg font-black uppercase text-[10px] data-[state=active]:bg-white data-[state=active]:shadow-sm">
                                    <MapPin className="mr-2 h-3.5 w-3.5"/> LOCATION (GPS)
                                </TabsTrigger>
                            </TabsList>
                            
                            <TabsContent value="text" className="space-y-4 pt-4 animate-in fade-in duration-300">
                                <div className="space-y-1.5">
                                    <Label className="text-[10px] font-black uppercase text-slate-500 ml-1">Target Content / URL *</Label>
                                    <Textarea
                                        value={text}
                                        onChange={(e) => setText(e.target.value)}
                                        placeholder="Paste your link or text here..."
                                        className="font-bold border-2 border-slate-100 rounded-2xl min-h-[100px] resize-none"
                                    />
                                </div>
                            </TabsContent>

                            <TabsContent value="location" className="space-y-4 pt-4 animate-in fade-in duration-300">
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="space-y-1.5">
                                        <Label className="text-[10px] font-black uppercase text-slate-500 ml-1">Latitude *</Label>
                                        <Input
                                            value={lat}
                                            onChange={(e) => setLat(e.target.value)}
                                            placeholder="e.g., 20.2961"
                                            className="font-bold border-2 border-slate-100 rounded-2xl"
                                        />
                                    </div>
                                    <div className="space-y-1.5">
                                        <Label className="text-[10px] font-black uppercase text-slate-500 ml-1">Longitude *</Label>
                                        <Input
                                            value={lon}
                                            onChange={(e) => setLon(e.target.value)}
                                            placeholder="e.g., 73.0123"
                                            className="font-bold border-2 border-slate-100 rounded-2xl"
                                        />
                                    </div>
                                </div>
                                <Button 
                                    variant="outline" 
                                    className="w-full h-11 border-2 border-dashed border-primary/30 text-primary font-black uppercase text-[10px] tracking-widest hover:bg-primary/5 rounded-xl"
                                    onClick={handleGetLocation}
                                >
                                    <Navigation className="mr-2 h-4 w-4"/> GET CURRENT GPS LOCATION
                                </Button>
                            </TabsContent>
                        </Tabs>

                        <Button 
                            onClick={generateQrCode} 
                            className="w-full h-12 font-black uppercase tracking-widest shadow-lg shadow-primary/20 rounded-2xl"
                        >
                            <QrCode className="mr-2 h-5 w-5" /> GENERATE CODE
                        </Button>

                        {qrCodeDataUrl && (
                            <div className="flex flex-col items-center justify-center pt-8 border-t-2 border-dashed mt-4 animate-in zoom-in-95 duration-300">
                                <div className="p-4 bg-white rounded-3xl border-4 border-primary/10 shadow-2xl relative group">
                                    <Image src={qrCodeDataUrl} alt="Generated QR" width={200} height={200} className="rounded-xl" />
                                    <div className="absolute inset-0 bg-slate-900/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center rounded-2xl backdrop-blur-sm">
                                        <Button variant="secondary" size="sm" className="font-black text-[10px] uppercase" onClick={() => setViewingQr({ name: qrName, address: activeTab === 'text' ? text : `GPS: ${lat}, ${lon}`, dataUri: qrCodeDataUrl })}>PREVIEW LARGE</Button>
                                    </div>
                                </div>
                                <p className="text-[10px] font-black text-primary mt-4 uppercase tracking-[0.2em]">{qrName}</p>
                                <div className="grid grid-cols-2 gap-3 mt-6 w-full">
                                    <Button onClick={saveQrCode} variant="outline" className="font-black text-[10px] uppercase border-2 h-11 rounded-xl hover:bg-primary/5">
                                        <Save className="mr-2 h-4 w-4" /> SAVE TO LIST
                                    </Button>
                                    <Button onClick={() => downloadAsPdf(qrCodeDataUrl, qrName, activeTab === 'text' ? text : `GPS: ${lat}, ${lon}`)} className="font-black text-[10px] uppercase h-11 rounded-xl shadow-lg shadow-primary/20">
                                        <Download className="mr-2 h-4 w-4" /> EXPORT PDF
                                    </Button>
                                </div>
                            </div>
                        )}
                    </CardContent>
                </Card>

                {/* Saved List Section */}
                <Card className="xl:col-span-7 border-none shadow-2xl rounded-[2.5rem] overflow-hidden bg-white min-h-[600px]">
                    <CardHeader className="bg-white border-b border-slate-100 p-8">
                        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-6">
                            <div>
                                <CardTitle className="text-2xl font-black uppercase tracking-tight text-slate-800">Saved Registry</CardTitle>
                                <CardDescription className="text-xs font-bold uppercase tracking-widest text-slate-400">Manage permanent QR identifiers</CardDescription>
                            </div>
                            <div className="relative w-full sm:w-64">
                                <Search className="absolute left-3 top-3.5 h-4 w-4 text-slate-400" />
                                <Input 
                                    placeholder="Search by name..." 
                                    className="pl-10 h-11 bg-slate-50 border-none font-bold text-xs rounded-xl"
                                    value={searchTerm}
                                    onChange={e => setSearchTerm(e.target.value)}
                                />
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent className="p-0">
                        <div className="overflow-x-auto scrollbar-hide">
                            <Table>
                                <TableHeader className="bg-slate-50">
                                    <TableRow className="hover:bg-transparent">
                                        <TableHead className="font-black text-[10px] uppercase text-slate-500">IDENTIFIER NAME</TableHead>
                                        <TableHead className="font-black text-[10px] uppercase text-slate-500">CATEGORY</TableHead>
                                        <TableHead className="font-black text-[10px] uppercase text-slate-500">CONTENT / LINK</TableHead>
                                        <TableHead className="text-center font-black text-[10px] uppercase text-slate-500">DATE</TableHead>
                                        <TableHead className="text-right font-black text-[10px] uppercase text-slate-500">ACTIONS</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {filteredQrs.length > 0 ? filteredQrs.map(qr => {
                                        const isLocation = qr.address?.includes('google.com/maps');
                                        return (
                                            <TableRow key={qr.id} className="hover:bg-primary/5 transition-colors group h-14 border-slate-100">
                                                <TableCell>
                                                    <div className="flex items-center gap-3">
                                                        <div className="h-8 w-8 rounded-lg bg-slate-100 flex items-center justify-center group-hover:bg-primary/10 transition-colors">
                                                            <QrCode className="h-4 w-4 text-slate-400 group-hover:text-primary" />
                                                        </div>
                                                        <span className="font-black text-xs text-slate-800 uppercase tracking-tight">{qr.name}</span>
                                                    </div>
                                                </TableCell>
                                                <TableCell>
                                                    <Badge variant="outline" className={cn(
                                                        "text-[8px] font-black uppercase border-none",
                                                        isLocation ? "bg-amber-50 text-amber-600" : "bg-blue-50 text-blue-600"
                                                    )}>
                                                        {isLocation ? 'LOCATION' : 'LINK/TEXT'}
                                                    </Badge>
                                                </TableCell>
                                                <TableCell className="max-w-[150px]">
                                                    <p className="text-[10px] font-mono text-slate-500 truncate" title={qr.address}>{qr.address}</p>
                                                </TableCell>
                                                <TableCell className="text-center">
                                                    <Badge variant="outline" className="text-[8px] font-black uppercase border-slate-200">{format(parseISO(qr.createdAt), 'dd MMM yy')}</Badge>
                                                </TableCell>
                                                <TableCell className="text-right">
                                                    <div className="flex justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                                        <Button variant="ghost" size="icon" className="h-8 w-8 text-primary hover:bg-primary/10 rounded-full" onClick={() => setViewingQr(qr)}><Eye className="h-4 w-4"/></Button>
                                                        <Button variant="ghost" size="icon" className="h-8 w-8 text-green-600 hover:bg-green-50 rounded-full" onClick={() => downloadAsPdf(qr.dataUri, qr.name, qr.address || '')}><Download className="h-4 w-4"/></Button>
                                                        <AlertDialog>
                                                            <AlertDialogTrigger asChild>
                                                                <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:bg-destructive/10 rounded-full"><Trash2 className="h-4 w-4"/></Button>
                                                            </AlertDialogTrigger>
                                                            <AlertDialogContent className="rounded-[2rem] border-none shadow-2xl">
                                                                <AlertDialogHeader>
                                                                    <AlertDialogTitle className="font-black uppercase tracking-tighter text-destructive text-xl">Delete Identifier?</AlertDialogTitle>
                                                                    <AlertDialogDescription className="font-bold text-slate-600 pt-2">
                                                                        This will permanently remove the QR record for <span className="text-slate-900 font-black">"{qr.name}"</span>. You won't be able to recover it.
                                                                    </AlertDialogDescription>
                                                                </AlertDialogHeader>
                                                                <AlertDialogFooter>
                                                                    <AlertDialogCancel className="font-bold rounded-xl">Cancel</AlertDialogCancel>
                                                                    <AlertDialogAction onClick={() => handleDelete(qr.id)} className="bg-destructive font-black rounded-xl uppercase text-[10px] tracking-widest">CONFIRM DELETE</AlertDialogAction>
                                                                </AlertDialogFooter>
                                                            </AlertDialogContent>
                                                        </AlertDialog>
                                                    </div>
                                                </TableCell>
                                            </TableRow>
                                        );
                                    }) : (
                                        <TableRow>
                                            <TableCell colSpan={5} className="text-center py-24 opacity-20 flex flex-col items-center">
                                                <QrCode className="h-16 w-16 mb-4" />
                                                <p className="font-black uppercase tracking-widest text-xs">No records in registry</p>
                                            </TableCell>
                                        </TableRow>
                                    )}
                                </TableBody>
                            </Table>
                        </div>
                    </CardContent>
                    <CardFooter className="bg-slate-50 border-t p-6 flex justify-center">
                        <p className="text-[10px] font-black uppercase text-slate-400 tracking-[0.5em]">Official Identification Registry Protocol Active</p>
                    </CardFooter>
                </Card>
            </div>

            {/* View Modal */}
            <Dialog open={!!viewingQr} onOpenChange={() => setViewingQr(null)}>
                <DialogContent className="max-w-md w-[95vw] rounded-[2.5rem] border-none shadow-2xl p-0 overflow-hidden bg-white">
                    <DialogHeader className="bg-slate-800 text-white p-8 space-y-1 text-left">
                        <div className="flex justify-between items-start">
                            <div className="flex flex-col">
                                <p className="text-primary font-black uppercase text-[9px] tracking-[0.3em] leading-none">REGISTRY AUDIT VIEW</p>
                                <DialogTitleModal className="text-2xl font-black uppercase tracking-tighter leading-none">{viewingQr?.name}</DialogTitleModal>
                                <DialogDescription className="text-primary font-bold uppercase text-[9px] tracking-widest pt-1">Registry Audit View</DialogDescription>
                            </div>
                        </div>
                    </DialogHeader>
                    <div className="p-10 flex flex-col items-center gap-6">
                        <div className="bg-white p-6 rounded-[2rem] shadow-2xl border-4 border-slate-100 relative group">
                            {viewingQr?.dataUri && <Image src={viewingQr.dataUri} alt="QR View" width={256} height={256} className="rounded-xl" />}
                        </div>
                        <div className="w-full p-4 bg-slate-50 rounded-2xl border border-slate-100 space-y-1">
                            <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Encoded Content</p>
                            <p className="text-xs font-bold text-slate-700 break-all leading-relaxed font-mono">{viewingQr?.address}</p>
                        </div>
                    </div>
                    <DialogFooter className="bg-slate-50 p-6 border-t flex flex-row gap-2">
                        <Button variant="outline" onClick={() => viewingQr && downloadAsPdf(viewingQr.dataUri, viewingQr.name, viewingQr.address || '')} className="flex-1 font-black text-[9px] uppercase h-11 rounded-xl border-2">DOWNLOAD PDF</Button>
                        <Button onClick={() => setViewingQr(null)} className="flex-1 font-black text-[10px] uppercase h-11 rounded-xl">CLOSE</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
