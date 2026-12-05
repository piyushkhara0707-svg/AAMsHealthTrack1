
"use client";

import React, { useState, useEffect, useMemo, Suspense } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import type { Patient, DeathRecord, MedicalRecord } from '@/lib/types';
import { format, getYear, getMonth, addDays, addMonths, differenceInYears, isValid, parseISO, startOfDay, isBefore } from 'date-fns';
import { CheckCircle, AlertCircle, PlusCircle, Trash2, X, FileDown, FileSpreadsheet, FileText, FileCode, ArrowLeft, Save, CalendarSearch, Eye, Edit, ClipboardList, ShieldCheck, User, AlertTriangle, Skull, MoreHorizontal, Activity } from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Badge } from '@/components/ui/badge';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Skeleton } from '@/components/ui/skeleton';
import { 
    AlertDialog, 
    AlertDialogAction, 
    AlertDialogCancel, 
    AlertDialogContent, 
    AlertDialogDescription, 
    AlertDialogFooter, 
    AlertDialogHeader, 
    AlertDialogTitle, 
    AlertDialogTrigger 
} from "@/components/ui/alert-dialog";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTitle as DialogTitleModal, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Separator } from '@/components/ui/separator';
import { useAppContext } from '@/context/app-context';
import { useTrash } from '@/hooks/use-trash';
import SetupScreen from '@/components/setup-screen';
import { PatientDetailsDialog } from '@/components/patient-details-dialog';
import { Loader } from '@/components/loader';
import { cn } from '@/lib/utils';
import { addFontAndSet } from '@/lib/fonts/PTSans-Regular-normal';

const TBPatientForm = React.lazy(() => import('@/components/tb-patient-form').then(m => ({ default: m.TBPatientForm })));

const MortalityForm = ({ patient, onSave, onCancel }: { patient: Patient, onSave: (date: string, place: 'Home' | 'Hospital' | 'On the way', remarks: string) => void, onCancel: () => void }) => {
    const [date, setDate] = useState(format(new Date(), 'yyyy-MM-dd'));
    const [place, setPlace] = useState<'Home' | 'Hospital' | 'On the way'>('Home');
    const [remarks, setRemarks] = useState('');

    return (
        <DialogContent className="rounded-3xl border-none shadow-2xl overflow-hidden p-0 text-left">
            <DialogHeader className="bg-slate-900 text-white p-8 text-left">
                <DialogTitle className="text-2xl font-black uppercase tracking-tighter flex items-center gap-3 leading-none text-left"><Skull className="text-rose-500 text-left"/> Report Mortality</DialogTitle>
                <p className="text-slate-400 font-bold text-[10px] uppercase tracking-widest mt-2 leading-none text-left">Closing Case: {patient.name}</p>
            </DialogHeader>
            <div className="p-8 space-y-6 bg-white text-left">
                <div className="space-y-1.5 text-left">
                    <Label className="text-[10px] font-black uppercase text-slate-500 text-left">Date of Death *</Label>
                    <Input type="date" value={date} onChange={e => setDate(e.target.value)} className="h-11 font-bold border-slate-200 shadow-inner text-left" />
                </div>
                <div className="space-y-1.5 text-left">
                    <Label className="text-[10px] font-black uppercase text-slate-500 text-left">Place of Death *</Label>
                    <Select value={place} onValueChange={(v: any) => setPlace(v)}>
                        <SelectTrigger className="h-11 font-bold border-slate-200 text-left"><SelectValue /></SelectTrigger>
                        <SelectContent className="rounded-xl text-left">
                            <SelectItem value="Home" className="font-bold uppercase text-[10px]">HOME (DOMICILIARY)</SelectItem>
                            <SelectItem value="Hospital" className="font-bold uppercase text-[10px]">HOSPITAL (INSTITUTIONAL)</SelectItem>
                            <SelectItem value="On the way" className="font-bold uppercase text-[10px]">TRANSIT (ON THE WAY)</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
                <div className="space-y-1.5 text-left">
                    <Label className="text-[10px] font-black uppercase text-slate-500 text-left">Official Remarks</Label>
                    <Textarea value={remarks} onChange={e => setRemarks(e.target.value)} placeholder="Enter cause or clinical observations..." className="min-h-[100px] border-slate-200 text-left" />
                </div>
            </div>
            <DialogFooter className="bg-slate-50 p-6 border-t rounded-b-[2rem]">
                <Button variant="ghost" onClick={onCancel} className="font-black uppercase text-xs text-left">Discard</Button>
                <Button onClick={() => onSave(date, place, remarks)} className="bg-destructive hover:bg-destructive/90 font-black uppercase tracking-widest h-12 px-12 rounded-2xl shadow-xl shadow-destructive/30 leading-none text-left">COMMIT TO DEATH REGISTER</Button>
            </DialogFooter>
        </DialogContent>
    );
};

const FollowUpForm = ({ patient, onSave, onCancel }: { patient: Patient, onSave: (records: MedicalRecord[], nextDate?: string) => void, onCancel: () => void }) => {
    const [date, setDate] = useState(format(new Date(), 'yyyy-MM-dd'));
    const [notes, setNotes] = useState('');
    const [nextDate, setNextDate] = useState(patient.followUpDate ? format(parseISO(patient.followUpDate), 'yyyy-MM-dd') : '');

    const handleSave = () => {
        const newRecord: MedicalRecord = { id: `rec-${Date.now()}`, date, notes };
        onSave([...(patient.records || []), newRecord], nextDate ? new Date(nextDate).toISOString() : undefined);
    };

    return (
        <DialogContent className="rounded-3xl border-none shadow-2xl overflow-hidden p-0 text-left">
            <DialogHeader className="bg-slate-800 text-white p-8 text-left">
                <DialogTitle className="text-2xl font-black uppercase tracking-tighter leading-none text-left">NTEP Interaction Log</DialogTitle>
                <p className="text-primary font-bold text-[10px] uppercase tracking-widest mt-1 leading-none text-left">Record Details: {patient.name}</p>
            </DialogHeader>
            <div className="p-8 space-y-6 bg-white max-h-[70vh] overflow-y-auto scrollbar-hide text-left">
                <div className="space-y-1.5 text-left text-left">
                    <Label className="text-[10px] font-black uppercase text-slate-500 ml-1 leading-none text-left">Inspection Date</Label>
                    <Input type="date" value={date} onChange={e => setDate(e.target.value)} className="h-11 font-bold border-slate-200 shadow-sm text-left" />
                </div>
                <div className="space-y-1.5 text-left text-left text-left">
                    <Label className="text-[10px] font-black uppercase text-slate-500 ml-1 leading-none text-left text-left">Clinical Observations</Label>
                    <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Describe symptoms, skin patches, or counselling details..." className="min-h-[120px] text-left" />
                </div>
                <div className="space-y-1.5 text-left text-left text-left">
                    <Label className="text-[10px] font-black uppercase text-primary ml-1 leading-none text-left">Scheduled Next Visit</Label>
                    <Input type="date" value={nextDate} onChange={e => setNextDate(e.target.value)} className="h-11 font-bold border-primary/20 bg-primary/5 shadow-sm text-left" />
                </div>
            </div>
            <DialogFooter className="bg-slate-50 p-6 border-t rounded-b-3xl flex justify-between text-left">
                <Button variant="ghost" onClick={onCancel} className="font-black uppercase text-xs text-slate-500 text-left">Discard</Button>
                <Button onClick={handleSave} className="font-black uppercase tracking-widest shadow-xl shadow-primary/30 h-12 px-10 text-left">COMMIT INTERACTION</Button>
            </DialogFooter>
        </DialogContent>
    );
};

export default function TBNewCaseRegisterPage() {
  const { settings, isInitialSetup, updateTbPatients, updateDeathRecords } = useAppContext();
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

   useEffect(() => {
    setPatients(settings.tbPatients || []);
    setIsDataLoaded(true);
  }, [settings.tbPatients]);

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

  const activeTbPatients = useMemo(() => {
    if (!patients) return [];
    return patients.filter(p => p.patientType !== 'Old' && p.status !== 'Cured' && p.status !== 'Death' && p.disease === 'TB')
      .sort((a, b) => new Date(b.dateOfResult || 0).getTime() - new Date(a.dateOfResult || 0).getTime());
  }, [patients]);

  const isActionDue = (patient: Patient) => {
    const today = startOfDay(new Date());
    const checkDate = (d?: string) => d && !isBefore(today, startOfDay(parseISO(d)));
    return checkDate(patient.followUpDate) || checkDate(patient.treatmentEndDate) || checkDate(patient.followUp6mo);
  };
  
  const handleAddOrEditPatient = (patientData: Omit<Patient, "id" | "records" | "createdAt" | "caseId">) => {
    if (!settings.aamCentreId || !patientData.dateOfResult) {
      toast({ title: "Error", description: "Date of Result is required.", variant: "destructive" });
      return;
    }
    const diagnosisDate = patientData.dateOfResult ? parseISO(patientData.dateOfResult as string) : new Date();
    const diagnosisYear = getYear(diagnosisDate);
    
    if (editingPatient) {
        const updatedPatients = patients.map(p => p.id === editingPatient.id ? {...editingPatient, ...patientData} : p);
        updateTbPatients(updatedPatients as Patient[]);
        toast({ title: "Record Updated" });
    } else {
        const yearPatients = (patients || []).filter(p => 
            p.disease === 'TB' && p.dateOfResult && getYear(new Date(p.dateOfResult)) === diagnosisYear && p.aamCentreId === settings.aamCentreId
        );
        const nextCaseId = (yearPatients.length + 1).toString();

        const newPatient: Patient = {
          ...patientData,
          id: `tb-${Date.now()}`,
          caseId: nextCaseId,
          patientId: `${settings.aamCentreId!.substring(0, 3).toUpperCase()}-TB-${diagnosisYear}-${String(nextCaseId).padStart(4, '0')}`,
          caseType: patientData.caseType || 'Adult Case',
          createdAt: new Date().toISOString(),
          records: [],
          disease: 'TB',
          status: 'Under Treatment',
          lifeStatus: 'Alive',
          aamCentreId: settings.aamCentreId!,
          aamCentreName: settings.aamCentreName,
          phc: settings.phcName,
        } as Patient;
        updateTbPatients([newPatient, ...patients]);
        toast({ title: "Patient Recorded", description: `${newPatient.name} indexed successfully.` });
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
        remarks: `[TB CASE] ${remarks}`,
        aamCentreId: settings.aamCentreId!,
        aamCentreName: settings.aamCentreName
    };

    updateDeathRecords([...(settings.deathRecords || []), deathRecord]);
    updateTbPatients(prev => prev.map(p => p.id === reportingDeathFor.id ? { ...p, status: 'Death', finalStatus: 'Death', lifeStatus: 'Dead', deathDate: date, deathPlace: place } : p));
    
    setReportingDeathFor(null);
    toast({ title: 'Mortality Logged', description: 'Patient moved to official Death Register.' });
  };

  const handleDeletePatient = (id: string) => {
    const patientToDelete = patients.find(p => p.id === id);
    if (patientToDelete) {
        addToTrash({
            id: patientToDelete.id,
            dataType: 'tbPatients',
            aamCentreId: settings.aamCentreId!,
            data: patientToDelete
        });
    }
    updateTbPatients(patients.filter(p => p.id !== id));
    toast({ title: 'Record Purged', variant: 'destructive' });
  };
  
  const handleSaveFollowUp = (records: MedicalRecord[], nextDate?: string) => {
    if(!followingUpPatient) return;
    const updatedPatients = patients.map(p => p.id === followingUpPatient.id ? {...p, records, followUpDate: nextDate || p.followUpDate} : p);
    updateTbPatients(updatedPatients);
    setFollowingUpPatient(null);
    toast({ title: 'Interaction Recorded' });
  }

  const handleVoucherExport = (patient: Patient) => {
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
    doc.text(`Official Record Index | PHC: ${settings.phcName}`, pageWidth / 2, 21, { align: 'center' });

    doc.setFontSize(16).setFont('helvetica', 'bold').setTextColor(0);
    doc.text("TB RECORD VOUCHER", pageWidth / 2, 32, { align: 'center' });

    doc.setFontSize(12).setFont('helvetica', 'bold').setTextColor(0);
    doc.text(`IDENT ID: ${patient.patientId || 'PENDING'}`, 15, 42);
    doc.setDrawColor(200);
    doc.line(15, 45, pageWidth - 15, 45);

    (doc as any).autoTable({
        startY: 50,
        margin: { left: 15, right: 15 },
        body: [
            ['Patient Name', patient.name.toUpperCase()],
            ['Nikshay ID', patient.nikshayId || 'N/A'],
            ['Clinical Category', 'TB SURVEILLANCE'],
            ['TB Type', `${patient.tbType || 'DSTB'} (${patient.dstbType || patient.drtbType || 'N/A'})`],
            ['Age / Gender', `${patient.ageAtIdentification || 'N/A'} Yrs / ${patient.gender}`],
            ['Diagnosis Date', patient.dateOfResult ? format(parseISO(patient.dateOfResult), 'PPP') : 'N/A'],
            ['Residential Faliya', (patient.faliya || 'N/A').toUpperCase()],
            ['Complete Address', (patient.address || '').toUpperCase()],
            ['Official Mobile', patient.mobile],
            ['Current Status', (patient.status || '').toUpperCase()],
            ['Clinical Remarks', patient.remarks || 'No remarks recorded.'],
        ],
        theme: 'grid',
        styles: { font: 'helvetica', fontSize: 10, cellPadding: 4 },
        columnStyles: { 0: { fontStyle: 'bold', cellWidth: 50, fillColor: [245, 247, 250] } }
    });

    const finalY = (doc as any).lastAutoTable.finalY + 25;
    doc.setFontSize(9).setFont('helvetica', 'bold');
    doc.text("Signature of Staff", 25, finalY, { align: 'center' });
    doc.text("Signature of CHO", pageWidth / 2, finalY, { align: 'center' });
    doc.text("Medical Officer", pageWidth - 25, finalY, { align: 'center' });

    const footerText = `System Generated Record | ${format(new Date(), 'PPP p')}`;
    doc.setFontSize(7).setTextColor(150);
    doc.text(footerText, pageWidth - 15, pageHeight - 15, { align: 'right' });

    doc.save(`TB_VOUCHER_${patient.name.replace(/\s/g, '_')}.pdf`);
    toast({ title: 'Voucher Exported' });
  };

  if (isInitialSetup) return <SetupScreen />;

  return (
    <div className="flex-1 space-y-6 p-4 md:p-8 pt-6 bg-slate-50/30 overflow-x-hidden max-w-full min-h-screen text-left text-left text-left">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-2 text-left text-left text-left">
        <div className="flex items-center gap-4 text-left text-left text-left">
            <Button variant="default" size="lg" className="h-12 w-12 p-0 shadow-lg text-left text-left text-left" onClick={() => router.push('/tb-register')}>
                <ArrowLeft className="h-6 w-6 text-left text-left text-left" />
            </Button>
            <div className="flex flex-col text-left text-left text-left text-left">
                <h2 className="text-3xl font-black tracking-tighter uppercase text-slate-800 leading-none text-left text-left text-left">TB Register</h2>
                <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.3em] opacity-60 mt-1 leading-none text-left text-left text-left">NTEP Protocol Management</p>
            </div>
        </div>
        <div className="flex gap-2 w-full md:w-auto text-left text-left text-left text-left text-left">
            <Badge variant="outline" className="h-11 px-4 border-2 border-primary/20 bg-white flex items-center gap-2 text-left text-left text-left text-left">
                <ShieldCheck className="h-4 w-4 text-primary text-left text-left text-left text-left" />
                <span className="font-black text-[10px] uppercase tracking-widest text-slate-600 leading-none text-left text-left text-left text-left">Protocol Hub</span>
            </Badge>
            <Button onClick={() => { setEditingPatient(null); setShowPatientForm(true); }} className="font-black uppercase tracking-widest shadow-xl shadow-primary/30 h-11 px-8 rounded-2xl leading-none text-left text-left text-left text-left">
                <PlusCircle className="mr-2 h-4 w-4 text-left text-left text-left text-left"/>INDEX NEW CASE
            </Button>
        </div>
      </div>
      
      {showPatientForm && (
        <Suspense fallback={<div className="p-10 flex justify-center text-left text-left text-left text-left text-left"><Loader /></div>}>
            <Card className="border-none shadow-2xl rounded-[2rem] overflow-hidden bg-white animate-in slide-in-from-top-4 duration-500 text-left text-left text-left text-left">
                <CardHeader className="bg-slate-800 text-white p-8 text-left text-left text-left text-left">
                    <CardTitle className="text-sm font-black uppercase tracking-widest leading-none text-left text-left text-left text-left">Case Entry Interface</CardTitle>
                </CardHeader>
                <CardContent className="p-8 text-left text-left text-left text-left">
                    <TBPatientForm
                        open={showPatientForm}
                        onOpenChange={(isOpen) => { if (!isOpen) { setEditingPatient(null); setShowPatientForm(false); } }}
                        onSubmit={handleAddOrEditPatient}
                        faliyas={settings.faliyas || []}
                        patientToEdit={editingPatient}
                        isOldPatientForm={false}
                    />
                </CardContent>
            </Card>
        </Suspense>
      )}

      <Card className="border-none shadow-xl rounded-[2.5rem] overflow-hidden bg-white text-left text-left text-left text-left">
        <CardHeader className="bg-slate-800 text-white p-8 text-left text-left text-left text-left">
            <div className="flex items-center gap-4 text-left text-left text-left text-left">
                <div className="h-14 w-14 rounded-2xl bg-primary/10 flex items-center justify-center text-primary border border-primary/20 shadow-inner text-left text-left text-left text-left">
                    <ClipboardList className="h-8 w-8 text-left text-left text-left text-left text-left" />
                </div>
                <div className="flex flex-col text-left text-left text-left text-left">
                    <CardTitle className="text-2xl font-black uppercase tracking-tight text-white leading-none text-left text-left text-left text-left text-left">Active Case Ledger</CardTitle>
                    <CardDescription className="text-slate-400 font-bold uppercase text-[9px] tracking-widest mt-2 leading-none text-left text-left text-left text-left text-left text-left">Live NTEP Surveillance Index | Centre: {settings.aamCentreName}</CardDescription>
                </div>
            </div>
        </CardHeader>
        <CardContent className="p-0 text-left text-left text-left text-left">
            <div className="overflow-x-auto scrollbar-hide text-left text-left text-left text-left">
                <Table className="text-left text-left text-left text-left">
                    <TableHeader className="bg-slate-50 text-left text-left text-left text-left">
                        <TableRow className="h-12 hover:bg-transparent text-left text-left text-left text-left">
                            <TableHead className="w-16 text-center font-black text-[9px] text-slate-500 uppercase border-r text-left text-left text-left text-left text-left">SR.</TableHead>
                            <TableHead className="w-24 text-center font-black text-[9px] uppercase border-r text-left text-left text-left text-left text-left">NIKSHAY ID</TableHead>
                            <TableHead className="font-black text-[9px] uppercase border-r min-w-[200px] text-left text-left text-left text-left text-left text-left">PATIENT ENTITY</TableHead>
                            <TableHead className="text-center font-black text-[9px] uppercase border-r text-left text-left text-left text-left text-left">CLASS.</TableHead>
                            <TableHead className="text-center font-black text-[9px] uppercase border-r text-left text-left text-left text-left text-left">RECORD LOGS</TableHead>
                            <TableHead className="text-center font-black text-[9px] uppercase border-r text-left text-left text-left text-left text-left">DETECTION</TableHead>
                            <TableHead className="text-right font-black text-[9px] uppercase pr-8 text-left text-left text-left text-left text-left">MANAGE</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody className="bg-white text-left text-left text-left text-left text-left">
                        {activeTbPatients.length > 0 ? (
                            activeTbPatients.map((p, idx) => {
                                const due = isActionDue(p);
                                return (
                                    <TableRow key={p.id} className={cn("h-14 hover:bg-primary/5 transition-colors border-slate-50 group text-left text-left text-left text-left text-left", due && "bg-rose-50/20")}>
                                        <TableCell className="text-center font-black text-slate-400 text-[10px] border-r text-left text-left text-left text-left">#{idx + 1}</TableCell>
                                        <TableCell className="text-center font-mono text-[9px] font-black text-primary border-r leading-none text-left text-left text-left text-left">{p.nikshayId || 'N/A'}</TableCell>
                                        <TableCell className="border-r text-left text-left text-left text-left">
                                            <div className="flex items-center gap-3 text-left text-left text-left text-left">
                                                <div className="h-8 w-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-400 group-hover:text-primary transition-colors border shadow-sm text-left text-left text-left text-left text-left"><User className="h-4 w-4 text-left text-left text-left text-left text-left" /></div>
                                                <div className="flex flex-col text-left text-left text-left text-left">
                                                    <div className="flex items-center gap-2 text-left text-left text-left text-left">
                                                        <span className="font-black text-xs uppercase text-slate-800 leading-none cursor-pointer text-left text-left text-left" onClick={() => setViewingPatient(p)}>{p.name}</span>
                                                        {due && (
                                                            <Button 
                                                                variant="destructive" 
                                                                size="sm" 
                                                                className="h-5 px-2 text-[8px] font-black uppercase tracking-tighter shadow-lg animate-pulse text-left text-left text-left"
                                                                onClick={() => setFollowingUpPatient(p)}
                                                            >
                                                                <AlertTriangle className="h-2 w-2 mr-1 text-left text-left text-left text-left"/>FOLLOW-UP DUE
                                                            </Button>
                                                        )}
                                                    </div>
                                                    <span className="text-[8px] font-bold text-slate-400 mt-1 uppercase tracking-tighter leading-none text-left text-left text-left text-left">{p.faliya} | {p.address}</span>
                                                </div>
                                            </div>
                                        </TableCell>
                                        <TableCell className="text-center border-r text-left text-left text-left text-left">
                                            <div className="flex flex-col items-center gap-1 text-left text-left text-left text-left">
                                                <Badge className={cn(
                                                    "font-black text-[9px] uppercase h-5 border-none shadow-sm leading-none px-3 text-left text-left text-left text-left",
                                                    p.tbType === 'DRTB' ? "bg-red-600 text-white" : "bg-primary text-white"
                                                )}>
                                                    {p.tbType || 'DSTB'}
                                                </Badge>
                                                <Badge variant="outline" className={cn("text-[7px] font-black h-3.5 px-1 uppercase text-left text-left text-left text-left", p.lifeStatus === 'Dead' ? "text-rose-600 border-rose-200" : "text-green-600 border-green-200")}>{p.lifeStatus || 'ALIVE'}</Badge>
                                            </div>
                                        </TableCell>
                                        <TableCell className="text-center border-r text-left text-left text-left text-left">
                                            <Badge variant="secondary" className="font-black text-[9px] uppercase border-none bg-slate-100 text-slate-600 h-5 leading-none text-left text-left text-left text-left">
                                                {p.records?.length || 0} LOGS
                                            </Badge>
                                        </TableCell>
                                        <TableCell className="text-center border-r font-mono text-[10px] font-bold text-slate-600 leading-none text-left text-left text-left text-left">{p.dateOfResult ? format(parseISO(p.dateOfResult), 'dd-MM-yy') : 'N/A'}</TableCell>
                                        <TableCell className="text-right pr-6 text-left text-left text-left text-left">
                                            <div className="flex justify-end gap-1 text-left text-left text-left text-left">
                                                <Button variant="outline" size="sm" className="h-8 font-black uppercase text-[10px] border-2 border-primary/20 text-primary hover:bg-primary/5 leading-none rounded-lg text-left text-left text-left" onClick={() => setFollowingUpPatient(p)}><Activity className="h-3.5 w-3.5 mr-1 text-left text-left text-left"/></Button>
                                                <Button variant="ghost" size="icon" className="h-8 w-8 text-primary hover:bg-primary/10 rounded-full text-left text-left text-left" onClick={() => setViewingPatient(p)}><Eye className="h-4 w-4 text-left text-left text-left"/></Button>
                                                <DropdownMenu>
                                                    <DropdownMenuTrigger asChild>
                                                        <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-400 hover:bg-slate-100 rounded-full text-left text-left text-left text-left"><MoreHorizontal className="h-4 w-4 text-left text-left text-left"/></Button>
                                                    </DropdownMenuTrigger>
                                                    <DropdownMenuContent align="end" className="rounded-xl border-none shadow-2xl text-left text-left text-left text-left">
                                                        <DropdownMenuItem onClick={() => handleVoucherExport(p)} className="font-bold text-xs uppercase tracking-tight text-primary text-left text-left text-left text-left"><FileDown className="mr-2 h-4 w-4 text-blue-600 text-left text-left text-left"/>Record Voucher</DropdownMenuItem>
                                                        <DropdownMenuItem onClick={() => { setEditingPatient(p); setShowPatientForm(true); }} className="font-bold text-xs uppercase tracking-tight text-blue-600 text-left text-left text-left text-left"><Edit className="mr-2 h-4 w-4 text-blue-600 text-left text-left text-left"/>Edit Data</DropdownMenuItem>
                                                        <DropdownMenuItem onClick={() => setReportingDeathFor(p)} className="font-bold text-xs uppercase tracking-tight text-rose-600 text-left text-left text-left text-left text-left"><Skull className="mr-2 h-4 w-4 text-left text-left text-left"/>Report Mortality</DropdownMenuItem>
                                                        <Separator className="my-1 text-left text-left text-left text-left" />
                                                        <DropdownMenuItem onSelect={e => e.preventDefault()} asChild>
                                                            <AlertDialog>
                                                                <AlertDialogTrigger asChild>
                                                                    <div className="relative flex cursor-default select-none items-center gap-2 rounded-sm px-2 py-1.5 text-xs outline-none transition-colors focus:bg-accent focus:text-accent-foreground text-destructive font-black uppercase w-full text-left text-left text-left text-left">
                                                                        <Trash2 className="mr-2 h-4 w-4 text-left text-left text-left"/>Purge Case File
                                                                    </div>
                                                                </AlertDialogTrigger>
                                                                <AlertDialogContent className="rounded-3xl border-none shadow-2xl text-left text-left text-left text-left">
                                                                  <AlertDialogHeader className="text-left text-left text-left text-left text-left text-left">
                                                                    <AlertDialogTitle className="font-black uppercase text-destructive tracking-tighter text-xl leading-none text-left text-left text-left text-left text-left text-left text-left">Delete Patient Record?</AlertDialogTitle><AlertDialogDescription className="font-bold text-slate-600 pt-2 leading-relaxed text-left text-left text-left text-left text-left text-left text-left text-left text-left">Permanently erase medical evidence for <span className="text-slate-900 font-black">"{p.name}"</span>?</AlertDialogDescription></AlertDialogHeader>
                                                                  <AlertDialogFooter className="text-left text-left text-left text-left">
                                                                    <AlertDialogCancel className="font-bold rounded-xl text-left text-left text-left text-left">Cancel</AlertDialogCancel>
                                                                    <AlertDialogAction onClick={() => handleDeletePatient(p.id)} className="bg-destructive font-black rounded-xl uppercase text-[10px] leading-none text-left text-left text-left">DELETE</AlertDialogAction>
                                                                  </AlertDialogFooter>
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
                            <TableRow><TableCell colSpan={7} className="text-center py-24 italic opacity-20 uppercase font-black tracking-[0.2em] text-xs text-left text-left text-left">Registry Idle: No Active Cases Indexed</TableCell></TableRow>
                        )}
                    </TableBody>
                </Table>
            </div>
        </CardContent>
        <CardFooter className="bg-slate-50 border-t p-6 flex justify-center text-left text-left text-left">
            <p className="text-[10px] font-black uppercase text-slate-400 tracking-[0.5em] leading-none text-left text-left text-left text-left text-left">AAM NTEP Master Register Protocol Active</p>
        </CardFooter>
      </Card>

      {viewingPatient && (
        <Suspense fallback={<div className="text-left text-left text-left text-left text-left"><Loader /></div>}>
          <PatientDetailsDialog patient={viewingPatient} open={!!viewingPatient} onOpenChange={() => setViewingPatient(null)} />
        </Suspense>
      )}

      {followingUpPatient && (
        <Dialog open={!!followingUpPatient} onOpenChange={() => setFollowingUpPatient(null)}>
            <FollowUpForm 
                patient={followingUpPatient} 
                onSave={(records, nextDate) => handleSaveFollowUp(records, nextDate)} 
                onCancel={() => setFollowingUpPatient(null)} 
            />
        </Dialog>
      )}

      {reportingDeathFor && (
        <Dialog open={!!reportingDeathFor} onOpenChange={() => setReportingDeathFor(null)}>
            <MortalityForm patient={reportingDeathFor} onSave={handleMortalitySave} onCancel={() => setReportingDeathFor(null)} />
        </Dialog>
      )}
    </div>
  );
}
