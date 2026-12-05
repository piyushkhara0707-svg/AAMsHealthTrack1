
"use client";

import React, { useState, useEffect, useMemo, lazy, Suspense } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import type { Patient, MedicalRecord } from '@/lib/types';
import { PlusCircle, Trash2, ArrowLeft, Edit, Eye, Search, FileDown, FileText, FileSpreadsheet, X, Save, UserX, Ghost, PlaneTakeoff, Heart, Info } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { AlertDialog, AlertDialogTrigger, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogCancel, AlertDialogAction } from '@/components/ui/alert-dialog';
import { useAppContext } from '@/context/app-context';
import SetupScreen from '@/components/setup-screen';
import { Input } from '@/components/ui/input';
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem } from '@/components/ui/dropdown-menu';
import { format, parseISO, differenceInYears, getYear, isValid } from 'date-fns';
import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Label } from '@/components/ui/label';
import { Dialog, DialogHeader, DialogTitle, DialogContent, DialogFooter } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import { Loader } from '@/components/loader';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

const TBPatientForm = lazy(() => import('@/components/tb-patient-form').then(m => ({ default: m.TBPatientForm })));
const PatientDetailsDialog = lazy(() => import('@/components/patient-details-dialog').then(module => ({ default: module.PatientDetailsDialog })));

const FollowUpForm = ({ patient, onSave, onCancel }: { patient: Patient, onSave: (records: MedicalRecord[]) => void, onCancel: () => void }) => {
    const [date, setDate] = useState(format(new Date(), 'yyyy-MM-dd'));
    const [notes, setNotes] = useState('');

    const handleSave = () => {
        const newRecord: MedicalRecord = {
            id: `record-${Date.now()}`,
            date,
            notes,
        };
        const updatedRecords = [...(patient.records || []), newRecord];
        onSave(updatedRecords);
    };

    return (
        <DialogContent className="rounded-3xl border-none shadow-2xl">
            <DialogHeader className="bg-slate-800 text-white p-6 -mx-6 -mt-6 rounded-t-3xl">
                <DialogTitle>Add Follow-up for {patient.name}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-6">
                <div className="space-y-1.5">
                    <Label className="text-[10px] font-black uppercase text-slate-500">Interaction Date</Label>
                    <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="font-bold h-11" />
                </div>
                <div className="space-y-1.5">
                    <Label className="text-[10px] font-black uppercase text-slate-500">Observations / Notes</Label>
                    <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Enter any notes about the patient's current health..." rows={4} className="font-medium" />
                </div>
            </div>
            <DialogFooter className="bg-slate-50 p-4 -mx-6 -mb-6 rounded-b-3xl border-t">
                <Button variant="ghost" onClick={onCancel} className="font-bold uppercase text-xs">Cancel</Button>
                <Button onClick={handleSave} className="font-black uppercase tracking-widest shadow-xl shadow-primary/20 h-11 px-8">Save Interaction</Button>
            </DialogFooter>
        </DialogContent>
    );
};

const RecordTable = ({ data, searchTerm, setViewingPatient, setFollowingUpPatient, handleEdit, handleDelete }: { 
    data: Patient[], 
    searchTerm: string, 
    setViewingPatient: (p: Patient) => void,
    setFollowingUpPatient: (p: Patient) => void,
    handleEdit: (p: Patient) => void,
    handleDelete: (id: string) => void
}) => (
    <div className="overflow-x-auto scrollbar-hide border border-slate-100 rounded-2xl shadow-inner bg-white">
        <Table>
            <TableHeader className="bg-slate-50">
                <TableRow className="h-12 hover:bg-transparent">
                    <TableHead className="font-black text-[9px] uppercase tracking-widest text-slate-500">NIKSHAY ID</TableHead>
                    <TableHead className="font-black text-[9px] uppercase tracking-widest text-slate-500">NAME OF PATIENT</TableHead>
                    <TableHead className="text-center font-black text-[9px] uppercase tracking-widest text-slate-500">FINAL STATUS</TableHead>
                    <TableHead className="text-right font-black text-[9px] uppercase tracking-widest text-slate-500">ACTIONS</TableHead>
                </TableRow>
            </TableHeader>
            <TableBody>
                {data.filter(p => !searchTerm || p.name.toLowerCase().includes(searchTerm.toLowerCase())).map(p => (
                    <TableRow key={p.id} className="h-14 hover:bg-primary/5 transition-colors border-slate-50">
                        <TableCell className="font-mono text-[10px] font-bold text-slate-500">{p.nikshayId || 'N/A'}</TableCell>
                        <TableCell>
                            <div className="flex flex-col">
                                <span className="font-black text-xs uppercase text-slate-800 cursor-pointer hover:text-primary transition-colors" onClick={() => setViewingPatient(p)}>{p.name}</span>
                                <span className="text-[8px] font-bold text-slate-400 mt-0.5 uppercase tracking-tighter">{p.address}</span>
                            </div>
                        </TableCell>
                        <TableCell className="text-center">
                            <Badge className={cn(
                                "font-black text-[9px] uppercase border-none text-white",
                                p.finalStatus === 'Death' ? "bg-slate-900" :
                                (p.finalStatus === 'Migrate Out' ? "bg-amber-600" : 
                                (p.finalStatus === 'Married' ? "bg-pink-600" : "bg-green-600"))
                            )}>
                                {p.finalStatus || p.status}
                            </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                            <div className="flex justify-end gap-1">
                                <Button variant="outline" size="sm" className="h-8 font-black uppercase text-[10px] border-2 border-primary/20 text-primary hover:bg-primary/5" onClick={() => setFollowingUpPatient(p)}>Follow-up</Button>
                                <Button variant="ghost" size="icon" className="h-8 w-8 text-primary hover:bg-primary/10 rounded-full" onClick={() => setViewingPatient(p)}><Eye className="h-4 w-4"/></Button>
                                <Button variant="ghost" size="icon" className="h-8 w-8 text-blue-600 hover:bg-blue-50 rounded-full" onClick={() => handleEdit(p)}><Edit className="h-4 w-4"/></Button>
                                <AlertDialog>
                                    <AlertDialogTrigger asChild>
                                        <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:bg-destructive/10 rounded-full"><Trash2 className="h-4 w-4"/></Button>
                                    </AlertDialogTrigger>
                                    <AlertDialogContent className="rounded-[2rem] border-none shadow-2xl">
                                        <AlertDialogHeader>
                                            <AlertDialogTitle className="font-black uppercase text-destructive tracking-tighter text-xl">Delete Record?</AlertDialogTitle>
                                            <AlertDialogDescription className="font-bold text-slate-600 pt-2 leading-relaxed">Permanently erase archived record for <span className="text-slate-900 font-black">"{p.name}"</span>?</AlertDialogDescription>
                                        </AlertDialogHeader>
                                        <AlertDialogFooter>
                                            <AlertDialogCancel className="font-bold rounded-xl">Cancel</AlertDialogCancel>
                                            <AlertDialogAction onClick={() => handleDelete(p.id)} className="bg-destructive font-black rounded-xl uppercase text-[10px]">DELETE</AlertDialogAction>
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
);

export default function OldTBPatientsPage() {
  const { settings, isInitialSetup, updateTbPatients } = useAppContext();
  const [patients, setPatients] = useState<Patient[]>([]);
  const [isDataLoaded, setIsDataLoaded] = useState(false);
  
  const [showPatientForm, setShowPatientForm] = useState(false);
  const [editingPatient, setEditingPatient] = useState<Patient | null>(null);
  const [viewingPatient, setViewingPatient] = useState<Patient | null>(null);
  const [followingUpPatient, setFollowingUpPatient] = useState<Patient | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const { toast } = useToast();
  const router = useRouter();

  useEffect(() => {
    setPatients(settings.tbPatients || []);
    setIsDataLoaded(true);
  }, [settings.tbPatients]);

  const terminalStatuses = ['Death', 'Migrate Out', 'Married'];

  const { activeArchive, closedRecords } = useMemo(() => {
    if (!patients) return { activeArchive: [], closedRecords: [] };
    
    const oldPatients = patients.filter(p => p.patientType === 'Old');
    
    const active = oldPatients.filter(p => !terminalStatuses.includes(p.finalStatus || ''));
    const closed = oldPatients.filter(p => terminalStatuses.includes(p.finalStatus || ''));

    const groupByYear = (list: Patient[]) => {
        const grouped: { [year: number]: Patient[] } = {};
        list.forEach(p => {
            let yearValue = 0;
            if (p.treatmentEndDate && isValid(parseISO(p.treatmentEndDate))) {
                yearValue = getYear(parseISO(p.treatmentEndDate));
            } else if (p.dateOfResult && isValid(parseISO(p.dateOfResult))) {
                yearValue = getYear(parseISO(p.dateOfResult));
            } else {
                yearValue = getYear(new Date());
            }
            if (!grouped[yearValue]) grouped[yearValue] = [];
            grouped[yearValue].push(p);
        });
        return Object.entries(grouped).sort(([yearA], [yearB]) => Number(yearB) - Number(yearA));
    };

    return { 
        activeArchive: groupByYear(active), 
        closedRecords: groupByYear(closed) 
    };
  }, [patients]);
  
  const handleFormSubmit = (patientData: Omit<Patient, "id" | "records" | "createdAt" | "caseId">) => {
    const allPatients = settings.tbPatients || [];
    if (editingPatient) {
        updateTbPatients(allPatients.map(p => p.id === editingPatient.id ? { ...editingPatient, ...patientData, patientType: 'Old' } as Patient : p));
        toast({ title: "Success", description: "TB record updated." });
    } else {
        const newPatient: Patient = {
            ...patientData,
            id: `tb-old-${Date.now()}`,
            patientType: 'Old',
            createdAt: new Date().toISOString(),
            disease: 'TB',
        } as Patient;
        updateTbPatients([newPatient, ...allPatients]);
        toast({ title: "Old TB Case Added", description: `${newPatient.name} has been added to the list.` });
    }
    setShowPatientForm(false);
    setEditingPatient(null);
  };
  
  const handleEdit = (patient: Patient) => {
    setEditingPatient(patient);
    setShowPatientForm(true);
  };

  const handleDelete = (patientId: string) => {
    updateTbPatients((settings.tbPatients || []).filter(p => p.id !== patientId));
    toast({ title: "Record Deleted", description: "The patient record has been removed.", variant: "destructive" });
  };
  
  const handleSaveFollowup = (records: MedicalRecord[]) => {
    if(!followingUpPatient) return;
    updateTbPatients(prev => prev.map(p => p.id === followingUpPatient.id ? {...p, records} : p));
    setFollowingUpPatient(null);
    toast({ title: 'Interaction Recorded' });
  };

  const handleExport = (formatType: 'csv' | 'pdf', dataset: 'active' | 'closed') => {
    const listToExport = dataset === 'active' 
        ? activeArchive.flatMap(([,p]) => p) 
        : closedRecords.flatMap(([,p]) => p);

    if (listToExport.length === 0) {
      toast({ variant: "destructive", title: "No Data" });
      return;
    }

    const exportData = listToExport.map(p => ({
        'Nikshay ID': p.nikshayId || 'N/A',
        'Name': p.name,
        'Age': p.ageAtIdentification ?? (p.dateOfBirth ? differenceInYears(new Date(), new Date(p.dateOfBirth)) : 'N/A'),
        'Gender': p.gender || 'N/A',
        'Address': p.address,
        'Final Status': p.finalStatus || p.status,
    }));

    const title = `TB ${dataset === 'active' ? 'Cured' : 'Closed'} Patient List`;
    
    if (formatType === 'pdf') {
        const doc = new jsPDF({ orientation: 'landscape' });
        doc.text(title, 14, 15);
        (doc as any).autoTable({
            head: [Object.keys(exportData[0]).map(h => h.toUpperCase())],
            body: exportData.map(Object.values),
            startY: 20,
            theme: 'grid',
        });
        doc.save(`${title.replace(/\s/g, '_')}.pdf`);
    } else {
        const worksheet = XLSX.utils.json_to_sheet(exportData);
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, "Records");
        XLSX.writeFile(workbook, `${title.replace(/\s/g, '_')}.xlsx`);
    }
    toast({ title: "Export Successful" });
  };

  return (
    <div className="flex-1 space-y-6 p-4 md:p-8 pt-6 bg-slate-50/30 overflow-x-hidden max-w-full">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
            <Button variant="default" size="lg" className="h-12 w-12 p-0 shadow-lg" onClick={() => router.push('/tb-register')}>
                <ArrowLeft className="h-6 w-6" />
            </Button>
            <div>
                <h2 className="text-3xl font-black tracking-tighter uppercase text-slate-800">TB Historical Register</h2>
                <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.3em] opacity-60 mt-1 leading-none">Archive & Terminal Records Management</p>
            </div>
        </div>
      </div>

       <Card className="border-none shadow-xl rounded-3xl overflow-hidden">
        <CardHeader className="bg-slate-800 text-white">
          <div className="flex justify-between items-center">
            <div className="space-y-1">
              <CardTitle className="text-lg font-black uppercase tracking-tight">System Commit Terminal</CardTitle>
              <CardDescription className="text-slate-400 font-bold uppercase text-[9px]">Manual data insertion into historical archives</CardDescription>
            </div>
            <Button onClick={() => { setEditingPatient(null); setShowPatientForm(!showPatientForm); }} className="bg-primary hover:bg-primary/90 font-black uppercase text-xs rounded-xl h-10 px-6 shadow-lg shadow-primary/20">
              {showPatientForm ? <X className="mr-2 h-4 w-4" /> : <PlusCircle className="mr-2 h-4 w-4" />}
              {showPatientForm ? 'CANCEL' : 'ADD RECORD'}
            </Button>
          </div>
        </CardHeader>
        {showPatientForm && (
          <CardContent className="p-6">
            <Suspense fallback={<div className="p-10 flex justify-center"><Loader /></div>}>
                <TBPatientForm
                open={showPatientForm}
                onOpenChange={(isOpen) => {
                    if (!isOpen) {
                        setEditingPatient(null);
                        setShowPatientForm(false);
                    }
                }}
                onSubmit={handleFormSubmit}
                faliyas={settings.faliyas || []}
                patientToEdit={editingPatient}
                isOldPatientForm={true}
                />
            </Suspense>
          </CardContent>
        )}
      </Card>
      
      <div className="space-y-8">
        <section className="space-y-4">
            <div className="flex justify-between items-center px-4">
                <h3 className="text-xl font-black text-slate-800 uppercase tracking-tighter border-l-4 border-green-600 pl-4">Cured & Completed Archives</h3>
                <div className="flex gap-2">
                    <div className="relative w-48 md:w-64">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                        <Input placeholder="Filter records..." className="pl-9 h-9 border-none bg-white shadow-sm text-xs font-bold rounded-xl" value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />
                    </div>
                    <Button variant="outline" size="sm" className="h-9 font-black uppercase text-[10px] bg-white border-2" onClick={() => handleExport('pdf', 'active')}>EXPORT PDF</Button>
                </div>
            </div>
            <Accordion type="multiple" className="w-full space-y-4" defaultValue={activeArchive.length > 0 ? [activeArchive[0][0].toString()] : []}>
                {activeArchive.map(([year, yearPatients]) => (
                    <AccordionItem value={year.toString()} key={year} className="border-none shadow-md rounded-2xl overflow-hidden bg-white">
                        <AccordionTrigger className="text-lg font-black p-4 bg-white hover:bg-slate-50 hover:no-underline transition-colors">
                            <span className="uppercase tracking-widest text-slate-500 text-xs">Treatment Finished: {year}</span>
                        </AccordionTrigger>
                        <AccordionContent className="p-4 pt-0">
                            <RecordTable 
                                data={yearPatients} 
                                searchTerm={searchTerm}
                                setViewingPatient={setViewingPatient}
                                setFollowingUpPatient={setFollowingUpPatient}
                                handleEdit={handleEdit}
                                handleDelete={handleDelete}
                            />
                        </AccordionContent>
                    </AccordionItem>
                ))}
                {activeArchive.length === 0 && <div className="py-20 text-center opacity-20 font-black uppercase text-xs tracking-widest border-2 border-dashed rounded-[2rem]">No Cured Records</div>}
            </Accordion>
        </section>

        <Separator className="opacity-50" />

        <section className="space-y-4">
            <div className="flex justify-between items-center px-4">
                <h3 className="text-xl font-black text-slate-800 uppercase tracking-tighter border-l-4 border-slate-900 pl-4">Closed & Terminal Records</h3>
                <Button variant="outline" size="sm" className="h-9 font-black uppercase text-[10px] bg-white border-2 border-slate-900/10" onClick={() => handleExport('pdf', 'closed')}>EXPORT CLOSED</Button>
            </div>
            <Alert className="bg-slate-900 text-white border-none rounded-2xl mx-4 w-auto shadow-xl">
                <Info className="h-4 w-4 text-primary" />
                <AlertTitle className="text-[10px] font-black uppercase tracking-widest text-primary">Terminal Register Notice</AlertTitle>
                <AlertDescription className="text-[11px] font-bold opacity-70">
                    यह सेक्शन उन रिकॉर्ड्स के लिए है जो मृत्यु (Death), माइग्रेट (Migrate Out) या विवाह (Marriage) के कारण बंद कर दिए गए हैं।
                </AlertDescription>
            </Alert>
            <Accordion type="multiple" className="w-full space-y-4">
                {closedRecords.map(([year, yearPatients]) => (
                    <AccordionItem value={year.toString()} key={year} className="border-none shadow-md rounded-2xl overflow-hidden bg-slate-100">
                        <AccordionTrigger className="hover:bg-slate-200/50 hover:no-underline transition-colors p-4">
                            <span className="uppercase tracking-widest text-slate-600 text-xs font-black">Record Closed Year: {year}</span>
                        </AccordionTrigger>
                        <AccordionContent className="p-4 pt-0">
                            <RecordTable 
                                data={yearPatients} 
                                searchTerm={searchTerm}
                                setViewingPatient={setViewingPatient}
                                setFollowingUpPatient={setFollowingUpPatient}
                                handleEdit={handleEdit}
                                handleDelete={handleDelete}
                            />
                        </AccordionContent>
                    </AccordionItem>
                ))}
                {closedRecords.length === 0 && <div className="py-20 text-center opacity-20 font-black uppercase text-xs tracking-widest border-2 border-dashed rounded-[2rem] mx-4">No Closed Records</div>}
            </Accordion>
        </section>
      </div>
      
       {viewingPatient && (
            <Suspense fallback={<Loader />}>
                <PatientDetailsDialog
                patient={viewingPatient}
                open={!!viewingPatient}
                onOpenChange={(isOpen) => {
                    if(!isOpen) setViewingPatient(null);
                }}
                />
            </Suspense>
       )}
        {followingUpPatient && (
            <Dialog open={!!followingUpPatient} onOpenChange={() => setFollowingUpPatient(null)}>
                <FollowUpForm 
                    patient={followingUpPatient} 
                    onSave={handleSaveFollowup} 
                    onCancel={() => setFollowingUpPatient(null)} 
                />
            </Dialog>
        )}
    </div>
  );
}
