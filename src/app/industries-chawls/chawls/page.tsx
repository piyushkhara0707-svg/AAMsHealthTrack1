
"use client";

import React, { useState, useMemo, useEffect, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ArrowLeft, PlusCircle, Trash2, Edit, Save, X, FileDown, Eye, FileText, FileSpreadsheet, MoreHorizontal, Home, Search, BadgeCheck, MapPinned } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useToast } from '@/hooks/use-toast';
import { Separator } from '@/components/ui/separator';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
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
import type { Chawl, Faliya } from '@/lib/types';
import { useAppContext } from '@/context/app-context';
import { addFontAndSet } from '@/lib/fonts/PTSans-Regular-normal';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

const ChawlForm = ({ onSave, onCancel, chawlToEdit, faliyas }: { onSave: (data: any) => void; onCancel: () => void; chawlToEdit?: Chawl | null; faliyas: Faliya[] }) => {
    const [formData, setFormData] = useState<any>(chawlToEdit ? { ...chawlToEdit } : { name: '', address: '', area: '', totalRooms: 0, generatedAddress: '' });

    useEffect(() => {
        const faliyaName = faliyas.find(f => f.id === formData.area)?.name || '';
        const newAddress = [formData.address, faliyaName].filter(Boolean).join(', ');
        if(formData.generatedAddress !== newAddress) setFormData((prev: any) => ({...prev, generatedAddress: newAddress}));
    }, [formData.address, formData.area, faliyas]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value, type } = e.target;
        setFormData((p:any) => ({...p, [name]: type === 'number' ? Number(value) : value}));
    };

    return (
        <div className="space-y-6 max-h-[75vh] overflow-y-auto p-1 pr-4 scrollbar-hide">
             <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-1.5">
                    <Label className="text-[10px] font-black uppercase text-slate-500 ml-1">Chawl Name *</Label>
                    <Input name="name" value={formData.name} onChange={handleChange} className="h-11 font-black uppercase border-slate-200" placeholder="e.g., SAI CHAWL" />
                </div>
                <div className="space-y-1.5">
                    <Label className="text-[10px] font-black uppercase text-slate-500 ml-1">Total Rooms Count</Label>
                    <Input name="totalRooms" type="number" value={formData.totalRooms} onChange={handleChange} className="h-11 font-bold border-slate-200" />
                </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-1.5">
                    <Label className="text-[10px] font-black uppercase text-slate-500 ml-1">Base Address</Label>
                    <Input name="address" value={formData.address} onChange={handleChange} className="h-11 font-bold border-slate-200" />
                </div>
                <div className="space-y-1.5">
                    <Label className="text-[10px] font-black uppercase text-slate-500 ml-1">Regional Faliya *</Label>
                    <Select value={formData.area} onValueChange={(val) => setFormData((p:any) => ({...p, area: val}))}>
                        <SelectTrigger className="h-11 font-bold border-slate-200 shadow-sm"><SelectValue placeholder="Select Faliya" /></SelectTrigger>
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
            <DialogFooter className="bg-slate-50 p-6 -mx-6 -mb-6 border-t rounded-b-3xl">
                <Button variant="ghost" onClick={onCancel} className="font-black uppercase text-xs">Discard</Button>
                <Button onClick={() => onSave(formData)} className="font-black uppercase tracking-widest h-12 px-12 shadow-xl shadow-primary/30 h-12">COMMIT TO REGISTRY</Button>
            </DialogFooter>
        </div>
    );
};

export default function ChawlRegistryPage() {
    const router = useRouter();
    const { toast } = useToast();
    const { settings, updateChawls } = useAppContext();
    const [searchTerm, setSearchTerm] = useState('');
    const [formOpen, setFormOpen] = useState(false);
    const [editingItem, setEditingItem] = useState<Chawl | null>(null);

    const chawls = useMemo(() => {
        const list = settings.chawls || [];
        return [...list].sort((a,b) => a.name.localeCompare(b.name)).map((it, idx) => ({ ...it, srNo: idx + 1 }));
    }, [settings.chawls]);

    const filtered = useMemo(() => {
        if (!searchTerm) return chawls;
        return chawls.filter(c => c.name.toLowerCase().includes(searchTerm.toLowerCase()));
    }, [chawls, searchTerm]);

    const handleSave = (data: any) => {
        if (!settings.aamCentreId) return;
        const updatedList = editingItem 
            ? chawls.map(c => c.id === editingItem.id ? { ...editingItem, ...data } : c)
            : [...chawls, { ...data, id: `chawl-${Date.now()}` }];
        updateChawls(updatedList);
        setFormOpen(false);
        setEditingItem(null);
        toast({ title: 'Record Committed' });
    };

    const handleDelete = (id: string) => {
        updateChawls(chawls.filter(c => c.id !== id));
        toast({ title: 'Record Purged', variant: 'destructive' });
    };

    const handleExport = (formatType: 'pdf' | 'excel') => {
        if (filtered.length === 0) return;
        const filename = `CHAWL_REGISTRY_${settings.aamCentreName.replace(/\s/g, '_')}`;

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
            doc.text("CHAWL REGISTRY TERMINAL", pageWidth / 2, 15, { align: 'center' });
            doc.setFontSize(10).setFont('helvetica', 'normal');
            doc.text(`${settings.aamCentreName} | PHC: ${settings.phcName}`, pageWidth / 2, 22, { align: 'center' });

            (doc as any).autoTable({
                startY: 30,
                head: [['SR.', 'CHAWL NAME', 'LOCATION / FALIYA', 'TOTAL ROOMS', 'ADDRESS']],
                body: filtered.map(c => [
                    c.srNo, 
                    c.name.toUpperCase(), 
                    settings.faliyas.find(f=>f.id === c.area)?.name || 'N/A',
                    c.totalRooms,
                    c.generatedAddress
                ]),
                theme: 'grid',
                headStyles: { fillColor: [30, 41, 59], fontSize: 9, halign: 'center' },
                styles: { fontSize: 8, halign: 'center' },
                columnStyles: { 1: { halign: 'left' }, 4: { halign: 'left', cellWidth: 60 } },
                margin: { left: 10, right: 10 }
            });
            doc.save(`${filename}.pdf`);
        } else {
            const worksheet = XLSX.utils.json_to_sheet(filtered.map(c => ({
                SR: c.srNo, NAME: c.name, FALIYA: settings.faliyas.find(f=>f.id === c.area)?.name || 'N/A', ROOMS: c.totalRooms, ADDRESS: c.generatedAddress
            })));
            const workbook = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(workbook, worksheet, "Chawls");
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
                        <h2 className="text-3xl font-black tracking-tighter uppercase text-slate-800">Chawl Registry</h2>
                        <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.3em] opacity-60">Residential Complex Index</p>
                    </div>
                </div>
                <div className="flex gap-2 w-full md:w-auto">
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button variant="outline" className="h-11 font-black uppercase text-[10px] border-2 border-primary/20 text-primary hover:bg-primary/5 bg-white px-6">
                                <FileDown className="mr-2 h-4 w-4"/> EXPORT REGISTRY
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="rounded-xl border-none shadow-2xl">
                            <DropdownMenuItem onClick={() => handleExport('pdf')} className="font-bold text-xs uppercase tracking-tight"><FileText className="mr-2 h-4 w-4 text-primary"/>Registry as PDF</DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleExport('excel')} className="font-bold text-xs uppercase tracking-tight"><FileSpreadsheet className="mr-2 h-4 w-4 text-green-600"/>Registry as Excel</DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                    <Button onClick={() => setFormOpen(true)} className="font-black uppercase tracking-widest shadow-xl shadow-primary/30 h-11 px-8 rounded-2xl">
                        <PlusCircle className="mr-2 h-4 w-4"/>REGISTER NEW CHAWL
                    </Button>
                </div>
            </div>

            <Card className="border-none shadow-xl rounded-[2.5rem] overflow-hidden bg-white">
                <CardHeader className="bg-slate-800 text-white p-8">
                    <div className="flex flex-col sm:flex-row justify-between items-center gap-6">
                        <CardTitle className="text-sm font-black uppercase tracking-widest">Active Residential Index</CardTitle>
                        <div className="relative w-full sm:w-72">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                            <Input
                                placeholder="Filter complex name..."
                                className="pl-10 h-11 bg-slate-700/50 border-none text-white font-bold text-xs rounded-xl"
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
                                    <TableHead className="w-16 text-center font-black text-[10px] text-slate-500">#</TableHead>
                                    <TableHead className="font-black text-[10px] text-slate-500">CHAWL NAME</TableHead>
                                    <TableHead className="text-center font-black text-[10px] text-slate-500">RESIDENTIAL CAPACITY</TableHead>
                                    <TableHead className="font-black text-[10px] text-slate-500">REGIONAL FALIYA</TableHead>
                                    <TableHead className="text-right font-black text-[10px] text-slate-500 pr-8">ACTIONS</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {filtered.map(c => (
                                    <TableRow key={c.id} className="h-20 hover:bg-primary/5 transition-colors border-slate-50 group">
                                        <TableCell className="text-center font-black text-slate-400 text-[10px] border-r">{c.srNo}</TableCell>
                                        <TableCell>
                                            <p className="font-black text-sm uppercase text-slate-800 tracking-tight leading-none">{c.name}</p>
                                            <p className="text-[9px] font-bold text-slate-400 uppercase mt-1 tracking-widest">{c.generatedAddress}</p>
                                        </TableCell>
                                        <TableCell className="text-center">
                                            <div className="inline-flex flex-col items-center justify-center bg-slate-800 text-white rounded-2xl px-6 py-2 shadow-xl ring-2 ring-primary/20">
                                                <span className="text-xl font-black font-mono leading-none tracking-tighter">{c.totalRooms}</span>
                                                <span className="text-[8px] font-black uppercase tracking-[0.2em] mt-1 opacity-60">UNITS</span>
                                            </div>
                                        </TableCell>
                                        <TableCell className="font-black text-xs text-slate-600 uppercase">
                                            {settings.faliyas.find(f=>f.id === c.area)?.name || 'UNASSIGNED'}
                                        </TableCell>
                                        <TableCell className="text-right pr-6">
                                            <div className="flex justify-end gap-1">
                                                <Button variant="ghost" size="icon" className="h-9 w-9 text-blue-600 hover:bg-blue-50 rounded-full" onClick={() => { setEditingItem(c); setFormOpen(true); }}><Edit className="h-4 w-4"/></Button>
                                                <AlertDialog>
                                                    <AlertDialogTrigger asChild>
                                                        <Button variant="ghost" size="icon" className="h-9 w-9 text-destructive hover:bg-destructive/5 rounded-full"><Trash2 className="h-4 w-4"/></Button>
                                                    </AlertDialogTrigger>
                                                    <AlertDialogContent className="rounded-3xl border-none shadow-2xl">
                                                        <AlertDialogHeader>
                                                            <AlertDialogTitle className="font-black uppercase tracking-tighter text-destructive">Remove Complex Record?</AlertDialogTitle>
                                                            <AlertDialogDescription className="font-bold text-slate-600 pt-2">Permanently delete "{c.name}" from the system?</AlertDialogDescription>
                                                        </AlertDialogHeader>
                                                        <AlertDialogFooter><AlertDialogCancel className="font-bold rounded-xl">Cancel</AlertDialogCancel><AlertDialogAction onClick={() => handleDelete(c.id)} className="bg-destructive font-black rounded-xl uppercase text-[10px] tracking-widest">COMMIT DELETE</AlertDialogAction></AlertDialogFooter>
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
                    <p className="text-[10px] font-black uppercase text-slate-400 tracking-[0.5em]">AAM Residential Registry Protocol Active</p>
                </CardFooter>
            </Card>

            <Dialog open={formOpen} onOpenChange={(v) => { if(!v) { setFormOpen(false); setEditingItem(null); } }}>
                <DialogContent className="max-w-4xl rounded-[2rem] border-none shadow-2xl overflow-hidden p-0 bg-white">
                    <DialogHeader className="bg-slate-800 text-white p-8">
                        <DialogTitleModal className="text-3xl font-black uppercase tracking-tighter">{editingItem ? 'Update Complex Data' : 'Residential Entry Terminal'}</DialogTitleModal>
                        <DialogDescription className="text-slate-400 font-bold uppercase text-[10px] tracking-widest mt-1">Official Chawl Management Interface</DialogDescription>
                    </DialogHeader>
                    <div className="p-8">
                        <ChawlForm onSave={handleSave} onCancel={() => setFormOpen(false)} chawlToEdit={editingItem} faliyas={settings.faliyas} />
                    </div>
                </DialogContent>
            </Dialog>
        </div>
    );
}
