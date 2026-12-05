
"use client";

import React, { useState, useMemo, useEffect, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ArrowLeft, PlusCircle, Trash2, Edit, Save, X, FileDown, Eye, FileText, FileSpreadsheet, MoreHorizontal, Search, BadgeCheck, Factory, Activity } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useToast } from '@/hooks/use-toast';
import { Separator } from '@/components/ui/separator';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Dialog, DialogContent, DialogHeader, DialogTitle as DialogTitleModal, DialogFooter, DialogDescription } from '@/components/ui/dialog';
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
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import * as XLSX from 'xlsx';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import type { Industry, Faliya } from '@/lib/types';
import { useAppContext } from '@/context/app-context';
import { addFontAndSet } from '@/lib/fonts/PTSans-Regular-normal';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { Loader } from '@/components/loader';
import Link from 'next/link';

const IndustryForm = ({ onSave, onCancel, industryToEdit, faliyas }: { onSave: (data: any) => void; onCancel: () => void; industryToEdit?: Industry | null; faliyas: Faliya[] }) => {
    const [formData, setFormData] = useState<any>(industryToEdit ? { ...industryToEdit } : {
        name: '', address: '', area: '', generatedAddress: '', contactPerson: '', contactNumber: '', contactPersonDesignation: '',
        maleWorkers: 0, femaleWorkers: 0, manufactures: '', hasColony: false,
        colonyDetails: { totalRooms: 0, supervisorName: '', supervisorContact: '' }
    });

    useEffect(() => {
        const faliyaName = faliyas.find(f => f.id === formData.area)?.name || '';
        const newAddress = [formData.address, faliyaName].filter(Boolean).join(', ');
        if(formData.generatedAddress !== newAddress) setFormData((prev: any) => ({...prev, generatedAddress: newAddress}));
    }, [formData.address, formData.area, faliyas]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value, type } = e.target;
        setFormData((prev: any) => ({ ...prev, [name]: type === 'number' ? Number(value) : value }));
    };
    
    const handleColonyChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value, type } = e.target;
        setFormData((prev: any) => ({
            ...prev,
            colonyDetails: {
                ...(prev.colonyDetails || { totalRooms: 0, supervisorName: '', supervisorContact: '' }),
                [name]: type === 'number' ? Number(value) : value
            }
        }));
    };

    const handleSelectChange = (name: string, value: string) => {
        setFormData((prev: any) => ({ ...prev, [name]: value }));
    };

    return (
        <div className="space-y-6 max-h-[75vh] overflow-y-auto p-1 pr-4 scrollbar-hide">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-1.5">
                    <Label className="text-[10px] font-black uppercase text-slate-500 ml-1">Industry Name *</Label>
                    <Input name="name" value={formData.name} onChange={handleChange} className="h-11 font-black uppercase text-sm border-slate-200" placeholder="e.g., TATA MOTORS" />
                </div>
                <div className="space-y-1.5">
                    <Label className="text-[10px] font-black uppercase text-slate-500 ml-1">Manufacturer Product *</Label>
                    <Input name="manufactures" value={formData.manufactures} onChange={handleChange} className="h-11 font-bold border-slate-200" placeholder="What do they produce?" />
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-1.5">
                    <Label className="text-[10px] font-black uppercase text-slate-500 ml-1">Base Address</Label>
                    <Input name="address" value={formData.address} onChange={handleChange} className="h-11 font-bold border-slate-200" />
                </div>
                <div className="space-y-1.5">
                    <Label className="text-[10px] font-black uppercase text-slate-500 ml-1">Regional Faliya *</Label>
                    <Select value={formData.area} onValueChange={(val) => handleSelectChange('area', val)}>
                        <SelectTrigger className="h-11 font-bold border-slate-200"><SelectValue placeholder="Select Area"/></SelectTrigger>
                        <SelectContent className="rounded-xl">
                            {faliyas.map(f => <SelectItem key={f.id} value={f.id} className="font-bold">{f.name}</SelectItem>)}
                        </SelectContent>
                    </Select>
                </div>
            </div>

            <div className="space-y-1.5">
                <Label className="text-[10px] font-black uppercase text-slate-500 ml-1">Generated Location Signature</Label>
                <Input value={formData.generatedAddress} readOnly className="bg-slate-50 font-bold border-slate-200 h-11 text-xs" />
            </div>

            <Separator />

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="space-y-1.5">
                    <Label className="text-[10px] font-black uppercase text-slate-500 ml-1">Contact Official</Label>
                    <Input name="contactPerson" value={formData.contactPerson} onChange={handleChange} className="h-11 font-bold border-slate-200" />
                </div>
                <div className="space-y-1.5">
                    <Label className="text-[10px] font-black uppercase text-slate-500 ml-1">Designation</Label>
                    <Input name="contactPersonDesignation" value={formData.contactPersonDesignation} onChange={handleChange} className="h-11 font-bold border-slate-200" />
                </div>
                <div className="space-y-1.5">
                    <Label className="text-[10px] font-black uppercase text-slate-500 ml-1">Official Mobile</Label>
                    <Input name="contactNumber" value={formData.contactNumber} onChange={handleChange} type="tel" className="h-11 font-mono font-bold border-slate-200" placeholder="10-digit number" />
                </div>
            </div>

            <div className="p-6 bg-slate-800 text-white rounded-[1.5rem] grid grid-cols-3 gap-6 shadow-inner">
                <div className="space-y-1.5">
                    <Label className="text-[9px] font-black uppercase text-slate-400">Male Workforce</Label>
                    <Input name="maleWorkers" type="number" value={formData.maleWorkers} onChange={handleChange} className="bg-slate-700 border-none text-white font-black text-xl h-12" />
                </div>
                <div className="space-y-1.5">
                    <Label className="text-[9px] font-black uppercase text-slate-400">Female Workforce</Label>
                    <Input name="femaleWorkers" type="number" value={formData.femaleWorkers} onChange={handleChange} className="bg-slate-700 border-none text-white font-black text-xl h-12" />
                </div>
                <div className="space-y-1.5">
                    <Label className="text-[9px] font-black uppercase text-primary">Total Combined</Label>
                    <div className="h-12 flex items-center px-4 bg-primary text-white rounded-xl font-black text-2xl tracking-tighter shadow-lg">
                        {(Number(formData.maleWorkers) || 0) + (Number(formData.femaleWorkers) || 0)}
                    </div>
                </div>
            </div>

            <div className="p-6 border-2 border-slate-100 rounded-[1.5rem] space-y-4">
                <div className="flex items-center justify-between">
                    <Label className="text-[10px] font-black uppercase tracking-widest text-slate-500">Staff Residential Colony?</Label>
                    <RadioGroup onValueChange={(val) => setFormData((p:any) => ({...p, hasColony: val === 'true'}))} value={String(formData.hasColony)} className="flex gap-6">
                        <div className="flex items-center space-x-2"><RadioGroupItem value="true" id="c-yes" /><Label htmlFor="c-yes" className="font-black text-[10px] cursor-pointer">YES</Label></div>
                        <div className="flex items-center space-x-2"><RadioGroupItem value="false" id="c-no" /><Label htmlFor="c-no" className="font-black text-[10px] cursor-pointer">NO</Label></div>
                    </RadioGroup>
                </div>
                {formData.hasColony && (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 animate-in fade-in slide-in-from-top-1">
                        <div className="space-y-1"><Label className="text-[9px] font-black">Room Count</Label><Input name="totalRooms" type="number" value={formData.colonyDetails?.totalRooms} onChange={handleColonyChange} className="font-bold h-9" /></div>
                        <div className="space-y-1"><Label className="text-[9px] font-black">Supervisor Name</Label><Input name="supervisorName" value={formData.colonyDetails?.supervisorName} onChange={handleColonyChange} className="font-bold h-9" /></div>
                        <div className="space-y-1"><Label className="text-[9px] font-black">Supervisor Contact</Label><Input name="supervisorContact" value={formData.colonyDetails?.supervisorContact} onChange={handleColonyChange} className="font-bold h-9" /></div>
                    </div>
                )}
            </div>

            <DialogFooter className="bg-slate-50 p-6 -mx-6 -mb-6 border-t rounded-b-3xl">
                <Button variant="ghost" onClick={onCancel} className="font-black uppercase text-xs">Discard</Button>
                <Button onClick={handleSave} className="font-black uppercase tracking-widest shadow-xl shadow-primary/30 h-12 px-12 rounded-2xl">COMMIT TO REGISTRY</Button>
            </DialogFooter>
        </div>
    );
};

export default function IndustryRegistryPage() {
    const router = useRouter();
    const { toast } = useToast();
    const { settings, updateIndustries } = useAppContext();
    const [searchTerm, setSearchTerm] = useState('');
    const [formOpen, setFormOpen] = useState(false);
    const [editingItem, setEditingItem] = useState<Industry | null>(null);
    const [viewingItem, setViewingItem] = useState<Industry | null>(null);

    const industries = useMemo(() => {
        const list = settings.industries || [];
        return [...list].sort((a,b) => a.name.localeCompare(b.name)).map((it, idx) => ({ ...it, srNo: idx + 1 }));
    }, [settings.industries]);

    const filtered = useMemo(() => {
        if (!searchTerm) return industries;
        return industries.filter(i => i.name.toLowerCase().includes(searchTerm.toLowerCase()) || i.contactPerson.toLowerCase().includes(searchTerm.toLowerCase()));
    }, [industries, searchTerm]);

    const handleSave = (data: any) => {
        if (!settings.aamCentreId) return;
        const updatedList = editingItem 
            ? industries.map(i => i.id === editingItem.id ? { ...editingItem, ...data } : i)
            : [...industries, { ...data, id: `ind-${Date.now()}` }];
        updateIndustries(updatedList);
        setFormOpen(false);
        setEditingItem(null);
        toast({ title: 'Record Committed' });
    };

    const handleDelete = (id: string) => {
        updateIndustries(industries.filter(i => i.id !== id));
        toast({ title: 'Record Purged', variant: 'destructive' });
    };

    const handleExport = (formatType: 'pdf' | 'excel') => {
        if (filtered.length === 0) return;
        const filename = `INDUSTRY_REGISTRY_${settings.aamCentreName.replace(/\s/g, '_')}`;

        if (formatType === 'pdf') {
            const doc = new jsPDF();
            addFontAndSet(doc);
            const pageWidth = doc.internal.pageSize.getWidth();
            const pageHeight = doc.internal.pageSize.getHeight();

            doc.setDrawColor(0);
            doc.setLineWidth(0.5);
            doc.rect(5, 5, pageWidth - 10, pageHeight - 10);
            doc.setLineWidth(0.1);
            doc.rect(6, 6, pageWidth - 12, pageHeight - 12);

            doc.setFontSize(18).setFont('helvetica', 'bold');
            doc.text("INDUSTRY REGISTRY TERMINAL", pageWidth / 2, 15, { align: 'center' });
            doc.setFontSize(10).setFont('helvetica', 'normal');
            doc.text(`${settings.aamCentreName} | PHC: ${settings.phcName}`, pageWidth / 2, 22, { align: 'center' });

            (doc as any).autoTable({
                startY: 30,
                head: [['SR.', 'INDUSTRY NAME', 'MANUFACTURES', 'CONTACT PERSON', 'MOBILE', 'MALE', 'FEMALE', 'TOTAL']],
                body: filtered.map(i => [
                    i.srNo, 
                    i.name.toUpperCase(), 
                    i.manufactures.toUpperCase(), 
                    i.contactPerson, 
                    i.contactNumber, 
                    i.maleWorkers, 
                    i.femaleWorkers, 
                    Number(i.maleWorkers) + Number(i.femaleWorkers)
                ]),
                theme: 'grid',
                headStyles: { fillColor: [30, 41, 59], fontSize: 8, halign: 'center' },
                styles: { fontSize: 7, halign: 'center', font: 'helvetica' },
                columnStyles: { 1: { halign: 'left', cellWidth: 40 }, 2: { halign: 'left' } },
                margin: { left: 10, right: 10 }
            });
            doc.save(`${filename}.pdf`);
        } else {
            const worksheet = XLSX.utils.json_to_sheet(filtered.map(i => ({
                SR: i.srNo, NAME: i.name, PRODUCT: i.manufactures, CONTACT: i.contactPerson, MOBILE: i.contactNumber, MALE: i.maleWorkers, FEMALE: i.femaleWorkers, TOTAL: Number(i.maleWorkers) + Number(i.femaleWorkers)
            })));
            const workbook = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(workbook, worksheet, "Industries");
            XLSX.writeFile(workbook, `${filename}.xlsx`);
        }
        toast({ title: 'Export Successful' });
    };

    return (
        <div className="flex-1 space-y-6 p-4 md:p-8 pt-6 bg-slate-50/30 overflow-x-hidden max-w-full min-h-screen">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                    <Button variant="default" size="lg" className="h-12 w-12 p-0 shadow-lg" onClick={() => router.push('/industries-chawls')}>
                        <ArrowLeft className="h-6 w-6" />
                    </Button>
                    <div>
                        <h2 className="text-3xl font-black tracking-tighter uppercase text-slate-800">Industry Registry</h2>
                        <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.3em] opacity-60">Industrial Infrastructure Index</p>
                    </div>
                </div>
                <div className="flex gap-2 w-full md:w-auto">
                    <Button asChild variant="outline" className="h-11 font-black uppercase text-[10px] border-2 border-primary/20 text-primary hover:bg-primary/5 bg-white px-6">
                        <Link href="/industry-population-summary">
                            <Activity className="mr-2 h-4 w-4"/>WORKFORCE SUMMARY
                        </Link>
                    </Button>
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button variant="outline" className="h-11 font-black uppercase text-[10px] border-2 border-slate-200 bg-white px-6">
                                <FileDown className="mr-2 h-4 w-4"/> EXPORT REGISTRY
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="rounded-xl border-none shadow-2xl">
                            <DropdownMenuItem onClick={() => handleExport('pdf')} className="font-bold text-xs uppercase tracking-tight"><FileText className="mr-2 h-4 w-4 text-primary"/>Registry as PDF</DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleExport('excel')} className="font-bold text-xs uppercase tracking-tight"><FileSpreadsheet className="mr-2 h-4 w-4 text-green-600"/>Registry as Excel</DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                    <Button onClick={() => setFormOpen(true)} className="font-black uppercase tracking-widest shadow-xl shadow-primary/30 h-11 px-8 rounded-2xl">
                        <PlusCircle className="mr-2 h-4 w-4"/>REGISTER NEW UNIT
                    </Button>
                </div>
            </div>

            <Card className="border-none shadow-2xl rounded-[2.5rem] overflow-hidden bg-white">
                <CardHeader className="bg-slate-800 text-white p-8">
                    <div className="flex flex-col sm:flex-row justify-between items-center gap-6">
                        <CardTitle className="text-sm font-black uppercase tracking-widest">Active Industrial Registry</CardTitle>
                        <div className="relative w-full sm:w-72">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                            <Input
                                placeholder="Filter units or products..."
                                className="pl-10 h-11 bg-slate-700/50 border-none text-white font-bold text-xs rounded-xl placeholder:text-slate-500 focus:ring-primary/20"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                        </div>
                    </div>
                </CardHeader>
                <CardContent className="p-0">
                    <div className="overflow-x-auto scrollbar-hide">
                        <Table>
                            <TableHeader className="bg-slate-50">
                                <TableRow>
                                    <TableHead className="w-16 text-center font-black text-[10px] text-slate-500 border-r">#</TableHead>
                                    <TableHead className="font-black text-[10px] text-slate-500 border-r min-w-[200px]">UNIT NAME</TableHead>
                                    <TableHead className="font-black text-[10px] text-slate-500 border-r">MANUFACTURING</TableHead>
                                    <TableHead className="text-center font-black text-[10px] text-slate-500 border-r min-w-[180px]">WORKFORCE SEGMENTATION</TableHead>
                                    <TableHead className="text-right font-black text-[10px] text-slate-500 pr-8">ACTIONS</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {filtered.map(ind => (
                                    <TableRow key={ind.id} className="h-20 hover:bg-primary/5 transition-colors border-slate-50 group">
                                        <TableCell className="text-center font-black text-slate-400 text-[10px] border-r">{ind.srNo}</TableCell>
                                        <TableCell className="border-r">
                                            <p className="font-black text-sm uppercase text-slate-800 tracking-tight leading-none">{ind.name}</p>
                                            <p className="text-[8px] font-bold text-slate-400 uppercase mt-1 tracking-widest">{ind.generatedAddress}</p>
                                        </TableCell>
                                        <TableCell className="border-r"><Badge variant="secondary" className="font-black text-[8px] uppercase">{ind.manufactures}</Badge></TableCell>
                                        <TableCell className="text-center border-r p-0">
                                            <div className="flex items-center justify-center gap-4 bg-slate-50/50 h-full py-2">
                                                <div className="flex flex-col items-center">
                                                    <span className="text-lg font-black text-blue-600 font-mono leading-none tracking-tighter">{ind.maleWorkers || 0}</span>
                                                    <span className="text-[7px] font-black text-slate-400 uppercase tracking-widest mt-1">MALE</span>
                                                </div>
                                                <div className="w-px h-8 bg-slate-200" />
                                                <div className="flex flex-col items-center">
                                                    <span className="text-lg font-black text-rose-600 font-mono leading-none tracking-tighter">{ind.femaleWorkers || 0}</span>
                                                    <span className="text-[7px] font-black text-slate-400 uppercase tracking-widest mt-1">FEMALE</span>
                                                </div>
                                                <div className="w-px h-8 bg-slate-200" />
                                                <div className="flex flex-col items-center bg-slate-800 px-3 py-1 rounded-xl shadow-lg ring-2 ring-primary/10">
                                                    <span className="text-sm font-black text-white font-mono leading-none">{Number(ind.maleWorkers) + Number(ind.femaleWorkers)}</span>
                                                    <span className="text-[6px] font-black text-primary uppercase tracking-widest">TOTAL</span>
                                                </div>
                                            </div>
                                        </TableCell>
                                        <TableCell className="text-right pr-6">
                                            <div className="flex justify-end gap-1">
                                                <Button variant="ghost" size="icon" className="h-9 w-9 text-primary hover:bg-primary/10 rounded-full" onClick={() => setViewingItem(ind)}><Eye className="h-4 w-4"/></Button>
                                                <Button variant="ghost" size="icon" className="h-9 w-9 text-blue-600 hover:bg-blue-50 rounded-full" onClick={() => { setEditingItem(ind); setFormOpen(true); }}><Edit className="h-4 w-4"/></Button>
                                                <AlertDialog>
                                                    <AlertDialogTrigger asChild>
                                                        <Button variant="ghost" size="icon" className="h-9 w-9 text-destructive hover:bg-destructive/10 rounded-full"><Trash2 className="h-4 w-4"/></Button>
                                                    </AlertDialogTrigger>
                                                    <AlertDialogContent className="rounded-3xl border-none shadow-2xl">
                                                        <AlertDialogHeader>
                                                            <AlertDialogTitle className="font-black uppercase tracking-tighter text-destructive text-xl">Purge Industrial Record?</AlertDialogTitle>
                                                            <AlertDialogDescription className="font-bold text-slate-600 pt-2">Permanently remove "{ind.name}" and all workforce data from registry?</AlertDialogDescription>
                                                        </AlertDialogHeader>
                                                        <AlertDialogFooter>
                                                            <AlertDialogCancel className="font-bold rounded-xl">Cancel</AlertDialogCancel>
                                                            <AlertDialogAction onClick={() => handleDelete(ind.id)} className="bg-destructive font-black rounded-xl uppercase text-[10px]">DELETE</AlertDialogAction>
                                                        </AlertDialogFooter>
                                                    </AlertDialogContent>
                                                </AlertDialog>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </div>
                </CardContent>
                <CardFooter className="bg-slate-50 border-t p-6 flex justify-center">
                    <p className="text-[10px] font-black uppercase text-slate-400 tracking-[0.5em]">AAM Industrial Hub Protocol v5.0 Active</p>
                </CardFooter>
            </Card>

            <Dialog open={formOpen} onOpenChange={(v) => { if(!v) { setFormOpen(false); setEditingItem(null); } }}>
                <DialogContent className="max-w-4xl rounded-[2rem] border-none shadow-2xl overflow-hidden p-0 bg-white">
                    <DialogHeader className="bg-slate-800 text-white p-8">
                        <DialogTitleModal className="text-3xl font-black uppercase tracking-tighter">{editingItem ? 'Update Unit Record' : 'Unit Registry Entry'}</DialogTitleModal>
                        <DialogDescription className="text-slate-400 font-bold uppercase text-[10px] tracking-widest mt-1">Official Industrial Commitment Terminal</DialogDescription>
                    </DialogHeader>
                    <div className="p-8">
                        <IndustryForm onSave={handleSave} onCancel={() => setFormOpen(false)} industryToEdit={editingItem} faliyas={settings.faliyas} />
                    </div>
                </DialogContent>
            </Dialog>

            <Dialog open={!!viewingItem} onOpenChange={() => setViewingItem(null)}>
                <DialogContent className="max-w-xl rounded-[2rem] border-none shadow-2xl p-0 overflow-hidden bg-white">
                    <DialogHeader className="bg-slate-800 text-white p-8 space-y-1">
                        <div className="flex justify-between items-start">
                            <div>
                                <DialogTitleModal className="text-3xl font-black uppercase tracking-tighter leading-none">{viewingItem?.name}</DialogTitleModal>
                                <p className="text-primary font-bold uppercase text-[10px] tracking-widest mt-2">{viewingItem?.generatedAddress}</p>
                            </div>
                            <Badge className="bg-white/20 text-white border-none font-black text-[10px] py-1 px-3">RECORD AUDIT</Badge>
                        </div>
                    </DialogHeader>
                    {viewingItem && (
                        <div className="p-8 space-y-8">
                            <div className="grid grid-cols-2 gap-6">
                                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 shadow-inner">
                                    <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">PRODUCING</p>
                                    <p className="text-sm font-black text-slate-800 uppercase">{viewingItem.manufactures}</p>
                                </div>
                                <div className="p-6 bg-slate-900 rounded-3xl shadow-2xl ring-4 ring-primary/10 flex flex-col items-center justify-center text-center">
                                    <p className="text-[10px] font-black text-primary uppercase tracking-[0.2em] mb-2">WORKFORCE COMMITMENT</p>
                                    <p className="text-5xl font-black text-white tracking-tighter leading-none">{Number(viewingItem.maleWorkers) + Number(viewingItem.femaleWorkers)}</p>
                                    <div className="flex gap-4 mt-4 pt-4 border-t border-white/5 w-full justify-center">
                                        <div className="text-[9px] font-bold text-blue-400 uppercase">{viewingItem.maleWorkers} MALE</div>
                                        <div className="w-px h-3 bg-white/10" />
                                        <div className="text-[9px] font-bold text-rose-400 uppercase">{viewingItem.femaleWorkers} FEMALE</div>
                                    </div>
                                </div>
                            </div>
                            <div className="p-4 rounded-xl border-2 border-slate-50 space-y-2">
                                <p className="text-[8px] font-black text-slate-400 uppercase">CONTACT AUTHORITY</p>
                                <p className="font-black text-slate-800 text-sm uppercase">{viewingItem.contactPerson} ({viewingItem.contactPersonDesignation})</p>
                                <p className="font-mono font-bold text-primary text-xs">{viewingItem.contactNumber}</p>
                            </div>
                        </div>
                    )}
                    <DialogFooter className="p-4 bg-slate-50 border-t"><Button className="w-full font-black uppercase h-12" onClick={() => setViewingItem(null)}>CLOSE TERMINAL</Button></DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
