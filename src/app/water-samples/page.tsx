"use client";

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useAppContext } from '@/context/app-context';
import { useToast } from '@/hooks/use-toast';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { ArrowLeft, PlusCircle, Trash2, CalendarIcon, FileDown, FileSpreadsheet, FileText, FileCode, Save, Upload, Info, TestTube, MapPin, Droplet, User, Home, Clock, MoreHorizontal, Edit } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { format, getYear, getMonth, isValid, parseISO, parse } from 'date-fns';
import { Loader } from '@/components/loader';
import type { WaterSample, WaterTankCleaningLetter } from '@/lib/types';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import * as XLSX from 'xlsx';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import SetupScreen from '@/components/setup-screen';

const sampleTypes = [
    "Tap Water", "Borewell", "Municipal Supply", "Hand Pump",
    "Dugg well", "River", "Stream", "Other"
];

const localities = [
    "Individual House", "Chawl", "Society", "Hospital",
    "Government School", "Private School", "Restaurant", "Hotel",
    "Street vendor", "Other"
];


// This function will be used to generate the serial numbers
const generateSerialNumbers = (samples: WaterSample[], collectionDate: Date | null) => {
    if (!collectionDate || !isValid(collectionDate)) {
        return { srNoYearly: 0, srNoMonthly: 0 };
    }
    const year = getYear(collectionDate);
    const month = getMonth(collectionDate);

    const yearlySamples = samples.filter(s => {
        const d = s.sampleCollectionDate ? parse(s.sampleCollectionDate, 'dd/MM/yyyy', new Date()) : null;
        return d && isValid(d) && getYear(d) === year;
    });
    const monthlySamples = samples.filter(s => {
        const d = s.sampleCollectionDate ? parse(s.sampleCollectionDate, 'dd/MM/yyyy', new Date()) : null;
        return d && isValid(d) && getYear(d) === year && getMonth(d) === month;
    });

    return {
        srNoYearly: yearlySamples.length + 1,
        srNoMonthly: monthlySamples.length + 1,
    };
};

const reassignSerialNumbers = (samples: WaterSample[]): WaterSample[] => {
    const sorted = samples.sort((a, b) => {
        const dateA = a.sampleCollectionDate ? parse(a.sampleCollectionDate, 'dd/MM/yyyy', new Date()).getTime() : 0;
        const dateB = b.sampleCollectionDate ? parse(b.sampleCollectionDate, 'dd/MM/yyyy', new Date()).getTime() : 0;
        return dateA - dateB;
    });

    const yearlyCounters: { [year: number]: number } = {};
    const monthlyCounters: { [key: string]: number } = {};

    return sorted.map(sample => {
        const date = sample.sampleCollectionDate ? parse(sample.sampleCollectionDate, 'dd/MM/yyyy', new Date()) : null;
        if (!date || !isValid(date)) return sample;

        const year = getYear(date);
        const month = getMonth(date);
        const monthYearKey = `${year}-${month}`;

        yearlyCounters[year] = (yearlyCounters[year] || 0) + 1;
        monthlyCounters[monthYearKey] = (monthlyCounters[monthYearKey] || 0) + 1;

        return {
            ...sample,
            srNoYearly: yearlyCounters[year],
            srNoMonthly: monthlyCounters[monthYearKey],
        };
    });
};

const WaterTankCleaningSection = () => {
    const { settings, updateSettings } = useAppContext();
    const [letters, setLetters] = useState<WaterTankCleaningLetter[]>(settings.waterTankCleaningLetters || []);
    const [showForm, setShowForm] = useState(false);
    const [editingLetter, setEditingLetter] = useState<WaterTankCleaningLetter | null>(null);
    const [date, setDate] = useState('');
    const [panchayatName, setPanchayatName] = useState('');
    const [body, setBody] = useState(`This is to inform you that under AAM Sili, the water tank of the following area has been cleaned with bleaching powder as per the rules.`);
    const [cleaners, setCleaners] = useState<{name: string, signature: string}[]>([]);
    const [issuerName, setIssuerName] = useState('Kajal Ahir');
    const [issuerDesignation, setIssuerDesignation] = useState('CHO');
    const [issuerSignature, setIssuerSignature] = useState('');
    const signatureRefs = useRef<(HTMLInputElement | null)[]>([]);
    const issuerSignatureRef = useRef<HTMLInputElement>(null);
    const { toast } = useToast();
    
    useEffect(() => {
        updateSettings({...settings, waterTankCleaningLetters: letters });
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [letters]);

    const generateLetterPdf = (letter: WaterTankCleaningLetter) => {
        const doc = new jsPDF();
        const pageWidth = doc.internal.pageSize.getWidth();
        const pageHeight = doc.internal.pageSize.getHeight();
        const margin = 20;
        let y = margin;

        doc.setFontSize(12);
        doc.text(`AAM: ${letter.aamName}`, pageWidth - margin, y, { align: 'right' });
        doc.text(`Date: ${format(parseISO(letter.date), 'dd/MM/yyyy')}`, pageWidth - margin, y + 6, { align: 'right' });
        
        y += 20;
        
        doc.setFont("helvetica", "bold");
        doc.text("To,", margin, y);
        y += 6;
        doc.setFont("helvetica", "normal");
        doc.text(`The Sarpanch,`, margin, y);
        y += 6;
        doc.text(`${letter.panchayatName}`, margin, y);
        y += 12;

        doc.setFont("helvetica", "bold");
        doc.text("Subject: Regarding Water Tank Cleaning", pageWidth / 2, y, { align: 'center' });
        doc.line(margin + 50, y + 1, pageWidth - margin - 50, y + 1);
        y += 15;

        doc.setFont("helvetica", "normal");
        const bodyLines = doc.splitTextToSize(letter.body, pageWidth - margin * 2);
        doc.text(bodyLines, margin, y);
        y += bodyLines.length * 5 + 10;

        doc.text("The following person(s) have completed the cleaning:", margin, y);
        y += 10;
        
        letter.cleaners.forEach((cleaner, index) => {
            doc.text(`${index + 1}. ${cleaner.name}`, margin + 5, y);
            y += 7;
        });
        
        y += 20;

        // Signatures
        let sigX = margin;
        const sigY = y;
        const sigSpacing = (pageWidth - (margin * 2)) / (letter.cleaners.length + 1);

        letter.cleaners.forEach(cleaner => {
            if (cleaner.signature) {
                 doc.addImage(cleaner.signature, 'PNG', sigX + 5, sigY - 10, 30, 15, undefined, 'FAST');
            }
            doc.line(sigX, sigY + 10, sigX + 50, sigY + 10);
            doc.text(cleaner.name, sigX + 25, sigY + 15, { align: 'center' });
            sigX += sigSpacing;
        });
        
        const issuerSignatureY = pageHeight - 50;

        if (letter.issuerSignature) {
            doc.addImage(letter.issuerSignature, 'PNG', pageWidth - margin - 60, issuerSignatureY - 15, 40, 20, undefined, 'FAST');
        }
        doc.line(pageWidth - margin - 70, issuerSignatureY + 10, pageWidth - margin, issuerSignatureY + 10);
        doc.text(letter.issuerName, pageWidth - margin - 35, issuerSignatureY + 15, { align: 'center' });
        doc.text(`(${letter.issuerDesignation})`, pageWidth - margin - 35, issuerSignatureY + 20, { align: 'center' });
        
        doc.save(`Water_Tank_Cleaning_${letter.panchayatName}.pdf`);
    }

    const resetForm = () => {
        setDate('');
        setPanchayatName('');
        setBody(`This is to inform you that under AAM Sili, the water tank of the following area has been cleaned with bleaching powder as per the rules.`);
        setCleaners([]);
        setIssuerSignature('');
        setShowForm(false);
        setEditingLetter(null);
    };

    const handleSave = () => {
        if (!date || !panchayatName || cleaners.length === 0 || !issuerName || !issuerDesignation) {
            toast({ variant: 'destructive', title: 'Missing Fields', description: 'Please fill all required fields.'});
            return;
        }

        const newLetter: WaterTankCleaningLetter = {
            id: editingLetter ? editingLetter.id : `wtcl-${Date.now()}`,
            date: new Date(date).toISOString(),
            panchayatName,
            body,
            cleaners,
            issuerName,
            issuerDesignation,
            issuerSignature,
            aamName: settings.aamCentreName || 'Sili',
        };

        if (editingLetter) {
            setLetters(letters.map(l => l.id === editingLetter.id ? newLetter : l));
            toast({ title: 'Letter Updated'});
        } else {
            setLetters([...letters, newLetter]);
            toast({ title: 'Letter Saved'});
        }
        resetForm();
    };
    
     const handleEdit = (letter: WaterTankCleaningLetter) => {
        setEditingLetter(letter);
        setDate(format(parseISO(letter.date), 'yyyy-MM-dd'));
        setPanchayatName(letter.panchayatName);
        setBody(letter.body);
        setCleaners(letter.cleaners);
        setIssuerName(letter.issuerName);
        setIssuerDesignation(letter.issuerDesignation);
        setIssuerSignature(letter.issuerSignature);
        setShowForm(true);
    };

    const handleDelete = (id: string) => {
        setLetters(letters.filter(l => l.id !== id));
        toast({ title: 'Letter Deleted', variant: 'destructive'});
    };

    const handleSignatureUpload = (e: React.ChangeEvent<HTMLInputElement>, index?: number) => {
        const file = e.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onloadend = () => {
                const dataUrl = reader.result as string;
                if (typeof index === 'number') {
                    setCleaners(cleaners.map((c, i) => i === index ? { ...c, signature: dataUrl } : c));
                } else {
                    setIssuerSignature(dataUrl);
                }
            };
            reader.readAsDataURL(file);
        }
    }

    return (
        <Card>
            <CardHeader>
                <div className="flex justify-between items-center">
                    <div>
                        <CardTitle>Water Tank Cleaning Letters</CardTitle>
                        <CardDescription>Generate and manage letters for water tank cleaning.</CardDescription>
                    </div>
                    {!showForm && <Button onClick={() => setShowForm(true)}><PlusCircle className="mr-2"/>New Letter</Button>}
                </div>
            </CardHeader>
            <CardContent>
                {showForm ? (
                    <div className="space-y-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="space-y-1"><Label>Date</Label><Input type="date" value={date} onChange={e => setDate(e.target.value)} /></div>
                            <div className="space-y-1"><Label>Gram Panchayat Name</Label><Input value={panchayatName} onChange={e => setPanchayatName(e.target.value)} /></div>
                        </div>
                        <div className="space-y-1"><Label>Application Body (Gujarati)</Label><Textarea value={body} onChange={e => setBody(e.target.value)} rows={5}/></div>
                        <div>
                            <Label>Cleaning Persons</Label>
                            {cleaners.map((cleaner, index) => (
                                <div key={index} className="flex items-center gap-2 mt-2">
                                    <Input value={cleaner.name} onChange={e => setCleaners(cleaners.map((c, i) => i === index ? {...c, name: e.target.value} : c))} placeholder={`Person ${index + 1} Name`} />
                                    <input type="file" accept="image/*" className="hidden" ref={el => signatureRefs.current[index] = el} onChange={e => handleSignatureUpload(e, index)} />
                                    <Button type="button" variant="outline" onClick={() => signatureRefs.current[index]?.click()}><Upload className="mr-2"/>Sig</Button>
                                    {cleaner.signature && <img src={cleaner.signature} alt="sig" className="h-8 border"/>}
                                    <Button variant="destructive" size="icon" onClick={() => setCleaners(cleaners.filter((_, i) => i !== index))}><Trash2/></Button>
                                </div>
                            ))}
                            <Button variant="outline" size="sm" className="mt-2" onClick={() => setCleaners([...cleaners, {name: '', signature: ''}])}><PlusCircle className="mr-2"/>Add Person</Button>
                        </div>
                         <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="space-y-1"><Label>Issuer Name</Label><Input value={issuerName} onChange={e => setIssuerName(e.target.value)} /></div>
                            <div className="space-y-1"><Label>Issuer Designation</Label><Input value={issuerDesignation} onChange={e => setIssuerDesignation(e.target.value)} /></div>
                        </div>
                        <div className="space-y-1">
                            <Label>Issuer Signature</Label>
                             <input type="file" accept="image/*" className="hidden" ref={issuerSignatureRef} onChange={e => handleSignatureUpload(e)} />
                             <div className="flex items-center gap-2">
                                <Button type="button" variant="outline" onClick={() => issuerSignatureRef.current?.click()}><Upload className="mr-2"/>Upload Signature</Button>
                                {issuerSignature && <img src={issuerSignature} alt="issuer sig" className="h-10 border"/>}
                            </div>
                        </div>
                        <CardFooter className="p-0 pt-4 flex justify-end gap-2">
                            <Button variant="ghost" onClick={resetForm}>Cancel</Button>
                            <Button onClick={handleSave}><Save className="mr-2"/>{editingLetter ? 'Update Letter' : 'Save Letter'}</Button>
                            <Button onClick={() => generateLetterPdf({id:'', date: new Date(date).toISOString(), panchayatName, body, cleaners, issuerName, issuerDesignation, issuerSignature, aamName: settings.aamCentreName || 'Sili'})}>
                                <FileText className="mr-2"/>Generate Letter PDF
                            </Button>
                        </CardFooter>
                    </div>
                ) : (
                    <Table>
                        <TableHeader><TableRow><TableHead>Date</TableHead><TableHead>Panchayat</TableHead><TableHead>Cleaners</TableHead><TableHead className="text-right">Actions</TableHead></TableRow></TableHeader>
                        <TableBody>
                            {letters.map(letter => (
                                <TableRow key={letter.id}>
                                    <TableCell>{format(parseISO(letter.date), 'dd-MM-yyyy')}</TableCell>
                                    <TableCell>{letter.panchayatName}</TableCell>
                                    <TableCell>{letter.cleaners.map(c => c.name).join(', ')}</TableCell>
                                    <TableCell className="text-right">
                                        <Button variant="ghost" size="icon" onClick={() => generateLetterPdf(letter)}><FileDown className="h-4 w-4"/></Button>
                                        <Button variant="ghost" size="icon" onClick={() => handleEdit(letter)}><Edit className="h-4 w-4"/></Button>
                                        <AlertDialog>
                                            <AlertDialogTrigger asChild><Button variant="ghost" size="icon" className="text-destructive"><Trash2 className="h-4 w-4"/></Button></AlertDialogTrigger>
                                            <AlertDialogContent>
                                                <AlertDialogHeader><AlertDialogTitle>Are you sure?</AlertDialogTitle><AlertDialogDescription>This will delete the letter for {letter.panchayatName}.</AlertDialogDescription></AlertDialogHeader>
                                                <AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel><AlertDialogAction onClick={() => handleDelete(letter.id)}>Delete</AlertDialogAction></AlertDialogFooter>
                                            </AlertDialogContent>
                                        </AlertDialog>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                )}
            </CardContent>
        </Card>
    )
}

export default function WaterSamplesPage() {
    const { settings, isInitialSetup, updateSettings } = useAppContext();
    const [samples, setSamples] = useState<WaterSample[]>(settings.waterSamples || []);
    const [isDataLoaded, setIsDataLoaded] = useState(false);
    const [showForm, setShowForm] = useState(false);
    const router = useRouter();
    const { toast } = useToast();
    const collectorSignatureRef = useRef<HTMLInputElement>(null);
    const choSignatureRef = useRef<HTMLInputElement>(null);
    
    // Form State
    const [formState, setFormState] = useState<Omit<WaterSample, 'id' | 'srNoYearly' | 'srNoMonthly'>>({
        sampleCollectionDate: '',
        sampleCollectorName: '',
        sampleCollectionTime: '',
        sampleType: '',
        otherSampleType: '',
        locality: '',
        otherLocality: '',
        area: '',
        ownerName: '',
        headOfFamily: '',
        waterSuppliedBy: '',
        waterSupplyTime: '24 hrs',
        abnormalityInSource: 'No',
        purificationMethod: '',
        storageType: '',
        waterAppearance: 'Good',
        abnormalityNoticedByOwner: 'No',
        chlorinationRegularly: 'No',
        result: 'Pending',
        remarks: '',
        collectorSignature: '',
        choSignature: '',
        phc: 'Kilvani',
        aamCentre: 'Sili',
        choName: 'Kajal Ahir',
    });

    const [serialNumbers, setSerialNumbers] = useState({ srNoYearly: 0, srNoMonthly: 0 });

    useEffect(() => {
        if (settings.waterSamples) {
            setSamples(settings.waterSamples);
        }
        setIsDataLoaded(true);
    }, [settings.waterSamples]);

    useEffect(() => {
        if (isDataLoaded) {
            updateSettings({...settings, waterSamples: samples });
        }
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [samples, isDataLoaded]);

    useEffect(() => {
        if (showForm) {
            const date = formState.sampleCollectionDate && isValid(parse(formState.sampleCollectionDate, 'dd/MM/yyyy', new Date())) 
                ? parse(formState.sampleCollectionDate, 'dd/MM/yyyy', new Date()) 
                : null;
            const newSerialNumbers = generateSerialNumbers(samples, date);
            setSerialNumbers(newSerialNumbers);
        }
    }, [formState.sampleCollectionDate, samples, showForm]);
    
    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setFormState(prev => ({ ...prev, [name]: value }));
    };
    
    const handleSelectChange = (name: keyof Omit<WaterSample, 'id' | 'srNoYearly' | 'srNoMonthly'>, value: string) => {
        setFormState(prev => ({ ...prev, [name]: value }));
    };

    const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>, field: 'collectorSignature' | 'choSignature') => {
        const file = e.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onloadend = () => {
                const dataUrl = reader.result as string;
                setFormState(prev => ({ ...prev, [field]: dataUrl }));
            };
            reader.readAsDataURL(file);
        }
    };
    
    const handleSaveSample = () => {
        if (!formState.sampleCollectionDate || !formState.sampleCollectorName) {
            toast({ variant: 'destructive', title: 'Missing fields', description: 'Collection Date and Collector Name are required.'});
            return;
        }

        const newSample: WaterSample = {
            id: `ws-${Date.now()}`,
            srNoYearly: serialNumbers.srNoYearly,
            srNoMonthly: serialNumbers.srNoMonthly,
            ...formState,
        };

        setSamples(reassignSerialNumbers([...samples, newSample]));
        setShowForm(false);
        // Reset form state if needed
    };
    
    if (isInitialSetup) {
      return <SetupScreen />
    }

    if (!isDataLoaded) {
      return <Loader />;
    }

    return (
        <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
            <div className="flex items-center gap-4">
                <Button variant="default" size="lg" className="h-12 w-12 p-0" onClick={() => router.back()}>
                    <ArrowLeft className="h-6 w-6" />
                </Button>
                <div>
                    <h2 className="text-3xl font-bold tracking-tight">Water Samples &amp; Tank Cleaning</h2>
                    <p className="text-muted-foreground">Manage water quality surveillance activities.</p>
                </div>
            </div>

            <Tabs defaultValue="samples">
                <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="samples">Water Samples</TabsTrigger>
                    <TabsTrigger value="cleaning">Tank Cleaning Letters</TabsTrigger>
                </TabsList>
                <TabsContent value="samples">
                     <Card>
                        <CardHeader>
                            <div className="flex justify-between items-center">
                                <div>
                                    <CardTitle>Water Samples</CardTitle>
                                    <CardDescription>Records of all collected water samples.</CardDescription>
                                </div>
                                <Button onClick={() => setShowForm(true)}><PlusCircle className="mr-2"/>Add Sample</Button>
                            </div>
                        </CardHeader>
                        <CardContent>
                           {/* Table to show samples will go here */}
                        </CardContent>
                     </Card>
                </TabsContent>
                <TabsContent value="cleaning">
                    <WaterTankCleaningSection />
                </TabsContent>
            </Tabs>
        </div>
    )
}
