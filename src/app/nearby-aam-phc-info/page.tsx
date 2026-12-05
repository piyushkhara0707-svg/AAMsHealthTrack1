"use client";

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ArrowLeft, PlusCircle, Trash2, Edit, Save, X, Eye, MapPin, QrCode, MoreHorizontal, FileDown, ShieldCheck, Hospital, User, Phone, Globe, ExternalLink, FileText, FileSpreadsheet, Search, BadgeCheck, Navigation, Upload, FolderOpen } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useToast } from '@/hooks/use-toast';
import { Loader } from '@/components/loader';
import type { NearbyAamCentre, Faliya } from '@/lib/types';
import { useAppContext } from '@/context/app-context';
import { Dialog, DialogContent, DialogHeader, DialogTitle as DialogTitleModal, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import Image from 'next/image';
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
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import * as XLSX from 'xlsx';
import { format, parseISO } from 'date-fns';
import { addFontAndSet } from '@/lib/fonts/PTSans-Regular-normal';
import SetupScreen from '@/components/setup-screen';
import { cn } from '@/lib/utils';

const AamCentreForm = ({ onSave, onCancel, centreToEdit }: { onSave: (data: Omit<NearbyAamCentre, 'id'>) => void; onCancel: () => void; centreToEdit?: NearbyAamCentre | null; }) => {
    const [formData, setFormData] = useState(centreToEdit || { name: '', choName: '', contactNumber: '', latitude: '', longitude: '' });
    const { toast } = useToast();

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleSave = () => {
        if (!formData.name || !formData.choName || !formData.contactNumber) {
            toast({ title: 'Error', description: 'Centre name, CHO and Contact are required.', variant: 'destructive' });
            return;
        }
        onSave(formData);
    };

    const qrCodeUrl = useMemo(() => {
        if (formData.latitude && formData.longitude) {
            return `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=https://www.google.com/maps?q=${formData.latitude},${formData.longitude}`;
        }
        return null;
    }, [formData.latitude, formData.longitude]);

    return (
        <div className="space-y-6 max-h-[75vh] overflow-y-auto p-1 pr-4 scrollbar-hide bg-white">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-1.5">
                    <Label className="text-[10px] font-black uppercase text-slate-500 ml-1 leading-none">Centre Name *</Label>
                    <Input name="name" value={formData.name} onChange={handleChange} className="h-11 font-black uppercase border-slate-200" placeholder="e.g., AAM SILI" />
                </div>
                <div className="space-y-1.5">
                    <Label className="text-[10px] font-black uppercase text-slate-500 ml-1 leading-none">CHO Name *</Label>
                    <Input name="choName" value={formData.choName} onChange={handleChange} className="h-11 font-bold border-slate-200" placeholder="Enter full name" />
                </div>
            </div>

            <div className="space-y-1.5">
                <Label className="text-[10px] font-black uppercase text-slate-500 ml-1 leading-none">Official Contact Number *</Label>
                <Input name="contactNumber" type="tel" value={formData.contactNumber} onChange={handleChange} className="h-11 font-mono font-bold border-slate-200" placeholder="10-digit number" />
            </div>

            <Separator className="bg-slate-100" />

            <div className="space-y-4 bg-slate-50 p-5 rounded-[1.25rem] border-2 border-slate-100">
                <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-primary flex items-center gap-2 leading-none">
                    <Globe className="h-3 w-3" /> Geolocation Terminal
                </h4>
                <div className="grid grid-cols-2 gap-5">
                    <div className="space-y-1.5">
                        <Label className="text-[9px] font-black uppercase text-slate-400 leading-none">Latitude</Label>
                        <Input name="latitude" value={formData.latitude} onChange={handleChange} placeholder="e.g., 20.2961" className="h-9 font-mono font-bold bg-white border-slate-200 text-xs" />
                    </div>
                    <div className="space-y-1.5">
                        <Label className="text-[9px] font-black uppercase text-slate-400 leading-none">Longitude</Label>
                        <Input name="longitude" value={formData.longitude} onChange={handleChange} placeholder="e.g., 73.0123" className="h-9 font-mono font-bold bg-white border-slate-200 text-xs" />
                    </div>
                </div>
                {qrCodeUrl && (
                    <div className="flex flex-col items-center pt-2">
                        <div className="p-2 bg-white rounded-xl shadow-md border border-slate-200">
                            <Image src={qrCodeUrl} alt="Location QR" width={100} height={100} className="rounded-lg" />
                        </div>
                        <p className="text-[8px] font-black text-slate-400 uppercase mt-2 tracking-widest text-center leading-none">Protocol v5.0 Location Identifier</p>
                    </div>
                )}
            </div>

            <DialogFooter className="border-t pt-5 bg-slate-50 -mx-6 px-6 -mb-6 pb-6 rounded-b-[2rem]">
                <Button variant="ghost" onClick={onCancel} className="font-black uppercase text-[10px]">Discard</Button>
                <Button onClick={handleSave} className="font-black uppercase tracking-widest shadow-xl shadow-primary/30 h-11 px-10 rounded-2xl">COMMIT TO REGISTRY</Button>
            </DialogFooter>
        </div>
    );
};

export default function NearbyAamPhcInfoPage() {
    const router = useRouter();
    const { toast } = useToast();
    const { settings, updateSettings, isInitialSetup } = useAppContext();
    const [allCentres, setAllCentres] = useState<NearbyAamCentre[]>(settings.nearbyAamCentres || []);
    const [editingCentre, setEditingCentre] = useState<NearbyAamCentre | 'new' | null>(null);
    const [viewingCentre, setViewingCentre] = useState<NearbyAamCentre | null>(null);
    const [searchTerm, setSearchTerm] = useState('');

    useEffect(() => {
        setAllCentres(settings.nearbyAamCentres || []);
    }, [settings.nearbyAamCentres]);

    const updateNearbyAamCentres = (centres: NearbyAamCentre[]) => {
        setAllCentres(centres);
        updateSettings({ ...settings, nearbyAamCentres: centres });
    }

    const sortedCentres = useMemo(() => {
        return [...allCentres].sort((a,b) => a.name.localeCompare(b.name));
    }, [allCentres]);

    const filteredCentres = useMemo(() => {
        if (!searchTerm) return sortedCentres;
        const term = searchTerm.toLowerCase();
        return sortedCentres.filter(c => 
            c.name.toLowerCase().includes(term) || 
            c.choName.toLowerCase().includes(term)
        );
    }, [sortedCentres, searchTerm]);

    const handleSave = (data: Omit<NearbyAamCentre, 'id'>) => {
        let updatedCentres;
        if (editingCentre && typeof editingCentre === 'object') {
            updatedCentres = (allCentres || []).map(p => p.id === editingCentre.id ? { ...editingCentre, ...data } : p);
            toast({ title: 'Record Updated' });
        } else {
            const newCentre: NearbyAamCentre = { ...data, id: `aam-${Date.now()}` };
            updatedCentres = [...(allCentres || []), newCentre];
            toast({ title: 'Centre Indexed Successfully' });
        }
        updateNearbyAamCentres(updatedCentres);
        setEditingCentre(null);
    };

    const handleDelete = (id: string) => {
        updateNearbyAamCentres((allCentres || []).filter(p => p.id !== id));
        toast({ title: 'Record Purged', variant: 'destructive' });
    };
    
    const handleExport = (formatType: 'pdf' | 'excel', singleCentre?: NearbyAamCentre) => {
        const data = singleCentre ? [singleCentre] : filteredCentres;
        if (data.length === 0) return;

        const filename = singleCentre 
            ? `CENTRE_AUDIT_${singleCentre.name.replace(/\s/g, '_')}`
            : `NEARBY_CENTRE_REGISTRY_${settings.aamCentreName.replace(/\s/g, '_')}`;

        if (formatType === 'pdf') {
            const doc = new jsPDF();
            addFontAndSet(doc);
            const pageWidth = doc.internal.pageSize.getWidth();
            const pageHeight = doc.internal.pageSize.getHeight();

            const drawFrame = () => {
                doc.setDrawColor(30, 41, 59);
                doc.setLineWidth(0.5);
                doc.rect(5, 5, pageWidth - 10, pageHeight - 10);
                doc.setLineWidth(0.1);
                doc.rect(6, 6, pageWidth - 12, pageHeight - 12);
            };

            if (singleCentre) {
                drawFrame();
                doc.setFontSize(18).setFont('helvetica', 'bold');
                doc.text("HEALTH FACILITY AUDIT RECORD", pageWidth / 2, 15, { align: 'center' });
                doc.setFontSize(10).setFont('helvetica', 'normal').setTextColor(100);
                doc.text(`Official Satellite Station Info | ${settings.aamCentreName}`, pageWidth / 2, 22, { align: 'center' });
                
                doc.setFontSize(10).setFont('helvetica', 'bold').setTextColor(100);
                doc.text("FACILITY CATEGORY: AAM CENTRE / PHC", 15, 40);
                
                doc.setFontSize(24).setFont('helvetica', 'bold').setTextColor(0);
                doc.text(singleCentre.name.toUpperCase(), 15, 50);
                
                doc.setDrawColor(200);
                doc.line(15, 55, pageWidth - 15, 55);

                (doc as any).autoTable({
                    startY: 65,
                    margin: { left: 15, right: 15 },
                    body: [
                        ['Facility Head (CHO/MO)', singleCentre.choName],
                        ['Official Contact No.', singleCentre.contactNumber],
                        ['Latitude Coordinate', singleCentre.latitude || 'N/A'],
                        ['Longitude Coordinate', singleCentre.longitude || 'N/A'],
                    ],
                    theme: 'grid',
                    styles: { font: 'helvetica', fontSize: 11, cellPadding: 4 },
                    columnStyles: { 0: { fontStyle: 'bold', cellWidth: 60, fillColor: [245, 247, 250] } }
                });

                if (singleCentre.latitude && singleCentre.longitude) {
                    const qrY = (doc as any).lastAutoTable.finalY + 15;
                    const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=https://www.google.com/maps?q=${singleCentre.latitude},${singleCentre.longitude}`;
                    doc.setFontSize(10).setTextColor(0).text("Operational Location Identification (QR):", 15, qrY);
                    doc.addImage(qrUrl, 'PNG', 15, qrY + 5, 40, 40);
                }
            } else {
                doc.setFontSize(18).setFont('helvetica', 'bold');
                doc.text("SATELLITE FACILITY MASTER REGISTRY", pageWidth / 2, 15, { align: 'center' });
                doc.setFontSize(10).setFont('helvetica', 'normal');
                doc.text(`Parent Hub: ${settings.aamCentreName} | PHC: ${settings.phcName}`, pageWidth / 2, 22, { align: 'center' });

                (doc as any).autoTable({
                    startY: 30,
                    head: [['#', 'FACILITY NAME', 'HEAD OF CENTRE', 'CONTACT NO.', 'COORDINATES']],
                    body: data.map((c, i) => [i + 1, c.name.toUpperCase(), c.choName, c.contactNumber, `${c.latitude || 'N/A'}, ${c.longitude || 'N/A'}`]),
                    theme: 'grid',
                    headStyles: { fillColor: [30, 41, 59], fontSize: 9, halign: 'center' },
                    styles: { fontSize: 8, font: 'helvetica', halign: 'center' },
                    columnStyles: { 1: { halign: 'left', cellWidth: 50 }, 2: { halign: 'left' } },
                    didDrawPage: () => drawFrame()
                });
            }

            const footerText = `System Generated Satellite Report | ${format(new Date(), 'PPP')}`;
            doc.setFontSize(7).setTextColor(150);
            doc.text(footerText, pageWidth - 15, pageHeight - 15, { align: 'right' });
            doc.save(`${filename}.pdf`);
        } else {
            const worksheet = XLSX.utils.json_to_sheet(data.map(d => ({
                NAME: d.name, CHO: d.choName, CONTACT: d.contactNumber, LAT: d.latitude, LON: d.longitude
            })));
            const workbook = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(workbook, worksheet, "Centres");
            XLSX.writeFile(workbook, `${filename}.xlsx`);
        }
        toast({ title: 'Export Complete' });
    };

    if (isInitialSetup) return <SetupScreen />;

    return (
        <div className="flex flex-col min-h-screen bg-slate-50/30 p-4 md:p-8 pt-6 w-full max-w-full overflow-x-hidden">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-2">
                <div className="flex items-center gap-4">
                    <Button variant="default" size="lg" className="h-12 w-12 p-0 shadow-lg" onClick={() => router.back()}>
                        <ArrowLeft className="h-6 w-6" />
                    </Button>
                    <div className="flex flex-col">
                        <h2 className="text-3xl font-black tracking-tighter uppercase text-slate-800 leading-none">Command Portal</h2>
                        <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.3em] opacity-60 mt-0.5 leading-none">Satellite Health Station Registry</p>
                    </div>
                </div>
                <div className="flex gap-2 w-full md:w-auto">
                    <Badge variant="outline" className="h-8 px-3 border-2 border-primary/20 bg-white flex items-center gap-2">
                        <ShieldCheck className="h-3.5 w-3.5 text-primary" />
                        <span className="font-black text-[9px] uppercase tracking-widest text-slate-600 leading-none">Protocol v5.0 Active</span>
                    </Badge>
                    <Button onClick={() => setEditingCentre('new')} className="font-black uppercase tracking-widest shadow-xl shadow-primary/30 h-11 px-8 rounded-2xl leading-none">
                        <PlusCircle className="mr-2 h-4 w-4"/>INDEX NEW STATION
                    </Button>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mt-6">
                <div className="space-y-6">
                    <Card className="border-none shadow-xl rounded-3xl bg-slate-800 text-white overflow-hidden relative">
                        <div className="absolute top-0 right-0 p-8 opacity-10"><Hospital className="h-20 w-20"/></div>
                        <CardHeader className="pb-2">
                            <p className="text-[9px] font-black uppercase tracking-widest opacity-60 leading-none">Total Registered Stations</p>
                            <CardTitle className="text-5xl font-black tracking-tighter mt-0.5 leading-none">{allCentres.length}</CardTitle>
                        </CardHeader>
                        <CardContent className="pt-2">
                            <div className="relative mt-2">
                                <Search className="absolute left-3 top-3 h-4 w-4 text-slate-500" />
                                <Input
                                    placeholder="Filter by Name/CHO..."
                                    className="pl-10 h-10 bg-slate-700/50 border-none text-white font-bold text-xs rounded-xl placeholder:text-slate-500"
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                />
                            </div>
                        </CardContent>
                        <CardFooter className="bg-slate-900/50 p-4 border-t border-white/5 flex justify-between">
                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button variant="ghost" size="sm" className="h-8 font-black uppercase text-[10px] text-slate-400 hover:text-white leading-none">
                                        <FileDown className="mr-2 h-3.5 w-3.5"/> EXPORT REGISTRY
                                    </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="start" className="rounded-xl border-none shadow-2xl">
                                    <DropdownMenuItem onClick={() => handleExport('pdf')} className="font-bold text-xs uppercase tracking-tight"><FileText className="mr-2 h-4 w-4 text-primary"/>Registry as PDF</DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => handleExport('excel')} className="font-bold text-xs uppercase tracking-tight"><FileSpreadsheet className="mr-2 h-4 w-4 text-green-600"/>Registry as Excel</DropdownMenuItem>
                                </DropdownMenuContent>
                            </DropdownMenu>
                        </CardFooter>
                    </Card>
                </div>

                <div className="md:col-span-2">
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        {filteredCentres.length > 0 ? filteredCentres.map(centre => (
                            <Card key={centre.id} className="border-none shadow-xl rounded-[2rem] overflow-hidden bg-white hover:shadow-2xl transition-all group">
                                <CardHeader className="bg-slate-50 border-b border-slate-100 p-6 flex flex-row justify-between items-start">
                                    <div className="flex items-center gap-3">
                                        <div className="h-10 w-10 rounded-2xl bg-primary/10 flex items-center justify-center text-primary group-hover:bg-primary group-hover:text-white transition-colors shadow-sm">
                                            <Hospital className="h-5 w-5" />
                                        </div>
                                        <div className="flex flex-col">
                                            <h3 className="font-black text-sm uppercase tracking-tight text-slate-800 leading-none">{centre.name}</h3>
                                            <p className="text-[9px] font-black text-primary uppercase tracking-[0.2em] mt-1.5 leading-none">SATELLITE UNIT</p>
                                        </div>
                                    </div>
                                    <div className="flex gap-1">
                                        <Button variant="ghost" size="icon" className="h-8 w-8 text-primary hover:bg-primary/10 rounded-full" onClick={() => setViewingCentre(centre)}><Eye className="h-4 w-4"/></Button>
                                        <Button variant="ghost" size="icon" className="h-8 w-8 text-blue-600 hover:bg-blue-50 rounded-full" onClick={() => setEditingCentre(centre)}><Edit className="h-4 w-4"/></Button>
                                        <AlertDialog>
                                            <AlertDialogTrigger asChild>
                                                <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:bg-destructive/10 rounded-full"><Trash2 className="h-4 w-4"/></Button>
                                            </AlertDialogTrigger>
                                            <AlertDialogContent className="rounded-3xl border-none shadow-2xl">
                                                <AlertDialogHeader>
                                                    <AlertDialogTitle className="font-black uppercase tracking-tighter text-destructive text-xl leading-none">Decommission Record?</AlertDialogTitle>
                                                    <AlertDialogDescription className="font-bold text-slate-600 pt-2 leading-relaxed">Permanently remove <span className="text-slate-900 font-black">"{centre.name}"</span> from the global registry? This action cannot be reversed.</AlertDialogDescription>
                                                </AlertDialogHeader>
                                                <AlertDialogFooter>
                                                    <AlertDialogCancel className="font-bold rounded-xl">Cancel</AlertDialogCancel>
                                                    <AlertDialogAction onClick={() => handleDelete(centre.id)} className="bg-destructive font-black rounded-xl uppercase text-[10px] tracking-widest leading-none">COMMIT PURGE</AlertDialogAction>
                                                </AlertDialogFooter>
                                            </AlertDialogContent>
                                        </AlertDialog>
                                    </div>
                                </CardHeader>
                                <CardContent className="p-6 space-y-4">
                                    <div className="grid grid-cols-2 gap-4">
                                        <div className="space-y-1">
                                            <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest leading-none">FACILITY HEAD</p>
                                            <div className="flex items-center gap-2 mt-1">
                                                <User className="h-3 w-3 text-slate-400"/>
                                                <p className="text-[11px] font-bold text-slate-700 uppercase leading-none">{centre.choName}</p>
                                            </div>
                                        </div>
                                        <div className="space-y-1">
                                            <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest leading-none">COMMS CHANNEL</p>
                                            <div className="flex items-center gap-2 mt-1">
                                                <Phone className="h-3 w-3 text-slate-400"/>
                                                <p className="text-[11px] font-mono font-bold text-slate-700 tracking-tight leading-none">{centre.contactNumber}</p>
                                            </div>
                                        </div>
                                    </div>
                                    {centre.latitude && centre.longitude && (
                                        <div className="pt-2">
                                            <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100 flex items-center justify-between">
                                                <div className="flex items-center gap-2">
                                                    <MapPin className="h-3.5 w-3.5 text-primary"/>
                                                    <span className="text-[10px] font-mono font-bold text-slate-500 leading-none">{centre.latitude}, {centre.longitude}</span>
                                                </div>
                                                <Button asChild size="sm" variant="ghost" className="h-6 px-3 text-[8px] font-black uppercase text-primary hover:bg-primary/5 leading-none">
                                                    <a href={`https://www.google.com/maps?q=${centre.latitude},${centre.longitude}`} target="_blank" rel="noopener noreferrer">OPEN MAP</a>
                                                </Button>
                                            </div>
                                        </div>
                                    )}
                                </CardContent>
                                <CardFooter className="bg-slate-50 border-t p-3 flex justify-center">
                                    <span className="text-[8px] font-black text-slate-400 uppercase tracking-[0.5em] leading-none">SYNC VERIFIED</span>
                                </CardFooter>
                            </Card>
                        )) : (
                            <div className="col-span-full py-32 opacity-20 flex flex-col items-center border-2 border-dashed border-slate-200 rounded-[3rem]">
                                <Hospital className="h-16 w-16 mb-4" />
                                <p className="font-black text-xl uppercase tracking-[0.2em] leading-none">Registry Index Empty</p>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            <Dialog open={!!editingCentre} onOpenChange={(v) => { if(!v) setEditingCentre(null); }}>
                <DialogContent className="max-w-2xl rounded-[2rem] border-none shadow-2xl overflow-hidden p-0 bg-white">
                    <DialogHeader className="bg-slate-800 text-white p-8">
                        <DialogTitleModal className="text-3xl font-black uppercase tracking-tighter leading-none">{editingCentre === 'new' ? 'Index New Station' : 'Update Satellite Data'}</DialogTitleModal>
                        <DialogDescription className="text-slate-400 font-bold uppercase text-[10px] tracking-widest mt-0.5 leading-none">Official Facility Entry Terminal</DialogDescription>
                    </DialogHeader>
                    <div className="p-8">
                        <AamCentreForm onSave={handleSave} onCancel={() => setEditingCentre(null)} centreToEdit={typeof editingCentre === 'object' ? editingCentre : null} />
                    </div>
                </DialogContent>
            </Dialog>

            <Dialog open={!!viewingCentre} onOpenChange={() => setViewingCentre(null)}>
                <DialogContent className="max-w-xl rounded-[2.5rem] border-none shadow-2xl p-0 overflow-hidden bg-white">
                    <DialogHeader className="bg-slate-800 text-white p-8 space-y-1 text-left">
                        <div className="flex justify-between items-start">
                            <div className="flex flex-col">
                                <p className="text-primary font-black uppercase text-[9px] tracking-[0.3em] leading-none">HWC SATELLITE PROFILE</p>
                                <DialogTitleModal className="text-3xl font-black uppercase tracking-tighter leading-none mt-2">{viewingCentre?.name}</DialogTitleModal>
                            </div>
                            <Badge className="bg-white/20 text-white border-none font-black text-[10px] py-1 px-3 leading-none">FACILITY AUDIT</Badge>
                        </div>
                    </DialogHeader>
                    <ScrollArea className="max-h-[60vh] overflow-y-auto scrollbar-hide">
                        {viewingCentre && (
                            <div className="p-8 space-y-8 bg-white">
                                <div className="grid grid-cols-2 gap-6">
                                    <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 shadow-inner space-y-1">
                                        <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest leading-none">OFFICIAL HEAD (CHO/MO)</p>
                                        <p className="text-sm font-black text-slate-800 uppercase leading-none mt-1.5">{viewingCentre.choName}</p>
                                    </div>
                                    <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 shadow-inner space-y-1">
                                        <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest leading-none">COMMS CHANNEL</p>
                                        <p className="text-sm font-mono font-black text-primary tracking-tighter leading-none mt-1.5">{viewingCentre.contactNumber}</p>
                                    </div>
                                </div>

                                {viewingCentre.latitude && viewingCentre.longitude && (
                                    <div className="p-6 bg-slate-900 rounded-[2rem] text-white flex flex-col items-center gap-6 shadow-2xl relative overflow-hidden">
                                        <Globe className="absolute -right-4 -bottom-4 h-24 w-24 opacity-5" />
                                        <div className="flex flex-col sm:flex-row items-center justify-center gap-8 relative z-10 w-full text-center sm:text-left">
                                            <div className="p-3 bg-white rounded-2xl shadow-inner border-2 border-slate-800">
                                                <Image src={`https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=https://www.google.com/maps?q=${viewingCentre.latitude},${viewingCentre.longitude}`} alt="GPS QR" width={120} height={120} className="rounded-lg" />
                                            </div>
                                            <div className="space-y-4 flex-1">
                                                <div className="space-y-1">
                                                    <p className="text-[8px] font-black text-slate-500 uppercase tracking-[0.2em] leading-none">GPS TERMINAL SIGNATURE</p>
                                                    <p className="text-xl font-mono font-black tracking-tighter text-primary leading-none mt-1.5">{viewingCentre.latitude}, {viewingCentre.longitude}</p>
                                                </div>
                                                <Button asChild className="w-full bg-primary hover:bg-primary/90 font-black text-[10px] uppercase h-11 rounded-xl shadow-xl shadow-primary/20 leading-none">
                                                    <a href={`https://www.google.com/maps?q=${viewingCentre.latitude},${viewingCentre.longitude}`} target="_blank" rel="noopener noreferrer">
                                                        <Navigation className="mr-2 h-4 w-4"/> INITIALIZE NAVIGATION
                                                    </a>
                                                </Button>
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}
                    </ScrollArea>
                    <DialogFooter className="p-4 bg-slate-50 border-t flex flex-row gap-2 rounded-b-[2.5rem]">
                        <Button variant="outline" onClick={() => viewingCentre && handleExport('pdf', viewingCentre)} className="flex-1 font-black text-[9px] uppercase h-11 border-2 bg-white shadow-sm leading-none"><FileDown className="mr-2 h-4 w-4 text-primary"/>EXPORT AUDIT</Button>
                        <Button className="flex-1 font-black uppercase tracking-widest h-11 text-[10px] leading-none" onClick={() => setViewingCentre(null)}>CLOSE TERMINAL</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
            <div className="text-center py-10 opacity-20">
                <p className="text-[10px] font-black uppercase tracking-[0.5em] leading-none">Health Track Pro Official Facility Intelligence Network</p>
            </div>
        </div>
    );
}
