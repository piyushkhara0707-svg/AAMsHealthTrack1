
"use client";

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import type { LeprosySuspect, Gender, StaffMember, AshaWorker, Faliya } from '@/lib/types';
import { format, parseISO, getYear, getMonth, differenceInYears, isValid } from 'date-fns';
import { PlusCircle, Trash2, ArrowLeft, Save, Edit, UserCheck, X, FileDown, FileSpreadsheet, FileText, Share2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter as AlertDialogFooterComponent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { useAppContext } from '@/context/app-context';
import SetupScreen from '@/components/setup-screen';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import * as XLSX from 'xlsx';
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem } from '@/components/ui/dropdown-menu';
import { Loader } from '@/components/loader';

const SuspectForm = ({ onSave, onCancel, suspectToEdit, allStaff, allFaliyas }: { onSave: (data: Partial<Omit<LeprosySuspect, 'id' | 'srNo' | 'year' | 'month' | 'aamCentreId' | 'aamCentreName'>>) => void, onCancel: () => void, suspectToEdit?: LeprosySuspect | null, allStaff: (StaffMember|AshaWorker)[], allFaliyas: Faliya[] }) => {
    const [formData, setFormData] = useState<Partial<Omit<LeprosySuspect, 'id' | 'srNo' | 'year' | 'month' | 'aamCentreId' | 'aamCentreName'>>>({
        name: suspectToEdit?.name || '',
        dateOfBirth: suspectToEdit?.dateOfBirth ? format(parseISO(suspectToEdit.dateOfBirth), 'yyyy-MM-dd') : '',
        age: suspectToEdit?.age || 0,
        gender: suspectToEdit?.gender || undefined,
        address: suspectToEdit?.address || '',
        pada: suspectToEdit?.pada || '',
        mobile: suspectToEdit?.mobile || '',
        dateOfSuspect: suspectToEdit?.dateOfSuspect ? format(parseISO(suspectToEdit.dateOfSuspect), 'yyyy-MM-dd') : format(new Date(), 'yyyy-MM-dd'),
        source: suspectToEdit?.source || 'Routine',
        signs: suspectToEdit?.signs || '',
        diagnosedBy: suspectToEdit?.diagnosedBy || '',
        dateOfDiagnosis: suspectToEdit?.dateOfDiagnosis ? format(parseISO(suspectToEdit.dateOfDiagnosis), 'yyyy-MM-dd') : '',
        diagnosis: suspectToEdit?.diagnosis || '',
        rifampicinTaken: suspectToEdit?.rifampicinTaken || 'No',
        rifampicinDate: suspectToEdit?.rifampicinDate ? format(parseISO(suspectToEdit.rifampicinDate), 'yyyy-MM-dd') : '',
        rifampicinDose: suspectToEdit?.rifampicinDose || '',
        suspectedBy: suspectToEdit?.suspectedBy || '',
        suspectDesignation: suspectToEdit?.suspectDesignation || '',
        remarks: suspectToEdit?.remarks || '',
    });
    const { toast } = useToast();

    // Automatic Age Calculation - Suspect Protocol v5.8
    useEffect(() => {
        if (formData.dateOfBirth) {
            try {
                const dob = parseISO(formData.dateOfBirth);
                const referenceDate = (formData.dateOfSuspect && isValid(parseISO(formData.dateOfSuspect))) 
                    ? parseISO(formData.dateOfSuspect) 
                    : new Date();
                
                if(isValid(dob) && isValid(referenceDate)) {
                    const calculatedAge = differenceInYears(referenceDate, dob);
                    if (!isNaN(calculatedAge) && calculatedAge >= 0) {
                        if (formData.age !== calculatedAge) {
                            setFormData(prev => ({ ...prev, age: calculatedAge }));
                        }
                    }
                }
            } catch(e) {}
        }
    }, [formData.dateOfBirth, formData.dateOfSuspect, formData.age]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleSelectChange = (name: string, value: string) => {
        if(name === 'suspectedBy') {
            const staff = allStaff.find(s => s.id === value);
            setFormData(prev => ({ 
                ...prev, 
                [name]: value, 
                suspectDesignation: staff ? staff.role : '' 
            }));
        } else {
             setFormData(prev => ({ ...prev, [name]: value }));
        }
    }

    const handleSave = () => {
        if (!formData.name || !formData.age || !formData.address || !formData.dateOfSuspect) {
            toast({ variant: 'destructive', title: 'Missing Fields', description: "Name, Age, Address, and Date of Suspect are required." });
            return;
        }

        const dataToSave: any = { ...formData };
        dataToSave.age = Number(dataToSave.age);
        
        if (dataToSave.dateOfSuspect) dataToSave.dateOfSuspect = new Date(dataToSave.dateOfSuspect).toISOString();
        if (dataToSave.dateOfBirth) dataToSave.dateOfBirth = new Date(dataToSave.dateOfBirth).toISOString();
        if (dataToSave.dateOfDiagnosis) dataToSave.dateOfDiagnosis = new Date(dataToSave.dateOfDiagnosis).toISOString();

        if (dataToSave.rifampicinTaken === 'Yes' && dataToSave.rifampicinDate) {
            dataToSave.rifampicinDate = new Date(dataToSave.rifampicinDate).toISOString();
        } else {
            delete dataToSave.rifampicinDate;
            delete dataToSave.rifampicinDose;
        }

        onSave(dataToSave as Partial<Omit<LeprosySuspect, 'id' | 'srNo' | 'year' | 'month' | 'aamCentreId' | 'aamCentreName'>>);
    };

    return (
        <div className="space-y-4 max-h-[70vh] overflow-y-auto p-1 pr-4 text-left">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-left">
                <div className="space-y-1 text-left"><Label className="text-left text-[10px] font-black uppercase text-slate-500">Suspect Full Name *</Label><Input name="name" value={formData.name} onChange={handleChange} className="font-bold uppercase" /></div>
                <div className="space-y-1 text-left"><Label className="text-left text-[10px] font-black uppercase text-slate-500">Birth Date</Label><Input type="date" name="dateOfBirth" value={formData.dateOfBirth} onChange={handleChange} className="font-bold" /></div>
            </div>
             <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-left">
                <div className="space-y-1 text-left"><Label className="text-left text-[10px] font-black uppercase text-slate-500">Age at identification (Auto)</Label><Input name="age" type="number" value={formData.age || ''} readOnly className="font-black text-primary bg-primary/5 border-primary/20" /></div>
                <div className="space-y-1 text-left"><Label className="text-left text-[10px] font-black uppercase text-slate-500">Gender Identity</Label><Select value={formData.gender} onValueChange={(v: Gender) => handleSelectChange('gender', v)}><SelectTrigger className="font-bold"><SelectValue placeholder="Select Gender"/></SelectTrigger><SelectContent className="rounded-xl"><SelectItem value="Male" className="font-bold">MALE</SelectItem><SelectItem value="Female" className="font-bold">FEMALE</SelectItem><SelectItem value="Other" className="font-bold">OTHER</SelectItem></SelectContent></Select></div>
            </div>
             <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-left">
                 <div className="space-y-1 text-left"><Label className="text-left text-[10px] font-black uppercase text-slate-500">Faliya Area</Label>
                    <Select onValueChange={(v) => handleSelectChange('pada', v)} value={formData.pada}>
                        <SelectTrigger className="font-bold"><SelectValue placeholder="Select Faliya"/></SelectTrigger>
                        <SelectContent className="rounded-xl">
                            {allFaliyas.map(f => <SelectItem key={f.id} value={f.name} className="font-bold uppercase">{f.name}</SelectItem>)}
                        </SelectContent>
                    </Select>
                 </div>
                 <div className="space-y-1 text-left"><Label className="text-left text-[10px] font-black uppercase text-slate-500">Official Mobile</Label><Input name="mobile" type="tel" value={formData.mobile} onChange={handleChange} className="font-bold" /></div>
            </div>
            <div className="space-y-1 text-left"><Label className="text-left text-[10px] font-black uppercase text-slate-500">Premises Address</Label><Textarea name="address" value={formData.address || ''} onChange={handleChange} className="font-medium text-xs min-h-[80px]" /></div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-left">
                <div className="space-y-1 text-left"><Label className="text-left text-[10px] font-black uppercase text-slate-500">Date of Suspect Detection *</Label><Input type="date" name="dateOfSuspect" value={formData.dateOfSuspect} onChange={handleChange} className="font-bold" /></div>
                <div className="space-y-1 text-left"><Label className="text-left text-[10px] font-black uppercase text-slate-500">Finding Authority (Staff)</Label>
                    <Select onValueChange={(v) => handleSelectChange('suspectedBy', v)} value={formData.suspectedBy}>
                        <SelectTrigger className="font-bold"><SelectValue placeholder="Select Staff"/></SelectTrigger>
                        <SelectContent className="rounded-xl">
                            {allStaff.map(s => <SelectItem key={s.id} value={s.id} className="font-bold text-[10px] uppercase">{s.name} ({s.role})</SelectItem>)}
                        </SelectContent>
                    </Select>
                </div>
            </div>
            <div className="space-y-1 text-left"><Label className="text-left text-[10px] font-black uppercase text-slate-500">Finding Source</Label><RadioGroup name="source" value={formData.source} onValueChange={(v: any) => setFormData(p => ({...p, source: v}))} className="flex gap-6 pt-2"><div className="flex items-center space-x-2"><RadioGroupItem value="Routine" id="routine" /><Label htmlFor="routine" className="font-bold text-xs cursor-pointer">ROUTINE</Label></div><div className="flex items-center space-x-2"><RadioGroupItem value="Survey" id="survey" /><Label htmlFor="survey" className="font-bold text-xs cursor-pointer">SPECIAL SURVEY</Label></div></RadioGroup></div>
            <div className="space-y-1 text-left"><Label className="text-left text-[10px] font-black uppercase text-slate-500">Visible Clinical Signs</Label><Textarea name="signs" value={formData.signs} onChange={handleChange} className="font-medium text-xs h-20" placeholder="Describe patches, sensation loss, etc." /></div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-left">
                <div className="space-y-1 text-left"><Label className="text-left text-[10px] font-black uppercase text-slate-500">Diagnostic Authority</Label><Input name="diagnosedBy" value={formData.diagnosedBy} onChange={handleChange} className="font-bold" placeholder="Medical Officer Name" /></div>
                <div className="space-y-1 text-left"><Label className="text-left text-[10px] font-black uppercase text-slate-500">Diagnosis Date</Label><Input type="date" name="dateOfDiagnosis" value={formData.dateOfDiagnosis} onChange={handleChange} className="font-bold" /></div>
            </div>
            <div className="space-y-1 text-left"><Label className="text-left text-[10px] font-black uppercase text-slate-500">Clinical Diagnosis Result</Label><Input name="diagnosis" value={formData.diagnosis} onChange={handleChange} className="font-black text-xs uppercase" placeholder="e.g. MULTIBACILLARY (MB)" /></div>
             <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 flex items-center justify-between">
                <Label className="text-[10px] font-black uppercase text-slate-500">Rifampicin STAT Dose Given?</Label>
                <RadioGroup name="rifampicinTaken" value={formData.rifampicinTaken} onValueChange={(v: 'Yes' | 'No') => setFormData(p => ({...p, rifampicinTaken: v}))} className="flex gap-6">
                    <div className="flex items-center space-x-2"><RadioGroupItem value="Yes" id="yes"/><Label htmlFor="yes" className="font-bold text-xs cursor-pointer">YES</Label></div>
                    <div className="flex items-center space-x-2"><RadioGroupItem value="No" id="no"/><Label htmlFor="no" className="font-bold text-xs cursor-pointer">NO</Label></div>
                </RadioGroup>
            </div>
            {formData.rifampicinTaken === 'Yes' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-left animate-in slide-in-from-top-1 bg-primary/5 p-4 rounded-2xl border border-primary/10">
                    <div className="space-y-1 text-left"><Label className="text-[10px] font-black uppercase text-primary">Dose Date</Label><Input type="date" name="rifampicinDate" value={formData.rifampicinDate} onChange={handleChange} className="font-bold h-10 bg-white" /></div>
                    <div className="space-y-1 text-left"><Label className="text-[10px] font-black uppercase text-primary">Dose Details</Label><Input name="rifampicinDose" value={formData.rifampicinDose} onChange={handleChange} className="font-bold h-10 bg-white" placeholder="e.g. 600 MG" /></div>
                </div>
            )}
             <div className="space-y-1 text-left"><Label className="text-left text-[10px] font-black uppercase text-slate-500">Operational Remarks</Label><Textarea name="remarks" value={formData.remarks} onChange={handleChange} className="font-medium text-xs h-20" placeholder="Internal tracking notes..." /></div>
           
            <CardFooter className="bg-slate-50 -mx-6 -mb-6 p-6 border-t flex justify-end gap-3 rounded-b-3xl mt-6">
                <Button variant="ghost" onClick={onCancel} className="font-black uppercase text-xs">Discard</Button>
                <Button onClick={handleSave} className="font-black uppercase tracking-widest shadow-xl shadow-primary/30 h-12 px-12 rounded-2xl">COMMIT RECORD</Button>
            </CardFooter>
        </div>
    );
};

export default function LeprosySuspectListPage() {
  const router = useRouter();
  const { toast } = useToast();
  const { settings, isInitialSetup } = useAppContext();
  const [allSuspects, setAllSuspects] = useState<LeprosySuspect[]>([]);
  const [hasMounted, setHasMounted] = useState(false);

  const [showForm, setShowForm] = useState(false);
  const [editingSuspect, setEditingSuspect] = useState<LeprosySuspect | null>(null);

  const allStaff = useMemo(() => [...(settings.staff || []), ...(settings.ashaWorkers || [])], [settings.staff, settings.ashaWorkers]);
  const allFaliyas = settings.faliyas || [];

  const STORAGE_KEY = useMemo(() => {
    if (!settings.aamCentreId) return null;
    return `leprosy_suspects_${settings.aamCentreId}`;
  }, [settings.aamCentreId]);

  useEffect(() => {
    if (isInitialSetup || !STORAGE_KEY) return;
    try {
      const savedSuspects = localStorage.getItem(STORAGE_KEY);
      if (savedSuspects) setAllSuspects(JSON.parse(savedSuspects));
    } catch (error) {
      console.error("Failed to load suspects from localStorage", error);
    }
    setHasMounted(true);
  }, [isInitialSetup, STORAGE_KEY]);

  useEffect(() => {
    if (!hasMounted || !STORAGE_KEY) return;
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(allSuspects));
    } catch (error) {
        console.error("Failed to save suspects to localStorage", error);
    }
  }, [allSuspects, hasMounted, STORAGE_KEY]);


  const reassignSrNos = (list: LeprosySuspect[]) => {
    if (!list) return [];
    const sorted = list.sort((a,b) => new Date(a.dateOfSuspect).getTime() - new Date(b.dateOfSuspect).getTime());
    return sorted.map((item, index) => ({...item, srNo: index + 1}));
  };

  const suspects = useMemo(() => {
    if (!allSuspects || !settings.aamCentreId) return [];
    const filteredSuspects = allSuspects.filter(s => s.aamCentreId === settings.aamCentreId);
    return reassignSrNos(filteredSuspects);
  }, [allSuspects, settings.aamCentreId]);

  const handleSave = (data: Partial<Omit<LeprosySuspect, 'id' | 'srNo' | 'year' | 'month' | 'aamCentreId' | 'aamCentreName'>>) => {
    if (!settings.aamCentreId || !data.dateOfSuspect) return;
    const date = parseISO(data.dateOfSuspect);
    const year = getYear(date);
    const month = getMonth(date);
    const fullData = { ...data, aamCentreId: settings.aamCentreId, aamCentreName: settings.aamCentreName, year, month };

    if (editingSuspect) {
        setAllSuspects(prev => {
            const updatedList = (prev || []).map(s => s.id === editingSuspect.id ? { ...editingSuspect, ...fullData } as LeprosySuspect : s)
            return reassignSrNos(updatedList)
        });
        toast({ title: 'Success', description: 'Suspect record updated successfully.' });
    } else {
        const newSuspect: Omit<LeprosySuspect, 'srNo'> = { ...fullData, id: `susp-${Date.now()}` } as Omit<LeprosySuspect, 'srNo'>;
        setAllSuspects(prev => reassignSrNos([...(prev || []), newSuspect as LeprosySuspect]));
        toast({ title: 'Success', description: 'New suspect added.' });
    }
    setShowForm(false);
    setEditingSuspect(null);
  };
  
  const handleDelete = (id: string) => {
    setAllSuspects(prev => reassignSrNos((prev || []).filter(s => s.id !== id)));
    toast({ title: 'Success', description: 'Record deleted.', variant: 'destructive' });
  };
  
  const generatePdf = (dataToExport: LeprosySuspect[]): jsPDF | null => {
    if (dataToExport.length === 0) {
        toast({ variant: 'destructive', title: 'No Data', description: 'There are no suspects to export.' });
        return null;
    }
    const doc = new jsPDF();
    const tableColumn = ["Sr. No", "Name", "Age", "Address", "Mobile", "Suspect Date", "Source", "Diagnosis"];
    const tableRows = dataToExport.map(s => [
        s.srNo,
        s.name,
        s.age,
        s.address,
        s.mobile || 'N/A',
        format(parseISO(s.dateOfSuspect), 'dd-MM-yyyy'),
        s.source,
        s.diagnosis || 'N/A'
    ]);
    
    doc.setFont('Times-Roman', 'normal');
    doc.text("Leprosy Suspect List", 14, 15);
    (doc as any).autoTable({
        head: [tableColumn],
        body: tableRows,
        startY: 20,
        theme: 'grid',
        styles: { font: 'Times-Roman', halign: 'center' },
        headStyles: { fontStyle: 'bold', fillColor: [22, 160, 133], halign: 'center' },
        columnStyles: {
            0: { cellWidth: 15, halign: 'center' }, // Sr. No
            1: { cellWidth: 30 }, // Name
            2: { cellWidth: 10, halign: 'center' }, // Age
            3: { cellWidth: 'auto' }, // Address
            4: { cellWidth: 25, halign: 'center' }, // Mobile
            5: { cellWidth: 22, halign: 'center' }, // Suspect Date
            6: { cellWidth: 15, halign: 'center' }, // Source
            7: { cellWidth: 20 }, // Diagnosis
        },
    });
    return doc;
  };

  const handleExport = (formatType: 'pdf' | 'excel') => {
      if (suspects.length === 0) {
          toast({ variant: 'destructive', title: 'No Data', description: 'There are no suspects to export.' });
          return;
      }

      if (formatType === 'pdf') {
          const doc = generatePdf(suspects);
          doc?.save('Leprosy_Suspect_List.pdf');
      } else if (formatType === 'excel') {
          const worksheet = XLSX.utils.json_to_sheet(suspects.map(s => ({
              'Sr. No': s.srNo,
              'Name': s.name,
              'Age': s.age,
              'Gender': s.gender,
              'Address': s.address,
              'Mobile': s.mobile,
              'Suspect Date': format(parseISO(s.dateOfSuspect), 'dd-MM-yyyy'),
              'Source': s.source,
              'Signs': s.signs,
              'Diagnosis': s.diagnosis,
              'Diagnosed By': s.diagnosedBy,
          })));
          const workbook = XLSX.utils.book_new();
          XLSX.utils.book_append_sheet(workbook, worksheet, "Leprosy Suspects");
          XLSX.writeFile(workbook, "Leprosy_Suspect_List.xlsx");
      }
      toast({ title: 'Export Successful', description: `List has been exported as a ${formatType.toUpperCase()} file.` });
  };
  
  const handleShare = async () => {
    const doc = generatePdf(suspects);
    if (!doc) return;
    
    try {
      const pdfBlob = doc.output('blob');
      const pdfFile = new File([pdfBlob], "Leprosy_Suspect_List.pdf", { type: 'application/pdf' });
      
      if (navigator.share && navigator.canShare && navigator.canShare({ files: [pdfFile] })) {
        await navigator.share({
          files: [pdfFile],
          title: 'Leprosy Suspect List',
          text: 'Here is the list of leprosy suspects.',
        });
      } else {
         toast({ variant: 'destructive', title: 'Sharing Not Supported', description: 'Your browser does not support sharing files directly. Try downloading instead.' });
      }
    } catch (error) {
      console.error('Error sharing PDF:', error);
      toast({ variant: 'destructive', title: 'Sharing Failed', description: 'Could not share the file.' });
    }
  };

  if (!hasMounted) {
    return <Loader />
  }
  
  if(isInitialSetup) {
      return <SetupScreen />
  }

  return (
    <div className="flex-1 space-y-4 p-4 md:p-8 pt-6 text-left">
      <div className="flex items-center gap-4 text-left">
        <Button variant="default" size="lg" className="h-12 w-12 p-0 shadow-lg" onClick={() => router.back()}>
          <ArrowLeft className="h-6 w-6" />
        </Button>
        <div className="flex flex-col text-left">
          <h2 className="text-3xl font-black tracking-tighter uppercase text-slate-800 leading-none">Suspect Register</h2>
          <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.3em] opacity-60 mt-1 leading-none">Leprosy Eradication Programme Portal</p>
        </div>
      </div>
      
      <Card className="border-none shadow-xl rounded-[2rem] overflow-hidden bg-white">
        <CardHeader className="bg-slate-800 text-white p-8">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 text-left">
                <div className="text-left">
                    <CardTitle className="text-xl font-black uppercase tracking-tight text-left">{showForm ? (editingSuspect ? 'Update Suspect Record' : 'Index New Suspect') : 'Suspect Records Log'}</CardTitle>
                    <CardDescription className="text-slate-400 font-bold uppercase text-[9px] tracking-widest mt-1 text-left">{showForm ? 'Enter metadata below for commit' : 'A list of all individuals suspected of clinical anomalies.'}</CardDescription>
                </div>
                <div className="flex gap-2 w-full md:w-auto">
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button variant="outline" className="h-10 font-black border-none bg-slate-700 text-white uppercase text-[10px] px-6 rounded-xl leading-none"><FileDown className="mr-2 h-4 w-4"/> DOWNLOAD / SHARE</Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="rounded-xl border-none shadow-2xl">
                            <DropdownMenuItem onClick={() => handleExport('pdf')} className="font-bold text-xs uppercase"><FileText className="mr-2 h-4 w-4 text-primary"/>Download as PDF</DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleExport('excel')} className="font-bold text-xs uppercase"><FileSpreadsheet className="mr-2 h-4 w-4 text-green-600"/>Download as Excel</DropdownMenuItem>
                             <DropdownMenuItem onClick={handleShare} className="font-bold text-xs uppercase"><Share2 className="mr-2 h-4 w-4 text-blue-600"/>Share as PDF</DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                     <Button onClick={() => { setEditingSuspect(null); setShowForm(!showForm); }} className="font-black uppercase tracking-widest shadow-xl shadow-primary/30 h-10 px-8 rounded-xl leading-none">
                        {showForm ? <X className="mr-2 h-4 w-4" /> : <UserCheck className="mr-2 h-4 w-4" />}
                        {showForm ? 'DISCARD' : 'COMMIT NEW'}
                     </Button>
                </div>
            </div>
        </CardHeader>
        <CardContent className="p-8">
            {showForm ? (
                <div className="animate-in slide-in-from-top-4 duration-500">
                    <SuspectForm
                        onSave={handleSave}
                        onCancel={() => { setShowForm(false); setEditingSuspect(null); }}
                        suspectToEdit={editingSuspect}
                        allStaff={allStaff}
                        allFaliyas={allFaliyas}
                    />
                </div>
            ) : (
                <div className="overflow-x-auto border border-slate-100 rounded-2xl shadow-inner text-left">
                    <Table>
                        <TableHeader className="bg-slate-50 text-left">
                            <TableRow className="h-12 hover:bg-transparent text-left">
                                <TableHead className="w-16 text-center font-black text-[9px] text-slate-500 uppercase border-r">SR.</TableHead>
                                <TableHead className="font-black text-[9px] uppercase border-r min-w-[150px] text-left">SUSPECT ENTITY</TableHead>
                                <TableHead className="text-center font-black text-[9px] uppercase border-r">FINDING DATE</TableHead>
                                <TableHead className="text-right font-black text-[9px] uppercase pr-8">ACTIONS</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody className="text-left">
                            {suspects.length === 0 ? (
                                <TableRow><TableCell colSpan={4} className="text-center py-20 italic opacity-20 uppercase font-black text-xs">Registry Interface Standby</TableCell></TableRow>
                            ) : (
                                suspects.map(s => (
                                    <TableRow key={s.id} className="h-14 hover:bg-primary/5 transition-colors border-slate-50 group text-left">
                                        <TableCell className="text-center font-black text-slate-400 text-[10px] border-r">#{s.srNo}</TableCell>
                                        <TableCell className="border-r text-left">
                                            <div className="flex items-center gap-3 text-left">
                                                <div className="h-8 w-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-400 group-hover:text-primary transition-colors text-left">
                                                    <User className="h-4 w-4 text-left" />
                                                </div>
                                                <div className="flex flex-col text-left">
                                                    <span className="font-black text-xs uppercase text-slate-800 leading-none text-left">{s.name}</span>
                                                    <span className="text-[8px] font-bold text-slate-400 mt-1 uppercase tracking-tighter leading-none text-left">{s.pada} | {s.age} YRS | {s.gender}</span>
                                                </div>
                                            </div>
                                        </TableCell>
                                        <TableCell className="text-center border-r font-mono text-[10px] font-bold text-slate-500">{format(parseISO(s.dateOfSuspect), 'dd-MM-yyyy')}</TableCell>
                                        <TableCell className="text-right pr-6">
                                            <div className="flex justify-end gap-1 opacity-100">
                                                <Button variant="ghost" size="icon" className="h-8 w-8 text-blue-600 hover:bg-blue-50 rounded-full" onClick={() => { setEditingSuspect(s); setShowForm(true); }}><Edit className="h-4 w-4"/></Button>
                                                <AlertDialog>
                                                    <AlertDialogTrigger asChild><Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:bg-destructive/10 rounded-full"><Trash2 className="h-4 w-4"/></Button></AlertDialogTrigger>
                                                    <AlertDialogContent className="rounded-3xl border-none shadow-2xl">
                                                        <AlertDialogHeader>
                                                            <AlertDialogTitle className="font-black uppercase tracking-tighter text-destructive text-xl leading-none text-left">Purge Suspect Record?</AlertDialogTitle>
                                                            <AlertDialogDescription className="font-bold text-slate-600 pt-2 leading-relaxed text-left">Permanently erase medical evidence for <span className="text-slate-900 font-black">"{s.name}"</span>?</AlertDialogDescription>
                                                        </AlertDialogHeader>
                                                        <AlertDialogFooter><AlertDialogCancel className="font-bold rounded-xl">Cancel</AlertDialogCancel><AlertDialogAction onClick={() => handleDelete(s.id)} className="bg-destructive font-black rounded-xl uppercase text-[10px] leading-none">PURGE</AlertDialogAction></AlertDialogFooter>
                                                    </AlertDialogContent>
                                                </AlertDialog>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                </div>
            )}
        </CardContent>
        <CardFooter className="bg-slate-50 border-t py-3 flex justify-center">
            <p className="text-[10px] font-black uppercase text-slate-400 tracking-[0.5em] leading-none">AAM Health Information Protocol Active</p>
        </CardFooter>
      </Card>
    </div>
  );
}
