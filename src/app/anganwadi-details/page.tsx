
"use client";

import React, { useState, useMemo, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import type { Anganwadi, AnganwadiStaff, Faliya } from '@/lib/types';
import { ArrowLeft, PlusCircle, Trash2, Edit, Save, Eye, MoreHorizontal, Download, Search, ShieldCheck, X, User, FileDown, FileSpreadsheet, FileText } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableFooter } from '@/components/ui/table';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Dialog, DialogContent, DialogHeader, DialogTitle as DialogTitleModal, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import Image from 'next/image';
import { Separator } from '@/components/ui/separator';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { useAppContext } from '@/context/app-context';
import SetupScreen from '@/components/setup-screen';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import * as XLSX from 'xlsx';
import { addFontAndSet } from '@/lib/fonts/PTSans-Regular-normal';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';

const ageGroups = [
    { key: '0-6m', label: '0 days to 6 months' },
    { key: '6-1y', label: '6 months to 1 year' },
    { key: '1-2y', label: '1 year to 2 years' },
    { key: '2-3y', label: '2 years to 3 years' },
    { key: '3-4y', label: '3 years to 4 years', preSchoolPossible: true },
    { key: '4-5y', label: '4 years to 5 years', preSchoolPossible: true },
];

const AnganwadiForm = ({ onSave, onCancel, anganwadiToEdit }: { onSave: (data: any) => void, onCancel: () => void, anganwadiToEdit?: Anganwadi | null }) => {
    const [formData, setFormData] = useState<any>(anganwadiToEdit || { name: '', location: { latitude: '', longitude: '' } });
    const { toast } = useToast();

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        if (name === 'lat' || name === 'lon') {
            setFormData((prev: any) => ({ ...prev, location: { ...prev.location, [name === 'lat' ? 'latitude' : 'longitude']: value } }));
        } else {
            setFormData((prev: any) => ({ ...prev, [name]: value }));
        }
    };

    const handleSave = () => {
        if (!formData.name) {
            toast({ variant: 'destructive', title: 'Error', description: 'Anganwadi name is required.' });
            return;
        }
        onSave(formData);
    };

    return (
        <div className="space-y-6 max-h-[75vh] overflow-y-auto p-1 pr-4 scrollbar-hide bg-white">
            <div className="space-y-1.5">
                <Label className="text-[10px] font-black uppercase text-slate-500 ml-1 leading-none">Centre Name *</Label>
                <Input name="name" value={formData.name} onChange={handleChange} className="h-11 font-black uppercase border-slate-200" placeholder="e.g., ANGANWADI UNIT 1" />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-1.5">
                    <Label className="text-[10px] font-black uppercase text-slate-500 ml-1 leading-none">Latitude</Label>
                    <Input name="lat" value={formData.location.latitude} onChange={handleChange} placeholder="e.g., 20.2961" className="h-11 font-mono font-bold" />
                </div>
                <div className="space-y-1.5">
                    <Label className="text-[10px] font-black uppercase text-slate-500 ml-1 leading-none">Longitude</Label>
                    <Input name="lon" value={formData.location.longitude} onChange={handleChange} placeholder="e.g., 73.0123" className="h-11 font-mono font-bold" />
                </div>
            </div>
            <DialogFooter className="bg-slate-50 p-6 -mx-6 -mb-6 border-t rounded-b-3xl">
                <Button variant="ghost" onClick={onCancel} className="font-black uppercase text-xs">Discard</Button>
                <Button onClick={handleSave} className="font-black uppercase tracking-widest shadow-xl shadow-primary/30 h-12 px-12">COMMIT TO REGISTRY</Button>
            </DialogFooter>
        </div>
    );
};

const AnganwadiDetailsView = ({ anganwadi }: { anganwadi: Anganwadi | null }) => {
    if (!anganwadi) return null;

    const totalEnrollment = anganwadi.enrollmentData?.reduce((acc, curr) => {
        const isPreSchool = (curr.ageGroup === '4-5y' && anganwadi.unavailableAgeGroups?.['4-5']) || 
                           (curr.ageGroup === '3-4y' && anganwadi.unavailableAgeGroups?.['3-4']);
        if (isPreSchool) return acc;
        return acc + curr.boys + curr.girls;
    }, 0) || 0;

    return (
        <div className="font-serif space-y-6">
            <Card className="border-none bg-slate-50 rounded-2xl shadow-inner">
                <CardHeader><CardTitle className="text-lg font-black uppercase tracking-tight">Staffing Index</CardTitle></CardHeader>
                <CardContent className="space-y-4">
                    <div className="flex items-center gap-4">
                        <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center text-primary"><User className="h-5 w-5"/></div>
                        <div>
                            <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest leading-none">WORKER</p>
                            <p className="font-bold text-slate-800 uppercase">{anganwadi.worker?.name || 'NOT ASSIGNED'}</p>
                            <p className="text-[10px] font-mono text-slate-500">{anganwadi.worker?.mobile || 'N/A'}</p>
                        </div>
                    </div>
                    <div className="flex items-center gap-4">
                        <div className="h-10 w-10 rounded-full bg-slate-200 flex items-center justify-center text-slate-500"><User className="h-5 w-5"/></div>
                        <div>
                            <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest leading-none">HELPER</p>
                            <p className="font-bold text-slate-800 uppercase">{anganwadi.helper?.name || 'NOT ASSIGNED'}</p>
                            <p className="text-[10px] font-mono text-slate-500">{anganwadi.helper?.mobile || 'N/A'}</p>
                        </div>
                    </div>
                </CardContent>
            </Card>

             <div className="rounded-[1.5rem] border overflow-hidden shadow-sm">
                <Table>
                    <TableHeader className="bg-slate-800">
                        <TableRow className="h-10 hover:bg-transparent">
                            <TableHead className="font-black text-white text-[9px] uppercase">AGE GROUP</TableHead>
                            <TableHead className="text-center font-black text-white text-[9px] uppercase">BOYS</TableHead>
                            <TableHead className="text-center font-black text-white text-[9px] uppercase">GIRLS</TableHead>
                            <TableHead className="text-center font-black bg-primary/20 text-primary text-[10px] uppercase">TOTAL</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {ageGroups.map(group => {
                            const isPreSchool = (group.key === '4-5y' && anganwadi.unavailableAgeGroups?.['4-5']) || 
                                               (group.key === '3-4y' && anganwadi.unavailableAgeGroups?.['3-4']);
                            
                            if(isPreSchool) return <TableRow key={group.key} className="h-9 bg-primary/5"><TableCell className="font-bold text-[10px] uppercase text-slate-400">{group.label}</TableCell><TableCell colSpan={3} className="text-center text-[9px] font-black text-primary uppercase tracking-[0.1em]">CHILD GOING TO PRE-SCHOOL</TableCell></TableRow>;
                            
                            const data = anganwadi.enrollmentData?.find(d => d.ageGroup === group.key) || { boys: 0, girls: 0 };
                            return (
                                <TableRow key={group.key} className="h-9 hover:bg-slate-50 transition-colors">
                                    <TableCell className="font-bold text-[10px] text-slate-600 uppercase">{group.label}</TableCell>
                                    <TableCell className="text-center text-[10px] font-bold">{data.boys}</TableCell>
                                    <TableCell className="text-center text-[10px] font-bold">{data.girls}</TableCell>
                                    <TableCell className="text-center text-[11px] font-black bg-slate-50 text-slate-900">{data.boys + data.girls}</TableCell>
                                </TableRow>
                            )
                        })}
                    </TableBody>
                    <TableFooter className="bg-slate-800 text-white font-black h-12 uppercase text-[10px]">
                        <TableRow>
                            <TableCell colSpan={3} className="text-right pr-6 tracking-widest opacity-60">GRAND TOTAL ENROLLMENT</TableCell>
                            <TableCell className="text-center bg-primary text-sm tracking-tighter">{totalEnrollment}</TableCell>
                        </TableRow>
                    </TableFooter>
                </Table>
             </div>

             {anganwadi.location?.latitude && anganwadi.location?.longitude && (
                <div className="flex flex-col items-center pt-2 bg-slate-50 p-6 rounded-3xl border border-slate-100 shadow-inner">
                     <Image src={`https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=https://www.google.com/maps?q=${anganwadi.location.latitude},${anganwadi.location.longitude}`} alt="GPS" width={120} height={120} className="border-4 border-white shadow-xl rounded-2xl" />
                     <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mt-4 leading-none text-center">Satellite Position Protocol v5.0 Active</p>
                </div>
            )}
        </div>
    );
};

export default function AnganwadiDetailsPage() {
    const router = useRouter();
    const { toast } = useToast();
    const { settings, updateAnganwadis, isInitialSetup } = useAppContext();
    
    const [editingAnganwadi, setEditingAnganwadi] = useState<Anganwadi | 'new' | null>(null);
    const [viewingAnganwadi, setViewingAnganwadi] = useState<Anganwadi | null>(null);
    const [editingDetailsId, setEditingDetailsId] = useState<string | null>(null);
    const [searchTerm, setSearchTerm] = useState('');
    
    const anganwadis = useMemo(() => {
        const list = settings.anganwadis || [];
        return [...list].sort((a,b) => a.name.localeCompare(b.name)).map((it, idx) => ({ ...it, srNo: idx + 1 }));
    }, [settings.anganwadis]);

    const filtered = useMemo(() => {
        if (!searchTerm) return anganwadis;
        const term = searchTerm.toLowerCase();
        return anganwadis.filter(aww => aww.name.toLowerCase().includes(term));
    }, [anganwadis, searchTerm]);

    const reassignSrNos = (list: Anganwadi[]): Anganwadi[] => {
        return list.sort((a,b) => a.name.localeCompare(b.name)).map((item, index) => ({ ...item, srNo: index + 1 }));
    };

    const handleSaveAnganwadi = (data: any) => {
        const anganwadiData = {
            ...data,
            aamCentreId: settings.aamCentreId || '',
            aamCentreName: settings.aamCentreName || '',
        };

        let updatedList;
        if (editingAnganwadi && typeof editingAnganwadi !== 'string') {
            updatedList = (settings.anganwadis || []).map(s => s.id === editingAnganwadi.id ? { ...editingAnganwadi, ...anganwadiData } : s);
            toast({ title: 'Record Updated' });
        } else {
            const newAnganwadi: Anganwadi = {
                ...anganwadiData,
                id: `aww-${Date.now()}`,
                srNo: 0,
                enrollmentData: [],
            };
            updatedList = [...(settings.anganwadis || []), newAnganwadi];
            toast({ title: 'Record Indexed' });
        }
        updateAnganwadis(reassignSrNos(updatedList));
        setEditingAnganwadi(null);
    };

    const handleDeleteAnganwadi = (id: string) => {
        updateAnganwadis(reassignSrNos((settings.anganwadis || []).filter(s => s.id !== id)));
        toast({ title: 'Record Purged', variant: 'destructive' });
    };

    const handleEnrollmentChange = (anganwadiId: string, ageGroup: string, field: 'boys' | 'girls', value: string) => {
        const numValue = parseInt(value) || 0;
        const updatedAnganwadis = (settings.anganwadis || []).map(aww => {
            if (aww.id === anganwadiId) {
                const enrollmentData = aww.enrollmentData ? [...aww.enrollmentData] : [];
                const ageGroupIndex = enrollmentData.findIndex(d => d.ageGroup === ageGroup);
                if (ageGroupIndex > -1) {
                    enrollmentData[ageGroupIndex] = { ...enrollmentData[ageGroupIndex], [field]: numValue };
                } else {
                    enrollmentData.push({ ageGroup, boys: 0, girls: 0, [field]: numValue });
                }
                return { ...aww, enrollmentData };
            }
            return aww;
        });
        updateAnganwadis(updatedAnganwadis);
    };
    
    const handleStaffChange = (anganwadiId: string, staffType: 'worker' | 'helper', field: keyof AnganwadiStaff, value: string) => {
        const updatedAnganwadis = (settings.anganwadis || []).map(aww => {
            if (aww.id === anganwadiId) {
                return {
                    ...aww,
                    [staffType]: {
                        ...(aww[staffType] || { name: '', mobile: '' }),
                        [field]: value
                    }
                };
            }
            return aww;
        });
        updateAnganwadis(updatedAnganwadis);
    };
    
    const handleAgeGroupAvailabilityChange = (anganwadiId: string, ageGroupKey: '3-4' | '4-5', checked: boolean) => {
         const updatedAnganwadis = (settings.anganwadis || []).map(aww => {
            if (aww.id === anganwadiId) {
                return {
                    ...aww,
                    unavailableAgeGroups: {
                        ...(aww.unavailableAgeGroups || {}),
                        [ageGroupKey]: checked
                    }
                };
            }
            return aww;
        });
        updateAnganwadis(updatedAnganwadis);
    };
    
    const getGrandTotal = (aww: Anganwadi) => {
        return (aww.enrollmentData || []).reduce((acc, curr) => {
            const isPreSchool = (curr.ageGroup === '4-5y' && aww.unavailableAgeGroups?.['4-5']) || 
                               (curr.ageGroup === '3-4y' && aww.unavailableAgeGroups?.['3-4']);
            if (isPreSchool) return acc;
            acc.boys += curr.boys;
            acc.girls += curr.girls;
            acc.total += curr.boys + curr.girls;
            return acc;
        }, { boys: 0, girls: 0, total: 0 });
    };

    const handleExport = (formatType: 'pdf' | 'excel', aww: Anganwadi) => {
        const filename = `ANGANWADI_AUDIT_${aww.name.replace(/\s/g, '_')}`;
        if (formatType === 'pdf') {
            const doc = new jsPDF();
            addFontAndSet(doc);
            const pageWidth = doc.internal.pageSize.getWidth();
            const pageHeight = doc.internal.pageSize.getHeight();

            const drawFrame = () => {
                doc.setDrawColor(30, 41, 59);
                doc.setLineWidth(0.5);
                doc.rect(5, 5, pageWidth - 10, pageHeight - 10);
                doc.setLineWidth(0.1);
                doc.rect(6, 6, pageWidth - 12, pageHeight - 12);
            };

            drawFrame();
            doc.setFontSize(18).setFont('times', 'bold');
            doc.text("ANGANWADI SURVEILLANCE VOUCHER", pageWidth / 2, 15, { align: 'center' });
            doc.setFontSize(10).setFont('times', 'normal').setTextColor(100);
            doc.text(`Official Protocol Audit | ${settings.aamCentreName}`, pageWidth / 2, 22, { align: 'center' });
            
            doc.setFontSize(24).setFont('times', 'bold').setTextColor(0);
            doc.text(aww.name.toUpperCase(), 15, 45);
            doc.setDrawColor(200);
            doc.line(15, 48, pageWidth - 15, 48);

            (doc as any).autoTable({
                startY: 55,
                margin: { left: 15, right: 15 },
                body: [
                    ['Anganwadi Worker', `${aww.worker?.name || 'N/A'} (${aww.worker?.mobile || 'N/A'})`],
                    ['Anganwadi Helper', `${aww.helper?.name || 'N/A'} (${aww.helper?.mobile || 'N/A'})`],
                    ['Total Enrollment', getGrandTotal(aww).total.toString()],
                    ['Location Coordinate', `${aww.location.latitude}, ${aww.location.longitude}`],
                ],
                theme: 'grid',
                styles: { font: 'times', fontSize: 11, cellPadding: 4 },
                columnStyles: { 0: { fontStyle: 'bold', cellWidth: 50, fillColor: [245, 247, 250] } }
            });

            const enrollmentBody = ageGroups.map(group => {
                const isPreSchool = (group.key === '4-5y' && aww.unavailableAgeGroups?.['4-5']) || 
                                   (group.key === '3-4y' && aww.unavailableAgeGroups?.['3-4']);
                if (isPreSchool) return [group.label, 'GOING TO PRE-SCHOOL', '', ''];
                const data = aww.enrollmentData?.find(d => d.ageGroup === group.key) || { boys: 0, girls: 0 };
                return [group.label, data.boys, data.girls, data.boys + data.girls];
            });

            (doc as any).autoTable({
                startY: (doc as any).lastAutoTable.finalY + 10,
                head: [['AGE CATEGORY', 'BOYS', 'GIRLS', 'TOTAL']],
                body: enrollmentBody,
                theme: 'grid',
                headStyles: { fillColor: [30, 41, 59], halign: 'center', fontStyle: 'bold', font: 'times' },
                styles: { halign: 'center', fontSize: 9, font: 'times' }
            });

            const footerText = `System Generated Record Audit | ${format(new Date(), 'PPP p')}`;
            doc.setFontSize(7).setTextColor(150);
            doc.text(footerText, pageWidth - 15, pageHeight - 15, { align: 'right' });
            doc.save(`${filename}.pdf`);
        } else {
            const worksheet = XLSX.utils.json_to_sheet(aww.enrollmentData || []);
            const workbook = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(workbook, worksheet, 'Enrollment');
            XLSX.writeFile(workbook, `${filename}.xlsx`);
        }
        toast({ title: 'Export Generated' });
    };


    if (isInitialSetup) return <SetupScreen />;

    return (
        <div className="flex-1 space-y-6 p-4 md:p-8 pt-6 bg-slate-50/30 overflow-x-hidden max-w-full min-h-screen">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-2">
                <div className="flex items-center gap-4">
                    <Button variant="default" size="lg" className="h-12 w-12 p-0 shadow-lg" onClick={() => router.back()}>
                        <ArrowLeft className="h-6 w-6" />
                    </Button>
                    <div className="flex flex-col">
                        <h2 className="text-3xl font-black tracking-tighter uppercase text-slate-800 leading-none">Anganwadi Portal</h2>
                        <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.3em] opacity-60 mt-0.5 leading-none">Early Childhood Nutrition Registry</p>
                    </div>
                </div>
                <div className="flex gap-2 w-full md:w-auto">
                    <Badge variant="outline" className="h-8 px-3 border-2 border-primary/20 bg-white flex items-center gap-2">
                        <ShieldCheck className="h-3.5 w-3.5 text-primary" />
                        <span className="font-black text-[9px] uppercase tracking-widest text-slate-600 leading-none">Protocol v5.0 Active</span>
                    </Badge>
                    <Button onClick={() => setEditingAnganwadi('new')} className="font-black uppercase tracking-widest shadow-xl shadow-primary/30 h-11 px-8 rounded-2xl leading-none">
                        <PlusCircle className="mr-2 h-4 w-4"/>INDEX NEW UNIT
                    </Button>
                </div>
            </div>
            
            <Card className="border-none shadow-xl rounded-[2.5rem] overflow-hidden bg-white">
                <CardHeader className="bg-slate-800 text-white p-8">
                    <div className="flex flex-col sm:flex-row justify-between items-center gap-6">
                        <div className="flex items-center gap-4">
                            <div className="h-14 w-14 rounded-2xl bg-primary/10 flex items-center justify-center text-primary border border-primary/20 shadow-inner">
                                <Home className="h-8 w-8" />
                            </div>
                            <div>
                                <CardTitle className="text-2xl font-black uppercase tracking-tight leading-none">Active Station Index</CardTitle>
                                <CardDescription className="text-slate-400 font-bold uppercase text-[9px] tracking-widest mt-2 leading-none">Official nutrition surveillance terminal</CardDescription>
                            </div>
                        </div>
                        <div className="relative w-full sm:w-72">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                            <Input
                                placeholder="Filter station name..."
                                className="pl-10 h-11 bg-slate-700/50 border-none text-white font-bold text-xs rounded-xl"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                        </div>
                    </div>
                </CardHeader>
                <CardContent className="p-0">
                    <div className="overflow-x-auto scrollbar-hide">
                        <Accordion type="single" collapsible className="w-full">
                            {filtered.map(aww => (
                                <AccordionItem key={aww.id} value={aww.id} className="border-b last:border-0 border-slate-50">
                                    <div className="flex items-center group">
                                        <AccordionTrigger className="hover:no-underline py-6 px-8 flex-1">
                                            <div className="flex items-center justify-between w-full pr-4 items-center">
                                                <div className="flex items-center gap-4">
                                                    <div className="h-10 w-10 rounded-xl bg-slate-100 flex items-center justify-center text-slate-400 group-hover:bg-primary group-hover:text-white transition-all shadow-inner">
                                                        <span className="font-black text-xs">{aww.srNo}</span>
                                                    </div>
                                                    <div className="text-left">
                                                        <p className="font-black text-sm uppercase text-slate-800 tracking-tight leading-none">{aww.name}</p>
                                                        <p className="text-[9px] font-bold text-slate-400 uppercase mt-1 tracking-widest">NUTRITION SATELLITE STATION</p>
                                                    </div>
                                                </div>
                                                <Badge variant="outline" className="font-black text-[9px] border-primary/20 text-primary uppercase h-5 leading-none">
                                                    {getGrandTotal(aww).total} ENROLLED
                                                </Badge>
                                            </div>
                                        </AccordionTrigger>
                                        <div className="px-8 flex items-center gap-2" onClick={e=>e.stopPropagation()}>
                                            <Button variant="ghost" size="icon" className="h-9 w-9 rounded-full text-primary hover:bg-primary/10" onClick={() => setViewingAnganwadi(aww)}><Eye className="h-4 w-4"/></Button>
                                            <DropdownMenu>
                                                <DropdownMenuTrigger asChild>
                                                    <Button variant="ghost" size="icon" className="h-9 w-9 rounded-full text-slate-400 hover:bg-slate-100"><MoreHorizontal className="h-4 w-4"/></Button>
                                                </DropdownMenuTrigger>
                                                <DropdownMenuContent align="end" className="rounded-xl border-none shadow-2xl">
                                                    <DropdownMenuItem onClick={() => setEditingAnganwadi(aww)} className="font-bold text-xs uppercase"><Edit className="mr-2 h-4 w-4 text-blue-600"/>Edit Station Info</DropdownMenuItem>
                                                    <DropdownMenuItem onClick={() => handleExport('pdf', aww)} className="font-bold text-xs uppercase tracking-tight"><FileText className="mr-2 h-4 w-4 text-primary"/>Registry PDF</DropdownMenuItem>
                                                    <DropdownMenuItem onClick={() => handleExport('excel', aww)} className="font-bold text-xs uppercase tracking-tight"><FileSpreadsheet className="mr-2 h-4 w-4 text-green-600"/>Export Excel</DropdownMenuItem>
                                                    <Separator className="my-1"/>
                                                    <AlertDialog>
                                                        <AlertDialogTrigger asChild>
                                                            <div className="relative flex cursor-default select-none items-center gap-2 rounded-sm px-2 py-1.5 text-xs outline-none transition-colors focus:bg-accent focus:text-accent-foreground text-destructive font-black uppercase w-full">
                                                                <Trash2 className="mr-2 h-4 w-4"/>Decommission
                                                            </div>
                                                        </AlertDialogTrigger>
                                                        <AlertDialogContent className="rounded-3xl border-none shadow-2xl">
                                                            <AlertDialogHeader>
                                                                <AlertDialogTitle className="font-black uppercase tracking-tighter text-destructive">Remove Unit Record?</AlertDialogTitle>
                                                                <AlertDialogDescription className="font-bold text-slate-600 pt-2 leading-relaxed">Permanently erase data for <span className="text-slate-900 font-black">"{aww.name}"</span>?</AlertDialogDescription>
                                                            </AlertDialogHeader>
                                                            <AlertDialogFooter><AlertDialogCancel className="font-bold rounded-xl">Cancel</AlertDialogCancel><AlertDialogAction onClick={() => handleDeleteAnganwadi(aww.id)} className="bg-destructive font-black rounded-xl uppercase text-[10px]">PURGE</AlertDialogAction></AlertDialogFooter>
                                                        </AlertDialogContent>
                                                    </AlertDialog>
                                                </DropdownMenuContent>
                                            </DropdownMenu>
                                        </div>
                                    </div>
                                    <AccordionContent className="p-8 pt-2 bg-slate-50/50">
                                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 animate-in fade-in slide-in-from-top-1">
                                            <div className="lg:col-span-4 space-y-6">
                                                <section className="p-6 bg-white rounded-[1.5rem] shadow-sm border border-slate-100">
                                                    <h4 className="text-[10px] font-black uppercase text-primary tracking-widest mb-4">Official Staff Index</h4>
                                                    <div className="space-y-6">
                                                        <div className="space-y-3">
                                                            <Label className="text-[9px] font-black text-slate-400">ANGANWADI WORKER</Label>
                                                            <div className="space-y-2">
                                                                {editingDetailsId === aww.id ? (
                                                                    <>
                                                                        <Input value={aww.worker?.name} onChange={e => handleStaffChange(aww.id, 'worker', 'name', e.target.value)} className="h-9 font-bold text-xs" placeholder="Worker Name" />
                                                                        <Input value={aww.worker?.mobile} onChange={e => handleStaffChange(aww.id, 'worker', 'mobile', e.target.value)} className="h-9 font-mono font-bold text-xs" placeholder="Contact" />
                                                                    </>
                                                                ) : (
                                                                    <div className="flex items-center gap-3">
                                                                        <div className="h-8 w-8 rounded-lg bg-primary/5 flex items-center justify-center text-primary"><User className="h-4 w-4"/></div>
                                                                        <div className="flex flex-col">
                                                                            <span className="font-black text-[11px] text-slate-800 uppercase leading-none">{aww.worker?.name || 'VACANT'}</span>
                                                                            <span className="text-[9px] font-bold text-slate-400 mt-1">{aww.worker?.mobile || 'N/A'}</span>
                                                                        </div>
                                                                    </div>
                                                                )}
                                                            </div>
                                                        </div>
                                                        <Separator className="opacity-50" />
                                                        <div className="space-y-3">
                                                            <Label className="text-[9px] font-black text-slate-400">ANGANWADI HELPER</Label>
                                                            <div className="space-y-2">
                                                                {editingDetailsId === aww.id ? (
                                                                    <>
                                                                        <Input value={aww.helper?.name} onChange={e => handleStaffChange(aww.id, 'helper', 'name', e.target.value)} className="h-9 font-bold text-xs" placeholder="Helper Name" />
                                                                        <Input value={aww.helper?.mobile} onChange={e => handleStaffChange(aww.id, 'helper', 'mobile', e.target.value)} className="h-9 font-mono font-bold text-xs" placeholder="Contact" />
                                                                    </>
                                                                ) : (
                                                                    <div className="flex items-center gap-3">
                                                                        <div className="h-8 w-8 rounded-lg bg-slate-100 flex items-center justify-center text-slate-400"><User className="h-4 w-4"/></div>
                                                                        <div className="flex flex-col">
                                                                            <span className="font-black text-[11px] text-slate-800 uppercase leading-none">{aww.helper?.name || 'VACANT'}</span>
                                                                            <span className="text-[9px] font-bold text-slate-400 mt-1">{aww.helper?.mobile || 'N/A'}</span>
                                                                        </div>
                                                                    </div>
                                                                )}
                                                            </div>
                                                        </div>
                                                    </div>
                                                    <div className="pt-6">
                                                        {editingDetailsId === aww.id ? (
                                                            <Button onClick={() => setEditingDetailsId(null)} className="w-full h-9 font-black uppercase text-[10px]"><Save className="mr-2 h-3.5 w-3.5"/>Commit Changes</Button>
                                                        ) : (
                                                            <Button variant="outline" onClick={() => setEditingDetailsId(aww.id)} className="w-full h-9 font-black uppercase text-[10px] border-2"><Edit className="mr-2 h-3.5 w-3.5"/>Modify Staff</Button>
                                                        )}
                                                    </div>
                                                </section>
                                            </div>
                                            <div className="lg:col-span-8">
                                                <div className="bg-white rounded-[1.5rem] shadow-sm border border-slate-100 overflow-hidden">
                                                    <div className="bg-slate-100 p-4 border-b flex justify-between items-center">
                                                        <h4 className="text-[10px] font-black uppercase text-slate-500 tracking-widest leading-none">Demographic Enrollment Ledger</h4>
                                                        <Badge variant="outline" className="font-black text-[8px] bg-white border-slate-200 leading-none h-4">TOTAL: {getGrandTotal(aww).total}</Badge>
                                                    </div>
                                                    <div className="overflow-x-auto">
                                                        <Table>
                                                            <TableHeader className="bg-slate-50">
                                                                <TableRow className="h-10 hover:bg-transparent">
                                                                    <TableHead className="font-black text-[9px] uppercase">Age Category</TableHead>
                                                                    <TableHead className="text-center font-black text-[9px] uppercase">Boys</TableHead>
                                                                    <TableHead className="text-center font-black text-[9px] uppercase">Girls</TableHead>
                                                                    <TableHead className="text-center font-black bg-primary/5 text-primary text-[10px] uppercase">Sub-Total</TableHead>
                                                                </TableRow>
                                                            </TableHeader>
                                                            <TableBody>
                                                                {ageGroups.map(group => {
                                                                    const data = aww.enrollmentData?.find(d => d.ageGroup === group.key) || { boys: 0, girls: 0 };
                                                                    const isPreSchool = (group.key === '4-5y' && aww.unavailableAgeGroups?.['4-5']) || 
                                                                                       (group.key === '3-4y' && aww.unavailableAgeGroups?.['3-4']);
                                                                    
                                                                    return (
                                                                        <TableRow key={group.key} className={cn("h-10 transition-colors border-slate-50", isPreSchool ? "bg-primary/5 hover:bg-primary/10" : "hover:bg-slate-50")}>
                                                                            <TableCell className="font-bold text-[10px] text-slate-600 uppercase flex items-center justify-between pr-6">
                                                                                {group.label}
                                                                                {editingDetailsId === aww.id && (group.key === '4-5y' || group.key === '3-4y') && (
                                                                                    <div className="flex items-center gap-2 scale-75">
                                                                                        <Checkbox checked={!!isPreSchool} onCheckedChange={c => handleAgeGroupAvailabilityChange(aww.id, group.key.replace('y', '') as any, !!c)} />
                                                                                        <span className="font-black text-[8px] text-primary uppercase">Going to Pre-school</span>
                                                                                    </div>
                                                                                )}
                                                                            </TableCell>
                                                                            <TableCell className="text-center p-1">
                                                                                {isPreSchool ? <span className="text-[8px] font-black text-primary/40">PRE-SCH</span> : (editingDetailsId === aww.id ? <Input type="number" className="h-7 w-16 mx-auto text-center font-bold text-xs" value={data.boys} onChange={e => handleEnrollmentChange(aww.id, group.key, 'boys', e.target.value)} /> : <span className="font-bold text-xs">{data.boys}</span>)}
                                                                            </TableCell>
                                                                            <TableCell className="text-center p-1">
                                                                                {isPreSchool ? <span className="text-[8px] font-black text-primary/40">PRE-SCH</span> : (editingDetailsId === aww.id ? <Input type="number" className="h-7 w-16 mx-auto text-center font-bold text-xs" value={data.girls} onChange={e => handleEnrollmentChange(aww.id, group.key, 'girls', e.target.value)} /> : <span className="font-bold text-xs">{data.girls}</span>)}
                                                                            </TableCell>
                                                                            <TableCell className="text-center bg-primary/5 font-black text-xs text-primary">{isPreSchool ? 'PRE-SCH' : data.boys + data.girls}</TableCell>
                                                                        </TableRow>
                                                                    )
                                                                })}
                                                            </TableBody>
                                                        </Table>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </AccordionContent>
                                </AccordionItem>
                            ))}
                        </Accordion>
                    </div>
                </CardContent>
                <CardFooter className="bg-slate-50 border-t p-6 flex justify-center">
                    <p className="text-[10px] font-black uppercase text-slate-400 tracking-[0.5em] leading-none">AAM Nutrition Registry Protocol Active</p>
                </CardFooter>
            </Card>

            {/* DIALOGS */}
            <Dialog open={!!editingAnganwadi} onOpenChange={(v) => { if(!v) setEditingAnganwadi(null); }}>
                <DialogContent className="max-w-3xl rounded-[2rem] border-none shadow-2xl overflow-hidden p-0 bg-white">
                    <DialogHeader className="bg-slate-800 text-white p-8">
                        <DialogTitleModal className="text-3xl font-black uppercase tracking-tighter leading-none">{editingAnganwadi === 'new' ? 'New Unit Commitment' : 'Update Anganwadi Data'}</DialogTitleModal>
                        <DialogDescription className="text-slate-400 font-bold uppercase text-[10px] tracking-widest mt-1 leading-none">Official Nutrition Station Registry Terminal</DialogDescription>
                    </DialogHeader>
                    <div className="p-8">
                        <AnganwadiForm onSave={handleSaveAnganwadi} onCancel={() => setEditingAnganwadi(null)} anganwadiToEdit={typeof editingAnganwadi === 'object' ? editingAnganwadi : null} />
                    </div>
                </DialogContent>
            </Dialog>

            <Dialog open={!!viewingAnganwadi} onOpenChange={setViewingAnganwadi}>
                <DialogContent className="max-w-2xl rounded-[2.5rem] border-none shadow-2xl p-0 overflow-hidden bg-white">
                    <DialogHeader className="bg-slate-800 text-white p-8 space-y-1 text-left">
                        <div className="flex justify-between items-start">
                            <div className="flex flex-col">
                                <p className="text-primary font-black uppercase text-[9px] tracking-[0.3em] leading-none">NUTRITION SATELLITE PROFILE</p>
                                <DialogTitleModal className="text-3xl font-black uppercase tracking-tighter leading-none mt-2">{viewingAnganwadi?.name}</DialogTitleModal>
                            </div>
                            <Badge className="bg-white/20 text-white border-none font-black text-[10px] py-1 px-3 leading-none">FACILITY AUDIT</Badge>
                        </div>
                    </DialogHeader>
                    {viewingAnganwadi && (
                        <div className="p-8 space-y-8 bg-white max-h-[70vh] overflow-y-auto scrollbar-hide">
                            <AnganwadiDetailsView anganwadi={viewingAnganwadi} />
                        </div>
                    )}
                    <DialogFooter className="p-4 bg-slate-50 border-t flex flex-row gap-2 rounded-b-[2.5rem]">
                        <Button variant="outline" onClick={() => viewingAnganwadi && handleExport('pdf', viewingAnganwadi)} className="flex-1 font-black text-[9px] uppercase h-11 border-2 bg-white shadow-sm leading-none"><FileDown className="mr-2 h-4 w-4 text-primary"/>EXPORT AUDIT</Button>
                        <Button className="flex-1 font-black uppercase tracking-widest h-11 text-[10px] leading-none" onClick={() => setViewingSchool(null)}>CLOSE TERMINAL</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
