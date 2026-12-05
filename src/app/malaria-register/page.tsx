
"use client";

import React, { useState, useEffect, useMemo, Suspense, lazy } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import type { MalariaReport, Patient, MedicalRecord, DeathRecord } from '@/lib/types';
import { format, getYear, getMonth, addDays, parseISO, isValid, isBefore, startOfDay } from 'date-fns';
import { PlusCircle, Save, Edit, MoreHorizontal, Eye, Trash2, ArrowLeft, Bug, ClipboardList, ShieldCheck, User, AlertCircle, CheckCircle, Search, FileDown, FileText, FileSpreadsheet, ListChecks, X, CheckCircle2, UserCheck, CalendarSearch, AlertTriangle, Activity, Skull, SearchCheck } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Skeleton } from '@/components/ui/skeleton';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter as AlertDialogFooterComponent, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Input } from '@/components/ui/input';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Checkbox } from '@/components/ui/checkbox';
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
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';

const MalariaPatientForm = lazy(() => import('@/components/malaria-patient-form').then(module => ({ default: module.MalariaPatientForm })));
const PatientDetailsDialog = lazy(() => import('@/components/patient-details-dialog').then(module => ({ default: module.PatientDetailsDialog })));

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
            <DialogHeader className="bg-slate-800 text-white p-8">
                <DialogTitle className="text-2xl font-black uppercase tracking-tighter leading-none text-left">Malaria Surveillance Entry</DialogTitle>
                <p className="text-primary font-bold text-[10px] uppercase tracking-widest mt-2 leading-none text-left">Subject: {patient.name}</p>
            </DialogHeader>
            <div className="p-8 space-y-6 bg-white text-left text-left">
                <div className="space-y-1.5 text-left text-left">
                    <Label className="text-[10px] font-black uppercase text-slate-500 ml-1 leading-none text-left">Visit Date</Label>
                    <Input type="date" value={date} onChange={e => setDate(e.target.value)} className="h-11 font-bold border-slate-200 shadow-sm text-left" />
                </div>
                <div className="space-y-1.5 text-left text-left">
                    <Label className="text-[10px] font-black uppercase text-slate-500 ml-1 leading-none text-left text-left">Case Interaction Notes</Label>
                    <Textarea value={notes} onChange={e => setNotes(e.target.value)} placeholder="Enter details..." className="min-h-[120px] text-left" />
                </div>
                <div className="space-y-1.5 text-left text-left">
                    <Label className="text-[10px] font-black uppercase text-primary ml-1 text-left text-left">Scheduled Next Visit</Label>
                    <Input type="date" value={nextDate} onChange={e => setNextDate(e.target.value)} className="h-11 font-bold border-primary/20 bg-primary/5 text-left" />
                </div>
            </div>
            <DialogFooter className="bg-slate-50 p-6 border-t rounded-b-3xl text-left text-left">
                <Button variant="ghost" onClick={onCancel} className="font-bold uppercase text-xs text-left">Discard</Button>
                <Button onClick={handleSave} className="font-black uppercase tracking-widest shadow-xl shadow-primary/30 h-12 px-12 rounded-2xl text-left">COMMIT ENTRY</Button>
            </DialogFooter>
        </DialogContent>
    );
};

const MortalityForm = ({ patient, onSave, onCancel }: { patient: Patient, onSave: (date: string, place: 'Home' | 'Hospital' | 'On the way', remarks: string) => void, onCancel: () => void }) => {
    const [date, setDate] = useState(format(new Date(), 'yyyy-MM-dd'));
    const [place, setPlace] = useState<'Home' | 'Hospital' | 'On the way'>('Home');
    const [remarks, setRemarks] = useState('');

    return (
        <DialogContent className="rounded-3xl border-none shadow-2xl overflow-hidden p-0 text-left text-left text-left">
            <DialogHeader className="bg-slate-900 text-white p-8 text-left text-left">
                <DialogTitleModal className="text-2xl font-black uppercase tracking-tighter flex items-center gap-3 text-left leading-none text-left text-left text-left"><Skull className="text-rose-500 text-left"/> Report Mortality</DialogTitleModal>
                <p className="text-slate-400 font-bold text-[10px] uppercase tracking-widest mt-2 leading-none text-left text-left text-left">Closing Case: {patient.name}</p>
            </DialogHeader>
            <div className="p-8 space-y-6 bg-white text-left text-left">
                <div className="space-y-1.5 text-left text-left text-left">
                    <Label className="text-[10px] font-black uppercase text-slate-500 text-left text-left text-left">Date of Death *</Label>
                    <Input type="date" value={date} onChange={e => setDate(e.target.value)} className="h-11 font-bold border-slate-200 shadow-inner text-left" />
                </div>
                <div className="space-y-1.5 text-left text-left text-left">
                    <Label className="text-[10px] font-black uppercase text-slate-500 text-left text-left text-left">Place of Death *</Label>
                    <Select value={place} onValueChange={(v: any) => setPlace(v)}>
                        <SelectTrigger className="h-11 font-bold border-slate-200 text-left text-left text-left"><SelectValue /></SelectTrigger>
                        <SelectContent className="rounded-xl text-left text-left">
                            <SelectItem value="Home" className="font-bold uppercase text-[10px] text-left">HOME (DOMICILIARY)</SelectItem>
                            <SelectItem value="Hospital" className="font-bold uppercase text-[10px] text-left">HOSPITAL (INSTITUTIONAL)</SelectItem>
                            <SelectItem value="On the way" className="font-bold uppercase text-[10px] text-left">TRANSIT (ON THE WAY)</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
                <div className="space-y-1.5 text-left text-left text-left">
                    <Label className="text-[10px] font-black uppercase text-slate-500 text-left text-left text-left">Official Remarks</Label>
                    <Textarea value={remarks} onChange={e => setRemarks(e.target.value)} placeholder="Enter details..." className="min-h-[100px] border-slate-200 text-left" />
                </div>
            </div>
            <DialogFooter className="bg-slate-50 p-6 border-t rounded-b-[2rem] text-left text-left text-left">
                <Button variant="ghost" onClick={onCancel} className="font-black uppercase text-xs text-left">Discard</Button>
                <Button onClick={() => onSave(date, place, remarks)} className="bg-destructive hover:bg-destructive/90 font-black uppercase tracking-widest h-12 px-12 rounded-2xl shadow-xl shadow-primary/30 leading-none text-left">COMMIT TO DEATH REGISTER</Button>
            </DialogFooter>
        </DialogContent>
    );
};


export default function MalariaRegisterPage() {
  const { settings, isInitialSetup, updateMalariaPatients, updateMalariaReports, updateDeathRecords } = useAppContext();
  const { addToTrash } = useTrash();
  
  const patients = useMemo(() => settings.malariaPatients || [], [settings.malariaPatients]);
  const reports = useMemo(() => settings.malariaReports || [], [settings.malariaReports]);
  const allStaff = useMemo(() => [
    ...(settings.staff || []),
    ...(settings.ashaWorkers || [])
  ], [settings.staff, settings.ashaWorkers]);
  
  const [selectedYear, setSelectedYear] = useState<string>(currentYear.toString());
  const [selectedMonth, setSelectedMonth] = useState<string>(getMonth(new Date()).toString());
  const [casesFound, setCasesFound] = useState<string>('no');
  const [showPatientForm, setShowPatientForm] = useState(false);
  const [editingPatient, setEditingPatient] = useState<Patient | null>(null);
  const [followingUpPatient, setFollowingUpPatient] = useState<Patient | null>(null);
  const [reportingDeathFor, setReportingDeathFor] = useState<Patient | null>(null);
  const [selectedHistoryYear, setSelectedHistoryYear] = useState<string>(currentYear.toString());
  const [exportStaffId, setExportStaffId] = useState<string>('all');
  const [selectedReportIds, setSelectedReportIds] = useState<Set<string>>(new Set());
  const { toast } = useToast();
  const router = useRouter();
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
    const reportId = `rep-malaria-${year}-${month}-${settings.aamCentreId}`;

    const existingReport = reports.find(r => r.id === reportId);
    if (existingReport) {
        toast({ title: 'Report Already Exists' });
        return;
    }

    const newReport: MalariaReport = {
      id: reportId,
      year,
      month,
      casesFound: false,
      aamCentreId: settings.aamCentreId!,
      aamCentreName: settings.aamCentreName,
    };
    
    updateMalariaReports([...reports, newReport]);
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
  
  const handleAddOrEditMalariaPatient = (patientData: Omit<Patient, "id" | "records" | "createdAt" | "caseId" | "patientId" | "status" | "aamCentreId" | "aamCentreName" | "phc">) => {
    if (!settings.aamCentreId || !patientData.dateOfResult) {
      toast({ title: "Error", description: "Date of Result is required.", variant: "destructive" });
      return;
    }
    const treatmentDate = parseISO(patientData.dateOfResult as string);
    const treatmentYear = getYear(treatmentDate);
    
    if (editingPatient) {
        const updatedPatients = patients.map(p => p.id === editingPatient.id ? { ...editingPatient, ...patientData } as Patient : p);
        updateMalariaPatients(updatedPatients);
        toast({ title: "Index Updated" });
    } else {
        const yearMalariaPatients = patients.filter(p => 
            p.disease === 'Malaria' &&
            p.dateOfResult &&
            getYear(parseISO(p.dateOfResult)) === treatmentYear
        );

        const nextCaseId = (yearMalariaPatients.length + 1).toString();

        const newPatient: Patient = {
          ...patientData,
          id: `malaria-${Date.now()}`,
          patientId: `${settings.aamCentreId.substring(0, 3).toUpperCase()}-ML-${treatmentYear}-${String(nextCaseId).padStart(4, '0')}`,
          caseId: nextCaseId,
          createdAt: new Date().toISOString(),
          records: [],
          disease: 'Malaria',
          status: 'New',
          aamCentreId: settings.aamCentreId,
          aamCentreName: settings.aamCentreName,
          phc: settings.phcName,
          followUpDate: patientData.followUpDate || addDays(treatmentDate, 7).toISOString(),
        } as Patient;
        
        updateMalariaPatients([newPatient, ...patients]);

        const reportYear = getYear(treatmentDate);
        const reportMonth = getMonth(treatmentDate);
        const reportId = `rep-malaria-${reportYear}-${reportMonth}-${settings.aamCentreId}`;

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
                aamCentreId: settings.aamCentreId!,
                aamCentreName: settings.aamCentreName,
            });
        }
        updateMalariaReports(allReports);
        toast({ title: "Patient Indexed" });
    }
    setShowPatientForm(false);
    setEditingPatient(null);
  };

  const handleSaveFollowUp = (records: MedicalRecord[], nextFollowUp?: string) => {
    if (!followingUpPatient) return;
    const updatedPatients = patients.map(p => p.id === followingUpPatient.id ? { ...p, records, followUpDate: nextFollowUp || p.followUpDate } : p);
    updateMalariaPatients(updatedPatients);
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
        remarks: `[MALARIA CASE] ${remarks}`,
        aamCentreId: settings.aamCentreId!,
        aamCentreName: settings.aamCentreName
    };

    updateDeathRecords([...(settings.deathRecords || []), deathRecord]);
    updateMalariaPatients(patients.map(p => p.id === reportingDeathFor.id ? { ...p, status: 'Death', deathDate: date, deathPlace: place } : p));
    
    setReportingDeathFor(null);
    toast({ title: 'Mortality Logged' });
  };

  const handleDeletePatient = (id: string) => {
    const patientToDelete = patients.find(p => p.id === id);
    if (patientToDelete) {
        addToTrash({ id: patientToDelete.id, dataType: 'malariaPatients', aamCentreId: settings.aamCentreId!, data: patientToDelete });
    }
    updateMalariaPatients(patients.filter(p => p.id !== id));
    updateMalariaReports(reports.map(report => ({
        ...report,
        patientIds: report.patientIds?.filter((pid: any) => pid !== id) || []
    })));
    toast({ title: 'Record Deleted', variant: 'destructive' });
  };

  const handleExport = (formatType: 'pdf' | 'excel', exportType: 'bulk' | 'monthly', data?: any) => {
    let listToExport: MalariaReport[] = [];
    if (exportType === 'monthly' && data) {
        listToExport = [data];
    } else {
        listToExport = reports.filter(r => selectedReportIds.has(r.id)).sort((a,b) => (a.year - b.year) || (a.month - b.month));
    }

    if (listToExport.length === 0) {
        toast({ variant: 'destructive', title: 'No Data Found' });
        return;
    }

    const compiledData: any[] = [];
    listToExport.forEach(report => {
        const reportPatients = getPatientDetails(report.patientIds);
        if (reportPatients.length > 0) {
            reportPatients.forEach(p => {
                compiledData.push({
                    'PERIOD': `${months[report.month].label} ${report.year}`,
                    'ID': p.patientId,
                    'NAME': p.name.toUpperCase(),
                    'AGE/GENDER': `${p.ageAtIdentification}/${p.gender?.charAt(0) || '?'}`,
                    'FALIYA': p.faliya,
                    'DATE': format(parseISO(p.dateOfResult), 'dd-MM-yy'),
                    'STATUS': p.status
                });
            });
        } else {
            compiledData.push({
                'PERIOD': `${months[report.month].label} ${report.year}`,
                'ID': 'NIL',
                'NAME': 'NIL REPORT',
                'AGE/GENDER': '-', 'FALIYA': '-', 'DATE': '-', 'STATUS': '-'
            });
        }
    });

    if (formatType === 'pdf') {
        const doc = new jsPDF({ orientation: 'landscape' });
        addFontAndSet(doc);
        const pageWidth = doc.internal.pageSize.getWidth();
        doc.setFontSize(18).setFont('helvetica', 'bold').text(settings.aamCentreName.toUpperCase(), pageWidth / 2, 15, { align: 'center' });
        (doc as any).autoTable({
            head: [Object.keys(compiledData[0])],
            body: compiledData.map(Object.values),
            startY: 25,
            theme: 'grid',
            styles: { font: 'PT Sans', fontSize: 8, halign: 'center' },
            margin: { left: 10, right: 10 }
        });
        doc.save(`Malaria_Report_${format(new Date(), 'yyyyMMdd')}.pdf`);
    } else {
        const worksheet = XLSX.utils.json_to_sheet(compiledData);
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, "Report");
        XLSX.writeFile(workbook, `Malaria_Report_${format(new Date(), 'yyyyMMdd')}.xlsx`);
    }
    toast({ title: "Registry Data Exported" });
  };

  const sortedReports = useMemo(() => {
    return [...reports].sort((a,b) => (b.year - a.year) || (b.month - a.month));
  }, [reports]);

  const getPatientDetails = (patientIds?: string[]) => {
    if (!patientIds) return [];
    return patientIds.map(id => patients.find(p => p.id === id)).filter(Boolean) as Patient[];
  };

  if (isInitialSetup) return <SetupScreen />;

  return (
    <div className="flex flex-col min-h-screen bg-slate-50/30 p-4 md:p-8 pt-6 w-full max-w-full overflow-x-hidden text-left text-left">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-2 text-left text-left">
        <div className="flex items-center gap-4 text-left text-left">
            <Button variant="default" size="lg" className="h-12 w-12 p-0 shadow-lg text-left" onClick={() => router.back()}>
                <ArrowLeft className="h-6 w-6 text-left text-left" />
            </Button>
            <div className="flex flex-col text-left text-left">
                <h2 className="text-3xl font-black tracking-tighter uppercase text-slate-800 leading-none text-left text-left">Malaria Register</h2>
                <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.3em] opacity-60 mt-0.5 leading-none text-left text-left">Official Monitoring Terminal</p>
            </div>
        </div>
        <Badge variant="outline" className="h-8 px-3 border-2 border-primary/20 bg-white flex items-center gap-2 text-left text-left text-left">
            <ShieldCheck className="h-3.5 w-3.5 text-primary text-left text-left" />
            <span className="font-black text-[9px] uppercase tracking-widest text-slate-600 leading-none text-left text-left">Protocol v5.0 Active Sync</span>
        </Badge>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mt-6 text-left text-left">
        <div className="lg:col-span-2 space-y-8 text-left text-left">
            <Card className="border-none shadow-2xl rounded-[2rem] overflow-hidden bg-white text-left text-left">
                <CardHeader className="bg-slate-800 text-white p-8 pb-6 text-left text-left">
                    <CardTitle className="text-sm font-black uppercase tracking-widest leading-none text-left text-left">Surveillance Commitment Terminal</CardTitle>
                    <CardDescription className="text-slate-400 font-bold uppercase text-[9px] mt-2 leading-none text-left text-left text-left">File monthly case status updates</CardDescription>
                </CardHeader>
                <CardContent className="p-8 space-y-6 text-left text-left">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-left text-left">
                        <div className="space-y-1.5 text-left text-left text-left">
                            <Label className="text-[10px] font-black uppercase text-slate-500 ml-1 leading-none text-left text-left">Registry Year</Label>
                            <Select value={selectedYear} onValueChange={setSelectedYear}>
                                <SelectTrigger className="h-11 font-bold border-slate-200 shadow-sm text-left text-left"><SelectValue placeholder="Year" /></SelectTrigger>
                                <SelectContent className="rounded-xl text-left text-left">
                                    {years.map(y => <SelectItem key={y} value={y} className="font-bold text-left text-left">{y}</SelectItem>)}
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-1.5 text-left text-left text-left">
                            <Label className="text-[10px] font-black uppercase text-slate-500 ml-1 leading-none text-left text-left">Reporting Month</Label>
                            <Select value={selectedMonth} onValueChange={setSelectedMonth}>
                                <SelectTrigger className="h-11 font-bold border-slate-200 shadow-sm text-left text-left"><SelectValue placeholder="Month" /></SelectTrigger>
                                <SelectContent className="rounded-xl text-left text-left">
                                    {months.map(m => <SelectItem key={m.value} value={m.value} className="font-bold uppercase text-[10px] text-left text-left">{m.label}</SelectItem>)}
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                    <div className="p-6 bg-slate-50 rounded-2xl border-2 border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-4 text-left text-left">
                        <div className="space-y-1 text-left w-full sm:w-auto text-left text-left">
                            <Label className="font-black text-xs uppercase tracking-tight text-slate-700 leading-none text-left text-left">Clinical Anomalies Found?</Label>
                            <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest italic leading-none mt-1 text-left text-left">Confirmed Malaria cases in this area</p>
                        </div>
                        <Select value={casesFound} onValueChange={handleCasesFoundChange}>
                            <SelectTrigger className="w-full sm:w-[250px] h-11 font-bold border-slate-200 shadow-sm uppercase text-[9px] tracking-widest text-left text-left"><SelectValue placeholder="Select Status" /></SelectTrigger>
                            <SelectContent className="rounded-xl text-left text-left text-left">
                                <SelectItem value="no" className="font-bold text-left text-left">NO CASES (COMMIT NIL)</SelectItem>
                                <SelectItem value="yes" className="font-bold text-left text-left">YES, CASES FOUND</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                </CardContent>
                <CardFooter className="bg-slate-50 border-t p-6 flex justify-end gap-3 text-left text-left">
                    <Button onClick={handleReportSelection} className="font-black uppercase tracking-widest shadow-xl shadow-primary/30 h-12 px-12 rounded-2xl leading-none text-left text-left">
                        <PlusCircle className="mr-2 h-5 w-5 text-left text-left" />
                        {casesFound === 'yes' ? 'PROCEED TO INDEX' : 'COMMIT NIL REPORT'}
                    </Button>
                </CardFooter>
            </Card>
            
            {selectedReportIds.size > 0 && (
                <Card className="border-none shadow-2xl rounded-3xl bg-primary text-white overflow-hidden animate-in slide-in-from-top-4 text-left text-left">
                    <CardContent className="p-6 flex wrap items-center justify-between gap-6 text-left text-left">
                        <div className="flex items-center gap-4 text-left text-left text-left">
                            <div className="h-12 w-12 rounded-2xl bg-white/20 flex items-center justify-center text-left text-left">
                                <ListChecks className="h-6 w-6 text-left text-left"/>
                            </div>
                            <div className="flex flex-col text-left text-left">
                                <p className="text-[9px] font-black uppercase tracking-widest opacity-70 leading-none text-left text-left">{selectedReportIds.size} MONTHS SELECTED</p>
                                <h4 className="text-xl font-black uppercase tracking-tight leading-none mt-1 text-left text-left">Consolidated Bulk Export</h4>
                            </div>
                        </div>
                        <div className="flex gap-2 text-left text-left text-left">
                            <Button variant="outline" className="bg-white/10 border-white/20 text-white font-black text-[10px] h-10 px-6 uppercase text-left text-left" onClick={() => handleExport('pdf', 'bulk')}>PDF BUNDLE</Button>
                            <Button variant="outline" className="bg-white/10 border-white/20 text-white font-black text-[10px] h-10 px-6 uppercase text-left text-left" onClick={() => handleExport('excel', 'bulk')}>EXCEL SHEET</Button>
                            <Button variant="ghost" size="icon" className="h-10 w-10 text-white hover:bg-white/10 text-left text-left" onClick={() => setSelectedReportIds(new Set())}><X className="text-left text-left"/></Button>
                        </div>
                    </CardContent>
                </Card>
            )}

            <Card className="border-none shadow-xl rounded-[2.5rem] overflow-hidden bg-white text-left text-left">
                <CardHeader className="bg-white border-b border-slate-100 p-8 text-left text-left">
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-6 text-left text-left">
                        <div className="flex items-center gap-4 text-left text-left text-left">
                            <div className="h-14 w-14 rounded-2xl bg-primary/10 flex items-center justify-center text-primary text-left text-left">
                                <ClipboardList className="h-8 w-8 text-left text-left" />
                            </div>
                            <div className="flex flex-col text-left text-left text-left">
                                <CardTitle className="text-2xl font-black uppercase tracking-tight text-slate-800 leading-none text-left text-left text-left">Monthly Audit ledger</CardTitle>
                                <CardDescription className="text-xs font-bold uppercase tracking-widest text-slate-400 mt-2 leading-none text-left text-left text-left">Digital Master Logs Index</CardDescription>
                            </div>
                        </div>
                        <div className="flex items-center gap-2 text-left text-left">
                            <Checkbox 
                                id="select-all-reports" 
                                checked={selectedReportIds.size === reports.length && reports.length > 0} 
                                onCheckedChange={(val) => {
                                    if(val) setSelectedReportIds(new Set(reports.map(r=>r.id)));
                                    else setSelectedReportIds(new Set());
                                }}
                                className="h-5 w-5 rounded border-2 text-left"
                            />
                            <Label htmlFor="select-all-reports" className="text-[10px] font-black uppercase text-slate-500 cursor-pointer text-left text-left">SELECT ALL</Label>
                        </div>
                    </div>
                </CardHeader>
                <CardContent className="p-0 text-left text-left text-left">
                    <div className="overflow-x-auto scrollbar-hide text-left text-left text-left">
                        <Accordion type="single" collapsible className="w-full text-left text-left">
                            {sortedReports.map(report => {
                                const reportPatients = getPatientDetails(report.patientIds);
                                const isSelected = selectedReportIds.has(report.id);
                                return (
                                    <AccordionItem value={report.id} key={report.id} className="border-b last:border-0 hover:bg-slate-50 transition-colors group text-left text-left">
                                        <div className="flex items-center p-2 w-full text-left text-left text-left">
                                            <div className="px-4 text-left" onClick={e => e.stopPropagation()}>
                                                <Checkbox 
                                                    checked={isSelected} 
                                                    onCheckedChange={(val) => {
                                                        const next = new Set(selectedReportIds);
                                                        if(val) next.add(report.id); else next.delete(report.id);
                                                        setSelectedReportIds(next);
                                                    }}
                                                    className="h-5 w-5 rounded-md border-2 text-left"
                                                />
                                            </div>
                                            <AccordionTrigger className="hover:no-underline py-4 px-2 flex-1 group-data-[state=open]:text-primary transition-colors text-left text-left text-left">
                                                <div className="flex justify-between w-full pr-4 items-center text-left text-left text-left">
                                                    <span className="font-black uppercase text-lg text-slate-800 tracking-tight group-hover:text-primary transition-colors leading-none text-left text-left text-left">{`${months[report.month].label} ${report.year}`}</span>
                                                    {report.casesFound ? (
                                                        <Badge variant="destructive" className="font-black text-[8px] h-5 rounded-lg border-none shadow-lg shadow-red-100 leading-none text-left text-left text-left">{reportPatients.length} ANOMALIES</Badge>
                                                    ) : (
                                                        <Badge className="font-black text-[8px] h-5 rounded-lg opacity-40 leading-none border-none bg-slate-200 text-slate-500 text-left text-left text-left">NIL REPORT</Badge>
                                                    )}
                                                </div>
                                            </AccordionTrigger>
                                            <div className="px-4 flex items-center gap-1 text-left text-left" onClick={e => e.stopPropagation()}>
                                                <DropdownMenu>
                                                    <DropdownMenuTrigger asChild>
                                                        <Button variant="ghost" size="sm" className="h-9 font-black uppercase text-[10px] text-slate-400 hover:text-slate-900 leading-none text-left text-left">
                                                            <FileDown className="mr-2 h-4 w-4 text-left text-left text-left"/> EXPORT
                                                        </Button>
                                                    </DropdownMenuTrigger>
                                                    <DropdownMenuContent align="end" className="rounded-xl border-none shadow-2xl text-left text-left text-left">
                                                        <DropdownMenuItem onClick={() => handleExport('pdf', 'monthly', report)} className="font-bold text-xs uppercase tracking-tight text-primary text-left text-left text-left text-left"><FileText className="mr-2 h-4 w-4 text-primary text-left text-left text-left text-left"/>Download Month PDF</DropdownMenuItem>
                                                        <DropdownMenuItem onClick={() => handleExport('excel', 'monthly', report)} className="font-bold text-xs uppercase tracking-tight text-green-600 text-left text-left text-left text-left"><FileSpreadsheet className="mr-2 h-4 w-4 text-green-600 text-left text-left text-left text-left"/>Download Month Excel</DropdownMenuItem>
                                                        <Separator className="my-1 text-left text-left" />
                                                        <AlertDialog>
                                                            <AlertDialogTrigger asChild>
                                                                <div className="relative flex cursor-default select-none items-center gap-2 rounded-sm px-2 py-1.5 text-sm outline-none transition-colors focus:bg-accent focus:text-accent-foreground text-destructive font-black uppercase w-full text-left text-left">
                                                                    <Trash2 className="mr-2 h-4 w-4 text-left text-left"/>Delete Monthly Log
                                                                </div>
                                                            </AlertDialogTrigger>
                                                            <AlertDialogContent className="rounded-3xl border-none shadow-2xl text-left text-left text-left">
                                                                <AlertDialogHeader className="text-left text-left text-left text-left"><AlertDialogTitle className="font-black uppercase text-destructive tracking-tighter text-xl text-left leading-none text-left text-left text-left">Delete Monthly Log?</AlertDialogTitle><AlertDialogDescription className="font-bold text-slate-600 pt-2 leading-relaxed text-left text-left text-left text-left">Permanently erase audit trail for <span className="text-slate-900 font-black">{months[report.month].label} {report.year}</span>?</AlertDialogDescription></AlertDialogHeader>
                                                                <AlertDialogFooterComponent className="text-left text-left text-left text-left text-left"><AlertDialogCancel className="font-bold rounded-xl text-left text-left text-left text-left">Cancel</AlertDialogCancel><AlertDialogAction onClick={() => updateMalariaReports(reports.filter(r => r.id !== report.id))} className="bg-destructive font-black rounded-xl uppercase text-[10px] leading-none text-left text-left text-left text-left">DELETE</AlertDialogAction></AlertDialogFooterComponent>
                                                            </AlertDialogContent>
                                                        </AlertDialog>
                                                    </DropdownMenuContent>
                                                </DropdownMenu>
                                                </div>
                                        </div>
                                        <AccordionContent className="p-6 pt-0 bg-slate-50/50 border-t border-slate-50 text-left text-left">
                                            {report.casesFound && reportPatients.length > 0 ? (
                                                <div className="space-y-2 pt-4 text-left text-left text-left text-left">
                                                    {reportPatients.map(p => {
                                                        const due = isFollowUpDue(p);
                                                        const investigationCompleted = !!p.malariaCaseInvestigation;
                                                        
                                                        return (
                                                            <div key={p.id} className={cn("flex justify-between items-center p-3 rounded-2xl bg-white border border-slate-100 shadow-sm hover:shadow-md transition-all group/item text-left text-left text-left text-left text-left", due && "bg-rose-50/20")}>
                                                                <div className="flex items-center gap-3 text-left text-left text-left text-left">
                                                                    <div className="h-8 w-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-400 group-hover/item:text-primary transition-colors border shadow-sm text-left text-left text-left text-left text-left text-left"><User className="h-4 w-4 text-left text-left text-left text-left" /></div>
                                                                    <div className="flex flex-col text-left text-left text-left">
                                                                        <div className="flex items-center gap-2 text-left text-left text-left">
                                                                            <span className="font-black text-xs uppercase text-slate-800 leading-none cursor-pointer text-left text-left text-left" onClick={() => setViewingPatient(p)}>{p.name}</span>
                                                                            {due && (
                                                                                <Button 
                                                                                    variant="destructive" 
                                                                                    size="sm" 
                                                                                    className="h-5 px-2 text-[8px] font-black uppercase tracking-tighter shadow-lg animate-pulse text-left text-left"
                                                                                    onClick={() => setFollowingUpPatient(p)}
                                                                                >
                                                                                    <AlertTriangle className="h-2 w-2 mr-1 text-left text-left text-left"/>FOLLOW-UP DUE
                                                                                </Button>
                                                                            )}
                                                                        </div>
                                                                        <div className="flex items-center gap-2 mt-1.5 text-left text-left text-left text-left">
                                                                            <span className="text-[8px] font-bold text-slate-400 uppercase tracking-tighter leading-none text-left text-left text-left">{p.faliya} | {p.malariaTestType}</span>
                                                                            {investigationCompleted ? (
                                                                                <Badge className="bg-green-600 text-white border-none font-black text-[7px] h-3.5 px-1.5 uppercase leading-none text-left text-left">INV OK</Badge>
                                                                            ) : (
                                                                                <Badge variant="destructive" className="font-black text-[7px] h-3.5 px-1.5 uppercase leading-none animate-pulse text-left text-left">INV PENDING</Badge>
                                                                            )}
                                                                        </div>
                                                                    </div>
                                                                </div>
                                                                <div className="flex gap-1 text-left text-left text-left">
                                                                    <Button variant="outline" size="sm" className="h-8 font-black uppercase text-[10px] border-2 border-primary/20 text-primary hover:bg-primary/5 leading-none rounded-lg text-left text-left" onClick={() => setFollowingUpPatient(p)}><Activity className="h-3.5 w-3.5 mr-1 text-left text-left text-left text-left"/>INTERACT</Button>
                                                                    <Button variant="ghost" size="icon" className="h-7 w-7 text-primary hover:bg-primary/10 rounded-full text-left text-left text-left" onClick={() => setViewingPatient(p)}><Eye className="h-3.5 w-3.5 text-left text-left text-left"/></Button>
                                                                    <DropdownMenu>
                                                                        <DropdownMenuTrigger asChild>
                                                                            <Button variant="ghost" size="icon" className="h-7 w-7 text-slate-400 hover:bg-slate-100 rounded-full text-left text-left text-left"><MoreHorizontal className="h-3.5 w-3.5 text-left text-left"/></Button>
                                                                        </DropdownMenuTrigger>
                                                                        <DropdownMenuContent align="end" className="rounded-xl border-none shadow-2xl text-left text-left text-left">
                                                                            <DropdownMenuItem onClick={() => handleVoucherExport(p)} className="font-bold text-xs uppercase tracking-tight text-primary text-left text-left text-left text-left text-left text-left"><FileDown className="mr-2 h-4 w-4 text-blue-600 text-left text-left text-left text-left"/>Registry Voucher</DropdownMenuItem>
                                                                            <DropdownMenuItem onClick={() => setReportingDeathFor(p)} className="font-bold text-xs uppercase tracking-tight text-rose-600 text-left text-left text-left text-left text-left"><Skull className="mr-2 h-4 w-4 text-left text-left text-left"/>Report Mortality</DropdownMenuItem>
                                                                            <Separator className="my-1 text-left text-left text-left" />
                                                                            <AlertDialog>
                                                                                <AlertDialogTrigger asChild>
                                                                                    <div className="relative flex cursor-default select-none items-center gap-2 rounded-sm px-2 py-1.5 text-sm outline-none transition-colors focus:bg-accent focus:text-accent-foreground text-destructive font-black uppercase w-full text-left text-left text-left">
                                                                                        <Trash2 className="mr-2 h-4 w-4 text-left text-left text-left"/>Delete Case File
                                                                                    </div>
                                                                                </AlertDialogTrigger>
                                                                                <AlertDialogContent className="rounded-3xl border-none shadow-2xl text-left text-left text-left text-left text-left">
                                                                                    <AlertDialogHeader className="text-left text-left text-left text-left text-left"><AlertDialogTitle className="font-black uppercase text-destructive tracking-tighter text-xl text-left leading-none text-left text-left text-left text-left text-left">Delete Patient Record?</AlertDialogTitle><AlertDialogDescription className="font-bold text-slate-600 pt-2 leading-relaxed text-left text-left text-left text-left text-left">Permanently erase medical evidence for <span className="text-slate-900 font-black">"{p.name}"</span>?</AlertDialogDescription></AlertDialogHeader>
                                                                                    <AlertDialogFooterComponent className="text-left text-left text-left text-left text-left text-left text-left"><AlertDialogCancel className="font-bold rounded-xl text-left text-left text-left">Cancel</AlertDialogCancel><AlertDialogAction onClick={() => handleDeletePatient(p.id)} className="bg-destructive font-black rounded-xl uppercase text-[10px] leading-none text-left text-left text-left">DELETE</AlertDialogAction></AlertDialogFooterComponent>
                                                                                </AlertDialogContent>
                                                                            </AlertDialog>
                                                                        </DropdownMenuContent>
                                                                    </DropdownMenu>
                                                                    </div>
                                                            </div>
                                                        );
                                                    })}
                                                </div>
                                            ) : <p className="text-[10px] font-black text-slate-400 py-6 italic text-center font-bold uppercase leading-none opacity-40 text-left text-left text-left">System Idle: No anomalies recorded</p>}
                                        </AccordionContent>
                                    </AccordionItem>
                                );
                            })}
                        </Accordion>
                        {reports.length === 0 && (
                            <div className="text-center py-24 opacity-20 flex flex-col items-center text-left text-left text-left text-left">
                                <Bug className="h-16 w-16 mb-4 text-left text-left text-left" />
                                <p className="font-black uppercase tracking-[0.3em] text-xs leading-none text-left text-left text-left">Register Interface Standby</p>
                            </div>
                        )}
                    </div>
                </CardContent>
                <CardFooter className="bg-slate-50 border-t py-3 flex justify-center text-left text-left text-left">
                    <p className="text-[10px] font-black uppercase text-slate-400 tracking-[0.5em] leading-none text-left text-left text-left text-left">AAM National Monitoring Protocol v5.0 Active</p>
                </CardFooter>
            </Card>
        </div>

        <div className="space-y-8 text-left text-left text-left text-left">
           <Card className="border-none shadow-xl rounded-3xl overflow-hidden bg-white h-fit text-left text-left text-left text-left">
                <CardHeader className="bg-slate-800 text-white p-6 pb-4 text-left text-left text-left text-left">
                    <CardTitle className="text-sm font-black uppercase tracking-widest flex items-center gap-2 leading-none text-left text-left text-left text-left"><CalendarSearch className="h-4 w-4 text-primary text-left text-left" /> Annual Audit Terminal</CardTitle>
                </CardHeader>
                <CardContent className="p-6 space-y-6 text-left text-left text-left text-left">
                    <div className="space-y-4 text-left text-left text-left text-left">
                        <div className="space-y-1.5 text-left text-left text-left text-left">
                            <Label className="text-[9px] font-black uppercase text-slate-400 ml-1 text-left text-left text-left">1. Target Assessment Year</Label>
                            <Select value={selectedHistoryYear} onValueChange={setSelectedHistoryYear}>
                                <SelectTrigger className="w-full bg-slate-50 font-black h-11 border-2 border-slate-100 rounded-xl text-left text-left text-left text-left"><SelectValue placeholder="Select Year" /></SelectTrigger>
                                <SelectContent className="rounded-xl text-left text-left text-left text-left">{historyYears.map(y => <SelectItem key={y} value={y} className="font-bold text-left text-left">{y}</SelectItem>)}</SelectContent>
                            </Select>
                        </div>
                        
                        <div className="space-y-1.5 text-left text-left text-left text-left text-left text-left">
                            <Label className="text-[9px] font-black uppercase text-slate-400 ml-1 text-left text-left text-left text-left">2. Staff Focal Point (Optional)</Label>
                            <Select value={exportStaffId} onValueChange={setExportStaffId}>
                                <SelectTrigger className="w-full bg-slate-50 font-black h-11 border-2 border-slate-100 rounded-xl text-left text-left text-left text-left"><SelectValue /></SelectTrigger>
                                <SelectContent className="rounded-xl text-left text-left text-left text-left text-left text-left">
                                    <SelectItem value="all" className="font-black text-[10px] uppercase text-left text-left">CONSOLIDATED (ALL STAFF)</SelectItem>
                                    {allStaff.map(s => <SelectItem key={s.id} value={s.id} className="font-bold text-[10px] uppercase text-left text-left text-left">{s.name} ({s.role})</SelectItem>)}
                                </SelectContent>
                            </Select>
                        </div>

                        <Separator className="opacity-50 text-left text-left text-left text-left text-left text-left" />
                        
                        <div className="space-y-2 text-left text-left text-left text-left text-left text-left text-left text-left">
                            <Label className="text-[9px] font-black uppercase text-slate-400 ml-1 text-left text-left text-left text-left">3. Export Selection Portfolio</Label>
                            <div className="grid grid-cols-1 gap-2 text-left text-left text-left text-left text-left text-left text-left text-left">
                                <Button variant="outline" className="justify-between h-11 font-black text-[10px] uppercase border-2 border-slate-100 hover:bg-primary/5 hover:text-primary transition-all rounded-xl leading-none text-left text-left text-left" onClick={() => handleExport('pdf', 'monthly')}>
                                    <span className="text-left text-left text-left text-left">CALENDAR YEAR (JAN-DEC)</span>
                                    <FileText className="h-4 w-4 text-left text-left text-left" />
                                </Button>
                                <Button variant="outline" className="justify-between h-11 font-black text-[10px] uppercase border-2 border-slate-100 hover:bg-green-50 hover:text-green-600 transition-all rounded-xl leading-none text-left text-left text-left text-left" onClick={() => handleExport('excel', 'monthly')}>
                                    <span className="text-left text-left text-left text-left">MASTER EXCEL ARCHIVE</span>
                                    <FileSpreadsheet className="h-4 w-4 text-left text-left text-left" />
                                </Button>
                            </div>
                        </div>
                    </div>
                </CardContent>
                <CardFooter className="bg-slate-50 p-4 border-t text-center text-left text-left text-left text-left text-left text-left text-left text-left">
                    <p className="text-[8px] font-bold text-slate-400 uppercase tracking-widest leading-none w-full text-left text-left text-left">Individual Performance Analytics Enabled</p>
                </CardFooter>
            </Card>
        </div>
      </div>
      
      <Suspense fallback={<div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 text-left text-left text-left text-left text-left text-left text-left text-left"><Loader /></div>}>
        {showPatientForm && (
            <MalariaPatientForm
                open={showPatientForm}
                onOpenChange={setShowPatientForm}
                onSubmit={handleAddOrEditMalariaPatient}
                faliyas={settings.faliyas.map(f => f.name)}
                chawls={settings.chawls || []}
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
            <MortalityForm patient={reportingDeathFor} onSave={handleMortalitySave} onCancel={() => setReportingDeathFor(null)} />
        </Dialog>
      )}

       <Suspense fallback={null}>
        {viewingPatient && (
            <PatientDetailsDialog
              patient={viewingPatient}
              open={!!viewingPatient}
              onOpenChange={(isOpen) => !isOpen && setViewingPatient(null)}
            />
        )}
       </Suspense>
       <div className="text-center py-10 opacity-20 text-left text-left text-left text-left text-left text-left text-left">
            <p className="text-[10px] font-black uppercase tracking-[0.5em] leading-none text-muted-foreground text-center text-left text-left">Official Malaria Documentation Network Protocol v5.0 Active</p>
        </div>
    </div>
  );
}
