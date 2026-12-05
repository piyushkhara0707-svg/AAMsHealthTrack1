
"use client";

import React, { useState, useEffect, useMemo, Suspense, lazy } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import type { Patient, MedicalRecord, DeathRecord } from '@/lib/types';
import { format, getYear, parseISO, isValid, addDays, isBefore, startOfDay } from 'date-fns';
import { PlusCircle, Trash2, X, ArrowLeft, Save, Edit, Eye, ShieldCheck, ClipboardList, Activity, User, FileDown, FileText, FileSpreadsheet, Skull, CheckCircle2, AlertTriangle, MoreHorizontal } from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useAppContext } from '@/context/app-context';
import { Loader } from '@/components/loader';
import SetupScreen from '@/components/setup-screen';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter as AlertDialogFooterComponent, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Dialog, DialogHeader, DialogTitle, DialogFooter, DialogContent, DialogTitle as DialogTitleModal } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import * as XLSX from 'xlsx';
import { addFontAndSet } from '@/lib/fonts/PTSans-Regular-normal';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useTrash } from '@/hooks/use-trash';
import { Separator } from '@/components/ui/separator';

const PatientForm = lazy(() => import('@/components/patient-form').then(module => ({ default: module.PatientForm })));
const PatientDetailsDialog = lazy(() => import('@/components/patient-details-dialog').then(module => ({ default: module.PatientDetailsDialog })));

const FollowUpForm = ({ patient, onSave, onCancel }: { patient: Patient, onSave: (records: MedicalRecord[]) => void, onCancel: () => void }) => {
    const [date, setDate] = useState(format(new Date(), 'yyyy-MM-dd'));
    const [complaint, setComplaint] = useState('');
    const [medicineGiven, setMedicineGiven] = useState(false);
    const [medicines, setMedicines] = useState<{ [key: string]: boolean }>({
        Hydroxyurea: false,
        'Folic Acid': false,
        Penicillin: false,
        Other: false,
    });
    const [otherMedicine, setOtherMedicine] = useState('');

    const handleSave = () => {
        const newRecord: MedicalRecord = {
            id: `record-${Date.now()}`,
            date,
            notes: complaint,
            medicineGiven,
            medicines: medicineGiven ? {
                ...medicines,
                OtherText: otherMedicine,
            } : undefined,
        };
        const updatedRecords = [...(patient.records || []), newRecord];
        onSave(updatedRecords);
    };
    
    return (
         <DialogContent className="rounded-[2rem] border-none shadow-2xl overflow-hidden p-0 text-left">
            <DialogHeader className="bg-slate-800 text-white p-8 text-left">
                <DialogTitle className="text-2xl font-black uppercase tracking-tighter text-left leading-none text-left">Clinical Follow-up Terminal</DialogTitle>
                <p className="text-primary font-bold text-[10px] uppercase tracking-widest mt-1 text-left leading-none text-left">Registry Audit: {patient.name}</p>
            </DialogHeader>
            <div className="p-8 space-y-6 bg-white max-h-[70vh] overflow-y-auto scrollbar-hide text-left text-left">
                <div className="space-y-1.5 text-left text-left">
                    <Label className="text-[10px] font-black uppercase text-slate-500 ml-1 leading-none text-left">Inspection Date</Label>
                    <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="h-11 font-bold border-slate-200 text-left" />
                </div>
                <div className="space-y-1.5 text-left text-left">
                    <Label className="text-[10px] font-black uppercase text-slate-500 ml-1 leading-none text-left">Subjective Complaints / Notes</Label>
                    <Textarea value={complaint} onChange={(e) => setComplaint(e.target.value)} placeholder="Enter clinical observations..." className="font-medium text-xs min-h-[100px] border-slate-200 text-left" />
                </div>
                <div className="flex items-center space-x-2 p-4 bg-slate-50 rounded-2xl border border-slate-100 text-left">
                    <Checkbox id="medicineGiven" checked={medicineGiven} onCheckedChange={(checked) => setMedicineGiven(!!checked)} className="h-5 w-5 text-left" />
                    <Label htmlFor="medicineGiven" className="font-black text-xs uppercase tracking-tight text-slate-700 text-left">MEDICINE DISPENSED DURING VISIT</Label>
                </div>
                {medicineGiven && (
                    <div className="p-6 bg-primary/5 rounded-[2rem] border-2 border-primary/10 animate-in zoom-in-95 duration-300 text-left">
                        <Label className="text-[9px] font-black uppercase text-primary tracking-widest mb-4 block text-left">Drug Register Selection</Label>
                        <div className="grid grid-cols-2 gap-3 text-left">
                            {Object.keys(medicines).map(med => (
                                <div key={med} className="flex items-center space-x-2 bg-white/50 p-2 rounded-xl border border-primary/5 text-left">
                                    <Checkbox 
                                        id={med}
                                        checked={medicines[med]}
                                        onCheckedChange={(checked) => setMedicines(prev => ({...prev, [med]: !!checked}))}
                                        className="text-left"
                                    />
                                    <Label htmlFor={med} className="text-[10px] font-bold uppercase text-left">{med}</Label>
                                </div>
                            ))}
                        </div>
                        {medicines.Other && (
                            <div className="mt-4 space-y-1.5 text-left text-left">
                                <Label className="text-[9px] font-black uppercase text-left">Specify Other Medicine</Label>
                                <Input value={otherMedicine} onChange={e => setOtherMedicine(e.target.value)} className="h-9 font-bold bg-white text-left" />
                            </div>
                        )}
                    </div>
                )}
            </div>
            <DialogFooter className="bg-slate-50 p-6 border-t flex justify-between rounded-b-[2rem] text-left">
                <Button variant="ghost" onClick={onCancel} className="font-bold uppercase text-xs text-slate-500 text-left">Discard</Button>
                <Button onClick={handleSave} className="font-black uppercase tracking-widest shadow-xl shadow-primary/30 h-12 px-10 text-left">COMMIT INTERACTION</Button>
            </DialogFooter>
        </DialogContent>
    );
};

const MortalityForm = ({ patient, onSave, onCancel }: { patient: Patient, onSave: (date: string, place: 'Home' | 'Hospital' | 'On the way', remarks: string) => void, onCancel: () => void }) => {
    const [date, setDate] = useState(format(new Date(), 'yyyy-MM-dd'));
    const [place, setPlace] = useState<'Home' | 'Hospital' | 'On the way'>('Home');
    const [remarks, setRemarks] = useState('');

    return (
        <DialogContent className="rounded-3xl border-none shadow-2xl overflow-hidden p-0 text-left text-left">
            <DialogHeader className="bg-slate-900 text-white p-8 text-left text-left">
                <DialogTitleModal className="text-2xl font-black uppercase tracking-tighter flex items-center gap-3 text-left leading-none text-left text-left"><Skull className="text-rose-500 text-left"/> Report Mortality</DialogTitleModal>
                <p className="text-slate-400 font-bold text-[10px] uppercase tracking-widest mt-2 leading-none text-left text-left">Closing Case: {patient.name}</p>
            </DialogHeader>
            <div className="p-8 space-y-6 bg-white text-left text-left">
                <div className="space-y-1.5 text-left text-left text-left">
                    <Label className="text-[10px] font-black uppercase text-slate-500 text-left text-left">Date of Death *</Label>
                    <Input type="date" value={date} onChange={e => setDate(e.target.value)} className="h-11 font-bold border-slate-200 shadow-inner text-left text-left" />
                </div>
                <div className="space-y-1.5 text-left text-left text-left">
                    <Label className="text-[10px] font-black uppercase text-slate-500 text-left text-left">Place of Death *</Label>
                    <Select value={place} onValueChange={(v: any) => setPlace(v)}>
                        <SelectTrigger className="h-11 font-bold border-slate-200 text-left text-left"><SelectValue /></SelectTrigger>
                        <SelectContent className="rounded-xl text-left text-left">
                            <SelectItem value="Home" className="font-bold uppercase text-[10px] text-left">HOME (DOMICILIARY)</SelectItem>
                            <SelectItem value="Hospital" className="font-bold uppercase text-[10px] text-left">HOSPITAL (INSTITUTIONAL)</SelectItem>
                            <SelectItem value="On the way" className="font-bold uppercase text-[10px] text-left">TRANSIT (ON THE WAY)</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
                <div className="space-y-1.5 text-left text-left text-left">
                    <Label className="text-[10px] font-black uppercase text-slate-500 text-left text-left">Official Remarks</Label>
                    <Textarea value={remarks} onChange={e => setRemarks(e.target.value)} placeholder="Enter details..." className="min-h-[100px] border-slate-200 text-left text-left" />
                </div>
            </div>
            <DialogFooter className="bg-slate-50 p-6 border-t rounded-b-[2rem] text-left text-left">
                <Button variant="ghost" onClick={onCancel} className="font-black uppercase text-xs text-left">Discard</Button>
                <Button onClick={() => onSave(date, place, remarks)} className="bg-destructive hover:bg-destructive/90 font-black uppercase tracking-widest h-12 px-12 rounded-2xl shadow-xl shadow-primary/30 leading-none text-left text-left">COMMIT TO DEATH REGISTER</Button>
            </DialogFooter>
        </DialogContent>
    );
};


export default function SicklecellReportPage() {
  const { settings, isInitialSetup, updateSickleCellPatients, updateDeathRecords } = useAppContext();
  const { addToTrash } = useTrash();
  const [patients, setPatients] = useState<Patient[]>([]);
  const [isDataLoaded, setIsDataLoaded] = useState(false);
  const [showPatientForm, setShowPatientForm] = useState(false);
  const [editingPatient, setEditingPatient] = useState<Patient | null>(null);
  const { toast } = useToast();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [viewingPatient, setViewingPatient] = useState<Patient | null>(null);
  const [followingUpPatient, setFollowingUpPatient] = useState<Patient | null>(null);
  const [reportingDeathFor, setReportingDeathFor] = useState<Patient | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  
  const sickleCellDiseases = ["Sickle Cell Disease", "Sickle Cell Trait", "Sickle Cell Thalassemia"];

   useEffect(() => {
    setPatients(settings.sickleCellPatients || []);
    setIsDataLoaded(true);
  }, [settings.sickleCellPatients]);

  useEffect(() => {
    const followUpId = searchParams.get('followUpId');
    if (followUpId && patients.length > 0) {
        const patient = patients.find(p => p.id === followUpId);
        if (patient) {
            setFollowingUpPatient(patient);
            const newUrl = window.location.pathname;
            window.history.replaceState({}, '', newUrl);
        }
    }
  }, [searchParams, patients]);

  const isFollowUpDue = (patient: Patient) => {
    if (!patient.followUpDate) return false;
    const today = startOfDay(new Date());
    return !isBefore(today, startOfDay(parseISO(patient.followUpDate)));
  };

  const handleMasterSave = () => {
    updateSickleCellPatients(patients);
    toast({
      title: "Register Synced",
      description: "Local data committed to global Sickle Cell index.",
    });
  };
  
  const handleAddOrEditPatient = (patientData: Omit<Patient, "id" | "records" | "createdAt" | "caseId">) => {
    if (editingPatient) {
        const updatedPatients = patients.map(p => p.id === editingPatient.id ? {...editingPatient, ...patientData} : p);
        setPatients(updatedPatients);
        updateSickleCellPatients(updatedPatients as Patient[]);
        toast({ title: "Patient Indexed Successfully" });
    } else {
        const diagnosisDateString = patientData.dateOfResult || patientData.dateOfDiagnosis;
        const diagnosisDate = diagnosisDateString ? parseISO(diagnosisDateString as string) : new Date();
        const diagnosisYear = getYear(diagnosisDate);
        
        const yearSicklecellPatients = (patients || []).filter(p => 
            p.disease.toLowerCase().includes('sickle cell') &&
            (p.dateOfResult || p.dateOfDiagnosis) &&
            getYear(parseISO((p.dateOfResult || p.dateOfDiagnosis) as string)) === diagnosisYear
        );

        const nextCaseId = (yearSicklecellPatients.length + 1).toString();

        const newPatient: Patient = {
          ...patientData,
          id: `sc-${Date.now()}`,
          caseId: nextCaseId,
          patientId: `${settings.aamCentreId?.substring(0,3).toUpperCase()}-SC-${diagnosisYear}-${String(nextCaseId).padStart(4, '0')}`,
          createdAt: new Date().toISOString(),
          records: [],
          disease: patientData.disease || 'Sickle Cell Disease',
          status: 'On Treatment',
          aamCentreId: settings.aamCentreId!,
          aamCentreName: settings.aamCentreName,
          phc: settings.phcName,
        } as Patient;
        const updatedPatients = [newPatient, ...patients];
        setPatients(updatedPatients);
        updateSickleCellPatients(updatedPatients);
        toast({ title: "New Case Recorded", description: `${newPatient.name} added to master Register.` });
    }
    setShowPatientForm(false);
    setEditingPatient(null);
  };

  const handleMortalitySave = (date: string, place: 'Home' | 'Hospital' | 'On the way', remarks: string) => {
    if (!reportingDeathFor) return;

    const deathRecord: DeathRecord = {
        id: `death-${Date.now()}`,
        srNo: (settings.deathRecords?.length || 0) + 1,
        year: getYear(parseISO(date)),
        name: reportingDeathFor.name,
        age: reportingDeathFor.ageAtIdentification || 0,
        deathDate: date,
        deathPlace: place,
        faliya: reportingDeathFor.faliya,
        remarks: `[SICKLE CELL CASE] ${remarks}`,
        aamCentreId: settings.aamCentreId!,
        aamCentreName: settings.aamCentreName
    };

    updateDeathRecords(prev => [...(prev || []), deathRecord]);
    updateSickleCellPatients(prev => prev.map(p => p.id === reportingDeathFor.id ? { ...p, status: 'Death', finalStatus: 'Death', deathDate: date, deathPlace: place } : p));
    
    setReportingDeathFor(null);
    toast({ title: 'Mortality Logged', description: 'Patient moved to official Death Register.' });
  };
  
   const handleDeletePatient = (patientId: string) => {
    const patientToDelete = patients.find(p => p.id === patientId);
    if (patientToDelete) {
        addToTrash({
            id: patientToDelete.id,
            dataType: 'sickleCellPatients',
            aamCentreId: settings.aamCentreId!,
            data: patientToDelete
        });
    }
    const updatedPatients = patients.filter(p => p.id !== patientId);
    setPatients(updatedPatients);
    updateSickleCellPatients(updatedPatients);
    toast({ title: 'Record Deleted', variant: 'destructive' });
  };
  
  const handleSaveFollowup = (records: MedicalRecord[]) => {
    if(!followingUpPatient) return;
    const updatedPatients = patients.map(p => p.id === followingUpPatient.id ? {...p, records} : p);
    setPatients(updatedPatients);
    updateSickleCellPatients(updatedPatients);
    setFollowingUpPatient(null);
    toast({ title: 'System Interaction Recorded' });
  }

  const handleToggleSelect = (id: string) => {
    const newSet = new Set(selectedIds);
    if (newSet.has(id)) newSet.delete(id);
    else newSet.add(id);
    setSelectedIds(newSet);
  };

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
        setSelectedIds(new Set(activePatients.map(p => p.id)));
    } else {
        setSelectedIds(new Set());
    }
  };

  const handleVoucherExport = (p: Patient) => {
    const doc = new jsPDF();
    addFontAndSet(doc);
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();

    doc.setDrawColor(30, 41, 59);
    doc.setLineWidth(0.5);
    doc.rect(5, 5, pageWidth - 10, pageHeight - 10);
    doc.setLineWidth(0.1);
    doc.rect(6, 6, pageWidth - 12, pageHeight - 12);

    doc.setFontSize(18).setFont('helvetica', 'bold').setTextColor(30, 41, 59);
    doc.text("AYUSHMAN AROGYA MANDIR", pageWidth / 2, 15, { align: 'center' });
    doc.setFontSize(10).setFont('helvetica', 'normal').setTextColor(100);
    doc.text(`Official Register Audit | PHC: ${settings.phcName}`, pageWidth / 2, 21, { align: 'center' });

    doc.setFontSize(16).setFont('helvetica', 'bold').setTextColor(0);
    doc.text("SICKLE CELL CLINICAL VOUCHER", pageWidth / 2, 32, { align: 'center' });

    doc.setFontSize(12).setFont('helvetica', 'bold').setTextColor(0);
    doc.text(`IDENT ID: ${p.patientId || 'PENDING SYNC'}`, 15, 42);
    doc.setDrawColor(200);
    doc.line(15, 45, pageWidth - 15, 45);

    (doc as any).autoTable({
        startY: 50,
        margin: { left: 15, right: 15 },
        body: [
            ['Patient Name', p.name.toUpperCase()],
            ['Disease Category', p.disease.toUpperCase()],
            ['Genotype', p.sickleCellGenotype || 'N/A'],
            ['Age / Gender', `${p.ageAtIdentification || 'N/A'} Yrs / ${p.gender}`],
            ['Diagnosis Date', (p.dateOfResult || p.dateOfDiagnosis) ? format(parseISO((p.dateOfResult || p.dateOfDiagnosis) as string), 'PPP') : 'N/A'],
            ['Residential Faliya', (p.faliya || 'N/A').toUpperCase()],
            ['Complete Address', (p.address || 'N/A').toUpperCase()],
            ['Contact Number', p.mobile],
            ['Current Status', (p.status || 'ON TREATMENT').toUpperCase()],
            ['On Hydroxyurea', p.hydroxyureaTherapy ? 'YES' : 'NO'],
            ['On Folic Acid', p.folicAcidSupplement ? 'YES' : 'NO'],
            ['Clinical Remarks', p.remarks || 'No remarks recorded.'],
        ],
        theme: 'grid',
        styles: { font: 'PT Sans', fontSize: 10, cellPadding: 4 },
        columnStyles: { 0: { fontStyle: 'bold', cellWidth: 50, fillColor: [245, 247, 250] } }
    });

    const finalY = pageHeight - 30;
    doc.setFontSize(9).setFont('helvetica', 'bold');
    doc.text("Signature of Staff", 25, finalY, { align: 'center' });
    doc.text("Signature of CHO", pageWidth / 2, finalY, { align: 'center' });
    doc.text("Medical Officer", pageWidth - 25, finalY, { align: 'center' });

    doc.save(`SICKLE_CELL_VOUCHER_${p.name.replace(/\s/g, '_')}.pdf`);
    toast({ title: "Voucher Exported" });
  };

  const handleBulkExport = (type: 'excel') => {
    const list = selectedIds.size > 0 ? patients.filter(p => selectedIds.has(p.id)) : patients;
    if (list.length === 0) return;

    if (type === 'excel') {
        const worksheet = XLSX.utils.json_to_sheet(list.map(p => ({
            'Patient ID': p.patientId, 'Name': p.name, 'Genotype': p.sickleCellGenotype, 'Age': p.ageAtIdentification, 'Gender': p.gender, 'Faliya': p.faliya, 'Status': p.status
        })));
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, "SickleCell");
        XLSX.writeFile(workbook, `SICKLE_CELL_MASTER_REGISTER.xlsx`);
    }
  };

  const activePatients = useMemo(() => patients.filter(p => p.status !== 'Death' && p.disease.toLowerCase().includes('sickle')), [patients]);

  if (isInitialSetup) return <SetupScreen />;

  return (
    <div className="flex flex-col min-h-screen bg-slate-50/30 p-4 md:p-8 pt-6 w-full max-w-full overflow-x-hidden text-left text-left">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-2 text-left text-left">
        <div className="flex items-center gap-4 text-left text-left text-left">
            <Button variant="default" size="lg" className="h-12 w-12 p-0 shadow-lg text-left" onClick={() => router.back()}>
                <ArrowLeft className="h-6 w-6 text-left" />
            </Button>
            <div className="flex flex-col text-left text-left">
                <h2 className="text-3xl font-black tracking-tighter uppercase text-slate-800 leading-none text-left">Sickle Cell Terminal</h2>
                <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.3em] opacity-60 mt-1 leading-none text-left">Genetic Blood Disorder Index</p>
            </div>
        </div>
        <div className="flex gap-2 w-full md:w-auto text-left text-left text-left">
            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <Button variant="outline" className="font-bold border-2 h-11 border-primary/20 text-primary hover:bg-primary/5 bg-white px-6 leading-none text-left text-left">
                        <FileDown className="mr-2 h-4 w-4 text-left"/>EXPORT OPTIONS
                    </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="rounded-xl border-none shadow-2xl text-left text-left">
                    <DropdownMenuItem onClick={() => handleBulkExport('excel')} className="font-bold text-xs uppercase tracking-tight text-green-600 text-left text-left"><FileSpreadsheet className="mr-2 h-4 w-4 text-green-600 text-left"/>Full Data (Excel)</DropdownMenuItem>
                </DropdownMenuContent>
            </DropdownMenu>
            <Button onClick={() => { setEditingPatient(null); setShowPatientForm(true); }} className="font-black uppercase tracking-widest shadow-xl shadow-primary/30 h-11 px-8 rounded-2xl leading-none text-left text-left">
                <PlusCircle className="mr-2 h-4 w-4 text-left"/>REGISTER PATIENT
            </Button>
            <Button variant="outline" className="font-black border-2 border-primary/20 text-primary h-11 px-6 bg-white hover:bg-primary/5 leading-none text-left text-left" onClick={handleMasterSave}>
                <Save className="mr-2 h-4 w-4 text-left" /> SYNC REGISTER
            </Button>
        </div>
      </div>
        
        {showPatientForm && (
            <Card className="border-none shadow-2xl rounded-[2rem] overflow-hidden bg-white animate-in slide-in-from-top-4 duration-500 text-left text-left">
                <CardHeader className="bg-slate-800 text-white p-8 text-left text-left">
                    <CardTitle className="text-sm font-black uppercase tracking-widest leading-none flex items-center gap-2 text-left text-left">
                        <Activity className="h-4 w-4 text-primary text-left" /> Entry Input Interface
                    </CardTitle>
                    <CardDescription className="text-slate-400 font-bold uppercase text-[9px] tracking-widest mt-2 leading-none text-left text-left">Official Patient Metadata Commitment Terminal</CardDescription>
                </CardHeader>
                <CardContent className="p-8 text-left text-left">
                    <Suspense fallback={<div className="p-10 flex justify-center text-left text-left"><Loader /></div>}>
                        <PatientForm 
                            onSubmit={handleAddOrEditPatient} 
                            onFinished={() => { setShowPatientForm(false); setEditingPatient(null); }} 
                            commonDiseases={sickleCellDiseases}
                            faliyas={settings.faliyas || []}
                            patientToEdit={editingPatient}
                        />
                    </Suspense>
                </CardContent>
            </Card>
        )}

        <Card className="border-none shadow-xl rounded-[2.5rem] overflow-hidden bg-white text-left text-left">
            <CardHeader className="bg-slate-800 text-white p-8 text-left text-left text-left">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-6 text-left text-left text-left">
                    <div className="flex items-center gap-4 text-left text-left text-left">
                        <div className="h-14 w-14 rounded-2xl bg-primary/10 flex items-center justify-center text-primary border border-primary/20 shadow-inner text-left text-left">
                            <ClipboardList className="h-8 w-8 text-left text-left" />
                        </div>
                        <div className="text-left text-left text-left">
                            <CardTitle className="text-2xl font-black uppercase tracking-tight text-white leading-none text-left text-left text-left">Master Registry Index</CardTitle>
                            <CardDescription className="text-slate-400 font-bold uppercase text-[9px] tracking-widest mt-2 leading-none text-left text-left text-left">Active Sickle Cell Population | Centre: {settings.aamCentreName}</CardDescription>
                        </div>
                    </div>
                    {selectedIds.size > 0 && (
                        <Badge variant="outline" className="bg-primary/20 text-white border-primary/30 font-black h-8 px-4 text-xs animate-pulse leading-none text-left text-left">
                            {selectedIds.size} SUBJECTS SELECTED
                        </Badge>
                    )}
                </div>
            </CardHeader>
            <CardContent className="p-0 text-left text-left">
                <div className="overflow-x-auto scrollbar-hide text-left text-left text-left">
                    <Table className="text-left text-left text-left">
                        <TableHeader className="bg-slate-50 text-left text-left">
                            <TableRow className="h-12 hover:bg-transparent text-left text-left">
                                <TableHead className="w-12 text-center p-0 text-left text-left">
                                    <Checkbox 
                                        checked={selectedIds.size === activePatients.length && activePatients.length > 0} 
                                        onCheckedChange={handleSelectAll}
                                        className="h-4 w-4 rounded border-2 text-left"
                                    />
                                </TableHead>
                                <TableHead className="w-24 text-center font-black text-[9px] uppercase border-r text-left">IDENT ID</TableHead>
                                <TableHead className="font-black text-[9px] uppercase border-r min-w-[200px] text-left text-left text-left text-left">PATIENT ENTITY</TableHead>
                                <TableHead className="text-center font-black text-[9px] uppercase border-r text-left">GENOTYPE</TableHead>
                                <TableHead className="text-center font-black text-[9px] uppercase border-r text-left text-left">DIAGNOSIS</TableHead>
                                <TableHead className="text-right font-black text-[9px] uppercase pr-8 text-left text-left">MANAGE</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody className="text-left text-left text-left">
                            {activePatients.length > 0 ? (
                                activePatients.map(p => {
                                    const due = isFollowUpDue(p);
                                    return (
                                        <TableRow key={p.id} className={cn(
                                            "h-14 transition-colors border-slate-100 group text-left text-left",
                                            selectedIds.has(p.id) ? "bg-primary/5" : "hover:bg-primary/5",
                                            due && "bg-rose-50/20"
                                        )}>
                                            <TableCell className="text-center p-0 text-left text-left">
                                                <Checkbox 
                                                    checked={selectedIds.has(p.id)} 
                                                    onCheckedChange={() => handleToggleSelect(p.id)}
                                                    className="h-4 w-4 rounded border-2 text-left"
                                                />
                                            </TableCell>
                                            <TableCell className="text-center font-mono text-[9px] font-black text-primary border-r leading-none text-left text-left">{p.patientId || 'PENDING'}</TableCell>
                                            <TableCell className="border-r text-left text-left">
                                                <div className="flex items-center gap-3 text-left text-left">
                                                    <div className="h-8 w-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-400 group-hover:text-primary transition-colors text-left border shadow-sm text-left"><User className="h-4 w-4 text-left" /></div>
                                                    <div className="flex flex-col text-left text-left text-left">
                                                        <div className="flex items-center gap-2 text-left text-left text-left">
                                                            <span className="font-black text-xs uppercase text-slate-800 leading-none cursor-pointer text-left text-left" onClick={() => setViewingPatient(p)}>{p.name}</span>
                                                            {due && (
                                                                <Button 
                                                                    variant="destructive" 
                                                                    size="sm" 
                                                                    className="h-5 px-2 text-[8px] font-black uppercase tracking-tighter shadow-lg animate-pulse text-left text-left"
                                                                    onClick={() => setFollowingUpPatient(p)}
                                                                >
                                                                    <AlertTriangle className="h-2 w-2 mr-1 text-left text-left"/>FOLLOW-UP DUE
                                                                </Button>
                                                            )}
                                                        </div>
                                                        <span className="text-[8px] font-bold text-slate-400 mt-1 uppercase tracking-tighter leading-none text-left text-left text-left">{p.faliya} | {p.mobile}</span>
                                                    </div>
                                                </div>
                                            </TableCell>
                                            <TableCell className="text-center border-r text-left text-left">
                                                <Badge className={cn(
                                                    "font-black text-[9px] uppercase h-5 border-none shadow-sm leading-none px-3 text-left text-left",
                                                    p.sickleCellGenotype === 'SS' ? "bg-red-600 text-white shadow-sm text-left" : (p.sickleCellGenotype === 'AS' ? "bg-amber-50 text-white text-left" : "bg-green-600 text-white text-left")
                                                )}>
                                                    {p.sickleCellGenotype || 'N/A'}
                                                </Badge>
                                            </TableCell>
                                            <TableCell className="text-center border-r font-mono text-[10px] font-bold text-slate-600 leading-none text-left text-left">
                                                {(p.dateOfResult || p.dateOfDiagnosis) ? format(parseISO((p.dateOfResult || p.dateOfDiagnosis) as string), 'dd-MM-yy') : 'N/A'}
                                            </TableCell>
                                            <TableCell className="text-right pr-6 text-left text-left">
                                                <div className="flex justify-end gap-1 text-left text-left">
                                                    <Button variant="outline" size="sm" className="h-8 font-black uppercase text-[10px] border-2 border-primary/20 text-primary hover:bg-primary/5 leading-none rounded-lg text-left text-left" onClick={() => setFollowingUpPatient(p)}><Activity className="h-3.5 w-3.5 mr-1 text-left text-left"/>INTERACT</Button>
                                                    <Button variant="ghost" size="icon" className="h-8 w-8 text-primary hover:bg-primary/10 rounded-full text-left text-left" onClick={() => setViewingPatient(p)}><Eye className="h-4 w-4 text-left text-left"/></Button>
                                                    <DropdownMenu>
                                                        <DropdownMenuTrigger asChild>
                                                            <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-400 hover:bg-slate-100 rounded-full text-left text-left"><MoreHorizontal className="h-4 w-4 text-left text-left"/></Button>
                                                        </DropdownMenuTrigger>
                                                        <DropdownMenuContent align="end" className="rounded-xl border-none shadow-2xl text-left text-left">
                                                            <DropdownMenuItem onClick={() => handleVoucherExport(p)} className="font-bold text-xs uppercase tracking-tight text-primary text-left text-left"><FileDown className="mr-2 h-4 w-4 text-blue-600 text-left text-left"/>Download Voucher</DropdownMenuItem>
                                                            <DropdownMenuItem onClick={() => { setEditingPatient(p); setShowPatientForm(true); }} className="font-bold text-xs uppercase tracking-tight text-left text-left"><Edit className="mr-2 h-4 w-4 text-blue-600 text-left text-left"/>Edit Record</DropdownMenuItem>
                                                            <DropdownMenuItem onClick={() => setReportingDeathFor(p)} className="font-bold text-xs uppercase tracking-tight text-rose-600 text-left text-left"><Skull className="mr-2 h-4 w-4 text-left text-left"/>Report Mortality</DropdownMenuItem>
                                                            <Separator className="my-1 text-left text-left" />
                                                            <DropdownMenuItem onSelect={e => e.preventDefault()} className="text-destructive font-black uppercase w-full text-left text-left">
                                                                <AlertDialog>
                                                                    <AlertDialogTrigger asChild>
                                                                        <div className="flex items-center gap-2 rounded-sm px-2 py-1.5 text-xs outline-none transition-colors focus:bg-accent focus:text-accent-foreground text-destructive font-black uppercase w-full">
                                                                            <Trash2 className="mr-2 h-4 w-4 text-left"/>Purge Record
                                                                        </div>
                                                                    </AlertDialogTrigger>
                                                                    <AlertDialogContent className="rounded-3xl border-none shadow-2xl text-left text-left text-left text-left">
                                                                      <AlertDialogHeader className="text-left text-left text-left text-left"><AlertDialogTitle className="font-black uppercase text-destructive tracking-tighter text-xl text-left leading-none text-left text-left text-left">Purge Record?</AlertDialogTitle><AlertDialogDescription className="font-bold text-slate-600 pt-2 text-left leading-relaxed text-left text-left text-left">Permanently erase medical evidence for <span className="text-slate-900 font-black">"{p.name}"</span>?</AlertDialogDescription></AlertDialogHeader>
                                                                      <AlertDialogFooterComponent className="text-left text-left text-left text-left text-left"><AlertDialogCancel className="font-bold rounded-xl text-left text-left">Cancel</AlertDialogCancel><AlertDialogAction onClick={() => handleDeletePatient(p.id)} className="bg-destructive font-black rounded-xl uppercase text-[10px] leading-none text-left text-left">DELETE</AlertDialogAction></AlertDialogFooterComponent>
                                                                    </AlertDialogContent>
                                                                </AlertDialog>
                                                            </DropdownMenuItem>
                                                        </DropdownMenuContent>
                                                    </DropdownMenu>
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    )
                                })
                            ) : (
                                <TableRow><TableCell colSpan={6} className="text-center py-24 italic opacity-20 uppercase font-black tracking-[0.2em] text-xs text-left text-left">Register Index Empty</TableCell></TableRow>
                            )}
                        </TableBody>
                    </Table>
                </div>
            </CardContent>
            <CardFooter className="bg-slate-50 border-t p-6 flex justify-center text-left text-left">
                <p className="text-[10px] font-black uppercase text-slate-400 tracking-[0.5em] leading-none text-left text-left">AAM Clinical Register Protocol Active</p>
            </CardFooter>
        </Card>
      
      {viewingPatient && (
        <Suspense fallback={null}>
          <PatientDetailsDialog patient={viewingPatient} open={!!viewingPatient} onOpenChange={() => setViewingPatient(null)} />
        </Suspense>
      )}

      {followingUpPatient && (
        <Dialog open={!!followingUpPatient} onOpenChange={() => setFollowingUpPatient(null)}>
            <FollowUpForm patient={followingUpPatient} onSave={handleSaveFollowup} onCancel={() => setFollowingUpPatient(null)} />
        </Dialog>
      )}

      {reportingDeathFor && (
        <Dialog open={!!reportingDeathFor} onOpenChange={() => setReportingDeathFor(null)}>
            <MortalityForm patient={reportingDeathFor} onSave={handleMortalitySave} onCancel={() => setReportingDeathFor(null)} />
        </Dialog>
      )}

      <div className="text-center py-10 opacity-20 text-left text-left">
        <p className="text-[10px] font-black uppercase tracking-[0.5em] leading-none text-muted-foreground text-center text-left text-left">Official Sickle Cell Monitoring Network v5.0 Active</p>
      </div>
    </div>
  );
}
