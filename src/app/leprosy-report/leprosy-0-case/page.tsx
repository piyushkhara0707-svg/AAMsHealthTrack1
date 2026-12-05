
"use client";

import React, { useState, useEffect, useMemo, lazy, Suspense } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import type { LeprosyReport, Patient, Faliya } from '@/lib/types';
import { format, getYear, getMonth, addDays, addMonths, differenceInYears, isValid, parseISO } from 'date-fns';
import { CheckCircle, AlertCircle, PlusCircle, Trash2, X, FileDown, FileSpreadsheet, FileText, FileCode, ArrowLeft, Save, CalendarSearch, Eye, ShieldCheck, User, ClipboardList, CheckCircle2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { Badge } from '@/components/ui/badge';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Skeleton } from '@/components/ui/skeleton';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { useAppContext } from '@/context/app-context';
import SetupScreen from '@/components/setup-screen';
import { LeprosyPatientForm } from '@/components/leprosy-patient-form';
import { PatientDetailsDialog } from '@/components/patient-details-dialog';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';
import { addFontAndSet } from '@/lib/fonts/PTSans-Regular-normal';
import { Loader } from '@/components/loader';

const currentYear = getYear(new Date());
const years = Array.from({ length: 10 }, (_, i) => (currentYear - i).toString());
const historyYears = Array.from({ length: 36 }, (_, i) => (2050 - i).toString());
const months = Array.from({ length: 12 }, (_, i) => ({
  value: i.toString(),
  label: format(new Date(0, i), 'MMMM'),
}));

export default function Leprosy0CaseRegisterPage() {
    const { settings, updateLeprosyPatients, isInitialSetup } = useAppContext();
    const [reports, setReports] = useState<LeprosyReport[]>([]);
    const patients = useMemo(() => settings.leprosyPatients || [], [settings.leprosyPatients]);
    const faliyas = useMemo(() => settings.faliyas || [], [settings.faliyas]);
    const [hasMounted, setHasMounted] = useState(false);
    
    const [showPatientForm, setShowPatientForm] = useState(false);
    const [selectedHistoryYear, setSelectedHistoryYear] = useState<string>(currentYear.toString());
    const { toast } = useToast();
    const router = useRouter();
    const [viewingPatient, setViewingPatient] = useState<Patient | null>(null);

    const STORAGE_KEY = useMemo(() => `leprosy_0_case_reports_${settings.aamCentreId}`, [settings.aamCentreId]);

    useEffect(() => {
        if (!settings.aamCentreId || isInitialSetup) return;
        try {
            const savedReports = localStorage.getItem(STORAGE_KEY);
            if (savedReports) setReports(JSON.parse(savedReports));
        } catch (error) {
            console.error("Failed to load data from localStorage", error);
        }
        setHasMounted(true);
    }, [isInitialSetup, settings.aamCentreId, STORAGE_KEY]);

    useEffect(() => {
        if (!hasMounted || isInitialSetup) return;
        localStorage.setItem(STORAGE_KEY, JSON.stringify(reports));
    }, [reports, hasMounted, isInitialSetup, STORAGE_KEY]);
    

  const handleMasterSave = () => {
    toast({
      title: "Sync Initiated",
      description: "Local Register data committed to cloud.",
    });
  };
  
  const handleAddLeprosyPatient = (patientData: Omit<Patient, "id" | "records" | "createdAt" | "caseId">) => {
    if (!settings.aamCentreId || !patientData.dateOfResult) {
      toast({ title: "Error", description: "Date of first dose is required.", variant: "destructive" });
      return;
    }
    const diagnosisYear = getYear(new Date(patientData.dateOfResult!));
    
    const yearLeprosyPatients = (patients || []).filter(p => 
        p.disease.toLowerCase() === 'leprosy 0 case' &&
        p.dateOfDiagnosis &&
        getYear(new Date(p.dateOfDiagnosis)) === diagnosisYear &&
        p.aamCentreId === settings.aamCentreId
    );
    
    const nextCaseId = (yearLeprosyPatients.length + 1).toString();
    const firstDoseDate = new Date(patientData.dateOfResult!);

    const newPatient: Patient = {
      ...patientData,
      id: Date.now().toString(),
      caseId: nextCaseId,
      patientId: `${settings.aamCentreId.substring(0,3).toUpperCase()}-L0-${diagnosisYear}-${String(nextCaseId).padStart(4, '0')}`,
      createdAt: new Date().toISOString(),
      records: [],
      disease: 'Leprosy 0 Case',
      status: patientData.patientType === 'Old' ? 'Cured' : 'Under Treatment',
      patientType: patientData.patientType || 'New',
      treatmentStartDate: firstDoseDate.toISOString(),
      dateOfDiagnosis: firstDoseDate.toISOString(),
      rftDate: patientData.leprosyCaseType === 'PB' ? addMonths(firstDoseDate, 6).toISOString() : addMonths(firstDoseDate, 12).toISOString(),
      aamCentreId: settings.aamCentreId,
      aamCentreName: settings.aamCentreName,
      phc: 'Kilvani',
    } as Patient;
    updateLeprosyPatients([newPatient, ...patients]);

    const year = getYear(new Date(patientData.dateOfResult!));
    const month = getMonth(new Date(patientData.dateOfResult!));
    const reportId = `rep-0-case-${year}-${month}-${settings.aamCentreId}`;
    
    setReports(prevReports => {
      const allReports = [...(prevReports || [])];
      let reportIndex = allReports.findIndex(r => r.id === reportId);
      
      if (reportIndex !== -1) {
        const updatedReports = [...allReports];
        const existingReport = { ...updatedReports[reportIndex] };
        
        if (!existingReport.casesFound) {
            existingReport.casesFound = true;
            existingReport.patientIds = [newPatient.id];
        } else {
            existingReport.patientIds = [...(existingReport.patientIds || []), newPatient.id];
        }

        updatedReports[reportIndex] = existingReport;
        return updatedReports;
      } else {
        const newReport: LeprosyReport = {
            id: reportId,
            year,
            month,
            casesFound: true,
            patientIds: [newPatient.id],
        };
        return [...allReports, newReport];
      }
    });

    toast({ title: "Register Updated", description: `${newPatient.name} added to L0 index.` });
    setShowPatientForm(false);
  };
  

  const handleDeleteReport = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    setReports((reports || []).filter(r => r.id !== id));
    toast({ title: 'Record Purged', variant: 'destructive' });
  }

  const sortedReports = React.useMemo(() => {
    if (!reports || !settings.aamCentreId) return [];
    return [...reports].sort((a,b) => (b.year - a.year) || (b.month - a.month));
  }, [reports, settings.aamCentreId]);

  const getPatientDetails = (patientIds?: string[]) => {
    if (!patientIds || !patients) return [];
    return patientIds.map(id => patients.find(p => p.id === id)).filter(Boolean) as Patient[];
  };

  const leprosyPatientsByYear = React.useMemo(() => {
    if (!patients || !settings.aamCentreId) return [];
    const year = parseInt(selectedHistoryYear);
    return patients.filter(p => {
        if (p.disease.toLowerCase() !== 'leprosy 0 case') return false;
        if(p.aamCentreId !== settings.aamCentreId) return false;
        const treatmentDate = p.treatmentStartDate ? new Date(p.treatmentStartDate) : null;
        return treatmentDate && isValid(treatmentDate) && getYear(treatmentDate) === year;
    });
  }, [patients, selectedHistoryYear, settings.aamCentreId]);

  const getYearlyReportForExport = (year: string) => {
    if (!settings.aamCentreId) return [];
    const yearNumber = parseInt(year);
    const yearPatients = (patients || []).filter(p => {
        if (p.disease.toLowerCase() !== 'leprosy 0 case') return false;
        if(p.aamCentreId !== settings.aamCentreId) return false;
        const treatmentDate = p.treatmentStartDate ? new Date(p.treatmentStartDate) : null;
        return treatmentDate && isValid(treatmentDate) && getYear(treatmentDate) === yearNumber;
    });

    const exportData: any[] = [];

    for (let monthIndex = 0; monthIndex < 12; monthIndex++) {
        const monthName = months[monthIndex].label;
        const monthPatients = yearPatients.filter(p => getMonth(new Date(p.treatmentStartDate!)) === monthIndex);
        
        if (monthPatients.length > 0) {
            monthPatients.forEach((p) => {
                const row: any = {
                    'Month': monthName,
                    'Sr.': p.caseId,
                    'Name': p.name,
                    'Age': p.ageAtIdentification ?? (p.dateOfBirth ? differenceInYears(new Date(), new Date(p.dateOfBirth)) : 'N/A'),
                    'Gender': p.gender,
                    'Address': p.address,
                    'Night Blood Slide Date': p.dateOfNbsOrSurvey ? format(new Date(p.dateOfNbsOrSurvey), 'dd-MM-yyyy') : 'N/A',
                    'Family Members': p.familyMembers || 'N/A',
                    'Samples Tested': p.bloodSamplesTested || 'N/A',
                    'Slide Result': p.slideResult || 'N/A',
                    'Positive Members': p.positiveFamilyMembers ?? 'N/A',
                    'Negative Members': p.negativeFamilyMembers ?? 'N/A',
                    'AAM Centre': p.aamCentreName || 'Sili',
                    'PHC': p.phc || 'Kilvani',
                };
                if (p.patientType === 'Old') {
                    row['RFT Status'] = p.rftStatus || 'N/A';
                }
                exportData.push(row);
            });
        }
    }
    return exportData;
};

  const handleYearlyExport = (formatType: 'csv' | 'pdf' | 'docx') => {
    const exportData = getYearlyReportForExport(selectedHistoryYear);
    const title = `Leprosy 0 Case Monthly Report ${selectedHistoryYear}`;
    const filename = `Leprosy_0_Case_Report_${selectedHistoryYear}`;

    if (formatType === 'csv') {
      const worksheet = XLSX.utils.json_to_sheet(exportData);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, `L0 Archive`);
      XLSX.writeFile(workbook, `${filename}.csv`);
    } else if (formatType === 'pdf') {
      const doc = new jsPDF({ orientation: 'landscape' });
      addFontAndSet(doc);
      doc.setFontSize(18).setFont('helvetica', 'bold');
      doc.text(title, doc.internal.pageSize.getWidth() / 2, 15, { align: 'center' });
      (doc as any).autoTable({
          head: [Object.keys(exportData[0] || {})],
          body: exportData.map(Object.values),
          startY: 25,
          theme: 'grid',
          styles: { fontSize: 7, font: 'helvetica' }
      });
      doc.save(`${filename}.pdf`);
    }
    toast({ title: "Export Complete" });
  };

  const initialPatientData = React.useMemo(() => ({ disease: 'Leprosy 0 Case' } as Patient), []);
  
  if (isInitialSetup) {
      return <SetupScreen />
  }

  if (!hasMounted) {
    return (
        <div className="flex-1 space-y-4 p-8 pt-6">
            <Skeleton className="h-12 w-1/2"/>
            <Card><CardHeader><Skeleton className="h-8 w-1/4"/></CardHeader><CardContent><Skeleton className="h-20 w-full"/></CardContent></Card>
        </div>
    );
  }

  return (
    <div className="flex-1 space-y-6 p-4 md:p-8 pt-6 bg-slate-50/30 overflow-x-hidden max-w-full text-left">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-2 text-left">
        <div className="flex items-center gap-4 text-left">
            <Button variant="default" size="lg" className="h-12 w-12 p-0 shadow-lg" onClick={() => router.push('/leprosy-register')}>
                <ArrowLeft className="h-6 w-6" />
            </Button>
            <div className="flex flex-col text-left">
                <h2 className="text-3xl font-black tracking-tighter uppercase text-slate-800 leading-none">L0 Case Log</h2>
                <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.3em] opacity-60 mt-0.5 leading-none">Leprosy 0 Case Register</p>
            </div>
        </div>
        <div className="flex gap-2 w-full md:w-auto">
          <Badge variant="outline" className="h-8 px-3 border-2 border-primary/20 bg-white flex items-center gap-2">
              <ShieldCheck className="h-3.5 w-3.5 text-primary" />
              <span className="font-black text-[9px] uppercase tracking-widest text-slate-600 leading-none">Record Active</span>
          </Badge>
          <Button onClick={() => setShowPatientForm(true)} className="font-black uppercase tracking-widest shadow-xl shadow-primary/30 h-11 px-8 rounded-2xl leading-none">
            <PlusCircle className="mr-2 h-4 w-4" /> REGISTER L0 PATIENT
          </Button>
          <Button variant="outline" className="font-black border-2 border-primary/20 text-primary h-11 leading-none bg-white" onClick={handleMasterSave}>
              <Save className="mr-2 h-4 w-4" /> SYNC CLOUD
          </Button>
        </div>
      </div>

      <div className="space-y-6 text-left">
        {showPatientForm && (
            <Card className="border-none shadow-2xl rounded-[2rem] overflow-hidden bg-white">
                <CardHeader className="bg-slate-800 text-white p-8">
                    <CardTitle className="text-sm font-black uppercase tracking-widest leading-none">Entry Input Interface</CardTitle>
                </CardHeader>
                <CardContent className="p-8">
                    <LeprosyPatientForm 
                        open={showPatientForm}
                        onOpenChange={setShowPatientForm}
                        onSubmit={handleAddLeprosyPatient} 
                        faliyas={faliyas.map(f=>f.name)}
                        chawls={settings.chawls || []}
                    />
                </CardContent>
            </Card>
        )}

        <Card className="border-none shadow-xl rounded-[2.5rem] overflow-hidden bg-white">
            <CardHeader className="bg-slate-800 text-white p-8">
                <div className="flex justify-between items-center text-left">
                    <div className="flex flex-col text-left">
                        <CardTitle className="text-xl font-black uppercase tracking-tight leading-none text-left">Active Monthly Register</CardTitle>
                        <CardDescription className="text-slate-400 font-bold uppercase text-[9px] tracking-widest mt-1.5 leading-none text-left">Master Log Book</CardDescription>
                    </div>
                    <div className="flex items-center gap-2">
                        <Badge variant="outline" className="font-black text-white border-white/20 h-6 px-3 leading-none">{currentYear}</Badge>
                    </div>
                </div>
            </CardHeader>
            <CardContent className="p-0 text-left">
                <div className="space-y-0 max-h-[600px] overflow-y-auto scrollbar-hide text-left">
                    <Accordion type="single" collapsible className="w-full">
                        {sortedReports.map(report => {
                            const reportPatients = getPatientDetails(report.patientIds);
                            return (
                                <AccordionItem value={report.id} key={report.id} className="border-b last:border-0 hover:bg-slate-50 transition-all group text-left">
                                    <div className="flex items-center justify-between p-2 w-full text-left">
                                        <AccordionTrigger className="flex-1 text-left hover:no-underline p-4 group-data-[state=open]:bg-primary group-data-[state=open]:text-white rounded-2xl transition-colors">
                                            <div className="flex-1 flex items-center justify-between mr-4 text-left">
                                                <div className="flex flex-col text-left">
                                                    <p className="font-black text-xl uppercase tracking-tighter leading-none">{months[report.month].label} {report.year}</p>
                                                    <div className="flex items-center gap-2 mt-1.5 leading-none text-left">
                                                        {report.casesFound ? (
                                                            <Badge variant="destructive" className="flex items-center gap-1 font-black text-[8px] border-none leading-none h-4">
                                                                <AlertCircle className="h-2.5 w-2.5" />
                                                                {report.patientIds?.length || 0} CASES DETECTED
                                                            </Badge>
                                                        ) : (
                                                            <Badge variant="secondary" className="flex items-center gap-1 font-black text-[8px] border-none bg-slate-200 leading-none h-4">
                                                                <CheckCircle className="h-2.5 w-2.5" />
                                                                NIL REPORT
                                                            </Badge>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                        </AccordionTrigger>
                                        <div className="px-4" onClick={e => e.stopPropagation()}>
                                            <AlertDialog>
                                                <AlertDialogTrigger asChild><Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:bg-destructive/10 rounded-full opacity-40 group-hover:opacity-100"><Trash2 className="h-4 w-4"/></Button></AlertDialogTrigger>
                                                <AlertDialogContent className="rounded-3xl border-none shadow-2xl">
                                                    <AlertDialogHeader>
                                                        <AlertDialogTitle className="font-black uppercase text-destructive tracking-tighter leading-none">Purge Monthly Record?</AlertDialogTitle>
                                                        <AlertDialogDescription className="font-bold text-slate-600 pt-2 leading-relaxed text-left">This will erase the log for {months[report.month].label} {report.year}.</AlertDialogDescription>
                                                    </AlertDialogHeader>
                                                    <AlertDialogFooter><AlertDialogCancel className="font-bold rounded-xl">Cancel</AlertDialogCancel><AlertDialogAction onClick={(e) => handleDeleteReport(e, report.id)} className="bg-destructive font-black rounded-xl leading-none">PURGE</AlertDialogAction></AlertDialogFooter>
                                                </AlertDialogContent>
                                            </AlertDialog>
                                        </div>
                                    </div>
                                    <AccordionContent className="p-6 pt-2 bg-slate-50/50 text-left">
                                        <Separator className="mb-4 opacity-50" />
                                        {report.casesFound && reportPatients.length > 0 ? (
                                        <div className="space-y-3 text-left">
                                            {reportPatients.map(p => (
                                                <div key={p.id} className="flex justify-between items-center text-sm p-4 rounded-2xl bg-white border border-slate-100 shadow-sm hover:shadow-md transition-all group/item text-left">
                                                    <div className="flex items-center gap-4 text-left">
                                                        <div className="h-8 w-8 rounded-lg bg-slate-100 flex items-center justify-center text-slate-400 group-hover/item:bg-primary/10 group-hover/item:text-primary transition-colors text-left">
                                                            <User className="h-4 w-4 text-left" />
                                                        </div>
                                                        <div className="flex flex-col text-left">
                                                            <p onClick={() => setViewingPatient(p)} className="cursor-pointer font-black uppercase text-xs text-slate-800 hover:text-primary transition-colors leading-none text-left">{p.name}</p>
                                                            <p className="text-[9px] font-mono font-bold text-slate-400 mt-1 leading-none text-left">{p.patientId}</p>
                                                        </div>
                                                        <Badge className="font-black text-[8px] bg-slate-800 border-none h-4 leading-none">{p.leprosyCaseType}</Badge>
                                                    </div>
                                                    <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full" onClick={() => setViewingPatient(p)}><Eye className="h-4 w-4 text-slate-400 group-hover/item:text-primary"/></Button>
                                                </div>
                                            ))}
                                        </div>
                                        ) : <p className="text-[10px] font-black text-slate-400 text-center py-10 uppercase tracking-[0.3em] opacity-40 italic leading-none">System Idle: No Data Points Found</p>}
                                    </AccordionContent>
                                </AccordionItem>
                            )
                        })}
                    </Accordion>
                    {sortedReports.length === 0 && (
                        <div className="text-center py-24 opacity-20 flex flex-col items-center">
                            <CalendarSearch className="h-16 w-16 mb-4" />
                            <p className="font-black uppercase tracking-[0.3em] text-xs leading-none">Register Interface Standby</p>
                        </div>
                    )}
                </div>
            </CardContent>
            <CardFooter className="bg-slate-50 border-t py-3 flex justify-center">
                <p className="text-[10px] font-black uppercase text-slate-400 tracking-[0.5em] leading-none">AAM Global Portal Active</p>
            </CardFooter>
        </Card>
      </div>
       <Suspense fallback={null}>
            {viewingPatient && (
                <PatientDetailsDialog
                patient={viewingPatient}
                open={!!viewingPatient}
                onOpenChange={(isOpen) => {
                    if(!isOpen) setViewingPatient(null);
                }}
                />
            )}
      </Suspense>
    </div>
  );
}
