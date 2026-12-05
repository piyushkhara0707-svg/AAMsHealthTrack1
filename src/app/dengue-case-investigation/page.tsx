"use client";

import React, { useState, useEffect, useMemo, Suspense } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { 
    ArrowLeft, Save, FileDown, PlusCircle, Trash2, Edit, 
    ClipboardList, ShieldCheck, Activity, CheckCircle2, 
    User, MapPin, Search, Bug, X, Eye, FileText, 
    MoreHorizontal, Calendar, History, SearchCheck, Download,
    Loader2, Plane, Hospital, Stethoscope, Droplet, Skull, Navigation,
    AlertCircle
} from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useToast } from '@/hooks/use-toast';
import { format, parseISO, differenceInYears, isValid, getYear, getMonth } from 'date-fns';
import { useAppContext } from '@/context/app-context';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Dialog, DialogContent, DialogHeader, DialogTitle as DialogTitleModal, DialogFooter, DialogDescription } from '@/components/ui/dialog';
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
import { ScrollArea } from '@/components/ui/scroll-area';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import { addFontAndSet } from '@/lib/fonts/PTSans-Regular-normal';
import { Loader } from '@/components/loader';
import type { DengueCaseInvestigation } from '@/lib/types';

const currentYear = getYear(new Date());
const years = Array.from({ length: 10 }, (_, i) => (currentYear - i).toString());
const months = Array.from({ length: 12 }, (_, i) => ({
  value: i.toString(),
  label: format(new Date(0, i), 'MMMM'),
}));

const symptomList = [
    { id: 'symFever', label: 'Fever' },
    { id: 'symHighFever', label: 'High Fever' },
    { id: 'symAbdPain', label: 'Abdominal Pain' },
    { id: 'symVomiting', label: 'Persistent Vomiting' },
    { id: 'symBleeding', label: 'Gums/Nose Bleeding' },
    { id: 'symBreathing', label: 'Difficulty Breathing' },
    { id: 'symEyePain', label: 'Eye Pain (Retro-orbital)' },
    { id: 'symRash', label: 'Body Rash' },
    { id: 'symChill', label: 'Chill' },
    { id: 'symHeadache', label: 'Headache' },
    { id: 'symMuscle', label: 'Muscle/Joint Pain' }
];

const initialFormState = {
    investigationDate: format(new Date(), 'yyyy-MM-dd'),
    historyProvidedBy: 'Self',
    firstName: '',
    middleName: '',
    lastName: '',
    dateOfBirth: '',
    age: 0,
    gender: 'Male' as 'Male' | 'Female',
    isPregnant: false,
    fullAddress: '',
    mobileNo: '',
    patientTraced: 'Yes' as 'Yes' | 'No',
    govtId: '',
    newAddressIfChanged: 'NA',
    travelFrom: 'NA',
    phcChc: '',
    hwcScWard: '',
    occupation: 'Self Employed',
    placeOfWorkAddress: 'NA',
    feverLast2to7Days: 'No' as 'Yes' | 'No',
    firstSymptomDate: '',
    firstHospital: 'AAM Centre',
    firstVisitDate: '',
    opdIpd: 'OPD' as 'OPD' | 'IPD',
    hospitalizedName: 'NA',
    tests: { ns1: false, igm: false, igg: false },
    testMethod: 'ELISA' as 'Rapid' | 'ELISA',
    plateletsTested: 'No' as 'Yes' | 'No',
    plateletCount: '',
    plateletDate: '',
    symptoms: [] as string[],
    preExistingCondition: 'No' as 'Yes' | 'No',
    preExistingDetails: [] as string[],
    otherPreExisting: '',
    careManagement: 'Home Based' as 'Hospital Based' | 'Home Based',
    severity: 'Mild' as 'Mild' | 'Moderate' | 'Severe',
    referredToHigher: 'No' as 'Yes' | 'No',
    referredFacilityName: 'NA',
    referralDate: '',
    provisionalOutcome: 'Successfully managed',
    outcomeDate: format(new Date(), 'yyyy-MM-dd'),
    confirmationOutcome: 'Provisional outcome is correct',
    breedingSitesFound: 'No' as 'Yes' | 'No',
    breedingSiteName: 'NA',
    positiveBreedingSitesCount: 0,
    noticeIssued: 'No' as 'Yes' | 'No',
    dengueHistoryFamily: 'No' as 'Yes' | 'No',
    investigatorName: '',
    investigatorSignature: ''
};

function InvestigationContent() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const { toast } = useToast();
    const { settings, updateDengueCaseInvestigations, updateDenguePatients } = useAppContext();
    
    const [formData, setFormData] = useState(initialFormState);
    const [editingId, setEditingId] = useState<string | null>(null);
    const [viewingRecord, setViewingRecord] = useState<DengueCaseInvestigation | null>(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedYear, setSelectedYear] = useState(currentYear.toString());
    const [selectedMonth, setSelectedMonth] = useState(getMonth(new Date()).toString());

    useEffect(() => {
        const pId = searchParams.get('patientId');
        if (pId && settings.denguePatients) {
            const patient = settings.denguePatients.find(p => p.id === pId);
            if (patient) {
                setFormData(prev => ({
                    ...prev,
                    firstName: patient.name.split(' ')[0] || '',
                    middleName: patient.name.split(' ')[1] || '',
                    lastName: patient.name.split(' ')[2] || '',
                    gender: (patient.gender === 'Male' || patient.gender === 'Female') ? (patient.gender as any) : 'Male',
                    fullAddress: patient.address || '',
                    mobileNo: patient.mobile || '',
                    dateOfBirth: patient.dateOfBirth ? format(parseISO(patient.dateOfBirth), 'yyyy-MM-dd') : '',
                    phcChc: patient.phc || '',
                    hwcScWard: patient.aamCentreName || '',
                }));
            }
        }
    }, [searchParams, settings.denguePatients]);

    useEffect(() => {
        if (formData.dateOfBirth && formData.investigationDate) {
            try {
                const birthDate = parseISO(formData.dateOfBirth);
                const invDate = parseISO(formData.investigationDate);
                if (isValid(birthDate) && isValid(invDate)) {
                    const age = differenceInYears(invDate, birthDate);
                    if (!isNaN(age) && age >= 0) setFormData(p => ({ ...p, age }));
                }
            } catch (e) {}
        }
    }, [formData.dateOfBirth, formData.investigationDate]);

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setFormData(p => ({ ...p, [name]: value }));
    };

    const handleSelectChange = (name: string, value: string) => {
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const toggleCheckbox = (category: 'tests' | 'symptoms' | 'preExisting', id: string) => {
        setFormData(prev => {
            if (category === 'tests') {
                return { ...prev, tests: { ...prev.tests, [id]: !(prev.tests as any)[id] } };
            }
            const key = category === 'symptoms' ? 'symptoms' : 'preExistingDetails';
            const list = [...(prev[key] as string[])];
            const index = list.indexOf(id);
            if (index > -1) list.splice(index, 1);
            else list.push(id);
            return { ...prev, [key]: list };
        });
    };

    const handleSave = () => {
        if (!formData.firstName || !formData.lastName || !formData.investigationDate) {
            toast({ variant: 'destructive', title: 'Mandatory Fields Missing', description: 'Name and Investigation Date are required.' });
            return;
        }

        const investigationData: DengueCaseInvestigation = {
            ...formData,
            id: editingId || `inv-${Date.now()}`,
            aamCentreId: settings.aamCentreId!,
            createdAt: new Date().toISOString()
        } as any;

        const currentInvestigations = settings.dengueCaseInvestigations || [];
        const updatedInvestigations = editingId 
            ? currentInvestigations.map(i => i.id === editingId ? investigationData : i)
            : [investigationData, ...currentInvestigations];

        updateDengueCaseInvestigations(updatedInvestigations);
        
        const pId = searchParams.get('patientId');
        if (pId) {
            updateDenguePatients((prev:any) => (prev || []).map((p:any) => p.id === pId ? { ...p, dengueCaseInvestigation: investigationData } : p));
        }

        toast({ title: editingId ? 'Update Confirmed' : 'Investigation Committed' });
        setFormData(initialFormState);
        setEditingId(null);
    };

    const handleEdit = (inv: DengueCaseInvestigation) => {
        setFormData(inv as any);
        setEditingId(inv.id);
        window.scrollTo({ top: 0, behavior: 'smooth' });
        toast({ title: "Terminal: Edit Mode Active" });
    };

    const handleDelete = (id: string) => {
        updateDengueCaseInvestigations((prev:any) => (prev || []).filter((i:any) => i.id !== id));
        toast({ title: "Record Deleted", variant: 'destructive' });
    };

    const handleDownloadPdf = (inv: DengueCaseInvestigation) => {
        const doc = new jsPDF();
        addFontAndSet(doc);
        const pageWidth = doc.internal.pageSize.getWidth();
        const pageHeight = doc.internal.pageSize.getHeight();

        doc.setDrawColor(30, 41, 59);
        doc.setLineWidth(0.5);
        doc.rect(5, 5, pageWidth - 10, pageHeight - 10);
        
        doc.setFontSize(18).setFont('helvetica', 'bold').setTextColor(30, 41, 59);
        doc.text("DENGUE CASE INVESTIGATION REPORT", pageWidth / 2, 20, { align: 'center' });
        
        const body = [
            ['Attribute', 'Official Value'],
            ['Identity Index', `${inv.firstName} ${inv.lastName}`],
            ['Audit Timestamp', format(parseISO(inv.investigationDate), 'dd MMM yyyy')],
            ['Age / Gender', `${inv.age} Yrs / ${inv.gender}`],
            ['Clinical Site', inv.hwcScWard],
            ['Diagnosis Date', inv.firstSymptomDate ? format(parseISO(inv.firstSymptomDate), 'dd-MM-yy') : 'N/A'],
            ['Severity Index', inv.severity || 'MILD'],
            ['Compliance Outcome', inv.provisionalOutcome],
            ['Authority Attested', inv.investigatorName],
        ];

        (doc as any).autoTable({
            startY: 30,
            margin: { left: 15, right: 15 },
            head: [body[0]],
            body: body.slice(1),
            theme: 'grid',
            headStyles: { fillColor: [30, 41, 59] },
            styles: { fontSize: 9 }
        });

        doc.save(`DENGUE_INV_${inv.firstName}_${format(new Date(), 'yyyyMMdd')}.pdf`);
        toast({ title: 'Report Downloaded' });
    };

    const filteredInvestigations = useMemo(() => {
        const list = settings.dengueCaseInvestigations || [];
        return list.filter(i => {
            const date = parseISO(i.investigationDate);
            const matchesYear = getYear(date).toString() === selectedYear;
            const matchesMonth = getMonth(date).toString() === selectedMonth;
            const matchesSearch = searchTerm === '' || 
                `${i.firstName} ${i.lastName}`.toLowerCase().includes(searchTerm.toLowerCase());
            return matchesYear && matchesMonth && matchesSearch;
        }).sort((a,b) => new Date(b.investigationDate).getTime() - new Date(a.investigationDate).getTime());
    }, [settings.dengueCaseInvestigations, selectedYear, selectedMonth, searchTerm]);

    const SectionHeader = ({ title, icon: Icon, color = "text-primary" }: { title: string, icon: any, color?: string }) => (
        <h3 className={cn("text-xs font-black uppercase tracking-[0.2em] border-b-2 border-slate-100 pb-2 mb-6 flex items-center gap-3 leading-none text-left", color)}>
            <Icon className="h-4 w-4" /> {title}
        </h3>
    );

    return (
        <div className="flex-1 space-y-6 p-4 md:p-8 pt-6 bg-slate-50/30 overflow-x-hidden max-w-full min-h-screen text-left">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-2 text-left">
                <div className="flex items-center gap-4 text-left">
                    <Button variant="default" size="lg" className="h-12 w-12 p-0 shadow-lg" onClick={() => router.back()}>
                        <ArrowLeft className="h-6 w-6" />
                    </Button>
                    <div className="flex flex-col text-left">
                        <h2 className="text-3xl font-black tracking-tighter uppercase text-slate-800 leading-none">Investigation Hub</h2>
                        <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.3em] opacity-60 mt-1 leading-none text-left">Dengue Surveillance Terminal</p>
                    </div>
                </div>
                <Badge variant="outline" className="h-11 px-4 border-2 border-primary/20 bg-white flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4 text-primary" />
                    <span className="font-black text-[10px] uppercase tracking-widest text-slate-600">Protocol v5.0 Active Sync</span>
                </Badge>
            </div>

            <Card className="border-none shadow-2xl rounded-[2rem] overflow-hidden bg-white">
                <CardHeader className="bg-slate-800 text-white p-8">
                    <CardTitle className="text-3xl font-black uppercase tracking-tight leading-none text-white">Full Investigation Terminal</CardTitle>
                    <CardDescription className="text-slate-400 font-bold uppercase text-[9px] tracking-widest mt-2 leading-none text-left">Official Audit Input Terminal</CardDescription>
                </CardHeader>
                
                <CardContent className="p-8 space-y-12 text-left">
                    <section>
                        <SectionHeader title="1. Investigation Meta" icon={Activity} />
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="space-y-1.5 text-left">
                                <Label className="text-[10px] font-black uppercase text-slate-500">Investigation Date *</Label>
                                <Input type="date" name="investigationDate" value={formData.investigationDate} onChange={handleInputChange} className="h-11 font-bold" />
                            </div>
                            <div className="space-y-1.5 text-left">
                                <Label className="text-[10px] font-black uppercase text-slate-500">History Provided By</Label>
                                <Input name="historyProvidedBy" value={formData.historyProvidedBy} onChange={handleInputChange} className="h-11 font-bold" placeholder="e.g. Self, Relative" />
                            </div>
                        </div>
                    </section>

                    <section>
                        <SectionHeader title="2. Patient Identification" icon={User} />
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            <div className="space-y-1.5"><Label className="text-[10px] font-black uppercase">First Name *</Label><Input name="firstName" value={formData.firstName} onChange={handleInputChange} className="h-11 font-black uppercase" /></div>
                            <div className="space-y-1.5"><Label className="text-[10px] font-black uppercase">Middle Name</Label><Input name="middleName" value={formData.middleName} onChange={handleInputChange} className="h-11 font-bold uppercase" /></div>
                            <div className="space-y-1.5"><Label className="text-[10px] font-black uppercase">Last Name *</Label><Input name="lastName" value={formData.lastName} onChange={handleInputChange} className="h-11 font-black uppercase" /></div>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-6">
                            <div className="space-y-1.5"><Label className="text-[10px] font-black uppercase">Date of Birth</Label><Input type="date" name="dateOfBirth" value={formData.dateOfBirth} onChange={handleInputChange} className="h-11 font-bold" /></div>
                            <div className="space-y-1.5"><Label className="text-[10px] font-black uppercase">Current Age (Auto)</Label><Input type="number" value={formData.age} readOnly className="h-11 font-black text-primary bg-primary/5" /></div>
                            <div className="space-y-1.5">
                                <Label className="text-[10px] font-black uppercase">Gender</Label>
                                <Select value={formData.gender} onValueChange={(v:any) => handleSelectChange('gender', v)}>
                                    <SelectTrigger className="h-11 font-bold"><SelectValue/></SelectTrigger>
                                    <SelectContent className="rounded-xl text-left">
                                        <SelectItem value="Male" className="font-bold">MALE</SelectItem>
                                        <SelectItem value="Female" className="font-bold">FEMALE</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
                            <div className="space-y-1.5"><Label className="text-[10px] font-black uppercase">Official Mobile</Label><Input type="tel" name="mobileNo" value={formData.mobileNo} onChange={handleInputChange} className="h-11 font-mono font-bold" /></div>
                            <div className="space-y-1.5"><Label className="text-[10px] font-black uppercase">Govt ID (Aadhar/Voter)</Label><Input name="govtId" value={formData.govtId} onChange={handleInputChange} className="h-11 font-bold uppercase" /></div>
                        </div>
                        <div className="space-y-1.5 mt-6">
                            <Label className="text-[10px] font-black uppercase text-slate-500">Residential Address</Label>
                            <Textarea name="fullAddress" value={formData.fullAddress} onChange={handleInputChange} className="min-h-[80px] font-medium" />
                        </div>
                    </section>

                    <section>
                        <SectionHeader title="3. Human Movement Index" icon={Plane} />
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="space-y-1.5"><Label className="text-[10px] font-black uppercase">Travel From (Past 14 Days)</Label><Input name="travelFrom" value={formData.travelFrom} onChange={handleInputChange} placeholder="Origin location..." className="h-11 font-bold" /></div>
                            <div className="space-y-1.5"><Label className="text-[10px] font-black uppercase">Occupation</Label><Input name="occupation" value={formData.occupation} onChange={handleInputChange} className="h-11 font-bold" /></div>
                        </div>
                    </section>

                    <section>
                        <SectionHeader title="4. Clinical Presentation" icon={Stethoscope} />
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            <div className="space-y-1.5"><Label className="text-[10px] font-black uppercase">First Symptom Date</Label><Input type="date" name="firstSymptomDate" value={formData.firstSymptomDate} onChange={handleInputChange} className="h-11 font-bold" /></div>
                            <div className="space-y-1.5"><Label className="text-[10px] font-black uppercase">First Hospital Visited</Label><Input name="firstHospital" value={formData.firstHospital} onChange={handleInputChange} className="h-11 font-bold" /></div>
                            <div className="space-y-1.5"><Label className="text-[10px] font-black uppercase">Visit Date</Label><Input type="date" name="firstVisitDate" value={formData.firstVisitDate} onChange={handleInputChange} className="h-11 font-bold" /></div>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
                            <div className="space-y-3">
                                <Label className="text-[10px] font-black uppercase text-slate-500">Admission Status</Label>
                                <Select value={formData.opdIpd} onValueChange={(v:any) => handleSelectChange('opdIpd', v)}>
                                    <SelectTrigger className="h-11 font-black"><SelectValue/></SelectTrigger>
                                    <SelectContent className="rounded-xl text-left">
                                        <SelectItem value="OPD" className="font-bold">OPD (OUTPATIENT)</SelectItem>
                                        <SelectItem value="IPD" className="font-bold">IPD (ADMITTED)</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            {formData.opdIpd === 'IPD' && (
                                <div className="space-y-1.5 animate-in fade-in slide-in-from-top-1"><Label className="text-[10px] font-black uppercase">Hospitalized Name</Label><Input name="hospitalizedName" value={formData.hospitalizedName} onChange={handleInputChange} className="h-11 font-bold" /></div>
                            )}
                        </div>
                    </section>

                    <section>
                        <SectionHeader title="5. Symptom Registry" icon={ClipboardList} />
                        <div className="p-6 bg-slate-50 rounded-[2rem] border-2 border-slate-100 shadow-inner">
                            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                                {symptomList.map(s => (
                                    <div key={s.id} className="flex items-center gap-2 group cursor-pointer" onClick={() => toggleCheckbox('symptoms', s.id)}>
                                        <Checkbox id={s.id} checked={formData.symptoms.includes(s.id)} onCheckedChange={() => toggleCheckbox('symptoms', s.id)} className="h-4 w-4 border-2" />
                                        <Label htmlFor={s.id} className="text-[10px] font-bold uppercase text-slate-600 group-hover:text-primary transition-colors cursor-pointer">{s.label}</Label>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </section>

                    <section>
                        <SectionHeader title="6. Laboratory Diagnostics" icon={Droplet} />
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 text-left">
                            <div className="space-y-4">
                                <Label className="text-[10px] font-black uppercase text-slate-400 tracking-widest text-left">Confirmatory Markers</Label>
                                <div className="flex gap-6 text-left">
                                    <div className="flex items-center gap-2"><Checkbox id="ns1" checked={formData.tests.ns1} onCheckedChange={()=>toggleCheckbox('tests', 'ns1')}/><Label htmlFor="ns1" className="font-bold">NS1</Label></div>
                                    <div className="flex items-center gap-2"><Checkbox id="igm" checked={formData.tests.igm} onCheckedChange={()=>toggleCheckbox('tests', 'igm')}/><Label htmlFor="igm" className="font-bold">IgM ELISA</Label></div>
                                    <div className="flex items-center gap-2"><Checkbox id="igg" checked={formData.tests.igg} onCheckedChange={()=>toggleCheckbox('tests', 'igg')}/><Label htmlFor="igg" className="font-bold">IgG ELISA</Label></div>
                                </div>
                            </div>
                            <div className="space-y-4 text-left">
                                <Label className="text-[10px] font-black uppercase text-slate-400 tracking-widest text-left">Test Methodology</Label>
                                <RadioGroup value={formData.testMethod} onValueChange={(v:any) => handleSelectChange('testMethod', v)} className="flex gap-8">
                                    <div className="flex items-center space-x-2"><RadioGroupItem value="Rapid" id="meth-rapid" /><Label htmlFor="meth-rapid" className="font-bold">RAPID</Label></div>
                                    <div className="flex items-center space-x-2"><RadioGroupItem value="ELISA" id="meth-elisa" /><Label htmlFor="meth-elisa" className="font-bold">ELISA</Label></div>
                                </RadioGroup>
                            </div>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-8 p-6 bg-slate-50 rounded-2xl border-2 border-slate-100 shadow-inner text-left">
                            <div className="space-y-1.5 text-left">
                                <Label className="text-[10px] font-black uppercase text-slate-500">Platelets Profiled?</Label>
                                <Select value={formData.plateletsTested} onValueChange={(v:any) => handleSelectChange('plateletsTested', v)}>
                                    <SelectTrigger className="h-10 font-black"><SelectValue/></SelectTrigger>
                                    <SelectContent className="rounded-xl text-left">
                                        <SelectItem value="Yes" className="font-bold">YES</SelectItem>
                                        <SelectItem value="No" className="font-bold">NO</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            {formData.plateletsTested === 'Yes' && (
                                <>
                                    <div className="space-y-1.5 animate-in slide-in-from-left-1"><Label className="text-[10px] font-black uppercase text-slate-500">Lowest Count</Label><Input name="plateletCount" value={formData.plateletCount} onChange={handleInputChange} className="h-10 font-mono font-black text-rose-600" placeholder="e.g. 85000" /></div>
                                    <div className="space-y-1.5 animate-in slide-in-from-left-1"><Label className="text-[10px] font-black uppercase text-slate-500">Measurement Date</Label><Input type="date" name="plateletDate" value={formData.plateletDate} onChange={handleInputChange} className="h-10 font-bold" /></div>
                                </>
                            )}
                        </div>
                    </section>

                    <section>
                        <SectionHeader title="7. Care Management & Termination" icon={CheckCircle2} />
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            <div className="space-y-1.5 text-left text-left">
                                <Label className="text-[10px] font-black uppercase text-slate-500">Management Path</Label>
                                <Select value={formData.careManagement} onValueChange={(v:any) => handleSelectChange('careManagement', v)}>
                                    <SelectTrigger className="h-11 font-black"><SelectValue/></SelectTrigger>
                                    <SelectContent className="rounded-xl text-left">
                                        <SelectItem value="Home Based" className="font-bold">HOME BASED</SelectItem>
                                        <SelectItem value="Hospital Based" className="font-bold">HOSPITAL BASED</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-1.5 text-left text-left">
                                <Label className="text-[10px] font-black uppercase text-slate-500">Clinical Severity</Label>
                                <Select value={formData.severity} onValueChange={(v:any) => handleSelectChange('severity', v)}>
                                    <SelectTrigger className="h-11 font-black"><SelectValue/></SelectTrigger>
                                    <SelectContent className="rounded-xl text-left">
                                        <SelectItem value="Mild" className="font-bold">MILD</SelectItem>
                                        <SelectItem value="Moderate" className="font-bold">MODERATE</SelectItem>
                                        <SelectItem value="Severe" className="font-bold text-rose-600">SEVERE</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-1.5 text-left text-left">
                                <Label className="text-[10px] font-black uppercase text-slate-500">Final Status Date</Label>
                                <Input type="date" name="outcomeDate" value={formData.outcomeDate} onChange={handleInputChange} className="h-11 font-bold" />
                            </div>
                        </div>
                        <div className="space-y-1.5 mt-6">
                            <Label className="text-[10px] font-black uppercase text-slate-500">Official Case Outcome</Label>
                            <Textarea name="provisionalOutcome" value={formData.provisionalOutcome} onChange={handleInputChange} className="min-h-[80px] font-black uppercase text-xs" />
                        </div>
                    </section>

                    <section>
                        <SectionHeader title="8. Vector Control Audit" icon={Bug} color="text-amber-600" />
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            <div className="space-y-1.5">
                                <Label className="text-[10px] font-black uppercase text-slate-500">Breeding Detected?</Label>
                                <Select value={formData.breedingSitesFound} onValueChange={(v:any) => handleSelectChange('breedingSitesFound', v)}>
                                    <SelectTrigger className="h-11 font-bold border-amber-200"><SelectValue/></SelectTrigger>
                                    <SelectContent className="rounded-xl text-left">
                                        <SelectItem value="Yes" className="font-bold text-rose-600">YES, DETECTED</SelectItem>
                                        <SelectItem value="No" className="font-bold">NO ANOMALIES</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-1.5"><Label className="text-[10px] font-black uppercase text-slate-500">Positive Containers</Label><Input type="number" name="positiveBreedingSitesCount" value={formData.positiveBreedingSitesCount} onChange={handleInputChange} className="h-11 font-black text-rose-600" /></div>
                            <div className="space-y-1.5">
                                <Label className="text-[10px] font-black uppercase text-slate-500">Notice Issued?</Label>
                                <Select value={formData.noticeIssued} onValueChange={(v:any) => handleSelectChange('noticeIssued', v)}>
                                    <SelectTrigger className="h-11 font-bold border-amber-200 text-left"><SelectValue/></SelectTrigger>
                                    <SelectContent className="rounded-xl text-left"><SelectItem value="Yes" className="font-bold">YES</SelectItem><SelectItem value="No" className="font-bold">NO</SelectItem></SelectContent>
                                </Select>
                            </div>
                        </div>
                    </section>

                    <section>
                        <SectionHeader title="9. Official Attestation" icon={ShieldCheck} />
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="space-y-1.5"><Label className="text-[10px] font-black uppercase text-slate-500">Investigator Name (CHO/MO) *</Label><Input name="investigatorName" value={formData.investigatorName} onChange={handleInputChange} className="h-11 font-black uppercase" placeholder="NAME OF AUTHORITY" /></div>
                            <div className="space-y-1.5 flex flex-col justify-end"><p className="text-[8px] font-bold text-slate-400 uppercase tracking-widest text-center italic mb-4">Digitally authenticated session active</p></div>
                        </div>
                    </section>
                </CardContent>

                <CardFooter className="bg-slate-50 p-8 border-t flex justify-end gap-4 text-left">
                    <Button variant="ghost" onClick={() => { setFormData(initialFormState); setEditingId(null); }} className="font-bold uppercase text-[10px]">Discard</Button>
                    <Button onClick={handleSave} className="font-black uppercase tracking-widest px-12 h-14 rounded-2xl shadow-xl shadow-primary/30 text-lg leading-none">
                        {editingId ? 'UPDATE AUDIT RECORD' : 'COMMIT INVESTIGATION'}
                    </Button>
                </CardFooter>
            </Card>

            <Separator className="my-12 opacity-50" />

            <Card className="border-none shadow-xl rounded-[2.5rem] overflow-hidden bg-white text-left">
                <CardHeader className="bg-slate-800 text-white p-8">
                    <div className="flex flex-col sm:flex-row justify-between items-center gap-6">
                        <div className="flex items-center gap-4 text-left text-left">
                            <div className="h-14 w-14 rounded-2xl bg-primary/10 flex items-center justify-center text-primary border border-primary/20 shadow-inner text-left">
                                <ClipboardList className="h-8 w-8 text-left" />
                            </div>
                            <div className="flex flex-col text-left">
                                <CardTitle className="text-2xl font-black uppercase tracking-tight text-white leading-none text-left">Investigation Index</CardTitle>
                                <CardDescription className="text-slate-400 font-bold uppercase text-[9px] tracking-widest mt-2 leading-none text-left">Historical surveillance records summary</CardDescription>
                            </div>
                        </div>
                        <div className="flex flex-wrap gap-3 w-full md:w-auto text-left">
                            <div className="relative w-full md:w-64 text-left">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                                <Input 
                                    placeholder="Filter by Subject Name..." 
                                    className="pl-10 h-11 bg-slate-700/50 border-none text-white font-bold text-xs rounded-xl placeholder:text-slate-500 focus:ring-primary/20 text-left"
                                    value={searchTerm}
                                    onChange={e => setSearchTerm(e.target.value)}
                                />
                            </div>
                            <Select value={selectedMonth} onValueChange={setSelectedMonth}>
                                <SelectTrigger className="h-11 w-[140px] bg-slate-700/50 border-none text-white font-black uppercase text-[10px] rounded-xl text-left"><SelectValue/></SelectTrigger>
                                <SelectContent className="rounded-xl text-left">{months.map(m => <SelectItem key={m.value} value={m.value} className="font-bold text-[10px] uppercase">{m.label}</SelectItem>)}</SelectContent>
                            </Select>
                            <Select value={selectedYear} onValueChange={setSelectedYear}>
                                <SelectTrigger className="h-11 w-[100px] bg-slate-700/50 border-none text-white font-black rounded-xl text-left"><SelectValue/></SelectTrigger>
                                <SelectContent className="rounded-xl text-left">{years.map(y => <SelectItem key={y} value={y} className="font-bold">{y}</SelectItem>)}</SelectContent>
                            </Select>
                        </div>
                    </div>
                </CardHeader>
                <CardContent className="p-0 text-left">
                    <div className="overflow-x-auto scrollbar-hide text-left">
                        <Accordion type="single" collapsible className="w-full text-left">
                            {filteredInvestigations.length > 0 ? filteredInvestigations.map(inv => (
                                <AccordionItem value={inv.id} key={inv.id} className="border-b last:border-0 hover:bg-slate-50 transition-all group text-left">
                                    <div className="flex items-center w-full text-left">
                                        <AccordionTrigger className="hover:no-underline py-6 px-8 flex-1 group-data-[state=open]:bg-primary group-data-[state=open]:text-white rounded-2xl transition-colors text-left">
                                            <div className="flex items-center justify-between w-full pr-4 text-left">
                                                <div className="flex items-center gap-4 text-left">
                                                    <div className="h-12 w-12 rounded-2xl bg-slate-100 text-slate-800 border-none flex items-center justify-center font-black text-lg group-data-[state=open]:bg-white/20 group-data-[state=open]:text-white transition-colors shadow-inner">
                                                        <SearchCheck className="h-6 w-6" />
                                                    </div>
                                                    <div className="text-left">
                                                        <h3 className="text-xl font-black uppercase tracking-tighter leading-none text-left">{inv.firstName} {inv.lastName}</h3>
                                                        <p className="text-[10px] font-bold opacity-60 uppercase tracking-widest mt-1.5 leading-none text-left">AUDITED: {format(parseISO(inv.investigationDate), 'dd MMMM yyyy')}</p>
                                                    </div>
                                                </div>
                                                <Badge variant="outline" className="font-black text-[9px] border-primary/20 bg-white/10 uppercase h-5 group-data-[state=open]:border-white/20 leading-none">CASE VERIFIED</Badge>
                                            </div>
                                        </AccordionTrigger>
                                        <div className="px-8 flex items-center gap-2 text-left" onClick={e=>e.stopPropagation()}>
                                            <Button variant="ghost" size="icon" className="h-9 w-9 rounded-full text-primary hover:bg-primary/10" onClick={() => setViewingRecord(inv as any)}><Eye className="h-4 w-4"/></Button>
                                            <Button variant="ghost" size="icon" className="h-9 w-9 rounded-full text-green-600 hover:bg-green-50" onClick={() => handleDownloadPdf(inv as any)}><Download className="h-4 w-4"/></Button>
                                            <Button variant="ghost" size="icon" className="h-9 w-9 rounded-full text-blue-600 hover:bg-blue-50" onClick={() => handleEdit(inv as any)}><Edit className="h-4 w-4"/></Button>
                                            <AlertDialog>
                                                <AlertDialogTrigger asChild>
                                                    <Button variant="ghost" size="icon" className="h-9 w-9 rounded-full text-destructive hover:bg-destructive/5"><Trash2 className="h-4 w-4"/></Button>
                                                </AlertDialogTrigger>
                                                <AlertDialogContent className="rounded-3xl border-none shadow-2xl text-left">
                                                    <AlertDialogHeader className="text-left">
                                                        <AlertDialogTitle className="font-black uppercase tracking-tighter text-destructive text-xl text-left leading-none">Delete Clinical Audit?</AlertDialogTitle>
                                                        <AlertDialogDescription className="font-bold text-slate-600 pt-2 leading-relaxed text-left">Permanently erase clinical records for <span className="text-slate-900 font-black">"{inv.firstName} {inv.lastName}"</span>? This action is irreversible.</AlertDialogDescription>
                                                    </AlertDialogHeader>
                                                    <AlertDialogFooterComponent className="text-left"><AlertDialogCancel className="font-bold rounded-xl">Cancel</AlertDialogCancel><AlertDialogAction onClick={() => handleDelete(inv.id)} className="bg-destructive font-black rounded-xl uppercase text-[10px] leading-none">DELETE</AlertDialogAction></AlertDialogFooterComponent>
                                                </AlertDialogContent>
                                            </AlertDialog>
                                        </div>
                                    </div>
                                    <AccordionContent className="p-8 pt-2 bg-slate-50/50 text-left">
                                        <Separator className="mb-6 opacity-50" />
                                        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-left">
                                            <div className="space-y-1 text-left">
                                                <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest leading-none">LOCALE SIGNATURE</p>
                                                <p className="text-xs font-bold text-slate-700 leading-relaxed uppercase">{inv.fullAddress}</p>
                                            </div>
                                            <div className="space-y-1 text-left">
                                                <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest leading-none text-left">CLINICAL SEVERITY</p>
                                                <Badge className={cn(
                                                    "font-black text-[9px] uppercase border-none h-5 px-3",
                                                    inv.severity === 'Severe' ? "bg-rose-600 text-white" : (inv.severity === 'Moderate' ? "bg-amber-50 text-white" : "bg-primary text-white")
                                                )}>{inv.severity}</Badge>
                                            </div>
                                            <div className="space-y-1 text-left">
                                                <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest leading-none">OFFICIAL ATTESTATION</p>
                                                <p className="text-xs font-black text-slate-800 uppercase leading-none">{inv.investigatorName}</p>
                                            </div>
                                        </div>
                                    </AccordionContent>
                                </AccordionItem>
                            )) : (
                                <div className="py-32 text-center opacity-20 flex flex-col items-center text-left">
                                    <Activity className="h-16 w-16 mb-4" />
                                    <p className="font-black text-xl uppercase tracking-widest text-center">No Audits Committed for this Period</p>
                                </div>
                            )}
                        </Accordion>
                    </div>
                </CardContent>
            </Card>

            <Dialog open={!!viewingRecord} onOpenChange={() => setViewingRecord(null)}>
                <DialogContent className="max-w-3xl rounded-[2.5rem] border-none shadow-2xl p-0 overflow-hidden bg-white text-left">
                    <DialogHeader className="bg-slate-800 text-white p-8 space-y-1 text-left">
                        <div className="flex justify-between items-start text-left">
                            <div className="flex flex-col text-left">
                                <p className="text-primary font-black uppercase text-[9px] tracking-[0.3em] leading-none text-left">SURVEILLANCE VOUCHER</p>
                                <DialogTitleModal className="text-3xl font-black uppercase tracking-tighter leading-none mt-2 text-left">{viewingRecord?.firstName} {viewingRecord?.lastName}</DialogTitleModal>
                                <p className="text-primary font-bold uppercase text-[10px] tracking-widest mt-2 text-left">{viewingRecord ? format(parseISO(viewingRecord.investigationDate), 'dd MMMM yyyy') : ''}</p>
                            </div>
                            <Badge className="bg-white/20 text-white border-none font-black text-[10px] py-1 px-3 leading-none text-left">RECORD AUDIT</Badge>
                        </div>
                    </DialogHeader>
                    <ScrollArea className="max-h-[70vh] overflow-y-auto scrollbar-hide text-left">
                        {viewingRecord && (
                            <div className="p-8 space-y-8 text-left">
                                <div className="grid grid-cols-2 gap-6 text-left">
                                    <DataPoint label="AGE / GENDER" value={`${viewingRecord.age} YRS / ${viewingRecord.gender}`} />
                                    <DataPoint label="SEVERITY" value={viewingRecord.severity} valueColor={viewingRecord.severity === 'Severe' ? 'text-rose-600' : 'text-slate-800'} />
                                    <div className="text-left"><DataPoint label="ADMISSION" value={viewingRecord.opdIpd} /></div>
                                    <div className="text-left"><DataPoint label="BREEDING" value={viewingRecord.breedingSitesFound === 'Yes' ? 'DETECTED' : 'NIL'} /></div>
                                </div>
                                
                                <Separator className="opacity-50" />

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 text-left">
                                    <div className="space-y-4 text-left">
                                        <h4 className="text-[10px] font-black uppercase tracking-widest text-slate-400 leading-none">Diagnostic Metadata</h4>
                                        <div className="space-y-3 text-left">
                                            <div className="flex items-center gap-2">
                                                <CheckCircle2 className="h-3.5 w-3.5 text-primary" />
                                                <span className="text-xs font-bold text-slate-700">Tests: {Object.entries(viewingRecord.tests).filter(([k,v])=>v).map(([k])=>k.toUpperCase()).join(', ')}</span>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <CheckCircle2 className="h-3.5 w-3.5 text-primary" />
                                                <span className="text-xs font-bold text-slate-700">Method: {viewingRecord.testMethod}</span>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="space-y-4 text-left">
                                        <h4 className="text-[10px] font-black uppercase tracking-widest text-slate-400 leading-none">Clinical Presentation</h4>
                                        <div className="flex flex-wrap gap-1.5 text-left">
                                            {viewingRecord.symptoms.map(s => (
                                                <Badge key={s} variant="outline" className="text-[8px] font-black border-slate-200 uppercase">{s.replace('sym', '')}</Badge>
                                            ))}
                                        </div>
                                    </div>
                                </div>

                                <div className="p-6 bg-slate-50 rounded-3xl border border-slate-100 space-y-4 text-left shadow-inner text-left">
                                    <div className="flex items-start gap-3 text-left">
                                        <MapPin className="h-4 w-4 text-primary" />
                                        <div className="text-left">
                                            <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest leading-none">LOCALE SIGNATURE</p>
                                            <p className="text-xs font-bold text-slate-700 leading-relaxed uppercase mt-1">{viewingRecord.fullAddress}</p>
                                        </div>
                                    </div>
                                </div>

                                <div className="p-6 bg-primary/5 rounded-[2rem] border-2 border-primary/10 space-y-2 text-left">
                                    <p className="text-[8px] font-black uppercase text-primary tracking-widest leading-none">OFFICIAL OUTCOME</p>
                                    <p className="text-sm font-black text-slate-800 uppercase leading-relaxed">{viewingRecord.provisionalOutcome}</p>
                                </div>
                            </div>
                        )}
                    </ScrollArea>
                    <DialogFooter className="p-4 bg-slate-50 border-t flex flex-row gap-3 rounded-b-[2.5rem]">
                        <Button variant="outline" onClick={() => viewingRecord && handleDownloadPdf(viewingRecord as any)} className="flex-1 font-black text-[9px] uppercase h-12 rounded-2xl border-2 shadow-sm leading-none"><FileDown className="mr-2 h-4 w-4 text-primary"/>EXPORT VOUCHER</Button>
                        <Button className="flex-1 font-black uppercase tracking-widest h-12 text-[10px] rounded-2xl shadow-xl shadow-primary/30 leading-none" onClick={() => setViewingRecord(null)}>CLOSE AUDIT</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}

function DataPoint({ label, value, valueColor = "text-slate-800" }: { label: string, value: string | number | undefined, valueColor?: string }) {
    return (
        <div className="space-y-1 text-left">
            <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest leading-none text-left">{label}</p>
            <p className={cn("text-xs font-black uppercase leading-none text-left", valueColor)}>{value || 'N/A'}</p>
        </div>
    );
}

export default function DengueCaseInvestigationPage() {
    return (
        <Suspense fallback={<div className="p-20 flex justify-center"><Loader /></div>}>
            <InvestigationContent />
        </Suspense>
    )
}
