"use client";

import React, { useState, useEffect, useMemo, lazy, Suspense } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import type { Patient, AnimalBiteReport } from '@/lib/types';
import { format, getYear, getMonth, parseISO } from 'date-fns';
import { PlusCircle, Trash2, X, FileDown, FileSpreadsheet, FileText, ArrowLeft, Save, Eye, Bug, Edit, MoreHorizontal, ShieldCheck, ClipboardList, AlertCircle, Activity, TrendingUp, CheckCircle } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { Badge } from '@/components/ui/badge';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { useAppContext } from '@/context/app-context';
import SetupScreen from '@/components/setup-screen';
import { Loader } from '@/components/loader';
import { cn } from '@/lib/utils';
import { addFontAndSet } from '@/lib/fonts/PTSans-Regular-normal';
import { Separator } from '@/components/ui/separator';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';

const AnimalBiteForm = lazy(() => import('@/components/animal-bite-form'));
const PatientDetailsDialog = lazy(() => import('@/components/patient-details-dialog').then(module => ({ default: module.PatientDetailsDialog })));

const currentYear = getYear(new Date());
const years = Array.from({ length: 10 }, (_, i) => (currentYear - i).toString());
const months = Array.from({ length: 12 }, (_, i) => ({
  value: i.toString(),
  label: format(new Date(0, i), 'MMMM'),
}));

export default function AnimalBiteRegisterPage() {
    const { settings, isInitialSetup, updateAnimalBitePatients, updateAnimalBiteReports } = useAppContext();
    const [hasMounted, setHasMounted] = useState(false);
    
    const patients = useMemo(() => settings.animalBitePatients || [], [settings.animalBitePatients]);
    const reports = useMemo(() => settings.animalBiteReports || [], [settings.animalBiteReports]);

    const [selectedYear, setSelectedYear] = useState<string>(currentYear.toString());
    const [selectedMonth, setSelectedMonth] = useState<string>(getMonth(new Date()).toString());
    const [casesFound, setCasesFound] = useState<string>('no');
    const [showPatientForm, setShowPatientForm] = useState(false);
    const { toast } = useToast();
    const router = useRouter();
    const [viewingPatient, setViewingPatient] = useState<Patient | null>(null);
    const [editingPatient, setEditingPatient] = useState<Patient | null>(null);
    const [searchTerm, setSearchTerm] = useState('');

    useEffect(() => {
        setHasMounted(true);
    }, []);

    const handleNoCasesSubmit = () => {
        const year = parseInt(selectedYear);
        const month = parseInt(selectedMonth);
        const reportId = `rep-animalbite-${year}-${month}-${settings.aamCentreId}`;

        const existingReport = reports.find(r => r.year === year && r.month === month);
        if (existingReport) {
            toast({ title: 'Report Already Exists', description: `A report for ${months[month].label} ${year} is already on file.`});
            return;
        }

        const newReport: AnimalBiteReport = {
            id: reportId,
            year,
            month,
            casesFound: false,
        };
        updateAnimalBiteReports(prev => [...(prev || []), newReport]);
        toast({ title: 'Nil Report Committed' });
    };

    const handleAddOrEditPatient = (patientData: Omit<Patient, "id" | "records" | "createdAt" | "caseId">) => {
        const incidentDate = parseISO(patientData.animalBiteDetails!.incidentDate as unknown as string);
        const incidentYear = getYear(incidentDate);
        
        if (editingPatient) {
            const updatedPatients = patients.map(p => p.id === editingPatient.id ? {...editingPatient, ...patientData} as Patient : p);
            updateAnimalBitePatients(updatedPatients);
            toast({ title: "Index Updated" });
        } else {
            const yearAnimalBitePatients = patients.filter(p => 
                p.disease === 'Animal Bite' &&
                p.animalBiteDetails?.incidentDate &&
                getYear(parseISO(p.animalBiteDetails.incidentDate)) === incidentYear
            );
            const nextCaseId = (yearAnimalBitePatients.length + 1).toString();

            const newPatient: Patient = {
                ...patientData,
                id: `animalbite-${Date.now()}`,
                caseId: nextCaseId,
                patientId: `${settings.aamCentreId?.substring(0, 3).toUpperCase()}-AB-${incidentYear}-${String(nextCaseId).padStart(4, '0')}`,
                createdAt: new Date().toISOString(),
                records: [],
                disease: 'Animal Bite',
                status: 'On Treatment',
                aamCentreName: settings.aamCentreName,
                phc: settings.phcName,
                aamCentreId: settings.aamCentreId!,
            } as Patient;
            
            updateAnimalBitePatients([newPatient, ...patients]);
            
            const reportYear = getYear(incidentDate);
            const reportMonth = getMonth(incidentDate);
            const reportId = `rep-animalbite-${reportYear}-${reportMonth}-${settings.aamCentreId}`;
            
            updateAnimalBiteReports(prevReports => {
                const allReports = [...(prevReports || [])];
                let reportIndex = allReports.findIndex(r => r.id === reportId);
                
                if (reportIndex !== -1) {
                    let reportToUpdate = { ...allReports[reportIndex] };
                    reportToUpdate = {
                        ...reportToUpdate,
                        casesFound: true,
                        patientIds: [...(reportToUpdate.patientIds || []), newPatient.id],
                    };
                    allReports[reportIndex] = reportToUpdate;
                    return allReports;
                } else {
                    const newReport: AnimalBiteReport = { id: reportId, year: reportYear, month: reportMonth, casesFound: true, patientIds: [newPatient.id] };
                    allReports.push(newReport);
                }
                return allReports;
            });
            toast({ title: "Case Recorded", description: `${newPatient.name} indexed successfully.` });
        }
        
        setShowPatientForm(false);
        setEditingPatient(null);
    };

    const handleReportSelection = () => {
        if (casesFound === 'no') {
            handleNoCasesSubmit();
        } else {
            setEditingPatient(null);
            setShowPatientForm(true);
        }
    };

    const handleDeletePatient = (id: string) => {
        updateAnimalBitePatients(patients.filter(p => p.id !== id));
        updateAnimalBiteReports(prevReports => 
            prevReports.map(report => ({
                ...report,
                patientIds: report.patientIds?.filter(pid => pid !== id) || []
            }))
        );
        toast({ title: 'Record Purged', variant: 'destructive' });
    };

    const sortedReports = useMemo(() => {
        return [...reports].sort((a,b) => (b.year - a.year) || (a.month - b.month));
    }, [reports]);

    const getPatientDetails = (patientIds?: string[]) => {
        if (!patientIds) return [];
        return patientIds.map(id => patients.find(p => p.id === id)).filter(Boolean) as Patient[];
    };

    const stats = useMemo(() => {
        const total = patients.length;
        const cat3 = patients.filter(p => p.animalBiteDetails?.injuryType === 'Category III').length;
        const cured = patients.filter(p => p.status === 'Cured').length;
        return { total, cat3, cured };
    }, [patients]);
    
    if (isInitialSetup) return <SetupScreen />;
    if (!hasMounted) return <Loader />;

    return (
        <div className="flex-1 space-y-6 p-4 md:p-8 pt-6 bg-slate-50/30 overflow-x-hidden max-w-full min-h-screen">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-2">
                <div className="flex items-center gap-4">
                    <Button variant="default" size="lg" className="h-12 w-12 p-0 shadow-lg" onClick={() => router.back()}>
                        <ArrowLeft className="h-6 w-6" />
                    </Button>
                    <div className="flex flex-col">
                        <h2 className="text-3xl font-black tracking-tighter uppercase text-slate-800 leading-none">Animal Bite Command</h2>
                        <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.3em] opacity-60 mt-0.5 leading-none">Rabies Prevention & Injury Registry</p>
                    </div>
                </div>
                <Badge variant="outline" className="h-8 px-3 border-2 border-primary/20 bg-white flex items-center gap-2">
                    <ShieldCheck className="h-3.5 w-3.5 text-primary" />
                    <span className="font-black text-[9px] uppercase tracking-widest text-slate-600 leading-none">Protocol v5.0 Active Sync</span>
                </Badge>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <Card className="border-none shadow-xl rounded-3xl bg-slate-800 text-white overflow-hidden relative">
                    <div className="absolute top-0 right-0 p-8 opacity-10"><Bug className="h-20 w-20"/></div>
                    <CardHeader className="pb-2">
                        <p className="text-[9px] font-black uppercase tracking-widest opacity-60 leading-none">Total Registered Cases</p>
                        <CardTitle className="text-5xl font-black tracking-tighter mt-0.5 leading-none">{stats.total}</CardTitle>
                    </CardHeader>
                    <CardContent className="pt-2">
                        <div className="flex gap-4">
                            <Badge className="bg-white/10 text-white border-none font-black text-[8px] h-5">{stats.cured} CURED</Badge>
                            <Badge className="bg-rose-500/20 text-rose-400 border-none font-black text-[8px] h-5">{stats.cat3} CAT III ALERTS</Badge>
                        </div>
                    </CardContent>
                </Card>

                <Card className="md:col-span-2 border-none shadow-xl rounded-3xl bg-white overflow-hidden">
                    <CardHeader className="bg-slate-50 border-b border-slate-100 p-6">
                        <CardTitle className="text-sm font-black uppercase tracking-widest leading-none flex items-center gap-2">
                            <Activity className="h-4 w-4 text-primary" /> Surveillance Commitment Terminal
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="p-6">
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                            <div className="space-y-1.5">
                                <Label className="text-[9px] font-black uppercase text-slate-400 ml-1">Year</Label>
                                <Select value={selectedYear} onValueChange={setSelectedYear}>
                                    <SelectTrigger className="h-10 font-bold border-slate-200"><SelectValue /></SelectTrigger>
                                    <SelectContent className="rounded-xl">{years.map(y => <SelectItem key={y} value={y} className="font-bold">{y}</SelectItem>)}</SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-1.5">
                                <Label className="text-[9px] font-black uppercase text-slate-400 ml-1">Month</Label>
                                <Select value={selectedMonth} onValueChange={setSelectedMonth}>
                                    <SelectTrigger className="h-10 font-bold border-slate-200"><SelectValue /></SelectTrigger>
                                    <SelectContent className="rounded-xl">{months.map(m => <SelectItem key={m.value} value={m.value} className="font-bold uppercase text-[10px]">{m.label}</SelectItem>)}</SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-1.5">
                                <Label className="text-[9px] font-black uppercase text-slate-400 ml-1">Status</Label>
                                <Select value={casesFound} onValueChange={setCasesFound}>
                                    <SelectTrigger className="h-10 font-black border-slate-200 uppercase text-[9px]"><SelectValue /></SelectTrigger>
                                    <SelectContent className="rounded-xl">
                                        <SelectItem value="no" className="font-bold">NO CASES (NIL)</SelectItem>
                                        <SelectItem value="yes" className="font-bold">CASES FOUND</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>
                    </CardContent>
                    <CardFooter className="bg-slate-50 p-4 border-t flex justify-end">
                        <Button onClick={handleReportSelection} className="font-black uppercase tracking-widest shadow-xl shadow-primary/30 h-10 px-8 rounded-xl leading-none">
                            {casesFound === 'yes' ? 'INDEX NEW CASE' : 'COMMIT NIL REPORT'}
                        </Button>
                    </CardFooter>
                </Card>
            </div>

            {(showPatientForm || editingPatient) && (
                <Card className="border-none shadow-2xl rounded-[2rem] overflow-hidden bg-white animate-in slide-in-from-top-4 duration-500">
                    <CardHeader className="bg-slate-800 text-white p-8">
                        <div className="flex justify-between items-center">
                            <div>
                                <CardTitle className="text-xl font-black uppercase tracking-tighter leading-none">{editingPatient ? 'Update Case Record' : 'Registry Entry Terminal'}</CardTitle>
                                <p className="text-slate-400 font-bold uppercase text-[9px] mt-2">Manual verification required for all fields</p>
                            </div>
                            <Button variant="ghost" size="icon" className="text-white hover:bg-white/10 rounded-full h-10 w-10" onClick={() => { setShowPatientForm(false); setEditingPatient(null); }}><X/></Button>
                        </div>
                    </CardHeader>
                    <CardContent className="p-8">
                        <Suspense fallback={<Loader />}>
                            <AnimalBiteForm 
                                onSubmit={handleAddOrEditPatient} 
                                onFinished={() => { setShowPatientForm(false); setEditingPatient(null); }} 
                                faliyas={settings.faliyas}
                                patientToEdit={editingPatient}
                            />
                        </Suspense>
                    </CardContent>
                </Card>
            )}

            <Card className="border-none shadow-xl rounded-[2.5rem] overflow-hidden bg-white">
                <CardHeader className="bg-slate-800 text-white p-8">
                    <div className="flex items-center gap-4">
                        <div className="h-14 w-14 rounded-2xl bg-primary/20 flex items-center justify-center text-primary border border-primary/20 shadow-inner">
                            <ClipboardList className="h-8 w-8" />
                        </div>
                        <div className="flex flex-col">
                            <CardTitle className="text-2xl font-black uppercase tracking-tight leading-none">Master Case Ledger</CardTitle>
                            <CardDescription className="text-slate-400 font-bold uppercase text-[9px] tracking-widest mt-2 leading-none">Live Clinical Database Summary</CardDescription>
                        </div>
                    </div>
                </CardHeader>
                <CardContent className="p-0">
                    <div className="overflow-x-auto scrollbar-hide">
                        <Accordion type="single" collapsible className="w-full">
                            {sortedReports.map(report => {
                                const reportPatients = getPatientDetails(report.patientIds);
                                return (
                                    <AccordionItem value={report.id} key={report.id} className="border-b last:border-0 hover:bg-slate-50 transition-colors group">
                                        <div className="flex items-center justify-between p-2 w-full">
                                            <AccordionTrigger className="flex-1 text-left hover:no-underline p-4 group-data-[state=open]:bg-primary group-data-[state=open]:text-white rounded-2xl transition-colors">
                                                <div className="flex items-center justify-between w-full pr-4">
                                                    <div className="flex flex-col">
                                                        <p className="font-black text-xl uppercase tracking-tighter leading-none">{months[report.month].label} {report.year}</p>
                                                        <div className="flex items-center gap-2 mt-1.5">
                                                            {report.casesFound ? (
                                                                <Badge variant="destructive" className="font-black text-[8px] border-none bg-rose-600 leading-none h-4">
                                                                    <AlertCircle className="h-2.5 w-2.5 mr-1" /> {reportPatients.length} ANOMALIES FOUND
                                                                </Badge>
                                                            ) : (
                                                                <Badge className="font-black text-[8px] border-none bg-slate-200 text-slate-500 leading-none h-4">
                                                                    <CheckCircle className="h-2.5 w-2.5 mr-1" /> NIL REPORT
                                                                </Badge>
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>
                                            </AccordionTrigger>
                                            <div className="px-4" onClick={e => e.stopPropagation()}>
                                                <AlertDialog>
                                                    <AlertDialogTrigger asChild>
                                                        <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:bg-destructive/10 rounded-full opacity-40 group-hover:opacity-100"><Trash2 className="h-4 w-4"/></Button>
                                                    </AlertDialogTrigger>
                                                    <AlertDialogContent className="rounded-3xl border-none shadow-2xl">
                                                        <AlertDialogHeader>
                                                            <AlertDialogTitle className="font-black uppercase text-destructive tracking-tighter text-xl leading-none">Purge Monthly Record?</AlertDialogTitle>
                                                            <AlertDialogDescription className="font-bold text-slate-600 pt-2 leading-relaxed">This will permanently delete the report for {months[report.month].label} {report.year}.</AlertDialogDescription>
                                                        </AlertDialogHeader>
                                                        <AlertDialogFooter><AlertDialogCancel className="font-bold rounded-xl">Cancel</AlertDialogCancel><AlertDialogAction onClick={() => updateAnimalBiteReports(reports.filter(r => r.id !== report.id))} className="bg-destructive font-black rounded-xl uppercase text-[10px] leading-none">PURGE</AlertDialogAction></AlertDialogFooter>
                                                    </AlertDialogContent>
                                                </AlertDialog>
                                            </div>
                                        </div>
                                        <AccordionContent className="p-6 pt-2 bg-slate-50/50">
                                            <Separator className="mb-4 opacity-50" />
                                            {report.casesFound && reportPatients.length > 0 ? (
                                                <div className="space-y-3">
                                                    {reportPatients.map(p => (
                                                        <div key={p.id} className="flex justify-between items-center p-4 rounded-2xl bg-white border border-slate-100 shadow-sm hover:shadow-md transition-all group/item">
                                                            <div className="flex items-center gap-4">
                                                                <div className="h-10 w-10 rounded-xl bg-slate-100 flex items-center justify-center text-slate-400 group-hover/item:bg-primary/10 group-hover/item:text-primary transition-colors">
                                                                    <Bug className="h-5 w-5" />
                                                                </div>
                                                                <div className="flex flex-col">
                                                                    <span className="font-black text-sm uppercase text-slate-800 leading-none">{p.name}</span>
                                                                    <span className="text-[8px] font-bold text-slate-400 mt-1.5 uppercase tracking-widest leading-none">{p.animalBiteDetails?.animal} | {p.animalBiteDetails?.injuryType} | {p.faliya}</span>
                                                                </div>
                                                            </div>
                                                            <div className="flex gap-1">
                                                                <Button variant="ghost" size="icon" className="h-8 w-8 text-primary hover:bg-primary/10 rounded-full" onClick={() => setViewingPatient(p)}><Eye className="h-4 w-4"/></Button>
                                                                <Button variant="ghost" size="icon" className="h-8 w-8 text-blue-600 hover:bg-blue-50 rounded-full" onClick={() => { setEditingPatient(p); setShowPatientForm(true); }}><Edit className="h-4 w-4"/></Button>
                                                                <AlertDialog>
                                                                    <AlertDialogTrigger asChild>
                                                                        <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:bg-destructive/10 rounded-full"><Trash2 className="h-4 w-4"/></Button>
                                                                    </AlertDialogTrigger>
                                                                    <AlertDialogContent className="rounded-3xl">
                                                                        <AlertDialogHeader><AlertDialogTitle className="font-black uppercase text-destructive tracking-tighter">Remove Registry Entry?</AlertDialogTitle><AlertDialogDescription className="font-bold text-slate-600 pt-2">Permanently erase medical evidence for <span className="text-slate-900 font-black">"{p.name}"</span>?</AlertDialogDescription></AlertDialogHeader>
                                                                        <AlertDialogFooter><AlertDialogCancel className="font-bold rounded-xl">Cancel</AlertDialogCancel><AlertDialogAction onClick={() => handleDeletePatient(p.id)} className="bg-destructive font-black rounded-xl uppercase text-[10px]">PURGE</AlertDialogAction></AlertDialogFooter>
                                                                    </AlertDialogContent>
                                                                </AlertDialog>
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            ) : <div className="py-10 text-center opacity-30 font-black uppercase text-[10px] tracking-[0.3em] leading-none">Registry Interface Idle: No Data Points</div>}
                                        </AccordionContent>
                                    </AccordionItem>
                                );
                            })}
                        </Accordion>
                        {sortedReports.length === 0 && (
                            <div className="text-center py-24 opacity-20 flex flex-col items-center">
                                <Bug className="h-16 w-16 mb-4" />
                                <p className="font-black uppercase tracking-[0.3em] text-xs leading-none">Registry Index Standby</p>
                            </div>
                        )}
                    </div>
                </CardContent>
                <CardFooter className="bg-slate-50 border-t p-6 flex justify-center">
                    <p className="text-[10px] font-black uppercase text-slate-400 tracking-[0.5em] leading-none">AAM Animal Incident Protocol v5.0 Active</p>
                </CardFooter>
            </Card>

            {viewingPatient && (
                <Suspense fallback={null}>
                    <PatientDetailsDialog patient={viewingPatient} open={!!viewingPatient} onOpenChange={() => setViewingPatient(null)} />
                </Suspense>
            )}
        </div>
    );
}
