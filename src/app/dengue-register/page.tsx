
"use client";

import React, { useState, useMemo, Suspense, lazy, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import type { DengueReport, Patient, MedicalRecord, DeathRecord } from '@/lib/types';
import { format, getYear, getMonth, addDays, parseISO, differenceInYears, isValid, startOfDay, isBefore } from 'date-fns';
import { PlusCircle, Save, Edit, MoreHorizontal, Eye, Trash2, ArrowLeft, Bug, ClipboardList, ShieldCheck, User, AlertCircle, CheckCircle, Search, FileDown, FileText, FileSpreadsheet, FileCode, AlertTriangle, Activity, Skull, SearchCheck, CheckCircle2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Input } from '@/components/ui/input';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { useAppContext } from '@/context/app-context';
import { useTrash } from '@/hooks/use-trash';
import SetupScreen from '@/components/setup-screen';
import { Loader } from '@/components/loader';
import { cn } from '@/lib/utils';
import { useRouter, useSearchParams } from 'next/navigation';
import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import { addFontAndSet } from '@/lib/fonts/PTSans-Regular-normal';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';

const DenguePatientForm = lazy(() => import('@/components/dengue-patient-form').then(module => ({ default: module.DenguePatientForm })));
const PatientDetailsDialog = lazy(() => import('@/components/patient-details-dialog').then(module => ({ default: module.PatientDetailsDialog })));

const currentYear = getYear(new Date());
const years = Array.from({ length: 10 }, (_, i) => (currentYear - i).toString());
const months = Array.from({ length: 12 }, (_, i) => ({
  value: i.toString(),
  label: format(new Date(0, i), 'MMMM'),
}));

const FollowUpForm = ({ patient, onSave, onCancel }: { patient: Patient, onSave: (records: MedicalRecord[], nextFollowUp?: string) => void, onCancel: () => void }) => {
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
                <DialogTitle className="text-2xl font-black uppercase tracking-tighter leading-none text-left">Follow-up Commitment</DialogTitle>
                <p className="text-primary font-bold text-[10px] uppercase tracking-widest mt-2 leading-none text-left">Patient Register: {patient.name}</p>
            </DialogHeader>
            <div className="p-8 space-y-6 bg-white text-left">
                <div className="space-y-1.5 text-left">
                    <Label className="text-[10px] font-black uppercase text-slate-500 ml-1 leading-none text-left">Visit Date</Label>
                    <Input type="date" value={date} onChange={e => setDate(e.target.value)} className="h-11 font-bold border-slate-200 shadow-sm" />
                </div>
                <div className="space-y-1.5 text-left">
                    <Label className="text-[10px] font-black uppercase text-slate-500 ml-1 leading-none text-left">Clinical Notes / Status</Label>
                    <Textarea value={notes} onChange={e => setNotes(e.target.value)} placeholder="Describe patient health, symptoms, or counselling details..." className="min-h-[120px]" />
                </div>
                <div className="space-y-1.5 text-left">
                    <Label className="text-[10px] font-black uppercase text-primary ml-1">Next Follow-up Date</Label>
                    <Input type="date" value={nextDate} onChange={e => setNextDate(e.target.value)} className="h-11 font-bold border-primary/20 bg-primary/5" />
                </div>
            </div>
            <DialogFooter className="bg-slate-50 p-6 border-t rounded-b-3xl text-left">
                <Button variant="ghost" onClick={onCancel} className="font-bold uppercase text-xs">Discard</Button>
                <Button onClick={handleSave} className="font-black uppercase tracking-widest shadow-xl shadow-primary/30 h-12 px-12 rounded-2xl">COMMIT ENTRY</Button>
            </DialogFooter>
        </DialogContent>
    );
};

const MortalityForm = ({ patient, onSave, onCancel }: { patient: Patient, onSave: (date: string, place: 'Home' | 'Hospital' | 'On the way', remarks: string) => void, onCancel: () => void }) => {
    const [date, setDate] = useState(format(new Date(), 'yyyy-MM-dd'));
    const [place, setPlace] = useState<'Home' | 'Hospital' | 'On the way'>('Home');
    const [remarks, setRemarks] = useState('');

    return (
        <DialogContent className="rounded-3xl border-none shadow-2xl overflow-hidden p-0 text-left">
            <DialogHeader className="bg-slate-900 text-white p-8">
                <DialogTitle className="text-2xl font-black uppercase tracking-tighter flex items-center gap-3 text-left leading-none"><Skull className="text-rose-500"/> Report Mortality</DialogTitle>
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
                        <SelectContent className="rounded-xl text-left">
                            <SelectItem value="Home" className="font-bold uppercase text-[10px]">HOME (DOMICILIARY)</SelectItem>
                            <SelectItem value="Hospital" className="font-bold uppercase text-[10px]">HOSPITAL (INSTITUTIONAL)</SelectItem>
                            <SelectItem value="On the way" className="font-bold uppercase text-[10px]">TRANSIT (ON THE WAY)</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
                <div className="space-y-1.5 text-left">
                    <Label className="text-[10px] font-black uppercase text-slate-500">Official Remarks</Label>
                    <Textarea value={remarks} onChange={e => setRemarks(e.target.value)} placeholder="Enter cause or clinical observations..." className="min-h-[100px] border-slate-200" />
                </div>
            </div>
            <DialogFooter className="bg-slate-50 p-6 border-t rounded-b-[2rem]">
                <Button variant="ghost" onClick={onCancel} className="font-black uppercase text-xs">Discard</Button>
                <Button onClick={() => onSave(date, place, remarks)} className="bg-destructive hover:bg-destructive/90 font-black uppercase tracking-widest h-12 px-12 rounded-2xl shadow-xl shadow-primary/30 leading-none">COMMIT TO DEATH REGISTER</Button>
            </DialogFooter>
        </DialogContent>
    );
};

export default function DengueRegisterPage() {
  const { settings, updateDenguePatients, updateDengueReports, updateDeathRecords, isInitialSetup } = useAppContext();
  const { addToTrash } = useTrash();
  
  const patients = useMemo(() => settings.denguePatients || [], [settings.denguePatients]);
  const reports = useMemo(() => settings.dengueReports || [], [settings.dengueReports]);
  
  const [selectedYear, setSelectedYear] = useState<string>(currentYear.toString());
  const [selectedMonth, setSelectedMonth] = useState<string>(getMonth(new Date()).toString());
  const [casesFound, setCasesFound] = useState<string>('no');
  const [showPatientForm, setShowPatientForm] = useState(false);
  const [editingPatient, setEditingPatient] = useState<Patient | null>(null);
  const [followingUpPatient, setFollowingUpPatient] = useState<Patient | null>(null);
  const [reportingDeathFor, setReportingDeathFor] = useState<Patient | null>(null);
  const { toast } = useToast();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [viewingPatient, setViewingPatient] = useState<Patient | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

  const isFollowUpDue = (patient: Patient) => {
    if (!patient.followUpDate) return false;
    const today = startOfDay(new Date());
    return !isBefore(today, startOfDay(parseISO(patient.followUpDate)));
  };

  const handleCasesFoundChange = (value: string) => {
    setCasesFound(value);
    if (value === 'yes') {
      setEditingPatient(null);
      setShowPatientForm(true);
    }
  };
  
  const handleNoCasesSubmit = () => {
    if (!settings.aamCentreId) return;
    const year = parseInt(selectedYear);
    const month = parseInt(selectedMonth);
    const reportId = `rep-dengue-${year}-${month}-${settings.aamCentreId}`;

    const existingReport = reports.find(r => r.id === reportId);
    if (existingReport) {
        toast({
            title: 'Report Already Exists',
            description: `A report for ${months[month].label} ${year} for ${settings.aamCentreName} is already on file.`,
        });
        return;
    }

    const newReport: DengueReport = {
      id: reportId,
      year,
      month,
      casesFound: false,
      aamCentreId: settings.aamCentreId!,
      aamCentreName: settings.aamCentreName,
    };
    
    updateDengueReports(prev => [...(prev || []), newReport]);
    toast({ title: 'Nil Report Submitted' });
  };

  const handleReportSelection = () => {
    if (casesFound === 'no') {
      handleNoCasesSubmit();
    } else {
       setEditingPatient(null);
       setShowPatientForm(true);
    }
  };
  
  const handleAddOrEditDenguePatient = (patientData: Omit<Patient, "id" | "records" | "createdAt" | "caseId">) => {
    if (!patientData.dateOfResult) return;
    
    const identificationDate = parseISO(patientData.dateOfResult as string);
    const identificationYear = getYear(identificationDate);
    
    if (editingPatient) {
        const updatedPatients = patients.map(p => p.id === editingPatient.id ? { ...editingPatient, ...patientData } as Patient : p);
        updateDenguePatients(updatedPatients);
        toast({ title: "Index Updated" });
    } else {
        const yearDenguePatients = patients.filter(p => 
            p.disease === 'Dengue' &&
            p.dateOfResult &&
            getYear(parseISO(p.dateOfResult)) === identificationYear
        );
        
        const nextCaseId = (yearDenguePatients.length + 1).toString();

        const newPatient: Patient = {
          ...patientData,
          id: `dengue-${Date.now()}`,
          patientId: `${settings.aamCentreId!.substring(0, 3).toUpperCase()}-DG-${identificationYear}-${String(nextCaseId).padStart(4, '0')}`,
          caseId: nextCaseId,
          createdAt: new Date().toISOString(),
          records: [],
          disease: 'Dengue',
          status: patientData.patientType === 'Old' ? 'Cured' : 'New',
          aamCentreId: settings.aamCentreId!,
          aamCentreName: settings.aamCentreName,
          phc: settings.phcName,
          followUpDate: patientData.followUpDate || addDays(identificationDate, 7).toISOString(),
        } as Patient;
        
        updateDenguePatients(prev => [newPatient, ...(prev || [])]);
        
        const reportYear = getYear(identificationDate);
        const reportMonth = getMonth(identificationDate);
        const reportId = `rep-dengue-${reportYear}-${reportMonth}-${settings.aamCentreId}`;

        updateDengueReports(prevReports => {
          const allReports = [...(prevReports || [])];
          let reportIndex = allReports.findIndex(r => r.id === reportId);
          
          if (reportIndex !== -1) {
            let reportToUpdate = { ...allReports[reportIndex] };
            reportToUpdate = {
                ...reportToUpdate,
                casesFound: true,
                patientIds: [...(reportToUpdate.patientIds || []).filter(pid => pid !== newPatient.id), newPatient.id],
            };
            allReports[reportIndex] = reportToUpdate;
            return allReports;
          } else {
            const newReport: DengueReport = {
                id: reportId,
                year: reportYear,
                month: reportMonth,
                casesFound: true,
                patientIds: [newPatient.id],
                aamCentreId: settings.aamCentreId!,
                aamCentreName: settings.aamCentreName,
            };
            allReports.push(newReport);
          }
          return allReports;
        });

        toast({ title: "Patient indexed successfully" });
    }
    
    setShowPatientForm(false);
    setEditingPatient(null);
  };

  const handleSaveFollowUp = (records: MedicalRecord[], nextFollowUp?: string) => {
    if (!followingUpPatient) return;
    const updatedPatients = patients.map(p => p.id === followingUpPatient.id ? { ...p, records, followUpDate: nextFollowUp || p.followUpDate } : p);
    updateDenguePatients(updatedPatients);
    setFollowingUpPatient(null);
    toast({ title: 'Interaction Recorded' });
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
        remarks: `[DENGUE CASE] ${remarks}`,
        aamCentreId: settings.aamCentreId!,
        aamCentreName: settings.aamCentreName
    };

    updateDeathRecords(prev => [...(prev || []), deathRecord]);
    updateDenguePatients(prev => prev.map(p => p.id === reportingDeathFor.id ? { ...p, status: 'Death', deathDate: date, deathPlace: place } : p));
    
    setReportingDeathFor(null);
    toast({ title: 'Mortality Logged', description: 'Patient moved to official Death Register.' });
  };

  const handleDeleteReport = (id: string) => {
    const reportToDelete = reports.find(r => r.id === id);
    if (reportToDelete) {
        addToTrash({
            id: reportToDelete.id,
            dataType: 'dengueReports',
            aamCentreId: settings.aamCentreId!,
            data: reportToDelete
        });
    }
    updateDengueReports(prev => prev.filter(r => r.id !== id));
    toast({ title: 'Record Deleted', variant: 'destructive' });
  }

  const handleDeletePatient = (patientId: string) => {
    const patientToDelete = patients.find(p => p.id === patientId);
    if (patientToDelete) {
        addToTrash({
            id: patientToDelete.id,
            dataType: 'denguePatients',
            aamCentreId: settings.aamCentreId!,
            data: patientToDelete
        });
    }
    updateDenguePatients(prev => prev.filter(p => p.id !== patientId));
    updateDengueReports(prevReports => 
      prevReports.map(report => ({
        ...report,
        patientIds: report.patientIds?.filter(pid => pid !== patientId) || []
      }))
    );
    toast({ title: 'Record Deleted', variant: 'destructive' });
  }

  const sortedReports = useMemo(() => {
    return [...reports].sort((a,b) => (b.year - a.year) || (b.month - a.month));
  }, [reports]);

  const getPatientDetails = (patientIds?: string[]) => {
    if (!patientIds) return [];
    return patientIds.map(id => patients.find(p => p.id === id)).filter(Boolean) as Patient[];
  };

  const filteredPatients = useMemo(() => {
    let filtered = patients.filter(p => p.disease === 'Dengue' && p.status !== 'Death');
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(p => 
        p.name.toLowerCase().includes(term) ||
        (p.patientId && p.patientId.toLowerCase().includes(term)) ||
        p.address.toLowerCase().includes(term)
      );
    }
    return filtered;
  }, [patients, searchTerm]);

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
    doc.text(`Official Clinical Record | PHC: ${settings.phcName}`, pageWidth / 2, 21, { align: 'center' });

    doc.setFontSize(16).setFont('helvetica', 'bold').setTextColor(0);
    doc.text("DENGUE CLINICAL VOUCHER", pageWidth / 2, 32, { align: 'center' });

    doc.setFontSize(12).setFont('helvetica', 'bold').setTextColor(0);
    doc.text(`IDENT ID: ${patient.patientId || 'PENDING'}`, 15, 42);
    doc.setDrawColor(200);
    doc.line(15, 45, pageWidth - 15, 45);

    (doc as any).autoTable({
        startY: 50,
        margin: { left: 15, right: 15 },
        body: [
            ['Patient Name', patient.name.toUpperCase()],
            ['Clinical Category', 'DENGUE SURVEILLANCE'],
            ['Age / Gender', `${patient.ageAtIdentification || 'N/A'} Yrs / ${patient.gender}`],
            ['Diagnosis Date', patient.dateOfResult ? format(parseISO(patient.dateOfResult), 'PPP') : 'N/A'],
            ['Residential Faliya', patient.faliya.toUpperCase()],
            ['Complete Address', patient.address.toUpperCase()],
            ['Official Mobile', patient.mobile],
            ['Current Status', patient.status.toUpperCase()],
            ['Hospitalization', patient.treatmentLocationType || 'HOME BASED'],
            ['Audit Remarks', patient.remarks || 'No remarks recorded.'],
        ],
        theme: 'grid',
        styles: { font: 'helvetica', fontSize: 10, cellPadding: 4 },
        columnStyles: { 0: { fontStyle: 'bold', cellWidth: 50, fillColor: [245, 247, 250] } }
    });

    const footerText = `System Generated Record | ${format(new Date(), 'PPP p')}`;
    doc.setFontSize(7).setTextColor(150);
    doc.text(footerText, pageWidth - 15, pageHeight - 15, { align: 'right' });

    doc.save(`DENGUE_VOUCHER_${patient.name.replace(/\s/g, '_')}.pdf`);
    toast({ title: 'Voucher Exported' });
  };

  const handleExport = (formatType: 'pdf' | 'excel', dataset: 'monthly' | 'annual', data?: any) => {
    let exportData: any[] = [];
    let title = "";
    let filename = "";

    if (dataset === 'monthly' && data) {
        const reportPatients = getPatientDetails(data.patientIds);
        title = `Dengue Monthly Surveillance - ${months[data.month].label} ${data.year}`;
        filename = `Dengue_Monthly_${data.year}_${data.month + 1}`;
        
        if (reportPatients.length > 0) {
            exportData = reportPatients.map(p => ({
                'ID': p.patientId,
                'NAME': p.name.toUpperCase(),
                'AGE': p.ageAtIdentification,
                'GENDER': p.gender,
                'FALIYA': p.faliya,
                'DATE': format(parseISO(p.dateOfResult), 'dd-MM-yy'),
                'STATUS': p.status,
                'INVESTIGATION': p.dengueCaseInvestigation ? 'COMPLETED' : 'PENDING'
            }));
        } else {
            exportData = [{ 'STATUS': 'NIL REPORT - NO ANOMALIES RECORDED' }];
        }
    } else {
        const historyYear = selectedYear;
        title = `Dengue Annual Register - ${historyYear}`;
        filename = `Dengue_Annual_${historyYear}`;
        const yearPatients = patients.filter(p => p.dateOfResult && getYear(parseISO(p.dateOfResult)) === Number(historyYear));
        
        exportData = yearPatients.map(p => ({
            'ID': p.patientId,
            'NAME': p.name.toUpperCase(),
            'AGE': p.ageAtIdentification,
            'GENDER': p.gender,
            'FALIYA': p.faliya,
            'IDENT DATE': format(parseISO(p.dateOfResult), 'dd-MM-yy'),
            'STATUS': p.status,
            'INVESTIGATION': p.dengueCaseInvestigation ? 'COMPLETED' : 'PENDING'
        }));
    }

    if (formatType === 'pdf') {
        const doc = new jsPDF({ orientation: 'landscape' });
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
        doc.setFontSize(12).setFont('helvetica', 'normal').setTextColor(100);
        doc.text(`PHC: ${settings.phcName} | ${title}`, pageWidth / 2, 22, { align: 'center' });

        (doc as any).autoTable({
            head: [Object.keys(exportData[0])],
            body: exportData.map(Object.values),
            startY: 30,
            theme: 'grid',
            headStyles: { fillColor: [30, 41, 59], fontSize: 9, halign: 'center' },
            styles: { fontSize: 8, halign: 'center', font: 'helvetica' },
            margin: { left: 10, right: 10 }
        });
        doc.save(`${filename}.pdf`);
    } else {
        const worksheet = XLSX.utils.json_to_sheet(exportData);
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, "Register");
        XLSX.writeFile(workbook, `${filename}.xlsx`);
    }
    toast({ title: "Registry Data Exported" });
  };

  if (isInitialSetup) return <SetupScreen />;

  return (
    <div className="flex flex-col min-h-screen bg-slate-50/30 p-4 md:p-8 pt-6 w-full max-w-full overflow-x-hidden text-left">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-2">
        <div className="flex items-center gap-4 text-left">
            <Button variant="default" size="lg" className="h-12 w-12 p-0 shadow-lg" onClick={() => router.back()}>
                <ArrowLeft className="h-6 w-6" />
            </Button>
            <div className="flex flex-col text-left">
                <h2 className="text-3xl font-black tracking-tighter uppercase text-slate-800 leading-none">Dengue Register</h2>
                <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.3em] opacity-60 mt-0.5 leading-none text-left">Official Surveillance Terminal</p>
            </div>
        </div>
        <div className="flex gap-2 w-full md:w-auto text-left">
            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <Button variant="outline" className="font-bold border-2 h-11 border-primary/20 text-primary hover:bg-primary/5 bg-white px-6 leading-none">
                        <FileDown className="mr-2 h-4 w-4"/>EXPORT OPTIONS
                    </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="rounded-xl border-none shadow-2xl text-left">
                    <DropdownMenuItem onClick={() => handleExport('pdf', 'annual')} className="font-bold text-xs uppercase tracking-tight text-primary text-left"><FileText className="mr-2 h-4 w-4 text-primary"/>Annual PDF List</DropdownMenuItem>
                    <DropdownMenuItem onClick={() => handleExport('excel', 'annual')} className="font-bold text-xs uppercase tracking-tight text-left"><FileSpreadsheet className="mr-2 h-4 w-4 text-green-600"/>Annual Excel List</DropdownMenuItem>
                </DropdownMenuContent>
            </DropdownMenu>
            <Badge variant="outline" className="h-11 px-4 border-2 border-primary/20 bg-white flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-primary" />
                <span className="font-black text-[10px] uppercase tracking-widest text-slate-600 leading-none">Sync Active</span>
            </Badge>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mt-6 text-left">
        <div className="md:col-span-2 space-y-8 text-left">
          <Card className="border-none shadow-2xl rounded-[2rem] overflow-hidden bg-white text-left">
            <CardHeader className="bg-slate-800 text-white p-8 pb-6 text-left">
              <CardTitle className="text-sm font-black uppercase tracking-widest leading-none text-left">Surveillance Commitment Hub</CardTitle>
              <CardDescription className="text-slate-400 font-bold uppercase text-[9px] mt-2 leading-none text-left">File monthly case status updates</CardDescription>
            </CardHeader>
            <CardContent className="p-8 grid grid-cols-1 sm:grid-cols-2 gap-6 text-left">
              <div className="space-y-1.5 text-left text-left">
                <Label className="text-[10px] font-black uppercase text-slate-500 ml-1 leading-none text-left">Register Year</Label>
                <Select value={selectedYear} onValueChange={setSelectedYear}>
                    <SelectTrigger className="h-11 font-bold border-slate-200 shadow-sm text-left"><SelectValue placeholder="Year" /></SelectTrigger>
                    <SelectContent className="rounded-xl text-left">
                        {years.map(y => <SelectItem key={y} value={y} className="font-bold text-left">{y}</SelectItem>)}
                    </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5 text-left text-left">
                <Label className="text-[10px] font-black uppercase text-slate-500 ml-1 leading-none text-left">Reporting Month</Label>
                <Select value={selectedMonth} onValueChange={setSelectedMonth}>
                    <SelectTrigger className="h-11 font-bold border-slate-200 shadow-sm text-left"><SelectValue placeholder="Month" /></SelectTrigger>
                    <SelectContent className="rounded-xl text-left text-left">
                        {months.map(m => <SelectItem key={m.value} value={m.value} className="font-bold uppercase text-[10px] text-left">{m.label}</SelectItem>)}
                    </SelectContent>
                </Select>
              </div>
              <div className="sm:col-span-2 p-6 bg-slate-50 rounded-2xl border-2 border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-4 text-left">
                <div className="space-y-1 text-left w-full sm:w-auto text-left text-left">
                    <Label className="font-black text-xs uppercase tracking-tight text-slate-700 leading-none text-left">Clinical Anomalies Found?</Label>
                    <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest italic leading-none mt-1 text-left text-left">Confirmed Dengue cases in this area</p>
                </div>
                <RadioGroup value={casesFound} onValueChange={handleCasesFoundChange} className="flex items-center gap-8 text-left text-left">
                  <div className="flex items-center space-x-2 text-left"><RadioGroupItem value="yes" id="cases-yes" className="h-5 w-5 text-left" /><Label htmlFor="cases-yes" className="font-black text-xs cursor-pointer text-left">YES</Label></div>
                  <div className="flex items-center space-x-2 text-left"><RadioGroupItem value="no" id="cases-no" className="h-5 w-5 text-left" /><Label htmlFor="cases-no" className="font-black text-xs cursor-pointer text-left">NO (NIL)</Label></div>
                </RadioGroup>
              </div>
            </CardContent>
            <CardFooter className="bg-slate-50 border-t p-6 flex justify-end gap-3 text-left">
                <Button onClick={handleReportSelection} className="font-black uppercase tracking-widest shadow-xl shadow-primary/30 h-12 px-12 rounded-2xl leading-none text-left">
                  <PlusCircle className="mr-2 h-5 w-5 text-left" />
                  {casesFound === 'yes' ? 'INDEX NEW CASE' : 'COMMIT NIL REPORT'}
                </Button>
            </CardFooter>
          </Card>
          
          <Card className="border-none shadow-xl rounded-[2.5rem] overflow-hidden bg-white text-left text-left text-left">
            <CardHeader className="bg-white border-b border-slate-100 p-8 text-left text-left text-left">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-6 text-left text-left text-left">
                  <div className="flex items-center gap-4 text-left text-left text-left text-left">
                      <div className="h-14 w-14 rounded-2xl bg-primary/10 flex items-center justify-center text-primary text-left text-left">
                          <ClipboardList className="h-8 w-8 text-left text-left text-left" />
                      </div>
                      <div className="flex flex-col text-left text-left text-left text-left text-left">
                          <CardTitle className="text-2xl font-black uppercase tracking-tight text-slate-800 leading-none text-left text-left text-left text-left">Master Register Log</CardTitle>
                          <CardDescription className="text-xs font-bold uppercase tracking-widest text-slate-400 mt-2 leading-none text-left text-left text-left text-left text-left">Total Registered Patient Repository</CardDescription>
                      </div>
                  </div>
                  <div className="relative w-full sm:w-72 text-left text-left text-left">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 text-left text-left text-left" />
                      <Input 
                        placeholder="Search Register..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="pl-10 h-11 bg-slate-50 border-none font-bold text-xs rounded-xl shadow-inner placeholder:text-slate-400 text-left text-left text-left"
                      />
                  </div>
              </div>
            </CardHeader>
            <CardContent className="p-0 text-left text-left text-left text-left">
              <div className="overflow-x-auto scrollbar-hide text-left text-left text-left text-left">
                <Table className="text-left text-left text-left text-left">
                  <TableHeader className="bg-slate-50 text-left text-left text-left text-left text-left">
                    <TableRow className="h-12 hover:bg-transparent text-left text-left text-left text-left">
                      <TableHead className="w-24 text-center font-black text-[9px] text-slate-500 uppercase border-r text-left text-left text-left text-left">IDENT ID</TableHead>
                      <TableHead className="font-black text-[9px] uppercase border-r text-left text-left text-left text-left text-left">PATIENT ENTITY</TableHead>
                      <TableHead className="font-black text-[9px] uppercase text-center min-w-[180px] text-left text-left text-left text-left">INVESTIGATION</TableHead>
                      <TableHead className="text-right font-black text-[9px] uppercase pr-8 text-left text-left text-left text-left">MANAGE</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody className="text-left text-left text-left text-left">
                    {filteredPatients.length > 0 ? filteredPatients.map(p => {
                      const due = isFollowUpDue(p);
                      const investigationCompleted = !!p.dengueCaseInvestigation;
                      
                      return (
                        <TableRow key={p.id} className={cn("h-14 hover:bg-primary/5 transition-colors border-slate-50 group text-left text-left text-left text-left", due && "bg-rose-50/20")}>
                          <TableCell className="text-center font-mono text-[9px] font-bold text-primary border-r leading-none text-left text-left text-left">{p.patientId}</TableCell>
                          <TableCell className="text-left border-r text-left text-left text-left">
                              <div className="flex items-center gap-3 text-left text-left text-left">
                                  <div className="h-8 w-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-400 group-hover:text-primary transition-colors text-left border shadow-sm text-left text-left text-left text-left">
                                      <User className="h-4 w-4 text-left text-left text-left text-left text-left" />
                                  </div>
                                  <div className="flex flex-col text-left text-left text-left">
                                      <div className="flex items-center gap-2 text-left text-left text-left text-left">
                                          <span className="font-black text-xs uppercase text-slate-800 leading-none cursor-pointer text-left text-left text-left text-left" onClick={() => setViewingPatient(p)}>{p.name}</span>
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
                                      <span className="text-[8px] font-bold text-slate-400 mt-1 uppercase tracking-tighter leading-none text-left text-left text-left text-left">{p.address}</span>
                                  </div>
                              </div>
                          </TableCell>
                          <TableCell className="text-center border-r text-left text-left text-left text-left">
                                {investigationCompleted ? (
                                    <Badge className="bg-green-600 text-white border-none font-black text-[8px] h-5 leading-none px-3 uppercase text-left text-left text-left"><CheckCircle2 className="h-2.5 w-2.5 mr-1 text-left text-left text-left"/>COMPLETED</Badge>
                                ) : (
                                    <div className="flex flex-col items-center gap-1.5 text-left text-left text-left text-left">
                                        <Badge variant="destructive" className="font-black text-[8px] h-5 px-3 uppercase animate-pulse leading-none text-left text-left text-left"><AlertCircle className="h-2.5 w-2.5 mr-1 text-left text-left text-left text-left"/>ACTION REQUIRED</Badge>
                                        <Button variant="link" className="h-auto p-0 text-[8px] font-black uppercase text-rose-600 hover:text-rose-800 text-left text-left" onClick={() => router.push(`/dengue-case-investigation?patientId=${p.id}`)}>Please fill form</Button>
                                    </div>
                                )}
                          </TableCell>
                          <TableCell className="text-right pr-6 text-left text-left text-left text-left">
                            <div className="flex justify-end gap-1 text-left text-left text-left text-left">
                                <Button 
                                    variant={investigationCompleted ? "outline" : "destructive"} 
                                    size="sm" 
                                    className="h-8 font-black uppercase text-[10px] border-2 leading-none rounded-lg text-left text-left text-left" 
                                    onClick={() => router.push(`/dengue-case-investigation?patientId=${p.id}`)}
                                >
                                    <SearchCheck className="h-3.5 w-3.5 mr-1 text-left text-left text-left text-left"/>INVESTIGATE
                                </Button>
                                <Button variant="ghost" size="icon" className="h-8 w-8 text-primary hover:bg-primary/10 rounded-full text-left text-left text-left text-left" onClick={() => setViewingPatient(p)}><Eye className="h-4 w-4 text-left text-left text-left text-left"/></Button>
                                <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                        <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-400 hover:bg-slate-100 rounded-full text-left text-left text-left text-left"><MoreHorizontal className="h-4 w-4 text-left text-left text-left text-left"/></Button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent align="end" className="rounded-xl border-none shadow-2xl text-left text-left text-left text-left">
                                        <DropdownMenuItem onClick={() => setFollowingUpPatient(p)} className="font-bold text-xs uppercase tracking-tight text-primary text-left text-left text-left text-left text-left"><Activity className="mr-2 h-4 w-4 text-primary text-left text-left text-left text-left"/>Interaction Log</DropdownMenuItem>
                                        <DropdownMenuItem onClick={() => handleVoucherExport(p)} className="font-bold text-xs uppercase tracking-tight text-primary text-left text-left text-left text-left text-left"><FileDown className="mr-2 h-4 w-4 text-blue-600 text-left text-left text-left text-left text-left"/>Record Voucher</DropdownMenuItem>
                                        <DropdownMenuItem onClick={() => { setEditingPatient(p); setShowPatientForm(true); }} className="font-bold text-xs uppercase tracking-tight text-left text-left text-left text-left text-left"><Edit className="mr-2 h-4 w-4 text-blue-600 text-left text-left text-left text-left text-left"/>Edit Data</DropdownMenuItem>
                                        <DropdownMenuItem onClick={() => setReportingDeathFor(p)} className="font-bold text-xs uppercase tracking-tight text-rose-600 text-left text-left text-left text-left text-left text-left"><Skull className="mr-2 h-4 w-4 text-left text-left text-left text-left text-left"/>Report Mortality</DropdownMenuItem>
                                        <Separator className="my-1 text-left text-left text-left text-left" />
                                        <DropdownMenuItem onSelect={e => e.preventDefault()} asChild>
                                            <AlertDialog>
                                                <AlertDialogTrigger asChild>
                                                    <div className="relative flex cursor-default select-none items-center gap-2 rounded-sm px-2 py-1.5 text-xs outline-none transition-colors focus:bg-accent focus:text-accent-foreground text-destructive font-black uppercase w-full text-left text-left text-left">
                                                        <Trash2 className="mr-2 h-4 w-4 text-left text-left text-left"/>Delete Record
                                                    </div>
                                                </AlertDialogTrigger>
                                                <AlertDialogContent className="rounded-3xl border-none shadow-2xl text-left text-left text-left text-left">
                                                  <AlertDialogHeader className="text-left text-left text-left text-left text-left text-left text-left text-left text-left text-left text-left text-left text-left text-left text-left"><AlertDialogTitle className="font-black uppercase text-destructive tracking-tighter text-xl leading-none text-left text-left text-left text-left text-left text-left text-left">Delete Record?</AlertDialogTitle><AlertDialogDescription className="font-bold text-slate-600 pt-2 leading-relaxed text-left text-left text-left text-left text-left text-left text-left text-left">Permanently erase medical evidence for <span className="text-slate-900 font-black">"{p.name}"</span>?</AlertDialogDescription></AlertDialogHeader>
                                                  <AlertDialogFooter><AlertDialogCancel className="font-bold rounded-xl text-left text-left text-left text-left">Cancel</AlertDialogCancel><AlertDialogAction onClick={() => handleDeletePatient(p.id)} className="bg-destructive font-black rounded-xl uppercase text-[10px] tracking-widest leading-none text-left text-left text-left">DELETE</AlertDialogAction></AlertDialogFooter>
                                                </AlertDialogContent>
                                            </AlertDialog>
                                        </DropdownMenuItem>
                                    </DropdownMenuContent>
                                </DropdownMenu>
                            </div>
                          </TableCell>
                        </TableRow>
                      )
                    }) : (
                        <TableRow><TableCell colSpan={4} className="text-center py-24 italic opacity-20 uppercase font-black tracking-[0.2em] text-xs text-left text-left">Register Index Empty</TableCell></TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
            <CardFooter className="bg-slate-50 border-t py-3 flex justify-center text-left text-left text-left text-left">
                <p className="text-[10px] font-black uppercase text-slate-400 tracking-[0.5em] leading-none text-left text-left text-left text-left">AAM Health Register Protocol Active</p>
            </CardFooter>
          </Card>
        </div>

        <div className="space-y-8 text-left text-left text-left">
          <Card className="border-none shadow-xl rounded-3xl overflow-hidden bg-white h-fit text-left text-left text-left text-left">
              <CardHeader className="bg-slate-800 text-white p-6 pb-4 text-left text-left text-left text-left text-left">
                <div className="flex justify-between items-center text-left text-left text-left text-left text-left">
                    <CardTitle className="text-sm font-black uppercase tracking-widest leading-none text-left text-left text-left text-left text-left text-left">Monthly Log History</CardTitle>
                </div>
              </CardHeader>
              <CardContent className="p-0 max-h-[500px] overflow-auto scrollbar-hide text-left text-left text-left text-left">
                {sortedReports.length > 0 ? (
                  <Accordion type="single" collapsible className="w-full text-left text-left text-left text-left text-left">
                    {sortedReports.map((report) => (
                      <AccordionItem value={report.id} key={report.id} className="border-b last:border-0 hover:bg-slate-50 transition-colors group text-left text-left text-left text-left text-left">
                        <AccordionTrigger className="hover:no-underline py-4 px-6 text-left text-left text-left text-left text-left text-left text-left">
                          <div className="flex justify-between w-full pr-4 items-center text-left text-left text-left text-left text-left">
                            <span className="font-black uppercase text-[11px] text-slate-800 tracking-tight group-hover:text-primary transition-colors leading-none text-left text-left text-left text-left text-left">{`${months[report.month].label} ${report.year}`}</span>
                            {report.casesFound ? (
                              <Badge variant="destructive" className="font-black text-[8px] h-5 rounded-lg border-none shadow-lg shadow-red-100 leading-none text-left text-left text-left text-left">{getPatientDetails(report.patientIds).length} CASES</Badge>
                            ) : (
                              <Badge className="font-black text-[8px] h-5 rounded-lg opacity-40 leading-none border-none bg-slate-200 text-slate-500 text-left text-left text-left text-left">NIL</Badge>
                            )}
                          </div>
                        </AccordionTrigger>
                        <AccordionContent className="p-4 pt-0 bg-slate-50/50 text-left text-left text-left text-left text-left text-left">
                          {report.casesFound && getPatientDetails(report.patientIds).length > 0 ? (
                            <div className="space-y-2 pt-2 text-left text-left text-left text-left text-left">
                                {getPatientDetails(report.patientIds).map(p => (
                                    <div key={p.id} className="flex justify-between items-center p-2 rounded-xl bg-white border border-slate-100 shadow-sm hover:shadow-md transition-all group/item text-left text-left text-left text-left text-left">
                                        <span className="font-black uppercase text-[9px] text-slate-700 cursor-pointer group-hover/item:text-primary leading-none text-left text-left text-left text-left text-left" onClick={() => setViewingPatient(p)}>{p.name}</span>
                                        <div className="flex gap-1 text-left text-left text-left text-left">
                                            <Button variant="ghost" size="icon" className="h-6 w-6 rounded-full text-left text-left text-left text-left" onClick={() => setFollowingUpPatient(p)}><Activity className="h-3 w-3 text-left text-left text-left text-left"/></Button>
                                            <Button variant="ghost" size="icon" className="h-6 w-6 rounded-full text-left text-left text-left text-left" onClick={() => { setEditingPatient(p); setShowPatientForm(true); }}><Edit className="h-3 w-3 text-left text-left text-left text-left"/></Button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                          ) : <p className="text-[10px] text-slate-400 py-4 italic text-center font-bold uppercase leading-none text-left text-left text-left text-left text-left text-left">No anomalies recorded</p>}
                          <Separator className="my-3 opacity-50 text-left text-left text-left text-left text-left" />
                          <div className="flex flex-wrap justify-center gap-2 text-left text-left text-left text-left text-left">
                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button variant="outline" size="sm" className="h-7 text-[9px] font-black uppercase border-2 border-slate-200 hover:bg-slate-100 leading-none text-left text-left text-left text-left">
                                        <FileDown className="mr-1 h-3 w-3 text-left text-left text-left text-left text-left"/> EXPORT LIST
                                    </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end" className="rounded-xl border-none shadow-2xl text-left text-left text-left text-left text-left text-left text-left text-left">
                                    <DropdownMenuItem onClick={() => handleExport('pdf', 'monthly', report)} className="font-bold text-[10px] uppercase text-left text-left text-left text-left text-left text-left">Download PDF List</DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => handleExport('excel', 'monthly', report)} className="font-bold text-[10px] uppercase text-left text-left text-left text-left text-left text-left">Download Excel List</DropdownMenuItem>
                                </DropdownMenuContent>
                            </DropdownMenu>
                            <Button variant="ghost" size="sm" onClick={() => handleDeleteReport(report.id)} className="text-[9px] font-black text-destructive hover:bg-destructive/10 uppercase tracking-widest h-7 leading-none text-left text-left text-left text-left text-left text-left">DELETE LOG</Button>
                          </div>
                        </AccordionContent>
                      </AccordionItem>
                    ))}
                  </Accordion>
                ) : <p className="text-center text-muted-foreground py-20 font-black uppercase text-[10px] tracking-[0.2em] opacity-20 text-left text-left text-left text-left text-left">Archive Terminal Empty</p>}
              </CardContent>
          </Card>
        </div>
      </div>
      
      <Suspense fallback={<div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 text-left text-left text-left text-left text-left text-left text-left text-left text-left text-left text-left"><Loader/></div>}>
        {showPatientForm && (
          <DenguePatientForm
            open={showPatientForm}
            onOpenChange={setShowPatientForm}
            onSubmit={handleAddOrEditDenguePatient}
            faliyas={settings.faliyas.map(f => f.name)}
            chawls={settings.chawls || []}
            patientToEdit={editingPatient}
          />
        )}
      </Suspense>

      {followingUpPatient && (
        <Dialog open={!!followingUpPatient} onOpenChange={() => setFollowingUpPatient(null)}>
            <FollowUpForm 
                patient={followingUpPatient} 
                onSave={(records, nextFollowUp) => handleSaveFollowUp(records, nextFollowUp)} 
                onCancel={() => setFollowingUpPatient(null)} 
            />
        </Dialog>
      )}

      {reportingDeathFor && (
        <Dialog open={!!reportingDeathFor} onOpenChange={() => setReportingDeathFor(null)}>
            <MortalityForm 
                patient={reportingDeathFor} 
                onSave={handleMortalitySave} 
                onCancel={() => setReportingDeathFor(null)} 
            />
        </Dialog>
      )}

      {viewingPatient && (
        <Suspense fallback={null}>
            <PatientDetailsDialog
              patient={viewingPatient}
              open={!!viewingPatient}
              onOpenChange={(isOpen) => !isOpen && setViewingPatient(null)}
            />
        </Suspense>
      )}
    </div>
  );
}
