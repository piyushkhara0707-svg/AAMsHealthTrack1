
"use client";

import React, { useState, useMemo, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ArrowLeft, PlusCircle, Trash2, Edit, Save, FileDown, Eye, FileText, FileSpreadsheet, MoreHorizontal, ShieldCheck, ClipboardList, CheckCircle2, History, X, Search } from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useToast } from '@/hooks/use-toast';
import { useAppContext } from '@/context/app-context';
import type { Table7Form as Table7FormType } from '@/lib/types';
import { format, parseISO } from 'date-fns';
import { Table7Form } from '@/components/table-7-form';
import { Dialog, DialogContent, DialogHeader, DialogTitle as DialogTitleModal, DialogDescription } from '@/components/ui/dialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import * as XLSX from 'xlsx';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle as AlertDialogTitleComponent,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { generateBlankTable7Pdf } from '@/lib/blank-pdf-forms';
import { Suspense } from 'react';
import { Loader } from '@/components/loader';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { Separator } from '@/components/ui/separator';
import { Input } from '@/components/ui/input';
import { addFontAndSet } from '@/lib/fonts/PTSans-Regular-normal';
import { ScrollArea } from '@/components/ui/scroll-area';


const DoubleConfirmationDialog = ({ onConfirm, triggerText, title, description }: { onConfirm: () => void, triggerText: React.ReactNode, title: string, description: string }) => {
    const [step, setStep] = useState(1);
    const [open, setOpen] = useState(false);

    const handleAction = () => {
        if (step === 1) {
            setStep(2);
        } else {
            onConfirm();
            setOpen(false);
            setStep(1);
        }
    };
    
    const handleCancel = () => {
        setOpen(false);
        setTimeout(() => setStep(1), 150);
    }

    return (
        <AlertDialog open={open} onOpenChange={setOpen}>
            <AlertDialogTrigger asChild>
                {triggerText}
            </AlertDialogTrigger>
            <AlertDialogContent className="rounded-3xl border-none shadow-2xl">
                <AlertDialogHeader>
                    <AlertDialogTitleComponent className="font-black uppercase tracking-tighter text-destructive text-xl">{step === 1 ? title : "Final Authorization Required"}</AlertDialogTitleComponent>
                    <AlertDialogDescription className="font-bold text-slate-600 pt-2">
                        {step === 1 ? description : "This action cannot be undone. This will permanently delete the clinical record from the cloud."}
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogCancel onClick={handleCancel} className="font-bold rounded-xl">Cancel</AlertDialogCancel>
                    <AlertDialogAction onClick={handleAction} className={cn("font-black rounded-xl uppercase text-[10px]", step === 2 ? "bg-destructive hover:bg-destructive/90" : "")}>
                        {step === 1 ? 'Continue' : 'PURGE PERMANENTLY'}
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    )
}

const generateTable7PdfForDownload = (formData: Table7FormType) => {
    const doc = new jsPDF({ orientation: 'p', unit: 'mm', format: 'a4' });
    const pageWidth = doc.internal.pageSize.getWidth();
    const margin = 10;
    let y = margin;

    // Header
    doc.setFontSize(12);
    doc.setFont("helvetica", "bold");
    doc.text("National Vector Borne Disease Control Programme", pageWidth / 2, y, { align: 'center' });
    y += 6;
    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    doc.text("Elimination of Lymphatic Filariasis", pageWidth / 2, y, { align: 'center' });
    y += 5;
    doc.text("National Guidelines on Transmission Assessment Survey", pageWidth / 2, y, { align: 'center' });
    y += 5;
    doc.setLineWidth(0.5);
    doc.line(margin, y, pageWidth - margin, y);
    y += 5;

    doc.setFontSize(10);
    doc.text("Table-7", pageWidth - margin, y, { align: 'right' });
    y += 5;
    doc.setFont("helvetica", "bold");
    doc.text("PROFORMA FOR MOVEMENT HISTORY & DEC CONSUMPTION OF EACH ICT +VE CHILD", pageWidth / 2, y, { align: 'center' });
    y += 10;

    // Basic Info Table
    const basicInfo = [
        [`1. Name of the Student/Child: ${formData.studentName || ''}`],
        [`2. Name of School & Class/EA Identification: ${formData.schoolName || ''}`],
        [`3. Address of the school/ Village or Ward: ${formData.schoolAddress || ''}`],
        [`4. Father's Name (full): ${formData.fatherName || ''}`],
        [`5. Age: ${formData.age || ''}    6. Sex (M/F/TG): ${formData.sex || ''}`],
        [`7. Complete Present Address: ${formData.presentAddress || ''}`],
        [`8. Complete Permanent Address: ${formData.permanentAddress || ''}`],
        [`9. Date of ICT Performed: ${formData.ictDate ? format(parseISO(formData.ictDate), 'dd/MM/yyyy') : ''}`]
    ];
    (doc as any).autoTable({
        startY: y,
        body: basicInfo,
        theme: 'plain',
        styles: { fontSize: 9, cellPadding: 1.5, font: 'helvetica' }
    });
    y = (doc as any).lastAutoTable.finalY + 5;

    // Movement History
    doc.setFontSize(10);
    doc.setFont("helvetica", "bold");
    doc.text("10. Movement History of the Child since Birth", margin, y);
    y += 4;
    doc.setFontSize(8);
    doc.text("(Information should be collected from mother or Father or any Adult Close Relation)", margin, y);
    y += 5;

    (doc as any).autoTable({
        startY: y,
        head: [['Sr. No', 'Name of Village/ town where Resided', 'Name of District & State/UT', 'Age from (in year & months)', 'Age to (in years & Months)']],
        body: formData.movementHistory?.map((h, i) => [i + 1, h.village || '', h.districtState || '', h.ageFrom || '', h.ageTo || '']),
        theme: 'grid',
        styles: { fontSize: 8 },
        headStyles: { fontStyle: 'bold' }
    });
    y = (doc as any).lastAutoTable.finalY + 3;
    doc.text("Note: if no Movement history is found, Please indicate \" None \"", margin, y);
    y += 8;

    // DEC Consumption
    doc.setFontSize(10);
    doc.setFont("helvetica", "bold");
    doc.text("11. Dates of consumption of DEC Tablets ( 2 Tablets Daily) in The Cells Below", margin, y);
    y += 5;
    (doc as any).autoTable({
        startY: y,
        body: [
            (formData.decConsumptionDates || []).map(d => d ? format(parseISO(d), 'dd/MM/yy') : '')
        ],
        theme: 'grid',
        styles: { fontSize: 8, halign: 'center' }
    });
    y = (doc as any).lastAutoTable.finalY + 8;
    
    // Footer Note
    doc.setFontSize(10);
    doc.setFont("helvetica", "bold");
    doc.text("Brugia Malayi Rapid Test:", margin, y);
    doc.setLineWidth(0.3);
    doc.line(margin, y + 0.5, margin + 45, y + 0.5);
    y += 5;
    doc.setFontSize(9);
    doc.setFont("helvetica", "normal");
    const noteText = "All the survey steps discribed above are for the EUs Where Wuchereria Bancrofti is the causative. Agent. if in an EU, Brugia Malayi is the Causative agent, the TAS methodology will remain same. But, only a different kind of ' rapid Antibody test ' is to be performed in place ICT cards";
    const splitText = doc.splitTextToSize(noteText, pageWidth - (margin * 2));
    doc.text(splitText, margin, y);
    y += (splitText.length * 4) + 20;

    // Signatures
    doc.text("Medical Officer", margin, y);
    doc.text("CHO", pageWidth - margin, y, { align: 'right' });

    return doc;
};

function Table7Content() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const { toast } = useToast();
    const { settings, updateSettings, updateFilariaPatients } = useAppContext();
    const [showForm, setShowForm] = useState(false);
    const [editingForm, setEditingForm] = useState<Table7FormType | null>(null);
    const [viewingForm, setViewingForm] = useState<Table7FormType | null>(null);
    const [searchTerm, setSearchTerm] = useState('');
    
    const studentId = searchParams.get('studentId');
    const surveyId = searchParams.get('surveyId');
    const patientId = searchParams.get('patientId');

    const forms = useMemo(() => settings.table7Forms || [], [settings.table7Forms]);

    const filteredForms = useMemo(() => {
        if (!searchTerm) return forms;
        const term = searchTerm.toLowerCase();
        return forms.filter(f => f.studentName.toLowerCase().includes(term) || f.schoolName.toLowerCase().includes(term));
    }, [forms, searchTerm]);

    const handleSave = (data: Table7FormType) => {
        let updatedForms;
        if (editingForm) {
            updatedForms = forms.map(f => f.id === editingForm.id ? { ...editingForm, ...data } : f);
            toast({ title: 'Record Commit Updated' });
        } else {
            updatedForms = [...forms, { ...data, id: `t7-${Date.now()}` }];
            toast({ title: 'Record Commitment Successful' });
        }
        updateSettings({ ...settings, table7Forms: updatedForms });

        if (studentId && surveyId) {
             let programs = [...(settings.tasPrograms || [])];
            programs.forEach(p => p.schoolSurveys.forEach(s => {
                if (s.id === surveyId) {
                    s.students = s.students.map(st => st.id === studentId ? { ...st, table7FormFilled: true } : st);
                }
            }));
            updateSettings({...settings, tasPrograms: programs});
        } else if (patientId) {
            const updatedPatients = (settings.filariaPatients || []).map(p => p.id === patientId ? {...p, table7FormFilled: true} : p);
            updateFilariaPatients(updatedPatients);
        }

        setShowForm(false);
        setEditingForm(null);
    };

    const handleDelete = (id: string) => {
        const updatedForms = forms.filter(f => f.id !== id);
        updateSettings({ ...settings, table7Forms: updatedForms });
        toast({ title: 'Record Purged', variant: 'destructive' });
    };
    
     const handleDownload = (format: 'pdf' | 'excel', formData?: Table7FormType) => {
        if (!formData) { 
            const doc = generateBlankTable7Pdf();
            doc.save(`Blank_Table-7.pdf`);
            toast({title: 'Blank Proforma Exported'});
            return;
        }

        if (format === 'pdf') {
            const doc = generateTable7PdfForDownload(formData);
            doc.save(`Table-7_${formData.studentName.replace(/\s/g, '_')}.pdf`);
            toast({title: 'Clinical Voucher Exported'});
        } else {
            const dataToExport = {
                ...formData,
                movementHistory: JSON.stringify(formData.movementHistory),
                decConsumptionDates: JSON.stringify(formData.decConsumptionDates),
            };
            const worksheet = XLSX.utils.json_to_sheet([dataToExport]);
            const workbook = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(workbook, worksheet, "Table-7");
            XLSX.writeFile(workbook, `Table-7_${formData.studentName.replace(/\s/g, '_')}.xlsx`);
            toast({title: 'Registry Sheet Exported'});
        }
    };
    
     useEffect(() => {
        if (studentId || patientId) {
            let existingForm = forms.find(f => f.id === (studentId || patientId));

            if (existingForm) {
                setEditingForm(existingForm);
            } else {
                 let initialData: Partial<Table7FormType> = {};
                 if (studentId && surveyId) {
                     const survey = settings.tasPrograms?.flatMap(p => p.schoolSurveys).find(s => s.id === surveyId);
                     const student = survey?.students.find(s => s.id === studentId);
                     if (student) {
                         initialData = { studentName: student.name, age: String(student.age), sex: student.gender, presentAddress: student.address, schoolName: survey?.schoolName };
                     }
                 } else if (patientId) {
                     const patient = settings.filariaPatients?.find(p => p.id === patientId);
                     if(patient) {
                         initialData = { studentName: patient.name, age: String(patient.ageAtIdentification), sex: patient.gender, presentAddress: patient.address, fatherName: patient.headOfFamily };
                     }
                 }
                 setEditingForm({ id: studentId || patientId || '', ...initialData } as Table7FormType);
            }
            setShowForm(true);
        }
    }, [studentId, patientId, surveyId, forms, settings]);


    return (
        <div className="flex-1 space-y-6 p-4 md:p-8 pt-6 bg-slate-50/30 overflow-x-hidden max-w-full min-h-screen">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-2">
                <div className="flex items-center gap-4">
                    <Button variant="default" size="lg" className="h-12 w-12 p-0 shadow-lg" onClick={() => router.back()}>
                        <ArrowLeft className="h-6 w-6" />
                    </Button>
                    <div className="flex flex-col">
                        <h2 className="text-3xl font-black tracking-tighter uppercase text-slate-800 leading-none">Table No. 7</h2>
                        <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.3em] opacity-60 mt-1 leading-none">Positive Child History & DEC Registry</p>
                    </div>
                </div>
                <div className="flex gap-2 w-full md:w-auto">
                    <Badge variant="outline" className="h-11 px-4 border-2 border-primary/20 bg-white flex items-center gap-2">
                        <ShieldCheck className="h-4 w-4 text-primary" />
                        <span className="font-black text-[10px] uppercase tracking-widest text-slate-600">Protocol v5.0 Active Sync</span>
                    </Badge>
                    <Button onClick={() => { setEditingForm(null); setShowForm(true); }} className="font-black uppercase tracking-widest shadow-xl shadow-primary/30 h-11 px-8 rounded-2xl leading-none">
                        <PlusCircle className="mr-2 h-4 w-4"/>FILE NEW RECORD
                    </Button>
                </div>
            </div>
            
            <Card className="border-none shadow-xl rounded-[2.5rem] overflow-hidden bg-white">
                <CardHeader className="bg-slate-800 text-white p-8">
                    <div className="flex flex-col sm:flex-row justify-between items-center gap-6">
                        <div className="flex items-center gap-4">
                            <div className="h-14 w-14 rounded-2xl bg-primary/10 flex items-center justify-center text-primary border border-primary/20 shadow-inner">
                                <History className="h-8 w-8" />
                            </div>
                            <div>
                                <CardTitle className="text-2xl font-black uppercase tracking-tight leading-none">Master Registry Index</CardTitle>
                                <CardDescription className="text-slate-400 font-bold uppercase text-[9px] tracking-widest mt-1">Transmission Assessment Survey Compliance Log</CardDescription>
                            </div>
                        </div>
                        <div className="flex flex-wrap gap-3 w-full md:w-auto">
                            <div className="relative flex-1 md:w-72">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                                <Input
                                    placeholder="Filter by Student/School..."
                                    className="pl-10 h-11 bg-slate-700/50 border-none text-white font-bold text-xs rounded-xl focus:ring-primary/20"
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                />
                            </div>
                            <Button variant="outline" className="h-11 font-black uppercase text-[10px] border-none bg-slate-700 text-white hover:bg-slate-600 rounded-xl px-6" onClick={() => handleDownload('pdf')}>
                                <FileDown className="mr-2 h-4 w-4"/> BLANK PROFORMA
                            </Button>
                        </div>
                    </div>
                </CardHeader>
                <CardContent className="p-0">
                    <div className="overflow-x-auto scrollbar-hide">
                        <Table>
                            <TableHeader className="bg-slate-50">
                                <TableRow className="h-12 border-slate-100">
                                    <TableHead className="font-black text-[9px] uppercase border-r min-w-[200px]">SUBJECT IDENTITY</TableHead>
                                    <TableHead className="font-black text-[9px] uppercase border-r">EDUCATIONAL UNIT</TableHead>
                                    <TableHead className="text-center font-black text-[9px] uppercase border-r">ICT DATE</TableHead>
                                    <TableHead className="text-right font-black text-[9px] uppercase pr-8">MANAGE</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {filteredForms.length > 0 ? filteredForms.map(form => (
                                    <TableRow key={form.id} className="h-16 hover:bg-primary/5 transition-colors border-slate-50 group">
                                        <TableCell className="border-r">
                                            <div className="flex items-center gap-3">
                                                <div className="h-10 w-10 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-400 group-hover:text-primary transition-colors border shadow-sm">
                                                    <User className="h-5 w-5" />
                                                </div>
                                                <div className="flex flex-col">
                                                    <span className="font-black text-sm uppercase text-slate-800 leading-none">{form.studentName}</span>
                                                    <span className="text-[8px] font-bold text-slate-400 mt-1.5 uppercase tracking-tighter leading-none">{form.age} Yrs | {form.sex}</span>
                                                </div>
                                            </div>
                                        </TableCell>
                                        <TableCell className="border-r">
                                            <div className="flex flex-col">
                                                <span className="font-bold text-[11px] uppercase text-slate-600 leading-none">{form.schoolName}</span>
                                                <span className="text-[8px] font-medium text-slate-400 mt-1 leading-none truncate max-w-[200px]">{form.schoolAddress}</span>
                                            </div>
                                        </TableCell>
                                        <TableCell className="text-center border-r font-mono text-[10px] font-black text-primary leading-none">{format(parseISO(form.ictDate), 'dd-MM-yyyy')}</TableCell>
                                        <TableCell className="text-right pr-6">
                                            <div className="flex justify-end gap-1">
                                                <Button variant="ghost" size="icon" className="h-9 w-9 text-primary hover:bg-primary/10 rounded-full" onClick={() => setViewingForm(form)}><Eye className="h-4 w-4"/></Button>
                                                <Button variant="ghost" size="icon" className="h-9 w-9 text-blue-600 hover:bg-blue-50 rounded-full" onClick={() => { setEditingForm(form); setShowForm(true); }}><Edit className="h-4 w-4"/></Button>
                                                <DropdownMenu>
                                                    <DropdownMenuTrigger asChild>
                                                        <Button variant="ghost" size="icon" className="h-9 w-9 text-slate-400 hover:bg-slate-100 rounded-full"><MoreHorizontal className="h-4 w-4"/></Button>
                                                    </DropdownMenuTrigger>
                                                    <DropdownMenuContent align="end" className="rounded-xl border-none shadow-2xl">
                                                        <DropdownMenuItem onClick={() => handleDownload('pdf', form)} className="font-bold text-xs uppercase tracking-tight text-primary"><FileText className="mr-2 h-4 w-4"/>Download Voucher (PDF)</DropdownMenuItem>
                                                        <DropdownMenuItem onClick={() => handleDownload('excel', form)} className="font-bold text-xs uppercase tracking-tight text-green-600"><FileSpreadsheet className="mr-2 h-4 w-4"/>Export Data (Excel)</DropdownMenuItem>
                                                        <Separator className="my-1" />
                                                        <DropdownMenuItem onSelect={e => e.preventDefault()} asChild>
                                                            <DoubleConfirmationDialog
                                                                onConfirm={() => handleDelete(form.id)}
                                                                triggerText={<div className="relative flex w-full cursor-default select-none items-center gap-2 rounded-sm px-2 py-1.5 text-sm outline-none transition-colors focus:bg-accent focus:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50 text-destructive font-black uppercase">Purge Registry Entry</div>}
                                                                title="Purge Clinical Record?"
                                                                description={`Permanently remove movement history for "${form.studentName}" from the cloud?`}
                                                            />
                                                        </DropdownMenuItem>
                                                    </DropdownMenuContent>
                                                </DropdownMenu>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                )) : (
                                    <TableRow>
                                        <TableCell colSpan={4} className="text-center py-24 italic opacity-20 uppercase font-black tracking-[0.2em] text-xs">Registry Terminal Standby: No Records Committed</TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </div>
                </CardContent>
                <CardFooter className="bg-slate-50 border-t p-6 flex justify-center">
                    <p className="text-[10px] font-black uppercase text-slate-400 tracking-[0.5em] leading-none">AAM Filaria Registry Protocol Active</p>
                </CardFooter>
            </Card>

            <Dialog open={showForm || !!viewingForm} onOpenChange={(open) => {
                if (!open) {
                    setShowForm(false);
                    setEditingForm(null);
                    setViewingForm(null);
                    if(studentId || patientId) router.back();
                }
            }}>
                <DialogContent className="max-w-5xl rounded-[2.5rem] border-none shadow-2xl overflow-hidden p-0 bg-white">
                     <DialogHeader className="bg-slate-800 text-white p-8">
                        <div className="flex justify-between items-start">
                            <div className="flex flex-col">
                                <p className="text-primary font-black uppercase text-[9px] tracking-[0.3em] leading-none">REGISTRY AUDIT INTERFACE</p>
                                <DialogTitleModal className="text-3xl font-black uppercase tracking-tighter leading-none mt-2">
                                    {editingForm ? (editingForm.studentName ? `UPDATE: ${editingForm.studentName}` : 'New Registry Commitment') : (viewingForm ? `AUDIT: ${viewingForm.studentName}` : 'New Record Entry')}
                                </DialogTitleModal>
                            </div>
                            <Button size="icon" variant="ghost" className="text-white hover:bg-white/10 rounded-full h-10 w-10" onClick={() => { setShowForm(false); setViewingForm(null); if(studentId || patientId) router.back(); }}><X/></Button>
                        </div>
                    </DialogHeader>
                    <ScrollArea className="max-h-[75vh] overflow-y-auto">
                        <div className="p-8">
                            <Table7Form
                                initialData={editingForm || viewingForm || undefined}
                                onSave={handleSave}
                                isReadOnly={!!viewingForm && !editingForm}
                            />
                        </div>
                    </ScrollArea>
                </DialogContent>
            </Dialog>
        </div>
    );
}

export default function Table7ManagementPage() {
    return (
        <Suspense fallback={<div className="p-20 flex justify-center"><Loader /></div>}>
            <Table7Content />
        </Suspense>
    );
}
