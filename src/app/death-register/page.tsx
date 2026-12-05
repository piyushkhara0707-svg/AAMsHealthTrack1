
"use client";

import React, { useState, useMemo, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ArrowLeft, PlusCircle, Trash2, Edit, Save, X, FileDown, FileText, FileSpreadsheet, Eye, Skull, Search, MapPinned, User, Calendar, ShieldCheck, ClipboardList, TrendingUp, Home } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useToast } from '@/hooks/use-toast';
import type { DeathRecord, Faliya } from '@/lib/types';
import { format, getYear, parseISO } from 'date-fns';
import { useAppContext } from '@/context/app-context';
import SetupScreen from '@/components/setup-screen';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription, DialogTitle as DialogTitleModal } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import * as XLSX from 'xlsx';
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem } from '@/components/ui/dropdown-menu';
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
import { ScrollArea } from '@/components/ui/scroll-area';
import { addFontAndSet } from '@/lib/fonts/PTSans-Regular-normal';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

const DeathRecordForm = ({ faliyas, onSave, onCancel, recordToEdit }: { faliyas: Faliya[], onSave: (data: Omit<DeathRecord, 'id'|'srNo'|'year'|'aamCentreId'|'aamCentreName'>) => void, onCancel: () => void, recordToEdit?: DeathRecord | null }) => {
    const [name, setName] = useState(recordToEdit?.name || '');
    const [age, setAge] = useState<number | string>(recordToEdit?.age || '');
    const [deathDate, setDeathDate] = useState(recordToEdit?.deathDate ? format(parseISO(recordToEdit.deathDate), 'yyyy-MM-dd') : '');
    const [deathPlace, setDeathPlace] = useState<DeathRecord['deathPlace']>(recordToEdit?.deathPlace || 'Home');
    const [faliya, setFaliya] = useState(recordToEdit?.faliya || '');
    const [remarks, setRemarks] = useState(recordToEdit?.remarks || '');
    const { toast } = useToast();

    const handleSave = () => {
        if (!name || !age || !deathDate || !faliya) {
            toast({ variant: 'destructive', title: 'Missing fields', description: 'Name, Age, Death Date, and Faliya are required.' });
            return;
        }
        onSave({ name, age: Number(age), deathDate: new Date(deathDate).toISOString(), deathPlace, faliya, remarks });
    };

    return (
        <div className="space-y-6 max-h-[80vh] overflow-y-auto p-1 pr-4 scrollbar-hide text-left">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-1.5">
                    <Label className="text-[10px] font-black uppercase text-slate-500 ml-1">Full Name of Deceased *</Label>
                    <Input value={name} onChange={e => setName(e.target.value)} className="h-11 font-black uppercase border-slate-200" placeholder="e.g., RAMESHBHAI PATEL" />
                </div>
                <div className="space-y-1.5">
                    <Label className="text-[10px] font-black uppercase text-slate-500 ml-1">Age at Death *</Label>
                    <Input type="number" value={age} onChange={e => setAge(e.target.value)} className="h-11 font-bold border-slate-200" placeholder="Years" />
                </div>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-1.5">
                    <Label className="text-[10px] font-black uppercase text-slate-500 ml-1">Date of Mortality *</Label>
                    <Input type="date" value={deathDate} onChange={e => setDeathDate(e.target.value)} className="h-11 font-bold border-slate-200" />
                </div>
                <div className="space-y-1.5">
                    <Label className="text-[10px] font-black uppercase text-slate-500 ml-1">Faliya (Area) *</Label>
                    <Select value={faliya} onValueChange={setFaliya}>
                        <SelectTrigger className="h-11 font-bold border-slate-200 shadow-sm"><SelectValue placeholder="Select Faliya" /></SelectTrigger>
                        <SelectContent className="rounded-xl">
                            {faliyas.map(f => <SelectItem key={f.id} value={f.name} className="font-bold">{f.name}</SelectItem>)}
                        </SelectContent>
                    </Select>
                </div>
            </div>

            <div className="space-y-1.5">
                <Label className="text-[10px] font-black uppercase text-slate-500 ml-1">Place of Death</Label>
                <Select value={deathPlace} onValueChange={(v: DeathRecord['deathPlace']) => setDeathPlace(v)}>
                    <SelectTrigger className="h-11 font-black border-slate-200 uppercase text-xs shadow-sm"><SelectValue /></SelectTrigger>
                    <SelectContent className="rounded-xl">
                        <SelectItem value="Home" className="font-bold">HOME (DOMICILIARY)</SelectItem>
                        <SelectItem value="Hospital" className="font-bold">HOSPITAL (INSTITUTIONAL)</SelectItem>
                        <SelectItem value="On the way" className="font-bold">TRANSIT (ON THE WAY)</SelectItem>
                    </SelectContent>
                </Select>
            </div>

            <div className="space-y-1.5">
                <Label className="text-[10px] font-black uppercase text-slate-500 ml-1">Final Remarks / Cause (Optional)</Label>
                <Textarea value={remarks} onChange={e => setRemarks(e.target.value)} placeholder="Add specific details or primary cause if known..." className="font-medium min-h-[100px] border-slate-200" />
            </div>

            <DialogFooter className="border-t pt-6 bg-slate-50 -mx-6 px-6 -mb-6 pb-6 rounded-b-3xl">
                <Button variant="ghost" onClick={onCancel} className="font-black uppercase text-xs">Discard</Button>
                <Button onClick={handleSave} className="font-black uppercase tracking-widest h-12 px-12 shadow-xl shadow-primary/30 rounded-2xl">COMMIT RECORD</Button>
            </DialogFooter>
        </div>
    );
};

export default function DeathRegisterPage() {
    const router = useRouter();
    const { toast } = useToast();
    const { settings, updateDeathRecords, isInitialSetup } = useAppContext();
    
    const [editingRecord, setEditingRecord] = useState<DeathRecord | 'new' | null>(null);
    const [viewingRecord, setViewingRecord] = useState<DeathRecord | null>(null);
    const [searchTerm, setSearchTerm] = useState('');

    const faliyas = useMemo(() => {
        return (settings.faliyas || []).sort((a,b) => a.name.localeCompare(b.name));
    }, [settings.faliyas]);

    const records = useMemo(() => settings.deathRecords || [], [settings.deathRecords]);

    const filteredRecords = useMemo(() => {
        if (!searchTerm) return records;
        const term = searchTerm.toLowerCase();
        return records.filter(r => r.name.toLowerCase().includes(term) || r.faliya.toLowerCase().includes(term));
    }, [records, searchTerm]);

    const deathRecordsByFaliya = useMemo(() => {
        const grouped: { [faliyaName: string]: DeathRecord[] } = {};
        filteredRecords.forEach(record => {
            if (!grouped[record.faliya]) grouped[record.faliya] = [];
            grouped[record.faliya].push(record);
        });
        return grouped;
    }, [filteredRecords]);

    const stats = useMemo(() => {
        const total = records.length;
        const hospital = records.filter(r => r.deathPlace === 'Hospital').length;
        const home = records.filter(r => r.deathPlace === 'Home').length;
        return { total, hospital, home };
    }, [records]);

    const reassignSrNos = (list: DeathRecord[]): DeathRecord[] => {
        const sorted = [...list].sort((a,b) => new Date(a.deathDate).getTime() - new Date(b.deathDate).getTime());
        return sorted.map((item, index) => ({ ...item, srNo: index + 1 }));
    };

    const handleSave = (data: Omit<DeathRecord, 'id' | 'srNo' | 'year' | 'aamCentreId' | 'aamCentreName'>) => {
        const year = getYear(parseISO(data.deathDate));
        
        let updatedRecords;
        if (editingRecord && typeof editingRecord === 'object') {
            updatedRecords = (settings.deathRecords || []).map(r => r.id === editingRecord.id ? { ...editingRecord, ...data, year } : r);
            toast({ title: 'Record Updated' });
        } else {
            const newRecord: Omit<DeathRecord, 'srNo'> = {
                ...data,
                id: `death-${Date.now()}`,
                year,
                aamCentreId: settings.aamCentreId!,
                aamCentreName: settings.aamCentreName!,
            };
            updatedRecords = [...(settings.deathRecords || []), newRecord as DeathRecord];
            toast({ title: 'Mortality Indexed' });
        }
        updateDeathRecords(reassignSrNos(updatedRecords));
        setEditingRecord(null);
    };

    const handleDeleteRecord = (id: string) => {
        updateDeathRecords(reassignSrNos((settings.deathRecords || []).filter(r => r.id !== id)));
        toast({ title: 'Record Purged', variant: 'destructive' });
    };

    const handleExport = (formatType: 'pdf' | 'excel', dataset: 'all' | 'faliya', faliyaName?: string) => {
        const list = dataset === 'all' ? records : (deathRecordsByFaliya[faliyaName!] || []);
        if (list.length === 0) return;

        const filename = dataset === 'all' ? 'MASTER_MORTALITY_REGISTER' : `MORTALITY_INDEX_${faliyaName?.replace(/\s/g, '_')}`;
        
        if (formatType === 'pdf') {
            const doc = new jsPDF({ orientation: 'landscape' });
            addFontAndSet(doc);
            const pageWidth = doc.internal.pageSize.getWidth();
            const pageHeight = doc.internal.pageSize.getHeight();

            doc.setDrawColor(0);
            doc.setLineWidth(0.5);
            doc.rect(5, 5, pageWidth - 10, pageHeight - 10);
            doc.setLineWidth(0.1);
            doc.rect(6, 6, pageWidth - 12, pageHeight - 12);

            doc.setFontSize(18).setFont('helvetica', 'bold');
            doc.text("MORTALITY SURVEILLANCE REGISTER", pageWidth / 2, 15, { align: 'center' });
            doc.setFontSize(10).setFont('helvetica', 'normal').setTextColor(100);
            doc.text(`${settings.aamCentreName.toUpperCase()} | PHC: ${settings.phcName} | ${dataset === 'all' ? 'FULL UNIT ARCHIVE' : `AREA: ${faliyaName?.toUpperCase()}`}`, pageWidth / 2, 22, { align: 'center' });

            (doc as any).autoTable({
                startY: 30,
                head: [['SR.', 'NAME OF DECEASED', 'AGE', 'DATE OF DEATH', 'PLACE', 'FALIYA (AREA)', 'REMARKS']],
                body: list.sort((a,b) => a.srNo - b.srNo).map(r => [r.srNo, r.name.toUpperCase(), r.age, format(parseISO(r.deathDate), 'dd-MM-yyyy'), r.deathPlace.toUpperCase(), r.faliya.toUpperCase(), r.remarks || '-']),
                theme: 'grid',
                headStyles: { fillColor: [30, 41, 59], fontSize: 9, halign: 'center' },
                styles: { fontSize: 8, font: 'helvetica', halign: 'center' },
                columnStyles: { 1: { halign: 'left', cellWidth: 50 }, 6: { halign: 'left', cellWidth: 40 } },
                margin: { left: 10, right: 10 }
            });

            const footerText = `System Generated Record | ${format(new Date(), 'PPP')}`;
            doc.setFontSize(7).setTextColor(150);
            doc.text(footerText, pageWidth - 15, pageHeight - 15, { align: 'right' });
            doc.save(`${filename}.pdf`);
        } else {
            const worksheet = XLSX.utils.json_to_sheet(list.map(r => ({
                SR: r.srNo, NAME: r.name, AGE: r.age, DATE: format(parseISO(r.deathDate), 'dd-MM-yyyy'), PLACE: r.deathPlace, FALIYA: r.faliya, REMARKS: r.remarks
            })));
            const workbook = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(workbook, worksheet, "Mortality");
            XLSX.writeFile(workbook, `${filename}.xlsx`);
        }
        toast({ title: 'Export Complete' });
    };

    if (isInitialSetup) return <SetupScreen />;

    return (
        <div className="flex-1 space-y-6 p-4 md:p-8 pt-6 bg-slate-50/30 overflow-x-hidden max-w-full min-h-screen">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-2">
                <div className="flex items-center gap-4">
                    <Button variant="default" size="lg" className="h-12 w-12 p-0 shadow-lg" onClick={() => router.back()}>
                        <ArrowLeft className="h-6 w-6" />
                    </Button>
                    <div className="flex flex-col">
                        <h2 className="text-3xl font-black tracking-tighter uppercase text-slate-800 leading-none">Mortality Register</h2>
                        <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.3em] opacity-60 mt-0.5 leading-none">Official Vital Statistics Portal</p>
                    </div>
                </div>
                <div className="flex gap-2 w-full md:w-auto">
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button variant="outline" className="h-11 font-black uppercase text-[10px] border-2 border-primary/20 text-primary hover:bg-primary/5 bg-white px-6">
                                <FileDown className="mr-2 h-4 w-4"/> EXPORT MASTER
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="rounded-xl border-none shadow-2xl">
                            <DropdownMenuItem onClick={() => handleExport('pdf', 'all')} className="font-bold text-xs uppercase tracking-tight"><FileText className="mr-2 h-4 w-4 text-primary"/>Register as PDF</DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleExport('excel', 'all')} className="font-bold text-xs uppercase tracking-tight"><FileSpreadsheet className="mr-2 h-4 w-4 text-green-600"/>Register as Excel</DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                    <Badge variant="outline" className="h-11 px-4 border-2 border-primary/20 bg-white flex items-center gap-2">
                        <ShieldCheck className="h-4 w-4 text-primary" />
                        <span className="font-black text-[10px] uppercase tracking-widest text-slate-600">Sync Active</span>
                    </Badge>
                    <Button onClick={() => setEditingRecord('new')} className="font-black uppercase tracking-widest shadow-xl shadow-primary/30 h-11 px-8 rounded-2xl">
                        <PlusCircle className="mr-2 h-4 w-4"/>COMMIT NEW RECORD
                    </Button>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <Card className="border-none shadow-xl rounded-3xl bg-slate-800 text-white overflow-hidden relative">
                    <div className="absolute top-0 right-0 p-8 opacity-10"><Skull className="h-20 w-20"/></div>
                    <CardHeader className="pb-2">
                        <p className="text-[9px] font-black uppercase tracking-widest opacity-60 leading-none text-left">Total Registry Commitment</p>
                        <CardTitle className="text-5xl font-black tracking-tighter mt-0.5 leading-none text-left">{stats.total}</CardTitle>
                    </CardHeader>
                    <CardContent className="pt-2">
                        <div className="flex gap-4">
                            <div className="flex flex-col text-left"><span className="text-[8px] font-black text-slate-400 uppercase">HOSPITAL</span><span className="text-sm font-black text-primary">{stats.hospital}</span></div>
                            <div className="w-px h-6 bg-white/10 self-center"/>
                            <div className="flex flex-col text-left"><span className="text-[8px] font-black text-slate-400 uppercase">HOME</span><span className="text-sm font-black text-slate-200">{stats.home}</span></div>
                        </div>
                    </CardContent>
                </Card>

                <Card className="md:col-span-2 border-none shadow-xl rounded-3xl bg-white flex flex-col justify-center p-6">
                    <div className="space-y-1.5 text-left">
                        <Label className="text-[10px] font-black uppercase text-slate-500 ml-1">Identifier Search</Label>
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                            <Input 
                                placeholder="Filter by Name..." 
                                className="pl-10 h-11 border-2 border-slate-100 font-bold text-xs rounded-2xl focus:border-primary transition-all shadow-inner"
                                value={searchTerm}
                                onChange={e => setSearchTerm(e.target.value)}
                            />
                        </div>
                    </div>
                </Card>
            </div>

            <Accordion type="single" collapsible className="w-full space-y-6 text-left">
                {faliyas.map(faliya => {
                    const faliyaRecords = deathRecordsByFaliya[faliya.name] || [];
                    if (searchTerm && faliyaRecords.length === 0) return null;

                    return (
                        <Card key={faliya.id} className="border-none shadow-xl rounded-[2.5rem] overflow-hidden bg-white">
                            <AccordionItem value={faliya.id} className="border-b-0">
                                <div className="flex items-center group">
                                    <AccordionTrigger className="hover:no-underline py-6 px-8 flex-1 group-data-[state=open]:bg-primary group-data-[state=open]:text-white transition-all text-left">
                                        <div className="flex items-center justify-between w-full pr-4">
                                            <div className="flex items-center gap-4">
                                                <div className="h-12 w-12 rounded-2xl bg-slate-100 text-slate-800 border-none flex items-center justify-center font-black text-lg group-data-[state=open]:bg-white/20 group-data-[state=open]:text-white transition-colors shadow-inner">
                                                    {faliya.name.charAt(0)}
                                                </div>
                                                <div className="text-left">
                                                    <h3 className="text-xl font-black uppercase tracking-tighter leading-none">{faliya.name}</h3>
                                                    <p className="text-[10px] font-bold opacity-60 uppercase tracking-widest mt-1.5 leading-none">{faliyaRecords.length} RECORDS LOGGED</p>
                                                </div>
                                            </div>
                                            <Badge variant="outline" className="font-black text-[9px] border-primary/20 bg-white/10 uppercase h-5 group-data-[state=open]:border-white/20">REGIONAL INDEX</Badge>
                                        </div>
                                    </AccordionTrigger>
                                    <div className="px-8 flex items-center gap-2" onClick={e => e.stopPropagation()}>
                                        <Button variant="ghost" size="sm" className="h-9 font-black uppercase text-[10px] opacity-40 hover:opacity-100 text-slate-500" onClick={() => handleExport('pdf', 'faliya', faliya.name)}>
                                            <FileDown className="mr-1.5 h-4 w-4"/> EXPORT PDF
                                        </Button>
                                    </div>
                                </div>
                                <AccordionContent className="p-0">
                                    <div className="overflow-x-auto scrollbar-hide border-t border-slate-100">
                                        <Table>
                                            <TableHeader className="bg-slate-50">
                                                <TableRow className="h-12">
                                                    <TableHead className="w-16 text-center font-black text-[9px] text-slate-500 uppercase border-r">SR.</TableHead>
                                                    <TableHead className="font-black text-[9px] text-slate-500 uppercase border-r min-w-[200px]">DECEASED ENTITY</TableHead>
                                                    <TableHead className="text-center font-black text-[9px] text-slate-500 uppercase border-r">AGE</TableHead>
                                                    <TableHead className="text-center font-black text-[9px] text-slate-500 uppercase border-r">DATE OF DEATH</TableHead>
                                                    <TableHead className="text-center font-black text-[9px] text-slate-500 uppercase border-r">PLACE</TableHead>
                                                    <TableHead className="text-right font-black text-[9px] text-slate-500 pr-8">MANAGE</TableHead>
                                                </TableRow>
                                            </TableHeader>
                                            <TableBody>
                                                {faliyaRecords.length > 0 ? faliyaRecords.map(record => (
                                                    <TableRow key={record.id} className="h-16 hover:bg-primary/5 transition-colors border-slate-50 group">
                                                        <TableCell className="text-center font-black text-slate-400 text-[10px] border-r">#{record.srNo}</TableCell>
                                                        <TableCell className="border-r">
                                                            <div className="flex items-center gap-3">
                                                                <div className="h-8 w-8 rounded-lg bg-slate-100 flex items-center justify-center text-slate-400 group-hover:text-primary transition-colors">
                                                                    <User className="h-4 w-4" />
                                                                </div>
                                                                <div className="flex flex-col text-left">
                                                                    <span className="font-black text-sm uppercase text-slate-800 leading-none">{record.name}</span>
                                                                    <span className="text-[8px] font-bold text-slate-400 mt-1 uppercase tracking-widest leading-none">{record.remarks || 'No remarks recorded.'}</span>
                                                                </div>
                                                            </div>
                                                        </TableCell>
                                                        <TableCell className="text-center border-r font-black text-slate-700 leading-none">{record.age}</TableCell>
                                                        <TableCell className="text-center border-r font-mono text-[10px] font-bold text-slate-500 leading-none">{format(parseISO(record.deathDate), 'dd-MM-yyyy')}</TableCell>
                                                        <TableCell className="text-center border-r">
                                                            <Badge variant="secondary" className={cn(
                                                                "font-black text-[8px] uppercase h-5 px-3 border-none",
                                                                record.deathPlace === 'Hospital' ? "bg-blue-100 text-blue-700" : "bg-orange-100 text-orange-700"
                                                            )}>
                                                                {record.deathPlace}
                                                            </Badge>
                                                        </TableCell>
                                                        <TableCell className="text-right pr-6">
                                                            <div className="flex justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                                                <Button variant="ghost" size="icon" className="h-8 w-8 text-blue-600 hover:bg-blue-50 rounded-full" onClick={() => { setEditingRecord(record); }}><Edit className="h-4 w-4"/></Button>
                                                                <AlertDialog>
                                                                    <AlertDialogTrigger asChild>
                                                                        <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:bg-destructive/10 rounded-full"><Trash2 className="h-4 w-4"/></Button>
                                                                    </AlertDialogTrigger>
                                                                    <AlertDialogContent className="rounded-3xl border-none shadow-2xl">
                                                                        <AlertDialogHeader>
                                                                            <AlertDialogTitle className="font-black uppercase text-destructive tracking-tighter text-xl">Purge Death Record?</AlertDialogTitle>
                                                                            <AlertDialogDescription className="font-bold text-slate-600 pt-2 leading-relaxed">Permanently erase record for <span className="text-slate-900 font-black">"{record.name}"</span>?</AlertDialogDescription>
                                                                        </AlertDialogHeader>
                                                                        <AlertDialogFooterComponent><AlertDialogCancel className="font-bold rounded-xl">Cancel</AlertDialogCancel><AlertDialogAction onClick={() => handleDeleteRecord(record.id)} className="bg-destructive font-black rounded-xl uppercase text-[10px]">PURGE</AlertDialogAction></AlertDialogFooterComponent>
                                                                    </AlertDialogContent>
                                                                </AlertDialog>
                                                            </div>
                                                        </TableCell>
                                                    </TableRow>
                                                )) : (
                                                    <TableRow><TableCell colSpan={6} className="text-center py-16 italic opacity-20 uppercase font-black text-xs">Registry Empty for this Region</TableCell></TableRow>
                                                )}
                                            </TableBody>
                                        </Table>
                                    </div>
                                </AccordionContent>
                            </AccordionItem>
                        </Card>
                    )
                })}
            </Accordion>

            <Dialog open={!!editingRecord} onOpenChange={(v) => { if(!v) setEditingRecord(null); }}>
                <DialogContent className="max-w-2xl rounded-[2rem] border-none shadow-2xl overflow-hidden p-0 bg-white">
                    <DialogHeader className="bg-slate-800 text-white p-8">
                        <DialogTitleModal className="text-3xl font-black uppercase tracking-tighter leading-none">{editingRecord === 'new' ? 'New Entry Commitment' : 'Update Mortality Data'}</DialogTitleModal>
                        <DialogDescription className="text-slate-400 font-bold uppercase text-[10px] tracking-widest mt-1">Official Vital Statistics Entry Terminal</DialogDescription>
                    </DialogHeader>
                    <div className="p-8">
                        <DeathRecordForm faliyas={settings.faliyas} onSave={handleSave} onCancel={() => setEditingRecord(null)} recordToEdit={typeof editingRecord === 'object' ? editingRecord : null} />
                    </div>
                </DialogContent>
            </Dialog>

            <div className="text-center py-10 opacity-20">
                <p className="text-[10px] font-black uppercase tracking-[0.5em] leading-none">AAM Vital Statistics Register Active</p>
            </div>
        </div>
    );
}
