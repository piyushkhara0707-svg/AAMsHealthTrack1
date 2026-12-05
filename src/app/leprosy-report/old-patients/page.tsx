
"use client";

import React, { useState, useEffect, useMemo, lazy, Suspense } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import type { Patient, MedicalRecord } from '@/lib/types';
import { PlusCircle, Trash2, ArrowLeft, Edit, Eye, Search, FileDown, FileText, FileSpreadsheet, X } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { AlertDialog, AlertDialogTrigger, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogCancel, AlertDialogAction } from '@/components/ui/alert-dialog';
import { useAppContext } from '@/context/app-context';
import SetupScreen from '@/components/setup-screen';
import { Skeleton } from '@/components/ui/skeleton';
import { Input } from '@/components/ui/input';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { format, parseISO, differenceInYears, getYear, isValid } from 'date-fns';
import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Label } from '@/components/ui/label';
import { Dialog, DialogHeader, DialogTitle, DialogContent, DialogFooter } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Loader } from '@/components/loader';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { addFontAndSet } from '@/lib/fonts/PTSans-Regular-normal';

const LeprosyPatientForm = lazy(() => import('@/components/leprosy-patient-form').then(module => ({ default: module.LeprosyPatientForm })));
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
            <DialogHeader className="bg-slate-800 text-white p-6 -mx-6 -mt-6 rounded-t-3xl text-left">
                <DialogTitle>Add Follow-up for {patient.name}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-6">
                <div className="space-y-1.5 text-left">
                    <Label className="text-[10px] font-black uppercase text-slate-500 ml-1">Interaction Date</Label>
                    <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="font-bold h-11" />
                </div>
                <div className="space-y-1.5 text-left">
                    <Label className="text-[10px] font-black uppercase text-slate-500 ml-1">Observations / Notes</Label>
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

export default function OldLeprosyPatientsPage() {
  const { settings, isInitialSetup, updateLeprosyPatients } = useAppContext();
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
    setPatients(settings.leprosyPatients || []);
    setIsDataLoaded(true);
  }, [settings.leprosyPatients]);

   const oldLeprosyPatientsByYear = useMemo(() => {
    if (!patients) return [];
    
    const oldPatients = patients.filter(p => p.patientType === 'Old').sort((a,b) => new Date(b.dateOfResult || 0).getTime() - new Date(a.dateOfResult || 0).getTime());

    const grouped: { [year: number]: Patient[] } = {};
    oldPatients.forEach(p => {
        const year = p.rftDate ? getYear(parseISO(p.rftDate)) : (p.dateOfResult ? getYear(parseISO(p.dateOfResult)) : getYear(new Date()));
        if (!grouped[year]) {
            grouped[year] = [];
        }
        grouped[year].push(p);
    });

    return Object.entries(grouped).sort(([yearA], [yearB]) => Number(yearB) - Number(yearA));
  }, [patients]);
  
  const filteredPatients = useMemo(() => {
    if (!searchTerm) return oldLeprosyPatientsByYear.flatMap(([, patients]) => patients);
    const lowercasedFilter = searchTerm.toLowerCase();
    return oldLeprosyPatientsByYear.flatMap(([,patients])=>patients).filter(p =>
      p.name.toLowerCase().includes(lowercasedFilter) ||
      (p.address && p.address.toLowerCase().includes(lowercasedFilter)) ||
      (p.mobile && p.mobile.includes(lowercasedFilter))
    );
  }, [oldLeprosyPatientsByYear, searchTerm]);

  const handleFormSubmit = (patientData: Omit<Patient, "id" | "records" | "createdAt" | "caseId">) => {
      const allPatients = settings.leprosyPatients || [];
    if (editingPatient) {
        updateLeprosyPatients(allPatients.map(p => p.id === editingPatient.id ? { ...editingPatient, ...patientData, patientType: 'Old' } as Patient : p));
        toast({ title: "Success", description: "Leprosy record updated." });
    } else {
        const newPatient: Patient = {
            ...patientData,
            id: `leprosy-old-${Date.now()}`,
            patientType: 'Old',
            createdAt: new Date().toISOString(),
            disease: 'Leprosy',
        } as Patient;
        updateLeprosyPatients([newPatient, ...allPatients]);
        toast({ title: "Old Leprosy Case Added", description: `${newPatient.name} has been added to the list.` });
    }
    setShowPatientForm(false);
    setEditingPatient(null);
  };
  
  const handleEdit = (patient: Patient) => {
    setEditingPatient(patient);
    setShowPatientForm(true);
  };

  const handleDelete = (patientId: string) => {
    updateLeprosyPatients((settings.leprosyPatients || []).filter(p => p.id !== patientId));
    toast({ title: "Record Deleted", description: "The patient record has been removed.", variant: "destructive" });
  };
  
   const handleSaveFollowup = (records: MedicalRecord[]) => {
    if(!followingUpPatient) return;
    const updatedPatients = (settings.leprosyPatients || []).map(p => p.id === followingUpPatient.id ? {...p, records} : p);
    updateLeprosyPatients(updatedPatients);
    setFollowingUpPatient(null);
    toast({ title: 'Follow-up Saved' });
  }

  const handleExport = (formatType: 'csv' | 'pdf') => {
    if (filteredPatients.length === 0) {
      toast({ variant: "destructive", title: "No Data", description: "There are no patients to export." });
      return;
    }
    const exportData = filteredPatients.map(p => ({
        'Sr. No': p.caseId || '-',
        'Name': p.name,
        'Age': p.ageAtIdentification ?? (p.dateOfBirth ? differenceInYears(new Date(), new Date(p.dateOfBirth)) : 'N/A'),
        'Gender': p.gender || 'N/A',
        'Address': p.address,
        'Mobile': p.mobile || 'N/A',
        'First Dose Date': p.dateOfResult ? format(new Date(p.dateOfResult), 'dd-MM-yyyy') : 'N/A',
        'RFT Date': p.rftDate ? format(new Date(p.rftDate), 'dd-MM-yyyy') : 'N/A',
        'Status': p.rftStatus || p.status,
    }));

    const title = `Old Leprosy Patient List`;
    const filename = `Old_Leprosy_Patient_List`;
    
    if (formatType === 'pdf') {
        const doc = new jsPDF({ orientation: 'landscape' });
        addFontAndSet(doc);
        doc.text(title, 14, 15);
        (doc as any).autoTable({
            head: [Object.keys(exportData[0]).map(h => h.toUpperCase())],
            body: exportData.map(Object.values),
            startY: 20,
            theme: 'grid',
            styles: { font: 'PT Sans' }
        });
        doc.save(`${filename}.pdf`);
    } else if (formatType === 'csv') {
        const worksheet = XLSX.utils.json_to_sheet(exportData);
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, "Old Leprosy Patients");
        XLSX.writeFile(workbook, `${filename}.csv`);
    }
    toast({ title: "Export Successful", description: `Data exported as ${formatType.toUpperCase()}.` });
  };

  if (isInitialSetup) {
    return <SetupScreen />;
  }

  if (!isDataLoaded) {
    return <Loader />;
  }
  
  return (
    <div className="flex-1 space-y-4 p-8 pt-6 bg-slate-50/30 min-h-screen text-left">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-4 text-left">
            <Button variant="default" size="lg" className="h-12 w-12 p-0 shadow-lg" onClick={() => router.push('/leprosy-register')}>
                <ArrowLeft className="h-6 w-6" />
            </Button>
            <div className="flex flex-col text-left">
                <h2 className="text-3xl font-black tracking-tighter uppercase text-slate-800">Historical Register</h2>
                <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.3em] opacity-60 mt-1 leading-none">Cured & Terminal Case Archive</p>
            </div>
        </div>
      </div>

       <Card className="border-none shadow-xl rounded-[2rem] overflow-hidden bg-white">
        <CardHeader className="bg-slate-800 text-white p-8">
          <div className="flex justify-between items-center text-left">
            <div className="space-y-1 text-left">
              <CardTitle className="text-xl font-black uppercase tracking-tight text-left">Manual Archive Entry</CardTitle>
              <CardDescription className="text-slate-400 font-bold uppercase text-[9px] tracking-widest text-left">Commit historical clinical records to master log</CardDescription>
            </div>
            <Button onClick={() => { setEditingPatient(null); setShowPatientForm(!showPatientForm); }} className="font-black uppercase tracking-widest shadow-xl shadow-primary/30 h-11 px-8 rounded-2xl leading-none">
              {showPatientForm ? <X className="mr-2" /> : <PlusCircle className="mr-2" />}
              {showPatientForm ? 'DISCARD' : 'ADD OLD CASE'}
            </Button>
          </div>
        </CardHeader>
        {showPatientForm && (
          <CardContent className="p-8">
            <Suspense fallback={<Loader />}>
                <LeprosyPatientForm
                open={showPatientForm}
                onOpenChange={(isOpen) => {
                    if (!isOpen) {
                        setEditingPatient(null);
                        setShowPatientForm(false);
                    }
                }}
                onSubmit={handleFormSubmit}
                faliyas={settings.faliyas.map(f => f.name)}
                chawls={settings.chawls || []}
                patientToEdit={editingPatient}
                isOldPatientForm={true}
                />
            </Suspense>
          </CardContent>
        )}
      </Card>
      
       <Card className="border-none shadow-xl rounded-[2.5rem] overflow-hidden bg-white text-left">
        <CardHeader className="bg-white border-b p-8 text-left">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 text-left">
            <div className="flex flex-col text-left">
                <CardTitle className="text-2xl font-black uppercase tracking-tight text-slate-800 leading-none">Archive Browser</CardTitle>
                <CardDescription className="text-xs font-bold uppercase tracking-widest text-slate-400 mt-2 leading-none">Search and export from historical registry</CardDescription>
            </div>
            <div className="flex flex-col sm:flex-row gap-4 w-full md:w-auto text-left">
                <div className="relative flex-1 md:w-72 text-left">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <Input
                    placeholder="Search by name, faliya or mobile..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10 h-11 border-none bg-slate-50 font-bold text-xs rounded-xl shadow-inner placeholder:text-slate-400"
                />
                </div>
                <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <Button variant="outline" className="h-11 font-black uppercase text-[10px] border-2 border-primary/20 text-primary hover:bg-primary/5 bg-white px-6 leading-none">
                        <FileDown className="mr-2 h-4 w-4"/> EXPORT ARCHIVE
                    </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="rounded-xl border-none shadow-2xl">
                    <DropdownMenuItem onClick={() => handleExport('pdf')} className="font-bold text-xs uppercase tracking-tight text-primary"><FileText className="mr-2 h-4 w-4 text-primary"/>Download as PDF</DropdownMenuItem>
                    <DropdownMenuItem onClick={() => handleExport('csv')} className="font-bold text-xs uppercase tracking-tight text-green-600"><FileSpreadsheet className="mr-2 h-4 w-4 text-green-600"/>Download as CSV</DropdownMenuItem>
                </DropdownMenuContent>
                </DropdownMenu>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0 text-left">
             <Accordion type="multiple" className="w-full text-left" defaultValue={oldLeprosyPatientsByYear.length > 0 ? [oldLeprosyPatientsByYear[0][0].toString()] : []}>
                {oldLeprosyPatientsByYear.map(([year, yearPatients]) => {
                    const filteredYearPatients = searchTerm ? yearPatients.filter(p => p.name.toLowerCase().includes(searchTerm.toLowerCase())) : yearPatients;
                    if(filteredYearPatients.length === 0) return null;
                    return (
                    <AccordionItem value={year.toString()} key={year} className="border-b last:border-0 hover:bg-slate-50 transition-colors px-8 text-left">
                        <AccordionTrigger className="text-xl font-black p-6 bg-transparent hover:no-underline group text-left">
                            <div className="flex items-center gap-4 text-left">
                                <Badge className="bg-slate-800 text-white border-none font-black text-xs px-3 leading-none h-6">{year}</Badge>
                                <span className="font-black text-xs uppercase tracking-widest text-slate-500 group-hover:text-primary transition-colors leading-none">RFT REGISTRY YEAR</span>
                            </div>
                        </AccordionTrigger>
                        <AccordionContent className="p-0 pb-8 text-left">
                             <div className="overflow-x-auto border border-slate-100 rounded-2xl shadow-inner bg-white text-left">
                                <Table className="text-left">
                                    <TableHeader className="bg-slate-50 text-left">
                                    <TableRow className="h-12 text-left">
                                        <TableHead className="font-black text-[9px] uppercase border-r pl-6 text-left">PATIENT ENTITY</TableHead>
                                        <TableHead className="text-center font-black text-[9px] uppercase border-r">CLASSIFICATION</TableHead>
                                        <TableHead className="text-center font-black text-[9px] uppercase border-r">RFT TIMESTAMP</TableHead>
                                        <TableHead className="text-center font-black text-[9px] uppercase border-r">FINAL STATUS</TableHead>
                                        <TableHead className="text-right font-black text-[9px] uppercase pr-8">MANAGE</TableHead>
                                    </TableRow>
                                    </TableHeader>
                                    <TableBody className="text-left">
                                    {filteredYearPatients.map(p => (
                                        <TableRow key={p.id} className="h-16 hover:bg-primary/5 transition-colors border-slate-50 group text-left">
                                            <TableCell className="border-r pl-6">
                                                <div className="flex flex-col text-left">
                                                    <span className="font-black text-xs uppercase text-slate-800 cursor-pointer hover:text-primary transition-colors leading-none" onClick={() => setViewingPatient(p)}>{p.name}</span>
                                                    <span className="text-[8px] font-bold text-slate-400 mt-1 uppercase tracking-tighter leading-none">{p.ageAtIdentification ?? (p.dateOfBirth ? differenceInYears(new Date(), new Date(p.dateOfBirth)) : 'N/A')} YRS | {p.gender} | {p.faliya}</span>
                                                </div>
                                            </TableCell>
                                            <TableCell className="text-center border-r">
                                                <div className="flex flex-col gap-1 items-center">
                                                    <Badge className={cn(
                                                        "font-black text-[8px] uppercase border-none h-4 px-1.5 leading-none",
                                                        p.leprosyCaseType === 'MB' ? "bg-red-600 text-white" : "bg-pink-500 text-white"
                                                    )}>
                                                        {p.leprosyCaseType || 'N/A'}
                                                    </Badge>
                                                </div>
                                            </TableCell>
                                            <TableCell className="text-center border-r font-mono text-[10px] font-bold text-slate-500">{p.rftDate ? format(new Date(p.rftDate), 'dd-MM-yyyy') : 'N/A'}</TableCell>
                                            <TableCell className="text-center border-r">
                                                <Badge variant="outline" className="font-black text-[9px] uppercase border-slate-200 text-slate-600 bg-slate-50 h-5 leading-none">{p.rftStatus || p.status}</Badge>
                                            </TableCell>
                                            <TableCell className="text-right pr-6">
                                                <div className="flex justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                                    <Button variant="outline" size="sm" className="h-8 font-black uppercase text-[10px] border-2 border-primary/20 text-primary hover:bg-primary/5 leading-none rounded-lg" onClick={() => setFollowingUpPatient(p)}>INTERACT</Button>
                                                    <Button variant="ghost" size="icon" className="h-8 w-8 text-primary hover:bg-primary/10 rounded-full" onClick={() => setViewingPatient(p)}><Eye className="h-4 w-4"/></Button>
                                                    <Button variant="ghost" size="icon" className="h-8 w-8 text-blue-600 hover:bg-blue-50 rounded-full" onClick={() => handleEdit(p)}><Edit className="h-4 w-4"/></Button>
                                                    <AlertDialog>
                                                        <AlertDialogTrigger asChild>
                                                            <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:bg-destructive/10 rounded-full"><Trash2 className="h-4 w-4"/></Button>
                                                        </AlertDialogTrigger>
                                                        <AlertDialogContent className="rounded-3xl border-none shadow-2xl">
                                                            <AlertDialogHeader><AlertDialogTitle className="font-black uppercase text-destructive tracking-tighter text-xl text-left leading-none">Purge Historical Record?</AlertDialogTitle><AlertDialogDescription className="font-bold text-slate-600 pt-2 leading-relaxed text-left">Permanently erase medical evidence for <span className="text-slate-900 font-black">"{p.name}"</span>? This data is currently in master archive.</AlertDialogDescription></AlertDialogHeader>
                                                            <AlertDialogFooter><AlertDialogCancel className="font-bold rounded-xl">Cancel</AlertDialogCancel><AlertDialogAction onClick={() => handleDelete(p.id)} className="bg-destructive font-black rounded-xl uppercase text-[10px] leading-none">PURGE</AlertDialogAction></AlertDialogFooter>
                                                        </AlertDialogContent>
                                                    </AlertDialog>
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            </div>
                        </AccordionContent>
                    </AccordionItem>
                )})}
            </Accordion>
            {filteredPatients.length === 0 && <div className="py-32 text-center opacity-20 flex flex-col items-center"><UserX className="h-16 w-16 mb-4"/><p className="font-black uppercase tracking-widest text-xs">Archive Terminal Standby</p></div>}
        </CardContent>
        <CardFooter className="bg-slate-50 border-t p-6 flex justify-center">
            <p className="text-[10px] font-black uppercase text-slate-400 tracking-[0.5em] leading-none">AAM NLEP Master Archive Sync Active</p>
        </CardFooter>
       </Card>
      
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
                <FollowUpForm patient={followingUpPatient} onSave={(records) => handleSaveFollowup(records)} onCancel={() => setFollowingUpPatient(null)} />
            </Dialog>
        )}
    </div>
  );
}
