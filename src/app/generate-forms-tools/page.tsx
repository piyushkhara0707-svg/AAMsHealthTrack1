
"use client";

import React, { useState, useMemo, useEffect, useRef } from 'react';
import { useToast } from '@/hooks/use-toast';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Download, Trash2, ServerCrash, Edit, Archive, Map, Upload, FolderOpen, ShieldCheck, FileText, FileSpreadsheet, PlusCircle, Save } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { format, parseISO, addDays, addMonths, isValid } from 'date-fns';
import type { GeneratedForm } from '@/lib/types';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Dialog, DialogContent, DialogHeader, DialogTitle as DialogTitleModal, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { generateBlankDenguePdf, generateBlankFilariaPdf, generateBlankLeprosyPdf, generateBlankMalariaPdf, generateBlankSnakeBitePdf, generateBlankTbPdf, generateBlankHepatitisCertPdf, generateBlankDogBitePdf, generateBlankScorpionBitePdf } from '@/lib/blank-pdf-forms';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { useAppContext } from '@/context/app-context';
import imageCompression from 'browser-image-compression';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { addFontAndSet } from '@/lib/fonts/PTSans-Regular-normal';
import { Loader } from '@/components/loader';
import { Switch } from '@/components/ui/switch';

export default function GeneratedFormsPage() {
    const { settings, updateGeneratedForms } = useAppContext();
    const [isDataLoaded, setIsDataLoaded] = useState(false);
    const router = useRouter();
    const { toast } = useToast();
    const [formGenerator, setFormGenerator] = useState<{ name: string, generate: (data?: any) => string, fields: React.FC<any> } | null>(null);

    const generatedForms = useMemo(() => settings.generatedForms || [], [settings.generatedForms]);

    useEffect(() => {
        setIsDataLoaded(true);
    }, []);
    
    const formsByDisease = useMemo(() => {
        const grouped: { [key: string]: GeneratedForm[] } = {};
        generatedForms.forEach(form => {
            if (!grouped[form.disease]) {
                grouped[form.disease] = [];
            }
            grouped[form.disease].push(form);
        });
        return Object.entries(grouped).sort((a,b) => a[0].localeCompare(b[0]));
    }, [generatedForms]);

    const handleDelete = (id: string) => {
        updateGeneratedForms(prev => (prev || []).filter(form => form.id !== id));
        toast({ title: 'Form Purged', variant: 'destructive' });
    };

    const handleDownload = (form: GeneratedForm) => {
        const link = document.createElement('a');
        link.href = form.dataUri;
        const name = form.name.replace(/\s/g, '_');
        const disease = form.disease.replace(/\s/g, '_');
        link.download = `${name}_${disease}_VOUCHER.pdf`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const blankForms = [
        { name: 'Dengue', generate: generateBlankDenguePdf, fields: DengueFormFields },
        { name: 'Malaria', generate: generateBlankMalariaPdf, fields: MalariaFormFields },
        { name: 'Filaria', generate: generateBlankFilariaPdf, fields: FilariaFormFields },
        { name: 'Leprosy', generate: generateBlankLeprosyPdf, fields: LeprosyFormFields },
        { name: 'TB', generate: generateBlankTbPdf, fields: TBFormFields },
        { name: 'Snake Bite', generate: generateBlankSnakeBitePdf, fields: SnakeBiteFormFields },
        { name: 'Dog Bite', generate: generateBlankDogBitePdf, fields: DogBiteFormFields },
        { name: 'Scorpion Bite', generate: generateBlankScorpionBitePdf, fields: ScorpionBiteFormFields },
        { name: 'Hepatitis B Certificate', generate: generateBlankHepatitisCertPdf, fields: HepatitisCertFields },
    ];

    if (!isDataLoaded) return <Loader />;

    return (
        <div className="flex-1 space-y-6 p-4 md:p-8 pt-6 bg-slate-50/30 overflow-x-hidden max-w-full min-h-screen">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-2">
                <div className="flex items-center gap-4">
                    <Button variant="default" size="lg" className="h-12 w-12 p-0 shadow-lg" onClick={() => router.back()}>
                        <ArrowLeft className="h-6 w-6" />
                    </Button>
                    <div className="flex flex-col">
                        <h2 className="text-3xl font-black tracking-tighter uppercase text-slate-800 leading-none">Generated Tools</h2>
                        <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.3em] opacity-60 mt-1 leading-none">Automated Clinical Documentation Terminal</p>
                    </div>
                </div>
                <Badge variant="outline" className="h-11 px-4 border-2 border-primary/20 bg-white flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4 text-primary" />
                    <span className="font-black text-[10px] uppercase tracking-widest text-slate-600">Protocol v5.0 Active</span>
                </Badge>
            </div>
            
             <Card className="border-none shadow-xl rounded-[2.5rem] overflow-hidden bg-white">
                <CardHeader className="bg-slate-800 text-white p-8">
                    <CardTitle className="text-xl font-black uppercase tracking-tight leading-none">Form Index & Mapping</CardTitle>
                    <CardDescription className="text-slate-400 font-bold uppercase text-[9px] tracking-widest mt-1.5 leading-none">Select a protocol to initialize generation</CardDescription>
                </CardHeader>
                <CardContent className="p-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {blankForms.map((form) => (
                        <Button key={form.name} variant="outline" onClick={() => setFormGenerator(form)} className="justify-start h-auto p-4 border-2 border-slate-100 rounded-2xl hover:border-primary/20 transition-all bg-slate-50/50 group">
                            <div className='flex items-center gap-4 text-left'>
                                <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary group-hover:bg-primary group-hover:text-white transition-colors">
                                    <Edit className="h-5 w-5" />
                                </div>
                                <div>
                                    <p className="font-black text-xs uppercase text-slate-800 tracking-tight leading-none">{form.name}</p>
                                    <p className="text-[9px] font-bold text-slate-400 uppercase mt-1 tracking-widest leading-none">CLINICAL VOUCHER</p>
                                </div>
                            </div>
                        </Button>
                    ))}
                     <Link href="/map-route">
                        <Button variant="outline" className="justify-start w-full h-full p-4 border-2 border-slate-100 rounded-2xl hover:border-primary/20 transition-all bg-slate-50/50 group">
                            <div className='flex items-center gap-4 text-left'>
                                <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary group-hover:bg-primary group-hover:text-white transition-colors">
                                    <Map className="h-5 w-5" />
                                </div>
                                <div>
                                    <p className="font-black text-xs uppercase text-slate-800 tracking-tight leading-none">Map Route Generator</p>
                                    <p className="text-[9px] font-bold text-slate-400 uppercase mt-1 tracking-widest leading-none">MULTI-STOP NAVIGATOR</p>
                                </div>
                            </div>
                        </Button>
                    </Link>
                </CardContent>
            </Card>

            <Separator className="my-8 opacity-50" />

            {formsByDisease.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-32 opacity-20 border-2 border-dashed border-slate-200 rounded-[2.5rem] bg-white">
                    <ServerCrash className="h-16 w-16 mb-4 text-slate-400" />
                    <p className="font-black uppercase tracking-[0.2em] text-xs">Registry Archive Empty</p>
                </div>
            ) : (
                <div className="space-y-8">
                    <h3 className="font-black text-xl uppercase tracking-tighter text-slate-800 px-2 flex items-center gap-3">
                        <Archive className="h-6 w-6 text-primary"/> Saved Repository
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {generatedForms.sort((a,b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).map(form => (
                            <Card key={form.id} className="border-none shadow-xl rounded-3xl overflow-hidden bg-white hover:shadow-2xl transition-all group">
                                <CardHeader className="bg-slate-50 p-6 pb-4 group-hover:bg-primary/5 transition-colors border-b border-slate-100">
                                    <div className="flex justify-between items-start">
                                        <Badge className="font-black text-[8px] bg-slate-800 border-none px-2 h-4 uppercase">{form.disease}</Badge>
                                        <p className="text-[9px] font-mono font-bold text-slate-400">{format(parseISO(form.createdAt), 'dd MMM yy')}</p>
                                    </div>
                                    <CardTitle className="text-base font-black uppercase tracking-tight text-slate-800 mt-3 leading-none truncate group-hover:text-primary transition-colors">{form.name}</CardTitle>
                                </CardHeader>
                                <CardContent className="p-6 pt-4 flex items-center justify-between gap-4">
                                    <div className="space-y-1">
                                        <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest leading-none">REGISTRY ID</p>
                                        <p className="text-[10px] font-mono font-bold text-slate-600 truncate max-w-[120px]">{form.id}</p>
                                    </div>
                                    <div className="flex gap-1.5" onClick={e=>e.stopPropagation()}>
                                        <Button size="icon" variant="ghost" className="h-9 w-9 rounded-full text-primary hover:bg-primary/10" onClick={() => handleDownload(form)}><Download className="h-4 w-4" /></Button>
                                        <AlertDialog>
                                            <AlertDialogTrigger asChild>
                                                <Button size="icon" variant="ghost" className="h-9 w-9 rounded-full text-destructive hover:bg-destructive/10"><Trash2 className="h-4 w-4" /></Button>
                                            </AlertDialogTrigger>
                                            <AlertDialogContent className="rounded-3xl border-none shadow-2xl">
                                                <AlertDialogHeader>
                                                    <AlertDialogTitle className="font-black uppercase tracking-tighter text-destructive">Purge Saved File?</AlertDialogTitle>
                                                    <AlertDialogDescription className="font-bold text-slate-600 pt-2 leading-relaxed">Permanently erase the clinical document for <span className="text-slate-900 font-black">"{form.name}"</span>?</AlertDialogDescription>
                                                </AlertDialogHeader>
                                                <AlertDialogFooter><AlertDialogCancel className="font-bold rounded-xl">Cancel</AlertDialogCancel><AlertDialogAction onClick={() => handleDelete(form.id)} className="bg-destructive font-black rounded-xl uppercase text-[10px] leading-none">DELETE</AlertDialogAction></AlertDialogFooter>
                                            </AlertDialogContent>
                                        </AlertDialog>
                                    </div>
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                </div>
            )}

             {formGenerator && (
                <Dialog open={!!formGenerator} onOpenChange={(v) => { if(!v) setFormGenerator(null); }}>
                    <DialogContent className="max-w-3xl rounded-[2.5rem] border-none shadow-2xl overflow-hidden p-0 bg-white">
                        <DialogHeader className="bg-slate-800 text-white p-8">
                            <DialogTitleModal className="text-3xl font-black uppercase tracking-tighter leading-none">Commit Filled Voucher</DialogTitleModal>
                            <DialogDescription className="text-slate-400 font-bold uppercase text-[9px] tracking-widest mt-1.5 leading-none">Official {formGenerator.name} generation terminal</DialogDescription>
                        </DialogHeader>
                        <div className="p-8 pt-4">
                            <FormGenerator 
                                formName={formGenerator.name}
                                FieldsComponent={formGenerator.fields} 
                                generatePdf={formGenerator.generate}
                                onClose={() => setFormGenerator(null)}
                                updateGeneratedForms={updateGeneratedForms}
                                settings={settings}
                            />
                        </div>
                    </DialogContent>
                </Dialog>
            )}

            <div className="text-center py-10 opacity-20">
                <p className="text-[10px] font-black uppercase tracking-[0.5em] leading-none">AAM Clinical Documentation Protocol Active</p>
            </div>
        </div>
    );
}


const FormGenerator = ({ formName, FieldsComponent, generatePdf, onClose, updateGeneratedForms, settings }: { formName: string, FieldsComponent: React.FC<any>, generatePdf: (data: any) => string, onClose: () => void, updateGeneratedForms: (updater: any) => void, settings: any }) => {
    const [formData, setFormData] = useState({});
    const { toast } = useToast();

    const handleGenerate = () => {
        const finalData = { ...formData };
        if (formName === 'Hepatitis B Certificate' && (finalData as any).vaccineeCategory === 'Other') {
            (finalData as any).vaccineeCategory = (finalData as any).otherCategoryText || 'Other';
        }

        const pdfDataUri = generatePdf(finalData);
        
        const patientName = (formData as any).name || 'UNSPECIFIED ENTITY';
        const address = (formData as any).address || (formData as any).faliya || 'N/A';
        const registrationNumber = (formData as any).regNo;
        
        const newForm: GeneratedForm = {
            id: `${formName.replace(/\s/g, '-')}-${Date.now()}`,
            name: patientName,
            disease: formName,
            dataUri: pdfDataUri,
            createdAt: new Date().toISOString(),
            address: address,
            registrationNumber: registrationNumber,
        };

        updateGeneratedForms((prev: any) => [newForm, ...(prev || [])]);
        toast({ title: "Audit Trail Committed", description: `${formName} for ${patientName} archived.` });
        onClose();
    };

    return (
        <div className="space-y-6">
            <div className="max-h-[60vh] overflow-y-auto p-1 pr-4 scrollbar-hide">
                <FieldsComponent formData={formData} setFormData={setFormData} settings={settings}/>
            </div>
            <Separator />
            <DialogFooter className="flex justify-between items-center gap-4 bg-slate-50 p-6 -mx-8 -mb-8 rounded-b-[2rem] border-t">
                <Button variant="ghost" onClick={onClose} className="font-bold text-xs uppercase">Discard</Button>
                <Button onClick={handleGenerate} className="font-black uppercase tracking-widest shadow-xl shadow-primary/30 h-12 px-12 rounded-2xl">
                    <Save className="mr-2 h-4 w-4" /> COMMIT & SYNC
                </Button>
            </DialogFooter>
        </div>
    );
}

const Field = ({ label, name, value, onChange, placeholder, type = 'text', disabled = false }: { label: string, name: string, value: any, onChange: (e: React.ChangeEvent<HTMLInputElement>) => void, placeholder?: string, type?: string, disabled?: boolean }) => (
    <div className="space-y-1.5">
        <Label className="text-[10px] font-black uppercase text-slate-500 ml-1 leading-none">{label}</Label>
        <Input id={name} name={name} value={value || ''} onChange={onChange} placeholder={placeholder} type={type} className="h-11 font-bold border-slate-200 rounded-xl shadow-sm" disabled={disabled}/>
    </div>
);

const DengueFormFields = ({ formData, setFormData }: { formData: any, setFormData: Function }) => {
    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setFormData((prev: any) => ({ ...prev, [e.target.name]: e.target.value }));
    };
    return (
        <div className="space-y-6">
            <Field label="Full Legal Name" name="name" value={formData.name} onChange={handleChange} />
            <div className="grid grid-cols-2 gap-6">
                <Field label="Date of Birth" name="dob" value={formData.dob} onChange={handleChange} type="date"/>
                <Field label="Assessed Age" name="age" value={formData.age} onChange={handleChange} />
            </div>
            <Field label="Residential Address" name="address" value={formData.address} onChange={handleChange} />
            <Field label="Date of Identification" name="identificationDate" value={formData.identificationDate} onChange={handleChange} type="date"/>
        </div>
    );
};
const MalariaFormFields = ({ formData, setFormData }: { formData: any, setFormData: Function }) => {
     const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setFormData((prev: any) => ({ ...prev, [e.target.name]: e.target.value }));
    };
    return (
        <div className="space-y-6">
            <Field label="Patient Name" name="name" value={formData.name} onChange={handleChange} />
             <Field label="Address" name="address" value={formData.address} onChange={handleChange} />
            <Field label="Date of First Dose" name="firstDoseDate" value={formData.firstDoseDate} onChange={handleChange} type="date" />
        </div>
    );
};
const FilariaFormFields = ({ formData, setFormData }: { formData: any, setFormData: Function }) => {
     const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setFormData((prev: any) => ({ ...prev, [e.target.name]: e.target.value }));
    };
    return (
        <div className="space-y-6">
            <Field label="Patient Name" name="name" value={formData.name} onChange={handleChange} />
            <Field label="Address" name="address" value={formData.address} onChange={handleChange} />
            <Field label="Night Blood Slide Date" name="slideDate" value={formData.slideDate} onChange={handleChange} type="date" />
        </div>
    );
};
const LeprosyFormFields = ({ formData, setFormData }: { formData: any, setFormData: Function }) => {
     const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setFormData((prev: any) => ({ ...prev, [e.target.name]: e.target.value }));
    };
    return (
        <div className="space-y-6">
            <Field label="Patient Name" name="name" value={formData.name} onChange={handleChange} />
              <Field label="Address" name="address" value={formData.address} onChange={handleChange} />
             <Field label="Registration No." name="regNo" value={formData.regNo} onChange={handleChange} />
        </div>
    );
};
const TBFormFields = ({ formData, setFormData }: { formData: any, setFormData: Function }) => {
     const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setFormData((prev: any) => ({ ...prev, [e.target.name]: e.target.value }));
    };
    return (
         <div className="space-y-6">
             <Field label="Patient Name" name="name" value={formData.name} onChange={handleChange} />
              <Field label="Address" name="address" value={formData.address} onChange={handleChange} />
             <Field label="Ni-kshay ID" name="nikshayId" value={formData.nikshayId} onChange={handleChange} />
         </div>
    );
};
const SnakeBiteFormFields = ({ formData, setFormData }: { formData: any, setFormData: Function }) => {
     const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setFormData((prev: any) => ({ ...prev, [e.target.name]: e.target.value }));
    };
    return (
         <div className="space-y-6">
             <Field label="Patient Name" name="name" value={formData.name} onChange={handleChange} />
              <Field label="Address" name="address" value={formData.address} onChange={handleChange} />
             <Field label="Date & Time of Bite" name="incidentDate" value={formData.incidentDate} onChange={handleChange} type="datetime-local" />
         </div>
    );
};

const DogBiteFormFields = ({ formData, setFormData }: { formData: any, setFormData: Function }) => {
    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setFormData((prev: any) => ({ ...prev, [e.target.name]: e.target.value }));
    };
    return (
        <div className="space-y-6">
            <Field label="Patient Name (દર્દીનું નામ)" name="name" value={formData.name} onChange={handleChange} />
            <Field label="Address (સરનામું)" name="address" value={formData.address} onChange={handleChange} />
        </div>
    );
};

const ScorpionBiteFormFields = ({ formData, setFormData }: { formData: any, setFormData: Function }) => {
    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setFormData((prev: any) => ({ ...prev, [e.target.name]: e.target.value }));
    };
    return (
        <div className="space-y-6">
            <Field label="Patient Name" name="name" value={formData.name} onChange={handleChange} />
            <Field label="Address" name="address" value={formData.address} onChange={handleChange} />
        </div>
    );
};

const HepatitisCertFields = ({ formData, setFormData, settings }: { formData: any, setFormData: Function, settings: any }) => {
    const { toast } = useToast();
    const [isCustomAddress, setIsCustomAddress] = useState(false);

    const getNextValidDate = (baseDateStr: string, daysToAdd: number = 0, monthsToAdd: number = 0) => {
        if (!baseDateStr) return '';
        try {
            let date = parseISO(baseDateStr);
            if (!isValid(date)) return '';
            
            if (daysToAdd > 0) date = addDays(date, daysToAdd);
            if (monthsToAdd > 0) date = addMonths(date, monthsToAdd);
            
            if (date.getDay() === 0) {
                date = addDays(date, 1);
            }
            return format(date, 'yyyy-MM-dd');
        } catch (e) { return ''; }
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setFormData((prev: any) => ({ ...prev, [e.target.name]: e.target.value }));
    };

    const handleSelectChange = (name: string, value: string) => {
        setFormData((prev: any) => ({ ...prev, [name]: value }));
    };
    
    const handleDoseChange = (dose: 'dose0' | 'dose1' | 'booster', field: string, value: string) => {
        const newData = {
            ...formData,
            [dose]: {
                ...(formData[dose] || {}),
                [field]: value,
            }
        };

        if (dose === 'dose0' && field === 'date') {
            const dose1DueDate = getNextValidDate(value, 30);
            const boosterDueDate = getNextValidDate(dose1DueDate, 0, 6);
            newData.dose1 = { ...(newData.dose1 || {}), dueDate: dose1DueDate };
            newData.booster = { ...(newData.booster || {}), dueDate: boosterDueDate };
        } 
        else if (dose === 'dose1' && field === 'date') {
            const dueDate = getNextValidDate(value, 0, 6);
            newData.booster = { ...(newData.booster || {}), dueDate };
        }

        setFormData(newData);
    };
    
    const handleSignatureUpload = async (e: React.ChangeEvent<HTMLInputElement>, field: 'vaccinatorSignature' | 'choSignature') => {
        const file = e.target.files?.[0];
        if (!file) return;
        try {
            const compressedFile = await imageCompression(file, { maxSizeMB: 0.1, maxWidthOrHeight: 400, fileType: 'image/png' });
            const dataUrl = await imageCompression.getDataUrlFromFile(compressedFile);
            setFormData((prev: any) => ({ ...prev, [field]: dataUrl }));
        } catch (error) { toast({ variant: 'destructive', title: 'Sync Error' }); }
    };

    useEffect(() => {
        const aamName = settings.aamCentreName || '';
        const regCount = (settings.generatedForms || []).filter((form: GeneratedForm) => form.registrationNumber?.includes('HBV')).length + 1;
        const regNo = `${aamName.substring(0,3).toUpperCase()}-HBV-${regCount}`;
        setFormData((prev: any) => ({...prev, regNo, aamName: settings.aamCentreName, phcName: settings.phcName}));
    }, [settings.aamCentreName, settings.phcName, settings.generatedForms, setFormData]);

    const vaccineeCategories = ["CHO", "ANM", "MPHW", "ASHA", "MTS", "Staff Nurse", "Medical Officer", "Hepatitis B Patient Contact", "Other"];

    return (
        <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Field label="HWC SATELLITE NAME" name="aamName" value={formData.aamName} onChange={handleChange} />
                <Field label="PARENT PHC AUTHORITY" name="phcName" value={formData.phcName} onChange={handleChange} />
            </div>
            <div className="p-4 bg-slate-50 rounded-2xl border-2 border-slate-100 flex items-center justify-between">
                <p className="text-[10px] font-black uppercase text-slate-400 leading-none">REGISTRATION PROTOCOL ID</p>
                <Badge variant="outline" className="font-mono font-black text-xs h-7 border-primary/20 text-primary">{formData.regNo}</Badge>
            </div>
            <Separator />
            <Field label="FULL LEGAL NAME" name="name" value={formData.name} onChange={handleChange} />
            <div className="grid grid-cols-2 gap-6">
                <Field label="CALCULATED AGE" name="age" value={formData.age} onChange={handleChange} type="number" />
                <div className="space-y-1.5">
                    <Label className="text-[10px] font-black uppercase text-slate-500 ml-1">GENDER</Label>
                    <Select onValueChange={(v) => handleSelectChange('gender', v)} value={formData.gender}>
                        <SelectTrigger className="h-11 font-bold rounded-xl border-slate-200"><SelectValue/></SelectTrigger>
                        <SelectContent className="rounded-xl"><SelectItem value="Male" className="font-bold">MALE</SelectItem><SelectItem value="Female" className="font-bold">FEMALE</SelectItem><SelectItem value="Other" className="font-bold">OTHER</SelectItem></SelectContent>
                    </Select>
                </div>
            </div>
            <div className="space-y-1.5">
                <Label className="text-[10px] font-black uppercase text-slate-500 ml-1">VACCINEE CATEGORY</Label>
                <Select onValueChange={(v) => handleSelectChange('vaccineeCategory', v)} value={formData.vaccineeCategory}>
                    <SelectTrigger className="h-11 font-bold rounded-xl border-slate-200 uppercase text-xs"><SelectValue placeholder="Choose Category"/></SelectTrigger>
                    <SelectContent className="rounded-xl">
                        {vaccineeCategories.map(cat => <SelectItem key={cat} value={cat} className="font-bold text-[10px] uppercase">{cat}</SelectItem>)}
                    </SelectContent>
                </Select>
            </div>
            {formData.vaccineeCategory === 'Other' && (
                <div className="animate-in slide-in-from-top-1">
                    <Field label="SPECIFY CATEGORY" name="otherCategoryText" value={formData.otherCategoryText} onChange={handleChange} />
                </div>
            )}

            <div className="space-y-3 p-6 bg-slate-50 rounded-[2rem] border-2 border-slate-100 shadow-inner">
                <div className="flex items-center justify-between mb-2">
                    <Label className="text-[10px] font-black uppercase text-slate-700">RESIDENTIAL DATA</Label>
                    <div className="flex items-center space-x-2">
                        <Switch checked={isCustomAddress} onCheckedChange={(val) => { setIsCustomAddress(val); handleSelectChange('faliya', ''); }} className="scale-75" />
                        <span className="text-[9px] font-black text-slate-500 uppercase tracking-tighter">OUTSIDE AREA</span>
                    </div>
                </div>
                {isCustomAddress ? (
                    <Input 
                        name="faliya" 
                        value={formData.faliya || ''} 
                        onChange={handleChange} 
                        placeholder="Type full manual address..." 
                        className="h-11 font-bold bg-white rounded-xl border-slate-200"
                    />
                ) : (
                    <Select onValueChange={(v) => handleSelectChange('faliya', v)} value={formData.faliya}>
                        <SelectTrigger className="bg-white h-11 font-bold rounded-xl border-slate-200"><SelectValue placeholder="Select Faliya"/></SelectTrigger>
                        <SelectContent className="rounded-xl">
                            {(settings.faliyas || []).map((f: any) => <SelectItem key={f.id} value={f.name} className="font-bold uppercase text-[10px]">{f.name}</SelectItem>)}
                        </SelectContent>
                    </Select>
                )}
            </div>

            <Separator/>
            <h4 className="font-black text-xs uppercase tracking-widest text-primary flex items-center gap-2 leading-none">
                <ShieldCheck className="h-4 w-4"/> VACCINATION SYNC PROTOCOL
            </h4>
            
            <div className="space-y-4">
                <div className="space-y-3 p-5 border-2 border-slate-100 rounded-[1.5rem] bg-slate-50/50 shadow-inner">
                    <Label className="font-black text-[9px] uppercase text-slate-500 tracking-widest">0 DOSE (INITIAL CONTACT)</Label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <Input type="date" className="font-bold h-10 rounded-xl" onChange={e => handleDoseChange('dose0', 'date', e.target.value)} />
                        <Input value="HEPATITIS B VACCINE" disabled className="bg-slate-100 font-black text-[10px] text-slate-400 h-10 rounded-xl" />
                    </div>
                    <Input placeholder="Clinic / Facility Name" className="h-10 rounded-xl font-bold bg-white" onChange={e => handleDoseChange('dose0', 'facility', e.target.value)} />
                </div>

                <div className="space-y-3 p-5 border-2 border-primary/10 rounded-[1.5rem] bg-primary/5 shadow-inner">
                    <div className="flex justify-between items-center">
                        <Label className="font-black text-[9px] uppercase text-primary tracking-widest leading-none">1st DOSE COMMITMENT</Label>
                        {formData.dose1?.dueDate && (
                            <Badge variant="outline" className="bg-white border-primary/20 text-primary font-black text-[8px] h-5 leading-none">DUE: {format(parseISO(formData.dose1.dueDate), 'dd MMM yy')}</Badge>
                        )}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                            <Label className="text-[8px] font-black text-slate-400">DATE GIVEN</Label>
                            <Input type="date" className="font-bold h-10 rounded-xl bg-white" onChange={e => handleDoseChange('dose1', 'date', e.target.value)} />
                        </div>
                        <div className="space-y-1.5">
                            <Label className="text-[8px] font-black text-slate-400">DUE DATE</Label>
                            <Input type="date" value={formData.dose1?.dueDate || ''} className="font-black bg-slate-50 text-primary border-primary/20 h-10 rounded-xl" readOnly />
                        </div>
                    </div>
                    <Input placeholder="Clinical Unit Name" className="h-10 bg-white rounded-xl font-bold" onChange={e => handleDoseChange('dose1', 'facility', e.target.value)} />
                </div>

                <div className="space-y-3 p-5 border-2 border-accent/10 rounded-[1.5rem] bg-accent/5 shadow-inner">
                    <div className="flex justify-between items-center">
                        <Label className="font-black text-[9px] uppercase text-accent tracking-widest leading-none">BOOSTER DOSE (6 MONTHS)</Label>
                        {formData.booster?.dueDate && (
                            <Badge variant="outline" className="bg-white border-accent/20 text-accent font-black text-[8px] h-5 leading-none">DUE: {format(parseISO(formData.booster.dueDate), 'dd MMM yy')}</Badge>
                        )}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                            <Label className="text-[8px] font-black text-slate-400">STATUS</Label>
                            <div className="h-10 flex items-center px-4 bg-slate-100 rounded-xl font-black text-[9px] text-slate-400 uppercase tracking-widest">SYSTEM MANAGED</div>
                        </div>
                        <div className="space-y-1.5">
                            <Label className="text-[8px] font-black text-slate-400">CALCULATED DUE</Label>
                            <Input type="date" value={formData.booster?.dueDate || ''} className="font-black bg-slate-50 text-accent border-accent/20 h-10 rounded-xl" readOnly />
                        </div>
                    </div>
                    <Input placeholder="Clinical Unit Name" className="h-10 bg-white rounded-xl font-bold" onChange={e => handleDoseChange('booster', 'facility', e.target.value)} />
                </div>
            </div>

            <Separator />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="space-y-3">
                    <Label className="text-[9px] font-black uppercase text-slate-400 tracking-[0.2em] ml-1 leading-none">Official Vaccinator</Label>
                    <Input placeholder="FULL NAME" className="font-black uppercase h-10 rounded-xl" value={formData.vaccinatorName} onChange={e => setFormData({ ...formData, vaccinatorName: e.target.value })} />
                    <div className="flex items-center gap-3 mt-2">
                        <Button variant="outline" size="sm" className="h-8 text-[8px] font-black uppercase border-2 rounded-lg" onClick={() => document.getElementById('vax-sig')?.click()}>UPLOAD SIGNATURE</Button>
                        <input id="vax-sig" type="file" className="hidden" accept="image/*" onChange={e => handleSignatureUpload(e, 'vaccinatorSignature')} />
                        {formData.vaccinatorSignature && <div className="relative h-10 w-20 border rounded-lg overflow-hidden bg-white"><Image src={formData.vaccinatorSignature} alt="sig" fill className="object-contain"/></div>}
                    </div>
                </div>
                 <div className="space-y-3">
                    <Label className="text-[9px] font-black uppercase text-slate-400 tracking-[0.2em] ml-1 leading-none">CHO Authority</Label>
                    <Input placeholder="FULL NAME" className="font-black uppercase h-10 rounded-xl" value={formData.choName} onChange={e => setFormData({ ...formData, choName: e.target.value })} />
                    <div className="flex items-center gap-3 mt-2">
                        <Button variant="outline" size="sm" className="h-8 text-[8px] font-black uppercase border-2 rounded-lg" onClick={() => document.getElementById('cho-sig')?.click()}>UPLOAD SIGNATURE</Button>
                        <input id="cho-sig" type="file" className="hidden" accept="image/*" onChange={e => handleSignatureUpload(e, 'choSignature')} />
                        {formData.choSignature && <div className="relative h-10 w-20 border rounded-lg overflow-hidden bg-white"><Image src={formData.choSignature} alt="sig" fill className="object-contain"/></div>}
                    </div>
                </div>
            </div>
        </div>
    );
};
