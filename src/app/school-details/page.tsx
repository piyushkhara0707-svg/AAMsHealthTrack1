
"use client";

import React, { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import type { School, SchoolType, EnrollmentData, NodalTeacher, UnavailableSections } from '@/lib/types';
import { ArrowLeft, PlusCircle, Trash2, Edit, Save, Eye, MoreHorizontal, Download, Share2, FileSpreadsheet, FileText, Search, ShieldCheck, MapPinned, School as SchoolIcon, X, User, CheckCheck, FileDown, BadgeCheck, Activity, GraduationCap, ClipboardList } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableFooter } from '@/components/ui/table';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Dialog, DialogContent, DialogHeader, DialogTitle as DialogTitleModal, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import Image from 'next/image';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import * as XLSX from 'xlsx';
import { Separator } from '@/components/ui/separator';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { useAppContext } from '@/context/app-context';
import SetupScreen from '@/components/setup-screen';
import { addFontAndSet } from '@/lib/fonts/PTSans-Regular-normal';
import { Badge } from '@/components/ui/badge';
import { format } from 'date-fns';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';

const enrollmentGroups = [
    { title: 'Pre-Primary', standards: ['Pre 1', 'Pre 2', 'Pre 3'] },
    { title: 'Primary (1-5)', standards: ['Std 1', 'Std 2', 'Std 3', 'Std 4', 'Std 5'] },
    { title: 'Upper Primary (6-8)', standards: ['Std 6', 'Std 7', 'Std 8'], sectionKey: 'upperPrimary' as keyof UnavailableSections },
    { title: 'Secondary (9-10)', standards: ['Std 9', 'Std 10'], sectionKey: 'secondary' as keyof UnavailableSections },
    { title: 'Higher Secondary (11-12)', standards: ['Std 11', 'Std 12'], sectionKey: 'higherSecondary' as keyof UnavailableSections },
];

const SchoolForm = ({ onSave, onCancel, schoolToEdit }: { onSave: (data: any) => void, onCancel: () => void, schoolToEdit?: School | null }) => {
    const [formData, setFormData] = useState<any>(schoolToEdit || { name: '', type: 'Government', location: { latitude: '', longitude: '' } });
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
            toast({ variant: 'destructive', title: 'Error', description: 'School name is required.' });
            return;
        }
        onSave(formData);
    };

    return (
        <div className="space-y-6 max-h-[75vh] overflow-y-auto p-1 pr-4 scrollbar-hide bg-white">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-1.5">
                    <Label className="text-[10px] font-black uppercase text-slate-500 ml-1 leading-none">School Name *</Label>
                    <Input name="name" value={formData.name} onChange={handleChange} className="h-11 font-black uppercase border-slate-200" placeholder="e.g., G.P.S SILI" />
                </div>
                <div className="space-y-1.5">
                    <Label className="text-[10px] font-black uppercase text-slate-500 ml-1 leading-none">School Category</Label>
                    <Select value={formData.type} onValueChange={(v: SchoolType) => setFormData((p: any) => ({...p, type: v}))}>
                        <SelectTrigger className="h-11 font-bold border-slate-200 shadow-sm"><SelectValue /></SelectTrigger>
                        <SelectContent className="rounded-xl">
                            <SelectItem value="Government" className="font-bold">GOVERNMENT</SelectItem>
                            <SelectItem value="Private" className="font-bold">PRIVATE</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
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
                <Button onClick={handleSave} className="font-black uppercase tracking-widest shadow-xl shadow-primary/30 h-12 px-12 rounded-2xl leading-none">COMMIT TO REGISTRY</Button>
            </DialogFooter>
        </div>
    );
};

const SchoolDetailsView = ({ school }: { school: School | null }) => {
    if (!school) return null;

    const totalEnrollment = school.enrollmentData?.reduce((acc, curr) => acc + curr.boys + curr.girls, 0) || 0;

    return (
        <div className="font-serif space-y-6">
            <Card className="border-none bg-slate-50 rounded-2xl shadow-inner p-6">
                <h4 className="text-[10px] font-black uppercase text-primary tracking-widest mb-4">Institutional Contacts</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                    <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center text-primary border border-primary/20"><User className="h-5 w-5"/></div>
                        <div>
                            <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest leading-none">NODAL TEACHER</p>
                            <p className="font-bold text-slate-800 uppercase text-xs leading-none mt-1">{school.nodalTeacher?.name || 'NOT ASSIGNED'}</p>
                            <p className="text-[9px] font-mono text-slate-500 mt-1 leading-none">{school.nodalTeacher?.contact || 'N/A'}</p>
                        </div>
                    </div>
                    <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-full bg-slate-200 flex items-center justify-center text-slate-500 border border-slate-300"><MapPinned className="h-5 w-5"/></div>
                        <div>
                            <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest leading-none">GPS LOCATION</p>
                            <p className="font-mono font-bold text-slate-800 text-[10px] leading-none mt-1">{school.location.latitude}, {school.location.longitude}</p>
                        </div>
                    </div>
                </div>
            </Card>

            <div className="rounded-[1.5rem] border overflow-hidden shadow-sm">
                <Table>
                    <TableHeader className="bg-slate-800">
                        <TableRow className="h-10 hover:bg-transparent">
                            <TableHead className="font-black text-white text-[9px] uppercase">STANDARD / SECTION</TableHead>
                            <TableHead className="text-center font-black text-white text-[9px] uppercase">BOYS</TableHead>
                            <TableHead className="text-center font-black text-white text-[9px] uppercase">GIRLS</TableHead>
                            <TableHead className="text-center font-black bg-primary/20 text-primary text-[10px] uppercase">TOTAL</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {enrollmentGroups.flatMap(group => {
                            const isUnavailable = school.unavailableSections?.[group.sectionKey as keyof UnavailableSections];
                            if (isUnavailable) return [];
                            return group.standards.map(std => {
                                const data = school.enrollmentData?.find(d => d.standard === std) || { boys: 0, girls: 0 };
                                return (
                                    <TableRow key={std} className="h-9 hover:bg-slate-50 transition-colors">
                                        <TableCell className="font-bold text-[10px] text-slate-600 uppercase pl-6">{std}</TableCell>
                                        <TableCell className="text-center text-[10px] font-bold">{data.boys}</TableCell>
                                        <TableCell className="text-center text-[10px] font-bold">{data.girls}</TableCell>
                                        <TableCell className="text-center text-[11px] font-black bg-slate-50 text-slate-900">{data.boys + data.girls}</TableCell>
                                    </TableRow>
                                )
                            })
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
        </div>
    )
}

export default function SchoolDetailsPage() {
    const router = useRouter();
    const { toast } = useToast();
    const { settings, updateSchools, isInitialSetup } = useAppContext();
    
    const [editingSchool, setEditingSchool] = useState<School | 'new' | null>(null);
    const [viewingSchool, setViewingSchool] = useState<School | null>(null);
    const [editingDetailsId, setEditingDetailsId] = useState<string | null>(null);
    const [searchTerm, setSearchTerm] = useState('');
    
    const schools = useMemo(() => {
        const list = settings.schools || [];
        return [...list].sort((a,b) => a.name.localeCompare(b.name)).map((it, idx) => ({ ...it, srNo: idx + 1 }));
    }, [settings.schools]);

    const filtered = useMemo(() => {
        if (!searchTerm) return schools;
        const term = searchTerm.toLowerCase();
        return schools.filter(s => s.name.toLowerCase().includes(term));
    }, [schools, searchTerm]);

    const reassignSrNos = (list: School[]): School[] => {
        return list.sort((a,b) => a.name.localeCompare(b.name)).map((item, index) => ({ ...item, srNo: index + 1 }));
    };

    const handleSaveSchool = (data: any) => {
        const schoolData = {
            ...data,
            aamCentreId: settings.aamCentreId || '',
            aamCentreName: settings.aamCentreName || '',
        };

        let updatedSchools;
        if (editingSchool && typeof editingSchool !== 'string') {
            updatedSchools = (settings.schools || []).map(s => s.id === editingSchool.id ? { ...editingSchool, ...schoolData } : s);
            toast({ title: 'Record Updated' });
        } else {
            const newSchool: School = {
                ...schoolData,
                id: `sch-${Date.now()}`,
                srNo: 0,
                enrollmentData: [],
            };
            updatedSchools = [...(settings.schools || []), newSchool];
            toast({ title: 'Record Indexed' });
        }
        updateSchools(reassignSrNos(updatedSchools));
        setEditingSchool(null);
    };

    const handleDeleteSchool = (id: string) => {
        updateSchools(reassignSrNos((settings.schools || []).filter(s => s.id !== id)));
        toast({ title: 'Record Purged', variant: 'destructive' });
    };

    const handleEnrollmentChange = (schoolId: string, standard: string, field: 'boys' | 'girls', value: string) => {
        const numValue = parseInt(value) || 0;
        const updatedSchools = (settings.schools || []).map(school => {
            if (school.id === schoolId) {
                const enrollmentData = school.enrollmentData ? [...school.enrollmentData] : [];
                const standardIndex = enrollmentData.findIndex(d => d.standard === standard);
                if (standardIndex > -1) {
                    enrollmentData[standardIndex] = { ...enrollmentData[standardIndex], [field]: numValue };
                } else {
                    enrollmentData.push({ standard, boys: 0, girls: 0, [field]: numValue });
                }
                return { ...school, enrollmentData };
            }
            return school;
        });
        updateSchools(updatedSchools);
    };

    const handleSectionAvailabilityChange = (schoolId: string, sectionKey: keyof UnavailableSections, checked: boolean) => {
        const updatedSchools = (settings.schools || []).map(school => {
            if (school.id === schoolId) {
                return {
                    ...school,
                    unavailableSections: {
                        ...(school.unavailableSections || {}),
                        [sectionKey]: checked
                    }
                };
            }
            return school;
        });
        updateSchools(updatedSchools);
    };

    const handleNodalTeacherChange = (schoolId: string, field: keyof NodalTeacher, value: string) => {
        const updatedSchools = (settings.schools || []).map(school => {
            if (school.id === schoolId) {
                return {
                    ...school,
                    nodalTeacher: {
                        ...(school.nodalTeacher || { name: '', contact: '' }),
                        [field]: value
                    }
                };
            }
            return school;
        });
        updateSchools(updatedSchools);
    };
    
    const handleExport = (formatType: 'pdf' | 'excel', school: School) => {
        const filename = `SCHOOL_AUDIT_${school.name.replace(/\s/g, '_')}`;
        const totalEnrollment = school.enrollmentData?.reduce((acc, curr) => acc + curr.boys + curr.girls, 0) || 0;

        if (formatType === 'pdf') {
            const doc = new jsPDF();
            addFontAndSet(doc);
            const pageWidth = doc.internal.pageSize.getWidth();
            const pageHeight = doc.internal.pageSize.getHeight();

            doc.setDrawColor(30, 41, 59);
            doc.setLineWidth(0.5);
            doc.rect(5, 5, pageWidth - 10, pageHeight - 10);
            doc.setLineWidth(0.1);
            doc.rect(6, 6, pageWidth - 12, pageHeight - 12);

            doc.setFontSize(18).setFont('helvetica', 'bold');
            doc.text(settings.aamCentreName.toUpperCase(), pageWidth / 2, 15, { align: 'center' });
            doc.setFontSize(10).setFont('helvetica', 'normal').setTextColor(100);
            doc.text(`Official Registry Audit | PHC: ${settings.phcName}`, pageWidth / 2, 22, { align: 'center' });
            
            doc.setFontSize(24).setFont('helvetica', 'bold').setTextColor(0);
            doc.text(school.name.toUpperCase(), 15, 45);
            doc.setDrawColor(200);
            doc.line(15, 48, pageWidth - 15, 48);

            (doc as any).autoTable({
                startY: 55,
                margin: { left: 15, right: 15 },
                body: [
                    ['Nodal Teacher', school.nodalTeacher?.name || 'N/A'],
                    ['Contact No.', school.nodalTeacher?.contact || 'N/A'],
                    ['School Type', school.type.toUpperCase()],
                    ['Total Enrollment', totalEnrollment.toString()],
                    ['Location (GPS)', `${school.location.latitude}, ${school.location.longitude}`],
                ],
                theme: 'grid',
                styles: { font: 'helvetica', fontSize: 11, cellPadding: 4 },
                columnStyles: { 0: { fontStyle: 'bold', cellWidth: 50, fillColor: [245, 247, 250] } }
            });

            const enrollmentBody = enrollmentGroups.flatMap(group => {
                const isUnavailable = school.unavailableSections?.[group.sectionKey as keyof UnavailableSections];
                if (isUnavailable) {
                    return [[{ content: group.title, styles: { fontStyle: 'bold' } }, { content: 'STD NOT AVAILABLE', colSpan: 3, styles: { halign: 'center', textColor: [150, 150, 150] } }]];
                }
                const groupRows = group.standards.map(std => {
                    const data = school.enrollmentData?.find(d => d.standard === std) || { boys: 0, girls: 0 };
                    return [std, data.boys, data.girls, data.boys + data.girls];
                });
                return [[{ content: group.title, styles: { fontStyle: 'bold', fillColor: [245, 247, 250] }, colSpan: 4 }], ...groupRows];
            });

            (doc as any).autoTable({
                startY: (doc as any).lastAutoTable.finalY + 10,
                head: [['SECTION/STD', 'BOYS', 'GIRLS', 'TOTAL']],
                body: enrollmentBody,
                theme: 'grid',
                headStyles: { fillColor: [30, 41, 59], halign: 'center' },
                styles: { halign: 'center', fontSize: 9 }
            });

            const footerText = `System Generated Record Audit | ${format(new Date(), 'PPP p')}`;
            doc.setFontSize(7).setTextColor(150);
            doc.text(footerText, pageWidth - 15, pageHeight - 15, { align: 'right' });
            doc.save(`${filename}.pdf`);
        } else {
            const worksheet = XLSX.utils.json_to_sheet(school.enrollmentData || []);
            const workbook = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(workbook, worksheet, "Enrollment");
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
                        <h2 className="text-3xl font-black tracking-tighter uppercase text-slate-800 leading-none">School Portal</h2>
                        <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.3em] opacity-60 mt-0.5 leading-none">Institutional Infrastructure Index</p>
                    </div>
                </div>
                <div className="flex gap-2 w-full md:w-auto">
                    <Badge variant="outline" className="h-8 px-3 border-2 border-primary/20 bg-white flex items-center gap-2">
                        <ShieldCheck className="h-3.5 w-3.5 text-primary" />
                        <span className="font-black text-[9px] uppercase tracking-widest text-slate-600 leading-none">Protocol v5.0 Active</span>
                    </Badge>
                    <Button onClick={() => setEditingSchool('new')} className="font-black uppercase tracking-widest shadow-xl shadow-primary/30 h-11 px-8 rounded-2xl leading-none">
                        <PlusCircle className="mr-2 h-4 w-4"/>INDEX NEW SCHOOL
                    </Button>
                </div>
            </div>

            <Card className="border-none shadow-xl rounded-[2.5rem] overflow-hidden bg-white text-left">
                <CardHeader className="bg-slate-800 text-white p-8">
                    <div className="flex flex-col sm:flex-row justify-between items-center gap-6">
                        <div className="flex items-center gap-4">
                            <div className="h-14 w-14 rounded-2xl bg-primary/10 flex items-center justify-center text-primary border border-primary/20 shadow-inner">
                                <SchoolIcon className="h-8 w-8" />
                            </div>
                            <div>
                                <CardTitle className="text-2xl font-black uppercase tracking-tight leading-none text-left">Active School Registry</CardTitle>
                                <CardDescription className="text-slate-400 font-bold uppercase text-[9px] tracking-widest mt-2 leading-none text-left">Master institutional monitoring terminal</CardDescription>
                            </div>
                        </div>
                        <div className="relative w-full sm:w-72 text-left">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                            <Input
                                placeholder="Filter institutions..."
                                className="pl-10 h-11 bg-slate-700/50 border-none text-white font-bold text-xs rounded-xl placeholder:text-slate-500"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                        </div>
                    </div>
                </CardHeader>
                <CardContent className="p-0 text-left">
                    <div className="overflow-x-auto scrollbar-hide text-left">
                        <Accordion type="single" collapsible className="w-full text-left">
                            {filtered.map(school => (
                                <AccordionItem key={school.id} value={school.id} className="border-b last:border-0 border-slate-50 text-left">
                                    <div className="flex items-center group text-left">
                                        <AccordionTrigger className="hover:no-underline py-6 px-8 flex-1 group-data-[state=open]:bg-primary group-data-[state=open]:text-white transition-all text-left">
                                            <div className="flex items-center justify-between w-full pr-4 items-center">
                                                <div className="flex items-center gap-4 text-left">
                                                    <div className="h-10 w-10 rounded-xl bg-slate-100 flex items-center justify-center text-slate-400 group-hover:bg-primary group-hover:text-white transition-all shadow-inner">
                                                        <span className="font-black text-xs">{school.srNo}</span>
                                                    </div>
                                                    <div className="text-left">
                                                        <p className="font-black text-sm uppercase text-slate-800 group-data-[state=open]:text-white tracking-tight leading-none">{school.name}</p>
                                                        <p className="text-[9px] font-bold text-slate-400 group-data-[state=open]:text-white/60 uppercase mt-1 tracking-widest leading-none">{school.type} INSTITUTION</p>
                                                    </div>
                                                </div>
                                                <Badge variant="outline" className="font-black text-[9px] border-primary/20 bg-white/10 uppercase h-5 group-data-[state=open]:border-white/20">
                                                    {school.enrollmentData?.reduce((a,c)=>a+c.boys+c.girls,0) || 0} ENROLLED
                                                </Badge>
                                            </div>
                                        </AccordionTrigger>
                                        <div className="px-8 flex items-center gap-2" onClick={e=>e.stopPropagation()}>
                                            <Button variant="ghost" size="icon" className="h-9 w-9 rounded-full text-primary hover:bg-primary/10" onClick={() => setViewingSchool(school)}><Eye className="h-4 w-4"/></Button>
                                            <DropdownMenu>
                                                <DropdownMenuTrigger asChild>
                                                    <Button variant="ghost" size="icon" className="h-9 w-9 rounded-full text-slate-400 hover:bg-slate-100"><MoreHorizontal className="h-4 w-4"/></Button>
                                                </DropdownMenuTrigger>
                                                <DropdownMenuContent align="end" className="rounded-xl border-none shadow-2xl">
                                                    <DropdownMenuItem onClick={() => setEditingSchool(school)} className="font-bold text-xs uppercase"><Edit className="mr-2 h-4 w-4 text-blue-600"/>Edit School Info</DropdownMenuItem>
                                                    <DropdownMenuItem onClick={() => handleExport('pdf', school)} className="font-bold text-xs uppercase tracking-tight"><FileText className="mr-2 h-4 w-4 text-primary"/>Registry PDF</DropdownMenuItem>
                                                    <DropdownMenuItem onClick={() => handleExport('excel', school)} className="font-bold text-xs uppercase tracking-tight"><FileSpreadsheet className="mr-2 h-4 w-4 text-green-600"/>Export Excel</DropdownMenuItem>
                                                    <Separator className="my-1"/>
                                                    <AlertDialog>
                                                        <AlertDialogTrigger asChild>
                                                            <div className="relative flex cursor-default select-none items-center gap-2 rounded-sm px-2 py-1.5 text-xs outline-none transition-colors focus:bg-accent focus:text-accent-foreground text-destructive font-black uppercase w-full">
                                                                <Trash2 className="mr-2 h-4 w-4"/>Decommission
                                                            </div>
                                                        </AlertDialogTrigger>
                                                        <AlertDialogContent className="rounded-3xl border-none shadow-2xl">
                                                            <AlertDialogHeader>
                                                                <AlertDialogTitle className="font-black uppercase tracking-tighter text-destructive">Remove School Record?</AlertDialogTitle>
                                                                <AlertDialogDescription className="font-bold text-slate-600 pt-2 leading-relaxed">Permanently delete data for <span className="text-slate-900 font-black">"{school.name}"</span>?</AlertDialogDescription>
                                                            </AlertDialogHeader>
                                                            <AlertDialogFooter><AlertDialogCancel className="font-bold rounded-xl">Cancel</AlertDialogCancel><AlertDialogAction onClick={() => handleDeleteSchool(school.id)} className="bg-destructive font-black rounded-xl uppercase text-[10px]">PURGE</AlertDialogAction></AlertDialogFooter>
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
                                                    <h4 className="text-[10px] font-black uppercase text-primary tracking-widest mb-4">Official Contact Protocol</h4>
                                                    <div className="space-y-4">
                                                        <div className="space-y-1.5">
                                                            <Label className="text-[9px] font-black text-slate-400 leading-none">NODAL TEACHER</Label>
                                                            {editingDetailsId === school.id ? (
                                                                <Input value={school.nodalTeacher?.name} onChange={e => handleNodalTeacherChange(school.id, 'name', e.target.value)} className="h-9 font-bold text-xs" />
                                                            ) : (
                                                                <p className="font-black text-xs text-slate-800 uppercase flex items-center gap-2 leading-none"><User className="h-3 w-3 text-primary"/> {school.nodalTeacher?.name || 'NOT ASSIGNED'}</p>
                                                            )}
                                                        </div>
                                                        <div className="space-y-1.5">
                                                            <Label className="text-[9px] font-black text-slate-400 leading-none">CONTACT CHANNEL</Label>
                                                            {editingDetailsId === school.id ? (
                                                                <Input value={school.nodalTeacher?.contact} onChange={e => handleNodalTeacherChange(school.id, 'contact', e.target.value)} className="h-9 font-mono font-bold text-xs" />
                                                            ) : (
                                                                <p className="font-black text-xs text-slate-800 font-mono tracking-tighter leading-none">{school.nodalTeacher?.contact || 'N/A'}</p>
                                                            )}
                                                        </div>
                                                    </div>
                                                    <div className="pt-6">
                                                        {editingDetailsId === school.id ? (
                                                            <Button onClick={() => setEditingDetailsId(null)} className="w-full h-9 font-black uppercase text-[10px]"><Save className="mr-2 h-3.5 w-3.5"/>Commit Changes</Button>
                                                        ) : (
                                                            <Button variant="outline" onClick={() => setEditingDetailsId(school.id)} className="w-full h-9 font-black uppercase text-[10px] border-2"><Edit className="mr-2 h-3.5 w-3.5"/>Modify Contacts</Button>
                                                        )}
                                                    </div>
                                                </section>
                                            </div>
                                            <div className="lg:col-span-8">
                                                <div className="bg-white rounded-[1.5rem] shadow-sm border border-slate-100 overflow-hidden">
                                                    <div className="bg-slate-100 p-4 border-b flex justify-between items-center">
                                                        <h4 className="text-[10px] font-black uppercase text-slate-500 tracking-widest leading-none">Enrollment Statistics Ledger</h4>
                                                        <Badge variant="outline" className="font-black text-[8px] bg-white border-slate-200 leading-none h-4">TOTAL: {school.enrollmentData?.reduce((a,c)=>a+c.boys+c.girls,0) || 0}</Badge>
                                                    </div>
                                                    <div className="overflow-x-auto">
                                                        <Table>
                                                            <TableHeader className="bg-slate-50">
                                                                <TableRow className="h-10 hover:bg-transparent">
                                                                    <TableHead className="font-black text-[9px] uppercase">Standard</TableHead>
                                                                    <TableHead className="text-center font-black text-[9px] uppercase">Boys</TableHead>
                                                                    <TableHead className="text-center font-black text-[9px] uppercase">Girls</TableHead>
                                                                    <TableHead className="text-center font-black bg-primary/5 text-primary text-[10px] uppercase">Total</TableHead>
                                                                </TableRow>
                                                            </TableHeader>
                                                            <TableBody>
                                                                {enrollmentGroups.flatMap(group => {
                                                                    const isUnavailable = school.unavailableSections?.[group.sectionKey as keyof UnavailableSections];
                                                                    const groupHeader = (
                                                                        <TableRow key={group.title} className="bg-slate-50/50 h-8 hover:bg-slate-50/50">
                                                                            <TableCell colSpan={4} className="p-0">
                                                                                <div className="px-4 flex justify-between items-center h-full">
                                                                                    <span className="font-black text-[9px] uppercase text-slate-400 tracking-widest">{group.title}</span>
                                                                                    {editingDetailsId === school.id && group.sectionKey && (
                                                                                        <div className="flex items-center gap-2 scale-75">
                                                                                            <Checkbox checked={!!isUnavailable} onCheckedChange={c => handleSectionAvailabilityChange(school.id, group.sectionKey!, !!c)} />
                                                                                            <span className="font-black text-[10px] text-slate-500 uppercase">N/A</span>
                                                                                        </div>
                                                                                    )}
                                                                                </div>
                                                                            </TableCell>
                                                                        </TableRow>
                                                                    );
                                                                    if (isUnavailable) {
                                                                        return [
                                                                            groupHeader,
                                                                            <TableRow key={`${group.title}-na`} className="h-10 hover:bg-transparent">
                                                                                <TableCell colSpan={4} className="text-center">
                                                                                    <span className="text-[9px] font-black uppercase text-slate-300 tracking-[0.2em] leading-none">STD NOT AVAILABLE</span>
                                                                                </TableCell>
                                                                            </TableRow>
                                                                        ];
                                                                    }
                                                                    return [
                                                                        groupHeader,
                                                                        ...group.standards.map(std => {
                                                                            const data = school.enrollmentData?.find(d => d.standard === std) || { boys: 0, girls: 0 };
                                                                            return (
                                                                                <TableRow key={std} className="h-10 hover:bg-slate-50">
                                                                                    <TableCell className="font-bold text-[10px] text-slate-600 uppercase pl-8">{std}</TableCell>
                                                                                    <TableCell className="text-center p-1">
                                                                                        {editingDetailsId === school.id ? <Input type="number" className="h-7 w-16 mx-auto text-center font-bold text-xs" value={data.boys} onChange={e => handleEnrollmentChange(school.id, std, 'boys', e.target.value)} /> : <span className="font-bold text-xs">{data.boys}</span>}
                                                                                    </TableCell>
                                                                                    <TableCell className="text-center p-1">
                                                                                        {editingDetailsId === school.id ? <Input type="number" className="h-7 w-16 mx-auto text-center font-bold text-xs" value={data.girls} onChange={e => handleEnrollmentChange(school.id, std, 'girls', e.target.value)} /> : <span className="font-bold text-xs">{data.girls}</span>}
                                                                                    </TableCell>
                                                                                    <TableCell className="text-center bg-primary/5 font-black text-xs text-primary">{data.boys + data.girls}</TableCell>
                                                                                </TableRow>
                                                                            )
                                                                        })
                                                                    ]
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
                    <p className="text-[10px] font-black uppercase text-slate-400 tracking-[0.5em] leading-none">AAM Institutional Registry Protocol Active</p>
                </CardFooter>
            </Card>

            {/* DIALOGS */}
            <Dialog open={!!editingSchool} onOpenChange={(v) => { if(!v) setEditingSchool(null); }}>
                <DialogContent className="max-w-3xl rounded-[2rem] border-none shadow-2xl overflow-hidden p-0 bg-white">
                    <DialogHeader className="bg-slate-800 text-white p-8">
                        <DialogTitleModal className="text-3xl font-black uppercase tracking-tighter leading-none">{editingSchool === 'new' ? 'New Institutional Commitment' : 'Update School Data'}</DialogTitleModal>
                        <DialogDescription className="text-slate-400 font-bold uppercase text-[10px] tracking-widest mt-1 leading-none">Official School Registry Interface</DialogDescription>
                    </DialogHeader>
                    <div className="p-8">
                        <SchoolForm onSave={handleSaveSchool} onCancel={() => setEditingSchool(null)} schoolToEdit={typeof editingSchool === 'object' ? editingSchool : null} />
                    </div>
                </DialogContent>
            </Dialog>

            <Dialog open={!!viewingSchool} onOpenChange={setViewingSchool}>
                <DialogContent className="max-w-2xl rounded-[2.5rem] border-none shadow-2xl p-0 overflow-hidden bg-white text-left">
                    <DialogHeader className="bg-slate-800 text-white p-8 space-y-1 text-left">
                        <div className="flex justify-between items-start">
                            <div className="flex flex-col text-left">
                                <p className="text-primary font-black uppercase text-[9px] tracking-[0.3em] leading-none text-left">SCHOOL FACILITY PROFILE</p>
                                <DialogTitleModal className="text-3xl font-black uppercase tracking-tighter leading-none mt-2 text-left">{viewingSchool?.name}</DialogTitleModal>
                            </div>
                            <Badge className="bg-white/20 text-white border-none font-black text-[10px] py-1 px-3 leading-none">FACILITY AUDIT</Badge>
                        </div>
                    </DialogHeader>
                    <ScrollArea className="max-h-[70vh] overflow-y-auto scrollbar-hide text-left">
                        {viewingSchool && (
                            <div className="p-8 space-y-8 bg-white text-left">
                                <SchoolDetailsView school={viewingSchool} />
                            </div>
                        )}
                    </ScrollArea>
                    <DialogFooter className="p-4 bg-slate-50 border-t flex flex-row gap-2 rounded-b-[2.5rem]">
                        <Button variant="outline" onClick={() => viewingSchool && handleExport('pdf', viewingSchool)} className="flex-1 font-black text-[9px] uppercase h-11 border-2 bg-white shadow-sm leading-none"><FileDown className="mr-2 h-4 w-4 text-primary"/>EXPORT AUDIT</Button>
                        <Button className="flex-1 font-black uppercase tracking-widest h-11 text-[10px] leading-none" onClick={() => setViewingSchool(null)}>CLOSE TERMINAL</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
