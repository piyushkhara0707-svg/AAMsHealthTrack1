
"use client";

import React, { useState, useEffect, useMemo, Suspense, lazy } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import type { Patient, Faliya, Table7Form as Table7FormType, TASSurveyFamilyMember, Gender } from '@/lib/types';
import { format, getYear, getMonth, addDays, parseISO, isValid } from 'date-fns';
import { 
    CheckCircle, 
    AlertCircle, 
    PlusCircle, 
    Trash2, 
    X, 
    FileDown, 
    FileSpreadsheet, 
    FileText, 
    FileCode, 
    ArrowLeft, 
    Save, 
    Eye, 
    Edit, 
    MoreHorizontal, 
    Users, 
    CheckCheck, 
    ShieldCheck, 
    ClipboardList, 
    Activity, 
    Beaker, 
    TrendingUp, 
    Search, 
    User,
    UserPlus,
    AlertTriangle,
    CheckCircle2,
    History,
    FileSignature,
    Check,
    ListChecks,
    ClipboardPen,
    SearchCheck,
    Skull
} from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { 
    AlertDialog, 
    AlertDialogAction, 
    AlertDialogCancel, 
    AlertDialogContent, 
    AlertDialogDescription, 
    AlertDialogFooter as AlertDialogFooterComponent, 
    AlertDialogHeader, 
    AlertDialogTitle, 
    AlertDialogTrigger 
} from "@/components/ui/alert-dialog";
import { 
    Dialog, 
    DialogContent, 
    DialogHeader, 
    DialogTitle as DialogTitleModal, 
    DialogDescription,
    DialogFooter 
} from '@/components/ui/dialog';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { useAppContext } from '@/context/app-context';
import { useTrash } from '@/hooks/use-trash';
import SetupScreen from '@/components/setup-screen';
import Link from 'next/link';
import { Loader } from '@/components/loader';
import { Separator } from '@/components/ui/separator';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { addFontAndSet } from '@/lib/fonts/PTSans-Regular-normal';

const PatientForm = lazy(() => import('@/components/patient-form').then(module => ({ default: module.PatientForm })));
const PatientDetailsDialog = lazy(() => import('@/components/patient-details-dialog').then(module => ({ default: module.PatientDetailsDialog })));
const Table7Form = lazy(() => import('@/components/table-7-form').then(module => ({ default: module.Table7Form })));

const currentYear = getYear(new Date());
const years = Array.from({ length: 10 }, (_, i) => (currentYear - i).toString());
const months = Array.from({ length: 12 }, (_, i) => ({
  value: i.toString(),
  label: format(new Date(0, i), 'MMMM'),
}));

const FamilyMemberMiniForm = ({ onSave, onCancel }: { onSave: (m: Omit<TASSurveyFamilyMember, 'id'>) => void, onCancel: () => void }) => {
    const [name, setName] = useState('');
    const [age, setAge] = useState('');
    const [gender, setGender] = useState<Gender>('Male');
    const [nbsCollected, setNbsCollected] = useState<'Yes' | 'No'>('Yes');
    const [nbsResult, setNbsResult] = useState<'Positive' | 'Negative' | 'Pending'>('Pending');

    return (
        <div className="space-y-4 p-4 bg-slate-50 rounded-2xl border-2 border-slate-100">
            <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1"><Label className="text-[10px] font-black uppercase">Member Name</Label><Input value={name} onChange={e => setName(e.target.value)} className="h-9 font-bold" /></div>
                <div className="space-y-1"><Label className="text-[10px] font-black uppercase">Age</Label><Input type="number" value={age} onChange={e => setAge(e.target.value)} className="h-9 font-bold" /></div>
            </div>
            <div className="grid grid-cols-3 gap-4">
                <div className="space-y-1">
                    <Label className="text-[10px] font-black uppercase">Gender</Label>
                    <Select value={gender} onValueChange={(v: any) => setGender(v)}><SelectTrigger className="h-9 font-bold"><SelectValue/></SelectTrigger><SelectContent><SelectItem value="Male">MALE</SelectItem><SelectItem value="Female">FEMALE</SelectItem><SelectItem value="Other">OTHER</SelectItem></SelectContent></Select>
                </div>
                <div className="space-y-1">
                    <Label className="text-[10px] font-black uppercase">NBS Sync</Label>
                    <Select value={nbsCollected} onValueChange={(v: any) => setNbsCollected(v)}><SelectTrigger className="h-9 font-bold"><SelectValue/></SelectTrigger><SelectContent><SelectItem value="Yes">COLLECTED</SelectItem><SelectItem value="No">PENDING</SelectItem></SelectContent></Select>
                </div>
                <div className="space-y-1">
                    <Label className="text-[10px] font-black uppercase">NBS Result</Label>
                    <Select value={nbsResult} onValueChange={(v: any) => setNbsResult(v)} disabled={nbsCollected === 'No'}><SelectTrigger className="h-9 font-bold"><SelectValue/></SelectTrigger><SelectContent><SelectItem value="Pending">PENDING</SelectItem><SelectItem value="Positive">POSITIVE</SelectItem><SelectItem value="Negative">NEGATIVE</SelectItem></SelectContent></Select>
                </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
                <Button variant="ghost" size="sm" onClick={onCancel} className="font-bold text-[10px] uppercase">Cancel</Button>
                <Button size="sm" onClick={() => onSave({ name, age: Number(age), gender, address: '', nbsCollected, nbsResult })} className="font-black text-[10px] uppercase px-6">Commit Member</Button>
            </div>
        </div>
    )
}

export default function FilariaRegisterPage() {
  const { settings, isInitialSetup, updateFilariaPatients, updateFilariaReports, updateSettings } = useAppContext();
  const { addToTrash } = useTrash();
  const [patients, setPatients] = useState<Patient[]>([]);
  const [reports, setReports] = useState<any[]>([]);
  const [isDataLoaded, setIsDataLoaded] = useState(false);
  const [selectedYear, setSelectedYear] = useState<string>(currentYear.toString());
  const [selectedMonth, setSelectedMonth] = useState<string>(getMonth(new Date()).toString());
  const [casesFound, setCasesFound] = useState<string>('no');
  const [showPatientForm, setShowPatientForm] = useState(false);
  const [editingPatient, setEditingPatient] = useState<Patient | null>(null);
  const [viewingPatient, setViewingPatient] = useState<Patient | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [addingFamilyToId, setAddingFamilyToId] = useState<string | null>(null);
  const [fillingTable7For, setFillingTable7For] = useState<Patient | null>(null);
  
  const { toast } = useToast();
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    setPatients(settings.filariaPatients || []);
    setReports(settings.filariaReports || []);
    setIsDataLoaded(true);
  }, [settings.filariaPatients, settings.filariaReports]);

  // Deep-link auto-open
  useEffect(() => {
    const followUpId = searchParams.get('followUpId');
    if (followUpId && patients.length > 0) {
        const patient = patients.find(p => p.id === followUpId);
        if (patient) {
            setEditingPatient(patient);
            setShowPatientForm(true);
            const newUrl = window.location.pathname;
            window.history.replaceState({}, '', newUrl);
        }
    }
  }, [searchParams, patients]);

  const table7InitialData = useMemo(() => {
    if (!fillingTable7For) return undefined;
    return {
        studentName: fillingTable7For.name,
        age: String(fillingTable7For.ageAtIdentification || ''),
        sex: fillingTable7For.gender,
        presentAddress: fillingTable7For.address,
        fatherName: fillingTable7For.headOfFamily,
        ictDate: fillingTable7For.dateOfResult || fillingTable7For.dateOfDiagnosis || new Date().toISOString(),
    };
  }, [fillingTable7For]);

  const sortedReports = useMemo(() => {
    if (!reports || !settings.aamCentreId) return [];
    return [...reports]
        .filter(r => r.aamCentreId === settings.aamCentreId)
        .sort((a,b) => (Number(b.year) - Number(a.year)) || (Number(b.month) - Number(a.month)));
  }, [reports, settings.aamCentreId]);
  
  const positivePatients = useMemo(() => {
    let list = (patients || []).filter(p => p.disease === 'Filaria');
    if (searchTerm) {
        const term = searchTerm.toLowerCase();
        list = list.filter(p => p.name.toLowerCase().includes(term) || (p.patientId && p.patientId.toLowerCase().includes(term)));
    }
    return list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [patients, searchTerm]);

  const handleMasterSave = () => {
    updateFilariaPatients(patients);
    updateFilariaReports(reports);
    toast({ title: "Register Synced", description: "All Filaria data committed to master terminal." });
  };
  
  const handleNoCasesSubmit = () => {
    if (!settings.aamCentreId) return;
    const year = parseInt(selectedYear);
    const month = parseInt(selectedMonth);
    const reportId = `rep-filaria-${year}-${month}-${settings.aamCentreId}`;

    const exists = reports.find(r => r.id === reportId);
    if (exists) {
        toast({ title: 'Report Already Exists', description: `A report for ${months[month].label} ${year} is already on file.` });
        return;
    }

    const newReport = {
      id: reportId,
      year,
      month,
      casesFound: false,
      aamCentreId: settings.aamCentreId,
      aamCentreName: settings.aamCentreName,
    };
    
    updateFilariaReports([...reports, newReport]);
    toast({ title: 'Nil Report Committed' });
  };

  const handleReportSelection = () => {
    if (casesFound === 'no') {
      handleNoCasesSubmit();
    } else {
       setEditingPatient(null);
       setShowPatientForm(true);
    }
  };
  
  const handleAddOrEditPatient = (patientData: Omit<Patient, "id" | "records" | "createdAt" | "caseId">) => {
    if (!settings.aamCentreId || !patientData.dateOfResult) return;
    
    const treatmentDate = parseISO(patientData.dateOfResult as unknown as string);
    const treatmentYear = getYear(treatmentDate);

    if (editingPatient) {
        const updatedPatients = patients.map(p => p.id === editingPatient.id ? {...editingPatient, ...patientData} : p);
        updateFilariaPatients(updatedPatients as Patient[]);
        toast({ title: "Base Record Saved" });
    } else {
        const yearPatients = patients.filter(p => 
            p.disease === 'Filaria' &&
            p.dateOfResult &&
            getYear(parseISO(p.dateOfResult)) === treatmentYear
        );
        const nextCaseId = (yearPatients.length + 1).toString();

        const newPatient: Patient = {
          ...patientData,
          id: `filaria-${Date.now()}`,
          caseId: nextCaseId,
          patientId: `${settings.aamCentreId.substring(0,3).toUpperCase()}-FL-${treatmentYear}-${String(nextCaseId).padStart(4, '0')}`,
          createdAt: new Date().toISOString(),
          records: [],
          disease: 'Filaria',
          status: 'On Treatment',
          aamCentreId: settings.aamCentreId,
          aamCentreName: settings.aamCentreName,
          phc: settings.phcName,
          filariaPositiveFormFilled: false,
          table7FormFilled: false,
          familyMembers: []
        } as Patient;
        
        updateFilariaPatients([newPatient, ...patients]);

        const reportYear = getYear(treatmentDate);
        const reportMonth = getMonth(treatmentDate);
        const reportId = `rep-filaria-${reportYear}-${reportMonth}-${settings.aamCentreId}`;

        const allReports = [...reports];
        let reportIndex = allReports.findIndex(r => r.id === reportId);
        
        if (reportIndex !== -1) {
            allReports[reportIndex] = {
                ...allReports[reportIndex],
                casesFound: true,
                patientIds: [...(allReports[reportIndex].patientIds || []), newPatient.id],
            };
        } else {
            allReports.push({
                id: reportId,
                year: reportYear,
                month: reportMonth,
                casesFound: true,
                patientIds: [newPatient.id],
                aamCentreId: settings.aamCentreId,
                aamCentreName: settings.aamCentreName,
            });
        }
        updateFilariaReports(allReports);
        toast({ title: "Patient Recorded", description: `${newPatient.name} indexed successfully.` });
    }
    setShowPatientForm(false);
    setEditingPatient(null);
  };

  const handleAddFamilyMember = (patientId: string, memberData: Omit<TASSurveyFamilyMember, 'id'>) => {
    const updatedPatients = patients.map(p => {
        if (p.id === patientId) {
            const newMember = { ...memberData, id: `fam-${Date.now()}` };
            return { ...p, familyMembers: [...(p.familyMembers || []), newMember] };
        }
        return p;
    });
    updateFilariaPatients(updatedPatients);
    setAddingFamilyToId(null);
    toast({ title: "Member Saved Separately" });
  };

  const handleDeleteFamilyMember = (patientId: string, memberId: string) => {
    const updatedPatients = patients.map(p => {
        if (p.id === patientId) {
            return { ...p, familyMembers: (p.familyMembers || []).filter(m => m.id !== memberId) };
        }
        return p;
    });
    updateFilariaPatients(updatedPatients);
    toast({ title: "Member Purged", variant: 'destructive' });
  };

  const handleSaveTable7 = (data: Table7FormType) => {
    const newForm = { ...data, id: fillingTable7For?.id || `t7-${Date.now()}`};
    const updatedForms = [...(settings.table7Forms || []).filter(f => f.id !== newForm.id), newForm];
    
    updateSettings({ ...settings, table7Forms: updatedForms });
    
    const updatedPatients = patients.map(p => p.id === fillingTable7For?.id ? {...p, table7FormFilled: true} : p);
    updateFilariaPatients(updatedPatients);
    
    toast({ title: 'Table-7 Register Updated'});
    setFillingTable7For(null);
  }

  const handleDeletePatient = (patientId: string) => {
    const patientToDelete = patients.find(p => p.id === patientId);
    if (patientToDelete) {
        addToTrash({
            id: patientToDelete.id,
            dataType: 'filariaPatients',
            aamCentreId: settings.aamCentreId!,
            data: patientToDelete
        });
    }
    const updatedPatients = patients.filter(p => p.id !== patientId);
    updateFilariaPatients(updatedPatients);
    
    const updatedReports = reports.map(report => ({
        ...report,
        patientIds: report.patientIds?.filter((pid: string) => pid !== patientId) || []
    }));
    updateFilariaReports(updatedReports);
    toast({ title: 'Full Case Purged', variant: 'destructive' });
  };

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
    doc.text(`Official Clinical Protocol | PHC: ${settings.phcName}`, pageWidth / 2, 21, { align: 'center' });

    doc.setFontSize(16).setFont('helvetica', 'bold').setTextColor(0);
    doc.text("FILARIA CLINICAL VOUCHER", pageWidth / 2, 32, { align: 'center' });

    doc.setFontSize(12).setFont('helvetica', 'bold');
    doc.text(`IDENT ID: ${patient.patientId || 'PENDING SYNC'}`, 15, 42);
    doc.setDrawColor(200);
    doc.line(15, 45, pageWidth - 15, 45);

    (doc as any).autoTable({
        startY: 50,
        margin: { left: 15, right: 15 },
        body: [
            ['Patient Name', patient.name.toUpperCase()],
            ['Clinical Category', 'FILARIA SURVEILLANCE'],
            ['Age / Gender', `${patient.ageAtIdentification || 'N/A'} Yrs / ${patient.gender}`],
            ['Diagnosis Date', patient.dateOfResult ? format(parseISO(patient.dateOfResult), 'PPP') : 'N/A'],
            ['Residential Faliya', (patient.faliya || 'N/A').toUpperCase()],
            ['Complete Address', (patient.address || 'N/A').toUpperCase()],
            ['Current System Status', (patient.status || 'ON TREATMENT').toUpperCase()],
            ['Protocol Status', `${patient.filariaPositiveFormFilled ? 'FORM OK' : 'FORM PENDING'} | ${patient.table7FormFilled ? 'T7 OK' : 'T7 PENDING'}`],
        ],
        theme: 'grid',
        styles: { font: 'helvetica', fontSize: 10, cellPadding: 4 },
        columnStyles: { 0: { fontStyle: 'bold', cellWidth: 50, fillColor: [245, 247, 250] } }
    });

    const finalY = doc.internal.pageSize.getHeight() - 30;
    doc.setFontSize(9).setFont('helvetica', 'bold');
    doc.text("Signature of Staff", 25, finalY, { align: 'center' });
    doc.text("Signature of CHO", pageWidth / 2, finalY, { align: 'center' });
    doc.text("Medical Officer", pageWidth - 25, finalY, { align: 'center' });

    const footerText = `System Generated Record Audit | ${format(new Date(), 'PPP p')}`;
    doc.setFontSize(7).setTextColor(150);
    doc.text(footerText, pageWidth - 15, pageHeight - 15, { align: 'right' });

    doc.save(`FILARIA_VOUCHER_${patient.name.replace(/\s/g, '_')}.pdf`);
    toast({ title: 'Voucher Exported' });
  };

  const initialFilariaPatient = useMemo(() => ({ disease: 'Filaria' } as Patient), []);

  if (isInitialSetup || !isDataLoaded) return <SetupScreen />;

  return (
    <div className="flex-1 space-y-6 p-4 md:p-8 pt-6 bg-slate-50/30 overflow-x-hidden max-w-full min-h-screen">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-2">
        <div className="flex items-center gap-4">
            <Button variant="default" size="lg" className="h-12 w-12 p-0 shadow-lg" onClick={() => router.back()}>
                <ArrowLeft className="h-6 w-6" />
            </Button>
            <div className="flex flex-col">
                <h2 className="text-3xl font-black tracking-tighter uppercase text-slate-800 leading-none">Filaria Command</h2>
                <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.3em] opacity-60 mt-0.5 leading-none">Protocol Compliance & Surveillance Terminal</p>
            </div>
        </div>
        <div className="flex gap-2 w-full md:w-auto">
            <Badge variant="outline" className="h-11 px-4 border-2 border-primary/20 bg-white flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-primary" />
                <span className="font-black text-[10px] uppercase tracking-widest text-slate-600">Protocol v5.8 Active Sync</span>
            </Badge>
            <Button size="lg" className="font-black uppercase tracking-widest shadow-xl shadow-primary/30 h-11 px-8 rounded-2xl leading-none" onClick={handleMasterSave}>
                <Save className="mr-2 h-4 w-4" /> COMMIT ALL DATA
            </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Link href="/tas-program-register" className="group">
                <Card className="hover:shadow-xl hover:-translate-y-1 transition-all border-none shadow-md rounded-[2rem] overflow-hidden bg-white h-full">
                    <CardHeader className="bg-primary/5 group-hover:bg-primary/10 transition-colors p-6">
                        <div className="flex items-center gap-4">
                            <div className="h-12 w-12 rounded-xl bg-primary/10 flex items-center justify-center text-primary border border-primary/20 shadow-inner">
                                <Users className="h-6 w-6" />
                            </div>
                            <div>
                                <CardTitle className="text-lg font-black uppercase tracking-tight text-slate-800">TAS Program Terminal</CardTitle>
                                <CardDescription className="text-[9px] font-bold uppercase tracking-widest text-slate-500">Transmission Assessment Survey Register</CardDescription>
                            </div>
                        </div>
                    </CardHeader>
                </Card>
            </Link>
             <Link href="/table-7-form" className="group">
                <Card className="hover:shadow-xl hover:-translate-y-1 transition-all border-none shadow-md rounded-[2rem] overflow-hidden bg-white h-full">
                    <CardHeader className="bg-accent/5 group-hover:bg-accent/10 transition-colors p-6">
                        <div className="flex items-center gap-4">
                            <div className="h-12 w-12 rounded-xl bg-accent/10 flex items-center justify-center text-accent border border-accent/20 shadow-inner">
                                <CheckCheck className="h-6 w-6" />
                            </div>
                            <div>
                                <CardTitle className="text-lg font-black uppercase tracking-tight text-slate-800">Table No. 7 Ledger</CardTitle>
                                <CardDescription className="text-[9px] font-bold uppercase tracking-widest text-slate-500">Historical Movement Register for ICT Subjects</CardDescription>
                            </div>
                        </div>
                    </CardHeader>
                </Card>
            </Link>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
        <div className="xl:col-span-3 space-y-8 text-left">
            <Card className="border-none shadow-2xl rounded-[2rem] overflow-hidden bg-white text-left">
                <CardHeader className="bg-slate-800 text-white p-8 pb-6 text-left">
                    <CardTitle className="text-sm font-black uppercase tracking-widest leading-none text-left">Surveillance Commitment Terminal</CardTitle>
                    <CardDescription className="text-slate-400 font-bold uppercase text-[9px] mt-2 leading-none text-left">File monthly case status updates into master Register</CardDescription>
                </CardHeader>
                <CardContent className="p-8 grid grid-cols-1 sm:grid-cols-2 gap-6 text-left">
                    <div className="space-y-1.5 text-left">
                        <Label className="text-[10px] font-black uppercase text-slate-500 ml-1 leading-none text-left">Register Year</Label>
                        <Select value={selectedYear} onValueChange={setSelectedYear}>
                            <SelectTrigger className="h-11 font-bold border-slate-200 shadow-sm text-left"><SelectValue placeholder="Year" /></SelectTrigger>
                            <SelectContent className="rounded-xl text-left">
                                {years.map(y => <SelectItem key={y} value={y} className="font-bold text-left">{y}</SelectItem>)}
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="space-y-1.5 text-left">
                        <Label className="text-[10px] font-black uppercase text-slate-500 ml-1 leading-none text-left text-left">Reporting Month</Label>
                        <Select value={selectedMonth} onValueChange={setSelectedMonth}>
                            <SelectTrigger className="h-11 font-bold border-slate-200 shadow-sm text-left"><SelectValue placeholder="Month" /></SelectTrigger>
                            <SelectContent className="rounded-xl text-left">
                                {months.map(m => <SelectItem key={m.value} value={m.value} className="font-bold uppercase text-[10px] text-left">{m.label}</SelectItem>)}
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="sm:col-span-2 p-6 bg-slate-50 rounded-2xl border-2 border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-4 text-left">
                        <div className="space-y-1 text-left w-full sm:w-auto text-left">
                            <Label className="font-black text-xs uppercase tracking-tight text-slate-700 leading-none text-left">Any Clinical Anomalies Found?</Label>
                            <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest italic leading-none mt-1 text-left">Confirmed Filaria cases in this monitoring period</p>
                        </div>
                        <Select value={casesFound} onValueChange={setCasesFound}>
                            <SelectTrigger className="w-full sm:w-[250px] h-11 font-bold border-slate-200 shadow-sm uppercase text-[9px] tracking-widest text-left"><SelectValue placeholder="Select Status" /></SelectTrigger>
                            <SelectContent className="rounded-xl text-left text-left">
                                <SelectItem value="no" className="font-bold text-left">NO CASES (COMMIT NIL)</SelectItem>
                                <SelectItem value="yes" className="font-bold text-left">YES, CASES FOUND</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                </CardContent>
                <CardFooter className="bg-slate-50 border-t p-6 flex justify-end gap-3 text-left">
                    <Button onClick={handleReportSelection} className="font-black uppercase tracking-widest shadow-xl shadow-primary/30 h-12 px-12 rounded-2xl leading-none text-left">
                        {casesFound === 'yes' ? 'INDEX NEW CASE' : 'COMMIT NIL REPORT'}
                    </Button>
                </CardFooter>
            </Card>

            <Card className="border-none shadow-xl rounded-[2.5rem] overflow-hidden bg-white text-left text-left">
                <CardHeader className="bg-white border-b border-slate-100 p-8 text-left text-left">
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-6 text-left text-left">
                        <div className="flex items-center gap-4 text-left text-left text-left">
                            <div className="h-14 w-14 rounded-2xl bg-primary/10 flex items-center justify-center text-primary text-left text-left">
                                <Beaker className="h-8 w-8 text-left text-left" />
                            </div>
                            <div className="flex flex-col text-left text-left">
                                <CardTitle className="text-2xl font-black uppercase tracking-tight text-slate-800 leading-none text-left text-left">Clinical Surveillance Index</CardTitle>
                                <CardDescription className="text-xs font-bold uppercase tracking-widest text-slate-400 mt-2 leading-none text-left text-left">Real-time Compliance Audit Ledger</CardDescription>
                            </div>
                        </div>
                        <div className="relative w-full sm:w-72 text-left text-left">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 text-left" />
                            <Input 
                                placeholder="Filter Register..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="pl-10 h-11 bg-slate-50 border-none font-bold text-xs rounded-xl shadow-inner placeholder:text-slate-400 text-left"
                            />
                        </div>
                    </div>
                </CardHeader>
                <CardContent className="p-0 text-left text-left">
                    <div className="overflow-x-auto scrollbar-hide text-left text-left">
                        <Table className="text-left text-left">
                            <TableHeader className="bg-slate-50 text-left text-left">
                                <TableRow className="h-12 hover:bg-transparent text-left text-left">
                                    <TableHead className="font-black text-[9px] uppercase border-r min-w-[200px] text-left text-left text-left">PATIENT ENTITY</TableHead>
                                    <TableHead className="text-center font-black text-[9px] uppercase border-r text-left">DIAGNOSIS</TableHead>
                                    <TableHead className="text-center font-black text-[9px] uppercase border-r min-w-[220px] text-left">PROTOCOL STATUS</TableHead>
                                    <TableHead className="font-black text-[9px] uppercase border-r min-w-[350px] text-left">SURVEILLANCE</TableHead>
                                    <TableHead className="text-right font-black text-[9px] uppercase pr-8 text-left">MANAGE</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody className="text-left text-left">
                                {positivePatients.length > 0 ? positivePatients.map(p => {
                                    const isCompulsoryIncomplete = !p.filariaPositiveFormFilled || !p.table7FormFilled || (p.familyMembers || []).length === 0;
                                    
                                    return (
                                        <TableRow key={p.id} className={cn("h-24 hover:bg-primary/5 transition-colors border-slate-50 group text-left text-left", isCompulsoryIncomplete && "bg-rose-50/20")}>
                                            <TableCell className="border-r text-left text-left">
                                                <div className="flex items-center gap-3 text-left">
                                                    <div className="h-10 w-10 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-400 group-hover:text-primary transition-colors border shadow-sm text-left text-left"><User className="h-5 w-5 text-left text-left" /></div>
                                                    <div className="flex flex-col text-left">
                                                        <span className="font-black text-sm uppercase text-slate-800 leading-none text-left" onClick={() => setViewingPatient(p)}>{p.name}</span>
                                                        <span className="text-[8px] font-mono font-bold text-primary mt-1.5 text-left">{p.patientId || 'PENDING SYNC'}</span>
                                                        <div className="flex gap-1 mt-2 text-left">
                                                            <Badge variant="outline" className="text-[7px] h-3 px-1 font-black text-left">{p.faliya}</Badge>
                                                            {isCompulsoryIncomplete && <Badge variant="destructive" className="text-[7px] h-3 px-1 font-black animate-pulse text-left">ACTION REQUIRED</Badge>}
                                                        </div>
                                                    </div>
                                                </div>
                                            </TableCell>
                                            <TableCell className="text-center border-r font-mono text-[10px] font-bold text-slate-600 leading-none text-left">{p.dateOfResult || p.dateOfDiagnosis ? format(parseISO((p.dateOfResult || p.dateOfDiagnosis) as string), 'dd-MM-yy') : 'N/A'}</TableCell>
                                            <TableCell className="border-r bg-white/50 px-6 text-left">
                                                <div className="flex flex-col gap-2 min-w-[180px] text-left">
                                                    <div className="flex items-center justify-between gap-6 text-left">
                                                        <span className="text-[9px] font-black uppercase text-slate-500 leading-none text-left">Clinical Form:</span>
                                                        <Badge className={cn("text-[9px] font-black uppercase h-5 px-2 border-none leading-none text-left", p.filariaPositiveFormFilled ? "bg-green-600 text-white" : "bg-slate-300 text-slate-600")}>
                                                            {p.filariaPositiveFormFilled ? 'OK' : 'PENDING'}
                                                        </Badge>
                                                    </div>
                                                    <div className="flex items-center justify-between gap-6 text-left">
                                                        <span className="text-[9px] font-black uppercase text-slate-500 leading-none text-left">Table No. 7:</span>
                                                        <Badge className={cn("text-[9px] font-black uppercase h-5 px-2 border-none leading-none text-left", p.table7FormFilled ? "bg-green-600 text-white" : "bg-slate-300 text-slate-600")}>
                                                            {p.table7FormFilled ? 'OK' : 'PENDING'}
                                                        </Badge>
                                                    </div>
                                                    <div className="flex items-center justify-between gap-6 text-left">
                                                        <span className="text-[9px] font-black uppercase text-slate-500 leading-none text-left">Family NBS:</span>
                                                        <Badge className={cn("text-[9px] font-black uppercase h-5 px-2 border-none leading-none text-left", (p.familyMembers || []).length > 0 ? "bg-green-600 text-white" : "bg-slate-300 text-slate-600")}>
                                                            {(p.familyMembers || []).length > 0 ? 'LOGGED' : 'PENDING'}
                                                        </Badge>
                                                    </div>
                                                </div>
                                            </TableCell>
                                            <TableCell className="border-r bg-slate-50/30 p-4 text-left">
                                                <div className="space-y-4 text-left">
                                                    <div className="flex flex-wrap gap-2 text-left">
                                                        <Button variant="outline" size="sm" className="h-8 font-black text-[8px] uppercase border-2 border-primary/20 bg-white hover:bg-primary/5 text-left" onClick={() => { setEditingPatient(p); setShowPatientForm(true); }}>
                                                            <UserPlus className="h-3 w-3 mr-1 text-primary text-left"/>PATIENT FORM
                                                        </Button>
                                                        <Button variant="outline" asChild size="sm" className="h-8 font-black text-[8px] uppercase border-2 border-rose-200 bg-white hover:bg-rose-50 text-left">
                                                            <Link href={{ pathname: '/filaria-positive-form', query: { patientId: p.id } }}>
                                                                <FileSignature className="h-3 w-3 mr-1 text-rose-600 text-left"/>CLINICAL FORM
                                                            </Link>
                                                        </Button>
                                                        <Button variant="outline" size="sm" className="h-8 font-black text-[8px] uppercase border-2 border-amber-200 bg-white hover:bg-amber-50 text-left" onClick={() => setFillingTable7For(p)}>
                                                            <History className="h-3 w-3 mr-1 text-amber-600 text-left"/>TABLE 7
                                                        </Button>
                                                        <Button variant="outline" size="sm" className="h-8 font-black text-[8px] uppercase border-2 border-blue-200 bg-white hover:bg-blue-50 text-left" onClick={() => setAddingFamilyToId(p.id)}>
                                                            <PlusCircle className="h-3 w-3 mr-1 text-blue-600 text-left"/>ADD FAMILY NBS
                                                        </Button>
                                                    </div>
                                                    
                                                    {p.familyMembers && p.familyMembers.length > 0 && (
                                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[80px] overflow-y-auto scrollbar-hide text-left">
                                                            {p.familyMembers.map(m => (
                                                                <div key={m.id} className="flex items-center justify-between bg-white p-2 rounded-xl border border-slate-100 shadow-sm text-left">
                                                                    <span className="text-[9px] font-black uppercase text-slate-700 truncate max-w-[80px] leading-none text-left">{m.name}</span>
                                                                    <div className="flex items-center gap-1.5 text-left text-left">
                                                                        <Badge className={cn("text-[7px] font-black border-none h-3.5 leading-none text-left", m.nbsResult === 'Positive' ? "bg-red-600" : (m.nbsResult === 'Negative' ? "bg-green-600" : "bg-amber-500"))}>NBS: {m.nbsResult || '?'}</Badge>
                                                                        <Button variant="ghost" size="icon" className="h-4 w-4 text-destructive hover:bg-destructive/5 text-left" onClick={() => handleDeleteFamilyMember(p.id, m.id)}><Trash2 className="h-2.5 w-2.5 text-left"/></Button>
                                                                    </div>
                                                                </div>
                                                            ))}
                                                        </div>
                                                    )}
                                                </div>
                                            </TableCell>
                                            <TableCell className="text-right pr-6 text-left">
                                                <div className="flex justify-end gap-1 text-left">
                                                    <Button variant="ghost" size="icon" className="h-9 w-9 text-primary hover:bg-primary/10 rounded-full text-left" onClick={() => setViewingPatient(p)}><Eye className="h-4 w-4 text-left"/></Button>
                                                    <DropdownMenu>
                                                        <DropdownMenuTrigger asChild>
                                                            <Button variant="ghost" size="icon" className="h-9 w-9 text-slate-400 hover:bg-slate-100 rounded-full text-left"><MoreHorizontal className="h-4 w-4 text-left"/></Button>
                                                        </DropdownMenuTrigger>
                                                        <DropdownMenuContent align="end" className="rounded-xl border-none shadow-2xl text-left text-left">
                                                            <DropdownMenuItem onClick={() => handleVoucherExport(p)} className="font-bold text-xs uppercase tracking-tight text-slate-700 text-left text-left"><FileDown className="mr-2 h-4 w-4 text-blue-600 text-left"/>Register Voucher</DropdownMenuItem>
                                                            <Separator className="my-1 text-left text-left" />
                                                            <AlertDialog>
                                                                <AlertDialogTrigger asChild>
                                                                    <div className="relative flex cursor-default select-none items-center gap-2 rounded-sm px-2 py-1.5 text-xs outline-none transition-colors focus:bg-accent focus:text-accent-foreground text-destructive font-black uppercase w-full text-left text-left">
                                                                        <Trash2 className="mr-2 h-4 w-4 text-left"/>Purge Clinical Record
                                                                    </div>
                                                                </AlertDialogTrigger>
                                                                <AlertDialogContent className="rounded-3xl border-none shadow-2xl text-left text-left">
                                                                    <AlertDialogHeader className="text-left text-left text-left text-left"><AlertDialogTitle className="font-black uppercase text-destructive tracking-tighter text-xl text-left leading-none text-left">Purge Clinical Record?</AlertDialogTitle><AlertDialogDescription className="font-bold text-slate-600 pt-2 leading-relaxed text-left">Permanently erase medical evidence for <span className="text-slate-900 font-black">"{p.name}"</span>? This action is irreversible.</AlertDialogDescription></AlertDialogHeader>
                                                                    <AlertDialogFooterComponent className="text-left text-left text-left text-left text-left text-left"><AlertDialogCancel className="font-bold rounded-xl text-left text-left">Cancel</AlertDialogCancel><AlertDialogAction onClick={() => handleDeletePatient(p.id)} className="bg-destructive font-black rounded-xl uppercase text-[10px] tracking-widest leading-none text-left text-left">COMMIT PURGE</AlertDialogAction></AlertDialogFooterComponent>
                                                                </AlertDialogContent>
                                                            </AlertDialog>
                                                        </DropdownMenuContent>
                                                    </DropdownMenu>
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    )
                                }) : (
                                    <TableRow><TableCell colSpan={5} className="text-center py-20 italic opacity-20 uppercase font-black tracking-[0.2em] text-xs text-left">Register Index Empty: No Active Case Files</TableCell></TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </div>
                </CardContent>
                <CardFooter className="bg-slate-50 border-t py-3 flex justify-center text-left text-left">
                    <p className="text-[10px] font-black uppercase text-slate-400 tracking-[0.5em] leading-none text-left text-left">AAM Clinical Compliance Network Protocol Active</p>
                </CardFooter>
            </Card>
        </div>

        <div className="space-y-8 text-left text-left">
            <Card className="border-none shadow-xl rounded-3xl overflow-hidden bg-white h-fit text-left text-left">
                <CardHeader className="bg-slate-800 text-white p-6 pb-4 text-left text-left text-left">
                    <CardTitle className="text-sm font-black uppercase tracking-widest leading-none text-left text-left">Surveillance Audit History</CardTitle>
                </CardHeader>
                <CardContent className="p-0 max-h-[600px] overflow-auto scrollbar-hide text-left text-left text-left">
                    {sortedReports.length > 0 ? (
                        <Accordion type="single" collapsible className="w-full text-left text-left text-left">
                            {sortedReports.map((report) => {
                                const reportPatients = getPatientDetails(report.patientIds);
                                return (
                                    <AccordionItem value={report.id} key={report.id} className="border-b last:border-0 hover:bg-slate-50 transition-colors group text-left text-left text-left">
                                        <AccordionTrigger className="hover:no-underline py-4 px-6 group-data-[state=open]:text-primary transition-colors text-left text-left text-left">
                                            <div className="flex justify-between w-full pr-4 items-center text-left text-left text-left">
                                                <span className="font-black uppercase text-[11px] text-slate-800 tracking-tight leading-none group-hover:text-primary transition-colors text-left text-left">{`${months[report.month].label} ${report.year}`}</span>
                                                {report.casesFound ? (
                                                    <Badge variant="destructive" className="font-black text-[8px] h-5 rounded-lg border-none shadow-lg shadow-red-100 leading-none text-left text-left">{reportPatients.length} CASES</Badge>
                                                ) : (
                                                    <Badge className="font-black text-[8px] h-5 rounded-lg opacity-40 leading-none border-none bg-slate-200 text-slate-500 text-left text-left">NIL</Badge>
                                                )}
                                            </div>
                                        </AccordionTrigger>
                                        <AccordionContent className="p-4 pt-0 bg-slate-50/50 border-t border-slate-50 text-left text-left text-left">
                                            {report.casesFound && reportPatients.length > 0 ? (
                                                <div className="space-y-2 pt-4 text-left text-left text-left">
                                                    {reportPatients.map(p => (
                                                        <div key={p.id} className="flex justify-between items-center p-2 rounded-xl bg-white border border-slate-100 shadow-sm hover:shadow-md transition-all group/item text-left text-left text-left">
                                                            <div className="flex items-center gap-3 text-left text-left text-left">
                                                                <div className="h-8 w-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-400 group-hover/item:text-primary transition-colors text-left text-left text-left"><User className="h-4 w-4 text-left text-left text-left" /></div>
                                                                <div className="flex flex-col text-left text-left text-left">
                                                                    <span className="font-black uppercase text-[9px] text-slate-700 cursor-pointer group-hover/item:text-primary leading-none text-left text-left text-left" onClick={() => setViewingPatient(p)}>{p.name}</span>
                                                                </div>
                                                            </div>
                                                            <div className="flex gap-1 text-left text-left text-left">
                                                                <Button variant="ghost" size="icon" className="h-6 w-6 rounded-full text-primary text-left text-left" onClick={() => setViewingPatient(p)}><Eye className="h-3.5 w-3.5 text-left text-left text-left"/></Button>
                                                                <Button variant="ghost" size="icon" className="h-6 w-6 rounded-full text-blue-600 text-left text-left" onClick={() => { setEditingPatient(p); setShowPatientForm(true); }}><Edit className="h-3.5 w-3.5 text-left text-left text-left"/></Button>
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            ) : <p className="text-[10px] font-black text-slate-400 py-6 italic text-center font-bold uppercase leading-none opacity-40 text-left text-left text-left">System Idle: No anomalies recorded</p>}
                                            <Separator className="my-3 opacity-50 text-left text-left" />
                                            <div className="flex justify-center text-left text-left">
                                                <Button variant="ghost" size="sm" onClick={() => updateFilariaReports(reports.filter(r => r.id !== report.id))} className="text-[9px] font-black text-destructive hover:bg-destructive/10 uppercase tracking-widest h-7 leading-none text-left text-left text-left">PURGE MONTHLY LOG</Button>
                                            </div>
                                        </AccordionContent>
                                    </AccordionItem>
                                );
                            })}
                        </Accordion>
                    ) : <p className="text-center text-muted-foreground py-20 font-black uppercase text-[10px] tracking-[0.2em] opacity-20 text-left text-left text-left">Archive Terminal Empty</p>}
                </CardContent>
            </Card>
        </div>
      </div>

      <Suspense fallback={<div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 text-left text-left text-left text-left text-left text-left text-left text-left"><Loader/></div>}>
        {showPatientForm && (
            <Card className="border-none shadow-2xl rounded-[2rem] overflow-hidden bg-white animate-in slide-in-from-top-4 duration-500 text-left text-left">
                <CardHeader className="bg-slate-800 text-white p-8 text-left text-left">
                    <CardTitle className="text-sm font-black uppercase tracking-widest leading-none text-left text-left">Entry Input Interface</CardTitle>
                </CardHeader>
                <CardContent className="p-8 text-left text-left">
                    <PatientForm
                        onSubmit={handleAddOrEditPatient}
                        onFinished={() => { setShowPatientForm(false); setEditingPatient(null); }}
                        faliyas={settings.faliyas || []}
                        patientToEdit={editingPatient || initialFilariaPatient}
                        commonDiseases={['Filaria']}
                    />
                </CardContent>
            </Card>
        )}
      </Suspense>

       <Suspense fallback={null}>
        {viewingPatient && (
            <PatientDetailsDialog
            patient={viewingPatient}
            open={!!viewingPatient}
            onOpenChange={(isOpen) => !isOpen && setViewingPatient(null)}
            />
        )}
        </Suspense>

        {addingFamilyToId && (
            <Dialog open={!!addingFamilyToId} onOpenChange={() => setAddingFamilyToId(null)}>
                <DialogContent className="rounded-3xl border-none shadow-2xl p-0 overflow-hidden text-left text-left">
                    <DialogHeader className="bg-slate-800 text-white p-6 text-left text-left">
                        <DialogTitleModal className="text-xl font-black uppercase tracking-tight text-left">Family/Roommate Surveillance</DialogTitleModal>
                        <p className="text-slate-400 text-[10px] font-bold uppercase mt-1 text-left text-left">Record NBS collection for contacts</p>
                    </DialogHeader>
                    <div className="p-6 bg-white text-left text-left">
                        <FamilyMemberMiniForm 
                            onSave={(data) => handleAddFamilyMember(addingFamilyToId, data)} 
                            onCancel={() => setAddingFamilyToId(null)} 
                        />
                    </div>
                </DialogContent>
            </Dialog>
        )}

        {fillingTable7For && (
            <Dialog open={!!fillingTable7For} onOpenChange={() => setFillingTable7For(null)}>
                <DialogContent className="max-w-4xl rounded-[2.5rem] border-none shadow-2xl overflow-hidden p-0 bg-white text-left text-left">
                     <DialogHeader className="bg-slate-800 text-white p-8 space-y-1 text-left text-left">
                        <div className="flex justify-between items-start text-left text-left">
                            <div className="flex flex-col text-left text-left">
                                <p className="text-primary font-black uppercase text-[9px] tracking-[0.3em] leading-none text-left text-left text-left">Register AUDIT INTERFACE</p>
                                <DialogTitleModal className="text-3xl font-black uppercase tracking-tighter leading-none mt-2 text-left text-left text-left">
                                    Table-7: {fillingTable7For.name}
                                </DialogTitleModal>
                            </div>
                            <Button size="icon" variant="ghost" className="text-white hover:bg-white/10 rounded-full h-10 w-10 text-left text-left" onClick={() => setFillingTable7For(null)}><X className="text-left text-left"/></Button>
                        </div>
                    </DialogHeader>
                    <ScrollArea className="max-h-[75vh] overflow-y-auto text-left text-left">
                        <div className="p-8 text-left text-left">
                            <Suspense fallback={<Loader />}>
                                <Table7Form
                                    initialData={table7InitialData}
                                    onSave={handleSaveTable7}
                                />
                            </Suspense>
                        </div>
                        <ScrollBar orientation="horizontal" className="text-left text-left" />
                    </ScrollArea>
                </DialogContent>
            </Dialog>
        )}

        <div className="text-center py-10 opacity-20 text-left text-left text-left">
            <p className="text-[10px] font-black uppercase tracking-[0.5em] leading-none text-muted-foreground text-center text-left text-left">Official Filaria Documentation Network Protocol Active</p>
        </div>
    </div>
  );
}
