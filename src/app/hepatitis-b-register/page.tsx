
"use client";

import React, { useState, useEffect, useMemo, lazy, Suspense } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import type { Patient, HepatitisBContact, Gender, Faliya, DeathRecord } from '@/lib/types';
import { format, getYear, getMonth, addDays, differenceInYears, isValid, parseISO } from 'date-fns';
import { CheckCircle, AlertCircle, PlusCircle, Trash2, X, FileDown, FileSpreadsheet, FileText, FileCode, ArrowLeft, Save, CalendarSearch, Eye, Edit, MoreHorizontal, FileHeart, BadgeCheck, ChevronsUpDown, Check, ClipboardList, ShieldCheck, User, Activity, Mail, Search, Skull } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { Badge } from '@/components/ui/badge';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Skeleton } from '@/components/ui/skeleton';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter as AlertDialogFooterModal, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { useAppContext } from '@/context/app-context';
import SetupScreen from '@/components/setup-screen';
import { Loader } from '@/components/loader';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Command, CommandInput, CommandEmpty, CommandGroup, CommandItem, CommandList } from '@/components/ui/command';
import { cn } from '@/lib/utils';
import { Dialog, DialogContent, DialogHeader, DialogTitle as DialogTitleModal, DialogFooter as DialogFooterModal } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { generateBlankHepatitisCertPdf } from '@/lib/blank-pdf-forms';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import { addFontAndSet } from '@/lib/fonts/PTSans-Regular-normal';

const PatientForm = lazy(() => import('@/components/patient-form').then(module => ({ default: module.PatientForm })));
const PatientDetailsDialog = lazy(() => import('@/components/patient-details-dialog').then(module => ({ default: module.PatientDetailsDialog })));

const ContactForm = ({ onSave, onCancel, contactToEdit }: { onSave: (contact: Omit<HepatitisBContact, 'id'>) => void, onCancel: () => void, contactToEdit?: HepatitisBContact | null }) => {
    const [name, setName] = useState(contactToEdit?.name || '');
    const [relation, setRelation] = useState(contactToEdit?.relation || '');
    const [dob, setDob] = useState(contactToEdit?.dateOfBirth ? format(parseISO(contactToEdit.dateOfBirth), 'yyyy-MM-dd') : '');
    const [age, setAge] = useState<number | string>(contactToEdit?.age || '');
    const [gender, setGender] = useState<Gender>(contactToEdit?.gender || 'Male');
    const [mobile, setMobile] = useState(contactToEdit?.mobile || '');
    const [vaccineTaken, setVaccineTaken] = useState<'Yes' | 'No'>(contactToEdit?.vaccineTaken || 'No');
    const [reason, setReason] = useState(contactToEdit?.reasonNotTaken || '');

    useEffect(() => {
        if (dob) {
            try {
                const date = new Date(dob);
                if (isValid(date)) {
                    setAge(differenceInYears(new Date(), date));
                }
            } catch (e) { setAge(''); }
        } else { setAge(''); }
    }, [dob]);

    const handleSave = () => {
        onSave({
            name, relation, dateOfBirth: new Date(dob).toISOString(), age: Number(age),
            gender, mobile, vaccineTaken, reasonNotTaken: vaccineTaken === 'No' ? reason : undefined
        });
    };

    return (
            <DialogContent className="rounded-[2rem] border-none shadow-2xl overflow-hidden p-0">
                <DialogHeader className="bg-slate-800 text-white p-8 text-left">
                    <DialogTitleModal className="text-2xl font-black uppercase tracking-tighter leading-none">Contact Synchronization</DialogTitleModal>
                    <p className="text-slate-400 font-bold uppercase text-[9px] tracking-widest mt-2 leading-none">Official Vaccination Surveillance Terminal</p>
                </DialogHeader>
                <div className="space-y-6 p-8 bg-white max-h-[70vh] overflow-y-auto scrollbar-hide text-left">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-1.5">
                            <Label className="text-[10px] font-black uppercase text-slate-500 ml-1 leading-none">Contact Name</Label>
                            <Input value={name} onChange={e => setName(e.target.value)} className="h-11 font-bold uppercase border-slate-200" />
                        </div>
                        <div className="space-y-1.5">
                            <Label className="text-[10px] font-black uppercase text-slate-500 ml-1 leading-none">Relation to Index Case</Label>
                            <Input value={relation} onChange={e => setRelation(e.target.value)} className="h-11 font-bold border-slate-200" />
                        </div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-1.5">
                            <Label className="text-[10px] font-black uppercase text-slate-500 ml-1 leading-none">Date of Birth</Label>
                            <Input type="date" value={dob} onChange={e => setDob(e.target.value)} className="h-11 font-bold border-slate-200 w-full max-w-xs" />
                        </div>
                        <div className="space-y-1.5">
                            <Label className="text-[10px] font-black uppercase text-slate-500 ml-1 leading-none">Calculated Age</Label>
                            <Input value={age} disabled className="h-11 bg-slate-50 font-bold" />
                        </div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-1.5">
                            <Label className="text-[10px] font-black uppercase text-slate-500 ml-1 leading-none">Gender</Label>
                            <Select value={gender} onValueChange={(v: Gender) => setGender(v)}>
                                <SelectTrigger className="h-11 font-bold border-slate-200"><SelectValue /></SelectTrigger>
                                <SelectContent className="rounded-xl">
                                    <SelectItem value="Male" className="font-bold">MALE</SelectItem>
                                    <SelectItem value="Female" className="font-bold">FEMALE</SelectItem>
                                    <SelectItem value="Other" className="font-bold">OTHER</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-1.5">
                            <Label className="text-[10px] font-black uppercase text-slate-500 ml-1 leading-none">Mobile Number</Label>
                            <Input type="tel" value={mobile} onChange={e => setMobile(e.target.value)} className="h-11 font-mono font-bold border-slate-200" />
                        </div>
                    </div>
                    <Separator />
                    <div className="space-y-1.5">
                        <Label className="text-[10px] font-black uppercase text-primary tracking-widest ml-1">Hepatitis B Vaccination Commitment</Label>
                        <Select value={vaccineTaken} onValueChange={(v: 'Yes' | 'No') => setVaccineTaken(v)}>
                            <SelectTrigger className="h-11 font-black border-slate-200"><SelectValue/></SelectTrigger>
                            <SelectContent className="rounded-xl">
                                <SelectItem value="Yes" className="font-bold text-green-600 uppercase">VACCINE TAKEN (VERIFIED)</SelectItem>
                                <SelectItem value="No" className="font-bold text-destructive uppercase">NOT TAKEN (LOG REASON)</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                    {vaccineTaken === 'No' && (
                        <div className="space-y-1.5 animate-in slide-in-from-top-2 duration-300">
                            <Label className="text-[10px] font-black uppercase text-destructive ml-1">Reason for Exclusion</Label>
                            <Select value={reason} onValueChange={setReason}>
                                <SelectTrigger className="h-11 font-bold border-destructive/20 bg-destructive/5"><SelectValue placeholder="Select a reason"/></SelectTrigger>
                                <SelectContent className="rounded-xl">
                                    <SelectItem value="Under 5 Years" className="font-bold">UNDER 5 YEARS</SelectItem>
                                    <SelectItem value="ANC" className="font-bold">ANC (PREGNANT)</SelectItem>
                                    <SelectItem value="PNC" className="font-bold">PNC (LACTATING)</SelectItem>
                                    <SelectItem value="Refused" className="font-bold">REFUSED BY FAMILY</SelectItem>
                                    <SelectItem value="Out of Town" className="font-bold">OUT OF TOWN</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    )}
                </div>
                <DialogFooterModal className="bg-slate-50 p-6 border-t rounded-b-[2rem] flex justify-between">
                    <Button variant="ghost" onClick={onCancel} className="font-black uppercase text-[10px]">Discard</Button>
                    <Button onClick={handleSave} className="font-black uppercase tracking-widest shadow-xl shadow-primary/30 h-12 px-12 rounded-2xl">COMMIT CONTACT</Button>
                </DialogFooterModal>
            </DialogContent>
    );
};

const MortalityForm = ({ patient, onSave, onCancel }: { patient: Patient, onSave: (date: string, place: 'Home' | 'Hospital' | 'On the way', remarks: string) => void, onCancel: () => void }) => {
    const [date, setDate] = useState(format(new Date(), 'yyyy-MM-dd'));
    const [place, setPlace] = useState<'Home' | 'Hospital' | 'On the way'>('Home');
    const [remarks, setRemarks] = useState('');

    return (
        <DialogContent className="rounded-3xl border-none shadow-2xl overflow-hidden p-0">
            <DialogHeader className="bg-slate-900 text-white p-8">
                <DialogTitleModal className="text-2xl font-black uppercase tracking-tighter flex items-center gap-3 text-left leading-none"><Skull className="text-rose-500"/> Report Mortality</DialogTitleModal>
                <p className="text-slate-400 font-bold text-[10px] uppercase tracking-widest mt-2 leading-none text-left">Closing Case: {patient.name}</p>
            </DialogHeader>
            <div className="p-8 space-y-6 bg-white text-left">
                <div className="space-y-1.5 text-left">
                    <Label className="text-[10px] font-black uppercase text-slate-500">Date of Death *</Label>
                    <Input type="date" value={date} onChange={e => setDate(e.target.value)} className="h-11 font-bold border-slate-200 shadow-inner" />
                </div>
                <div className="space-y-1.5 text-left">
                    <Label className="text-[10px] font-black uppercase text-slate-500">Place of Death *</Label>
                    <Select value={place} onValueChange={(v: any) => setPlace(v)}>
                        <SelectTrigger className="h-11 font-bold border-slate-200"><SelectValue /></SelectTrigger>
                        <SelectContent className="rounded-xl">
                            <SelectItem value="Home" className="font-bold uppercase text-[10px]">HOME (DOMICILIARY)</SelectItem>
                            <SelectItem value="Hospital" className="font-bold uppercase text-[10px]">HOSPITAL (INSTITUTIONAL)</SelectItem>
                            <SelectItem value="On the way" className="font-bold uppercase text-[10px]">TRANSIT (ON THE WAY)</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
                <div className="space-y-1.5 text-left">
                    <Label className="text-[10px] font-black uppercase text-slate-500">Official Remarks</Label>
                    <Textarea value={remarks} onChange={e => setRemarks(e.target.value)} placeholder="Enter details..." className="min-h-[100px] border-slate-200" />
                </div>
            </div>
            <DialogFooterModal className="bg-slate-50 p-6 border-t rounded-b-[2rem]">
                <Button variant="ghost" onClick={onCancel} className="font-black uppercase text-xs">Discard</Button>
                <Button onClick={() => onSave(date, place, remarks)} className="bg-destructive hover:bg-destructive/90 font-black uppercase tracking-widest h-12 px-12 rounded-2xl shadow-xl shadow-primary/30 leading-none">COMMIT TO DEATH REGISTER</Button>
            </DialogFooterModal>
        </DialogContent>
    );
};


export default function HepatitisBRegisterPage() {
  const { settings, isInitialSetup, updateSettings, updateDeathRecords } = useAppContext();
  const [patients, setPatients] = useState<Patient[]>([]);
  const [contacts, setContacts] = useState<HepatitisBContact[]>([]);
  const [isDataLoaded, setIsDataLoaded] = useState(false);
  const [showPatientForm, setShowPatientForm] = useState(false);
  const [editingPatient, setEditingPatient] = useState<Patient | null>(null);
  const { toast } = useToast();
  const router = useRouter();
  const [viewingPatient, setViewingPatient] = useState<Patient | null>(null);
  const [reportingDeathFor, setReportingDeathFor] = useState<Patient | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  
  const [activePatientId, setActivePatientId] = useState<string | null>(null);
  const [popoverOpen, setPopoverOpen] = useState(false);
  const [editingContact, setEditingContact] = useState<HepatitisBContact | null>(null);
  const [isEditingContacts, setIsEditingContacts] = useState(false);
  const [generatingCertFor, setGeneratingCertFor] = useState<HepatitisBContact | null>(null);

  const HEPATITIS_PATIENTS_KEY = 'hepatitisBPatients';
  const HEPATITIS_CONTACTS_KEY = 'hepatitisBContacts';

  const updateHepatitisBPatients = (newPatients: Patient[]) => {
    setPatients(newPatients);
    updateSettings({ ...settings, [HEPATITIS_PATIENTS_KEY]: newPatients });
  };
  
  const updateHepatitisBContacts = (newContacts: HepatitisBContact[]) => {
    setContacts(newContacts);
    updateSettings({ ...settings, [HEPATITIS_CONTACTS_KEY]: newContacts });
  };

  useEffect(() => {
    if (!isInitialSetup) {
      setPatients(settings[HEPATITIS_PATIENTS_KEY] || []);
      setContacts(settings[HEPATITIS_CONTACTS_KEY] || []);
    }
    setIsDataLoaded(true);
  }, [settings, isInitialSetup]);


  const handleAddOrEditPatient = (patientData: Omit<Patient, "id" | "records" | "createdAt" | "caseId">) => {
    const activeDate = patientData.dateOfResult || patientData.dateOfDiagnosis;
    if (!activeDate) return;
    
    const diagnosisDate = parseISO(activeDate as string);
    const diagnosisYear = getYear(diagnosisDate);

    let updatedPatients;

    if (editingPatient) {
      updatedPatients = patients.map(p => p.id === editingPatient.id ? { ...editingPatient, ...patientData } as Patient : p);
      toast({ title: "Index Updated" });
    } else {
      const yearPatients = patients.filter(p => p.disease === 'Hepatitis B' && (p.dateOfResult || p.dateOfDiagnosis) && getYear(parseISO((p.dateOfResult || p.dateOfDiagnosis) as string)) === diagnosisYear);
      const nextCaseId = (yearPatients.length + 1).toString();

      const newPatient: Patient = {
        ...patientData,
        id: `hepatitisB-${Date.now()}`,
        caseId: nextCaseId,
        patientId: `${settings.aamCentreId!.substring(0, 3).toUpperCase()}-HB-${diagnosisYear}-${String(nextCaseId).padStart(4, '0')}`,
        createdAt: new Date().toISOString(),
        disease: 'Hepatitis B',
        status: 'On Treatment',
        aamCentreId: settings.aamCentreId!,
        aamCentreName: settings.aamCentreName,
        phc: settings.phcName,
      } as Patient;
      updatedPatients = [newPatient, ...patients];
      toast({ title: "Patient Recorded", description: `${newPatient.name} indexed in master register.` });
    }
    updateHepatitisBPatients(updatedPatients);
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
        remarks: `[HEPATITIS CASE] ${remarks}`,
        aamCentreId: settings.aamCentreId!,
        aamCentreName: settings.aamCentreName
    };

    updateDeathRecords(prev => [...(prev || []), deathRecord]);
    updateHepatitisBPatients(patients.map(p => p.id === reportingDeathFor.id ? { ...p, status: 'Death', deathDate: date, deathPlace: place } : p));
    
    setReportingDeathFor(null);
    toast({ title: 'Mortality Logged', description: 'Patient moved to Death Register.' });
  };

  const handleDeletePatient = (patientId: string) => {
    updateHepatitisBPatients(patients.filter(p => p.id !== patientId));
    toast({ title: 'Record Purged', variant: 'destructive' });
  };

  const handleVoucherExport = (patient: Patient) => {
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

    doc.setFontSize(18).setFont('helvetica', 'bold').setTextColor(30, 41, 59);
    doc.text("AYUSHMAN AROGYA MANDIR", pageWidth / 2, 15, { align: 'center' });
    doc.setFontSize(10).setFont('helvetica', 'normal').setTextColor(100);
    doc.text(`Official Clinical Protocol | PHC: ${settings.phcName}`, pageWidth / 2, 21, { align: 'center' });

    doc.setFontSize(16).setFont('helvetica', 'bold').setTextColor(0);
    doc.text("HEPATITIS B CLINICAL VOUCHER", pageWidth / 2, 32, { align: 'center' });

    doc.setFontSize(12).setFont('helvetica', 'bold').setTextColor(0);
    const identDate = patient.dateOfResult || patient.dateOfDiagnosis;
    doc.text(`IDENT ID: ${patient.patientId || 'PENDING SYNC'}`, 15, 42);
    doc.setDrawColor(200);
    doc.line(15, 45, pageWidth - 15, 45);

    (doc as any).autoTable({
        startY: 50,
        margin: { left: 15, right: 15 },
        body: [
            ['Patient Name', patient.name.toUpperCase()],
            ['Clinical Category', 'HEPATITIS B SURVEILLANCE'],
            ['Age / Gender', `${patient.ageAtIdentification || 'N/A'} Yrs / ${patient.gender}`],
            ['Diagnosis Date', identDate ? format(parseISO(identDate), 'PPP') : 'N/A'],
            ['Residential Faliya', (patient.faliya || 'N/A').toUpperCase()],
            ['Complete Address', (patient.address || 'N/A').toUpperCase()],
            ['Official Mobile', patient.mobile],
            ['Aadhar Number', patient.aadharCardNumber || 'NOT RECORDED'],
            ['Current System Status', patient.status.toUpperCase()],
            ['Clinical Remarks', patient.remarks || 'No remarks recorded in master registry.'],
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

    const footerText = `System Generated Record Audit | ${format(new Date(), 'PPP p')}`;
    doc.setFontSize(7).setTextColor(150);
    doc.text(footerText, pageWidth - 15, pageHeight - 15, { align: 'right' });

    doc.save(`HEPATITIS_VOUCHER_${patient.name.replace(/\s/g, '_')}.pdf`);
    toast({ title: 'Voucher Exported' });
  };

  const filteredPatients = useMemo(() => {
    let basePatients = (patients || []).filter(p => p.disease === 'Hepatitis B' && p.status !== 'Death');
    if (!searchTerm) return basePatients;
    const term = searchTerm.toLowerCase();
    return basePatients.filter(p => p.name.toLowerCase().includes(term) || (p.patientId && p.patientId.toLowerCase().includes(term)));
  }, [patients, searchTerm]);

  const initialPatientData = useMemo(() => ({ disease: 'Hepatitis B' } as Partial<Patient>), []);
  
  const patientOptions = useMemo(() => {
    return (patients || [])
        .filter(p => p.disease && p.disease.toLowerCase().includes('hepatitis b') && p.status !== 'Death')
        .map(p => ({
            value: p.id,
            label: `${p.name} (${p.faliya})`,
        }));
  }, [patients]);
    
  const contactsForActivePatient = useMemo(() => {
    return (contacts || []).filter(c => c.primaryPatientId === activePatientId);
  }, [contacts, activePatientId]);
    
  const handleSaveContact = (contactData: Omit<HepatitisBContact, 'id'>) => {
    if (!activePatientId) return;

    let updatedContacts;
    if (editingContact) {
        updatedContacts = contacts.map(c => c.id === editingContact.id ? { ...editingContact, ...contactData, primaryPatientId: activePatientId } : c);
        toast({ title: 'Contact Record Modified' });
    } else {
        const newContact: HepatitisBContact = { ...contactData, id: `hbc-${Date.now()}`, primaryPatientId: activePatientId };
        updatedContacts = [...contacts, newContact];
        toast({ title: 'Contact Record Indexed' });
    }
    updateHepatitisBContacts(updatedContacts);
    setEditingContact(null);
  };

  const handleSaveCertificate = (contactId: string, certData: { firstDoseDate: string, certificateUri: string }) => {
    const updatedContacts = contacts.map(c => c.id === contactId ? { ...c, ...certData } : c);
    updateHepatitisBContacts(updatedContacts);
    setGeneratingCertFor(null);
    toast({ title: "Vaccination Pass Generated" });
  };

  const handlePatientSelect = (patientId: string) => {
    setActivePatientId(patientId);
    setPopoverOpen(false);
    setIsEditingContacts(false);
  };
  
  if (isInitialSetup || !isDataLoaded) return <SetupScreen />;

  return (
    <div className="flex-1 space-y-6 p-4 md:p-8 pt-6 bg-slate-50/30 overflow-x-hidden max-w-full min-h-screen text-left">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-2">
        <div className="flex items-center gap-4 text-left">
            <Button variant="default" size="lg" className="h-12 w-12 p-0 shadow-lg" onClick={() => router.back()}>
                <ArrowLeft className="h-6 w-6" />
            </Button>
            <div className="flex flex-col text-left">
                <h2 className="text-3xl font-black tracking-tighter uppercase text-slate-800 leading-none">Hepatitis Terminal</h2>
                <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.3em] opacity-60 mt-1 leading-none">National Viral Hepatitis Control Program Index</p>
            </div>
        </div>
        <div className="flex gap-2 w-full md:w-auto">
            <Badge variant="outline" className="h-8 px-3 border-2 border-primary/20 bg-white flex items-center gap-2">
                <ShieldCheck className="h-3.5 w-3.5 text-primary" />
                <span className="font-black text-[9px] uppercase tracking-widest text-slate-600 leading-none">Protocol Active</span>
            </Badge>
            <Button onClick={() => { setEditingPatient(null); setShowPatientForm(true); }} className="font-black uppercase tracking-widest shadow-xl shadow-primary/30 h-11 px-8 rounded-2xl leading-none">
                <PlusCircle className="mr-2 h-4 w-4"/>INDEX NEW CASE
            </Button>
        </div>
      </div>
      
      {showPatientForm && (
        <Suspense fallback={<div className="p-10 flex justify-center"><Loader /></div>}>
            <Card className="border-none shadow-2xl rounded-[2.5rem] overflow-hidden bg-white animate-in slide-in-from-top-4 duration-500">
                <CardHeader className="bg-slate-800 text-white p-8">
                    <CardTitle className="text-sm font-black uppercase tracking-widest leading-none">Case Entry Terminal</CardTitle>
                </CardHeader>
                <CardContent className="p-8">
                    <PatientForm
                        onSubmit={handleAddOrEditPatient}
                        onFinished={() => { setShowPatientForm(false); setEditingPatient(null); }}
                        faliyas={settings.faliyas || []}
                        patientToEdit={editingPatient || initialPatientData}
                        commonDiseases={['Hepatitis B', 'Hepatitis C']}
                    />
                </CardContent>
            </Card>
        </Suspense>
      )}

      <Accordion type="multiple" defaultValue={["patients"]} className="w-full space-y-6">
        <AccordionItem value="patients" className="border-none">
            <Card className="border-none shadow-xl rounded-[2.5rem] overflow-hidden bg-white">
                <AccordionTrigger className="p-8 hover:no-underline hover:bg-slate-50 transition-all group">
                    <div className="flex items-center gap-4 text-left">
                        <div className="h-14 w-14 rounded-2xl bg-primary/10 flex items-center justify-center text-primary border border-primary/20 shadow-inner group-data-[state=open]:bg-primary group-data-[state=open]:text-white transition-colors">
                            <ClipboardList className="h-8 w-8" />
                        </div>
                        <div className="flex flex-col">
                            <CardTitle className="text-2xl font-black uppercase tracking-tight text-slate-800 group-data-[state=open]:text-primary leading-none">Active Case ledger</CardTitle>
                            <CardDescription className="text-xs font-bold uppercase tracking-widest text-slate-400 mt-2 leading-none">Total Registered Hepatitis Population</CardDescription>
                        </div>
                    </div>
                </AccordionTrigger>
                <AccordionContent className="p-0">
                    <div className="p-8 pt-0 space-y-6">
                        <div className="relative w-full md:w-96">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                            <Input 
                                placeholder="Search Index cases..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="pl-10 h-11 bg-slate-50 border-none font-bold text-xs rounded-xl shadow-inner placeholder:text-slate-400"
                            />
                        </div>
                        <div className="overflow-x-auto border border-slate-100 rounded-2xl shadow-inner text-left">
                            <Table>
                                <TableHeader className="bg-slate-50">
                                    <TableRow className="h-12 hover:bg-transparent">
                                        <TableHead className="w-24 text-center font-black text-[9px] text-slate-500 uppercase border-r">IDENT ID</TableHead>
                                        <TableHead className="font-black text-[9px] uppercase border-r min-w-[200px] text-left">PATIENT ENTITY</TableHead>
                                        <TableHead className="text-center font-black text-[9px] uppercase border-r">DIAGNOSIS</TableHead>
                                        <TableHead className="text-right font-black text-[9px] uppercase pr-8">MANAGE</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody className="bg-white">
                                    {filteredPatients.length > 0 ? filteredPatients.map(p => (
                                        <TableRow key={p.id} className="h-14 hover:bg-primary/5 transition-colors border-slate-50 group text-left">
                                            <TableCell className="text-center font-mono text-[9px] font-bold text-primary border-r leading-none">{p.patientId}</TableCell>
                                            <TableCell className="border-r">
                                                <div className="flex items-center gap-3 text-left">
                                                    <div className="h-8 w-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-400 group-hover:text-primary transition-colors">
                                                        <User className="h-4 w-4" />
                                                    </div>
                                                    <div className="flex flex-col text-left">
                                                        <span className="font-black text-xs uppercase text-slate-800 leading-none" onClick={() => setViewingPatient(p)}>{p.name}</span>
                                                        <span className="text-[8px] font-bold text-slate-400 mt-1 uppercase tracking-tighter leading-none">{p.faliya} | {p.mobile}</span>
                                                    </div>
                                                </div>
                                            </TableCell>
                                            <TableCell className="text-center border-r font-mono text-[10px] font-bold text-slate-600 leading-none">{(p.dateOfResult || p.dateOfDiagnosis) ? format(parseISO((p.dateOfResult || p.dateOfDiagnosis) as string), 'dd-MM-yy') : 'N/A'}</TableCell>
                                            <TableCell className="text-right pr-6">
                                                <div className="flex justify-end gap-1">
                                                    <Button variant="ghost" size="icon" className="h-8 w-8 text-primary hover:bg-primary/10 rounded-full" onClick={() => setViewingPatient(p)}><Eye className="h-4 w-4"/></Button>
                                                    <DropdownMenu>
                                                        <DropdownMenuTrigger asChild>
                                                            <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-400 hover:bg-slate-100 rounded-full"><MoreHorizontal className="h-4 w-4"/></Button>
                                                        </DropdownMenuTrigger>
                                                        <DropdownMenuContent align="end" className="rounded-xl border-none shadow-2xl">
                                                            <DropdownMenuItem onClick={() => handleVoucherExport(p)} className="font-bold text-xs uppercase tracking-tight text-primary"><FileDown className="mr-2 h-4 w-4"/>Download Voucher</DropdownMenuItem>
                                                            <DropdownMenuItem onClick={() => { setEditingPatient(p); setShowPatientForm(true); }} className="font-bold text-xs uppercase tracking-tight"><Edit className="mr-2 h-4 w-4 text-blue-600"/>Edit Record</DropdownMenuItem>
                                                            <DropdownMenuItem onClick={() => setReportingDeathFor(p)} className="font-bold text-xs uppercase tracking-tight text-rose-600"><Skull className="mr-2 h-4 w-4"/>Report Mortality</DropdownMenuItem>
                                                            <Separator className="my-1"/>
                                                            <AlertDialog>
                                                                <AlertDialogTrigger asChild>
                                                                    <div className="relative flex cursor-default select-none items-center gap-2 rounded-sm px-2 py-1.5 text-xs outline-none transition-colors focus:bg-accent focus:text-accent-foreground text-destructive font-black uppercase w-full">
                                                                        <Trash2 className="mr-2 h-4 w-4"/>Purge Case
                                                                    </div>
                                                                </AlertDialogTrigger>
                                                                <AlertDialogContent className="rounded-3xl border-none shadow-2xl">
                                                                    <AlertDialogHeader><AlertDialogTitle className="font-black uppercase text-destructive tracking-tighter text-xl leading-none text-left">Purge Registry Record?</AlertDialogTitle><AlertDialogDescription className="font-bold text-slate-600 pt-2 leading-relaxed text-left">Permanently erase medical evidence for <span className="text-slate-900 font-black">"{p.name}"</span>?</AlertDialogDescription></AlertDialogHeader>
                                                                    <AlertDialogFooterModal><AlertDialogCancel className="font-bold rounded-xl">Cancel</AlertDialogCancel><AlertDialogAction onClick={() => handleDeletePatient(p.id)} className="bg-destructive font-black rounded-xl uppercase text-[10px] leading-none">COMMIT PURGE</AlertDialogAction></AlertDialogFooterModal>
                                                                </AlertDialogContent>
                                                            </AlertDialog>
                                                        </DropdownMenuContent>
                                                    </DropdownMenu>
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    )) : (
                                        <TableRow><TableCell colSpan={4} className="text-center py-20 italic opacity-20 uppercase font-black tracking-[0.2em] text-xs">Registry Index Empty</TableCell></TableRow>
                                    )}
                                </TableBody>
                            </Table>
                        </div>
                    </div>
                </AccordionContent>
            </Card>
        </AccordionItem>

        <AccordionItem value="contacts" className="border-none">
            <Card className="border-none shadow-xl rounded-[2.5rem] overflow-hidden bg-white">
                <AccordionTrigger className="p-8 hover:no-underline hover:bg-slate-50 transition-all group">
                     <div className="flex items-center gap-4 text-left">
                        <div className="h-14 w-14 rounded-2xl bg-accent/10 flex items-center justify-center text-accent border border-accent/20 shadow-inner group-data-[state=open]:bg-accent group-data-[state=open]:text-white transition-colors">
                            <Activity className="h-8 w-8" />
                        </div>
                        <div className="flex flex-col">
                            <CardTitle className="text-2xl font-black uppercase tracking-tight text-slate-800 group-data-[state=open]:text-accent leading-none">Surveillance Register</CardTitle>
                            <CardDescription className="text-xs font-bold uppercase tracking-widest text-slate-400 mt-2 leading-none">Contact Vaccination Tracking & Pass Management</CardDescription>
                        </div>
                    </div>
                </AccordionTrigger>
                <AccordionContent className="p-8 pt-0">
                    <div className="space-y-8">
                        <div className="p-6 bg-slate-50 rounded-[2rem] border-2 border-slate-100 shadow-inner text-left">
                            <h3 className="font-black text-[10px] uppercase tracking-[0.2em] text-slate-500 mb-4 flex items-center gap-2">
                                <span className="h-2 w-2 bg-primary rounded-full animate-pulse" /> 1. Select Focus Case
                            </h3>
                            <Popover open={popoverOpen} onOpenChange={setPopoverOpen}>
                                <PopoverTrigger asChild>
                                    <Button variant="outline" role="combobox" className="w-full md:w-1/2 justify-between mt-2 h-12 rounded-2xl border-2 border-slate-200 bg-white font-black uppercase text-xs shadow-sm">
                                        {activePatientId ? patientOptions.find(p => p.value === activePatientId)?.label : "CHOOSE INDEX CASE..."}
                                        <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                                    </Button>
                                </PopoverTrigger>
                                <PopoverContent className="w-[--radix-popover-trigger-width] p-0 border-none shadow-2xl rounded-2xl">
                                    <Command className="rounded-2xl">
                                        <CommandInput placeholder="Filter by Name/Area..." className="h-11 font-bold text-xs" />
                                        <CommandList>
                                            <CommandEmpty className="py-6 text-xs font-bold uppercase text-slate-400 text-center">No matching entity found</CommandEmpty>
                                            <CommandGroup className="font-black text-[9px] uppercase tracking-widest text-slate-400">
                                                {patientOptions.map((option) => (
                                                    <CommandItem key={option.value} value={option.label} onSelect={() => handlePatientSelect(option.value)} className="h-10 cursor-pointer">
                                                        <Check className={cn("mr-2 h-4 w-4", activePatientId === option.value ? "opacity-100" : "opacity-0")} />
                                                        {option.label}
                                                    </CommandItem>
                                                ))}
                                            </CommandGroup>
                                        </CommandList>
                                    </Command>
                                </PopoverContent>
                            </Popover>
                        </div>

                        {activePatientId ? (
                        <div className="space-y-6 animate-in fade-in slide-in-from-top-4 duration-500 text-left">
                            <div className="flex flex-col sm:flex-row justify-between items-center gap-4 px-2">
                                <div className="space-y-1">
                                    <h4 className="font-black text-[10px] uppercase tracking-[0.2em] text-accent">Surveillance Log for:</h4>
                                    <p className="text-2xl font-black uppercase tracking-tight text-slate-800 leading-none">{patients.find(p => p.id === activePatientId)?.name}</p>
                                </div>
                                <div className="flex items-center gap-4 bg-white p-2 rounded-2xl shadow-sm border border-slate-100">
                                    <div className="flex items-center space-x-2 px-2">
                                        <Switch id="edit-mode" checked={isEditingContacts} onCheckedChange={setIsEditingContacts} className="scale-75" />
                                        <Label htmlFor="edit-mode" className="text-[9px] font-black uppercase tracking-widest text-slate-500">LOCK/UNLOCK</Label>
                                    </div>
                                    <div className="w-px h-8 bg-slate-100" />
                                    <Button onClick={() => setEditingContact({} as HepatitisBContact)} className="font-black uppercase tracking-widest text-[9px] h-9 px-6 shadow-md shadow-primary/20"><PlusCircle className="mr-2 h-3.5 w-3.5" />REGISTER CONTACT</Button>
                                </div>
                            </div>

                            <div className="overflow-x-auto border border-slate-100 rounded-3xl shadow-xl bg-white text-left">
                                <Table>
                                    <TableHeader className="bg-slate-800">
                                        <TableRow className="h-12 hover:bg-transparent text-left">
                                            <TableHead className="font-black text-[9px] uppercase text-white border-r border-white/5">CONTACT ENTITY</TableHead>
                                            <TableHead className="text-center font-black text-[9px] uppercase text-white border-r border-white/5">VACCINE STATUS</TableHead>
                                            <TableHead className="font-black text-[9px] uppercase text-white border-r border-white/5">VACCINATION PASS</TableHead>
                                            <TableHead className="text-right font-black text-[9px] uppercase text-white pr-8">ACTIONS</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                    {contactsForActivePatient.length > 0 ? contactsForActivePatient.map(contact => (
                                        <TableRow key={contact.id} className="h-16 hover:bg-slate-50 transition-colors border-slate-50">
                                            <TableCell className="border-r border-slate-50">
                                                <div className="flex flex-col">
                                                    <span className="font-black text-xs uppercase text-slate-800">{contact.name}</span>
                                                    <span className="text-[8px] font-bold text-slate-400 uppercase tracking-widest mt-1.5 leading-none">{contact.relation} | {contact.age} YRS | {contact.gender}</span>
                                                </div>
                                            </TableCell>
                                            <TableCell className="text-center border-r border-slate-50">
                                                <Badge className={cn(
                                                    "font-black text-[9px] uppercase px-3 border-none h-5 leading-none",
                                                    contact.vaccineTaken === 'Yes' ? "bg-green-600 text-white shadow-sm" : "bg-red-500 text-white shadow-sm"
                                                )}>
                                                    {contact.vaccineTaken === 'Yes' ? 'IMMUNIZED' : 'EXCLUDED'}
                                                </Badge>
                                                {contact.vaccineTaken === 'No' && <p className="text-[7px] font-black uppercase text-slate-400 mt-1 leading-none">REASON: {contact.reasonNotTaken}</p>}
                                            </TableCell>
                                            <TableCell className="text-center border-r border-slate-50">
                                                {contact.vaccineTaken === 'Yes' ? (
                                                    contact.certificateUri ? (
                                                        <DropdownMenu>
                                                            <DropdownMenuTrigger asChild>
                                                                <Button variant="ghost" className="h-10 w-full flex flex-col gap-1 hover:bg-primary/5 group">
                                                                    <BadgeCheck className="h-4 w-4 text-green-600 group-hover:scale-110 transition-transform" />
                                                                    <span className="text-[7px] font-black text-green-600 uppercase tracking-widest">VIEW PASS</span>
                                                                </Button>
                                                            </DropdownMenuTrigger>
                                                            <DropdownMenuContent align="center" className="rounded-xl border-none shadow-2xl">
                                                                <DropdownMenuItem onClick={() => window.open(contact.certificateUri, '_blank')} className="font-bold text-xs uppercase"><Eye className="mr-2 h-4 w-4"/>Digital View</DropdownMenuItem>
                                                                <DropdownMenuItem onClick={() => {
                                                                    const link = document.createElement('a');
                                                                    link.href = contact.certificateUri!;
                                                                    link.download = `VaxPass_${contact.name.replace(/\s/g, '_')}.pdf`;
                                                                    link.click();
                                                                }} className="font-bold text-xs uppercase"><FileDown className="mr-2 h-4 w-4 text-primary"/>Download PDF</DropdownMenuItem>
                                                            </DropdownMenuContent>
                                                        </DropdownMenu>
                                                    ) : <Button size="sm" variant="outline" className="h-7 text-[8px] font-black uppercase border-2 border-primary/20 text-primary hover:bg-primary/5 rounded-lg" onClick={() => setGeneratingCertFor(contact)}>GENERATE PASS</Button>
                                                ) : (
                                                    <span className="text-[8px] font-black text-slate-300 uppercase tracking-widest">NOT APPLICABLE</span>
                                                )}
                                            </TableCell>
                                            <TableCell className="text-right pr-6">
                                                <div className="flex justify-end gap-1">
                                                    {isEditingContacts && (
                                                        <>
                                                            <Button variant="ghost" size="icon" className="h-8 w-8 text-blue-600 hover:bg-blue-50 rounded-full" onClick={() => setEditingContact(contact)}><Edit className="h-4 w-4" /></Button>
                                                            <AlertDialog>
                                                                <AlertDialogTrigger asChild>
                                                                    <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:bg-destructive/10 rounded-full"><Trash2 className="h-4 w-4" /></Button>
                                                                </AlertDialogTrigger>
                                                                <AlertDialogContent className="rounded-3xl border-none shadow-2xl">
                                                                    <AlertDialogHeader><AlertDialogTitle className="font-black uppercase text-destructive tracking-tighter">Remove Contact Record?</AlertDialogTitle><AlertDialogDescription className="font-bold text-slate-600 pt-2 leading-relaxed">Permanently erase surveillance data for <span className="text-slate-900 font-black">"{contact.name}"</span>?</AlertDialogDescription></AlertDialogHeader>
                                                                    <AlertDialogFooterModal><AlertDialogCancel className="font-bold rounded-xl">Cancel</AlertDialogCancel><AlertDialogAction onClick={() => updateHepatitisBContacts(contacts.filter(c => c.id !== contact.id))} className="bg-destructive font-black rounded-xl uppercase text-[10px] leading-none">PURGE</AlertDialogAction></AlertDialogFooterModal>
                                                                </AlertDialogContent>
                                                            </AlertDialog>
                                                        </>
                                                    )}
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    )) : (
                                        <TableRow><TableCell colSpan={4} className="text-center py-20 italic opacity-20 uppercase font-black tracking-[0.2em] text-xs leading-none">No Surveillance Data Points Logged</TableCell></TableRow>
                                    )}
                                    </TableBody>
                                </Table>
                            </div>
                        </div>
                        ) : (
                            <div className="flex flex-col items-center justify-center py-32 opacity-20 border-2 border-dashed border-slate-200 rounded-[2.5rem] text-left">
                                <Activity className="h-16 w-16 mb-4 text-slate-400" />
                                <p className="font-black text-xl uppercase tracking-widest text-slate-400">Initialize Index Case Selection</p>
                            </div>
                        )}
                    </div>
                </AccordionContent>
            </Card>
        </AccordionItem>
      </Accordion>
      
      <div className="text-center py-10 opacity-20">
            <p className="text-[10px] font-black uppercase tracking-[0.5em] leading-none">AAM National Viral Hepatitis Register Active</p>
      </div>

      {viewingPatient && (
        <Suspense fallback={null}>
          <PatientDetailsDialog patient={viewingPatient} open={!!viewingPatient} onOpenChange={() => setViewingPatient(null)} />
        </Suspense>
      )}

      {editingContact !== null && (
        <Dialog open={!!editingContact} onOpenChange={() => setEditingContact(null)}>
            <ContactForm onSave={handleSaveContact} onCancel={() => setEditingContact(null)} contactToEdit={editingContact} />
        </Dialog>
      )}
      
      {generatingCertFor && (
        <CertificateForm contact={generatingCertFor} onCancel={() => setGeneratingCertFor(null)} onSave={(certData) => handleSaveCertificate(generatingCertFor.id, certData)} />
      )}

      {reportingDeathFor && (
        <Dialog open={!!reportingDeathFor} onOpenChange={() => setReportingDeathFor(null)}>
            <MortalityForm patient={reportingDeathFor} onSave={handleMortalitySave} onCancel={() => setReportingDeathFor(null)} />
        </Dialog>
      )}

    </div>
  );
}
