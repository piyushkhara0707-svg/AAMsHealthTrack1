
"use client";

import React, { useState, useMemo, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowLeft, PlusCircle, Trash2, Edit, Save, FileDown, User, Users, School, Image as ImageIcon, FileText, CheckCheck, MoreHorizontal, Download, FileSpreadsheet, Eye } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useToast } from '@/hooks/use-toast';
import { useAppContext } from '@/context/app-context';
import type { TASProgram, TASSchoolSurvey, TASStudent, TASSurveyFamilyMember, Gender, MediaItem } from '@/lib/types';
import { format, getYear, getMonth, isValid, parseISO } from 'date-fns';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Dialog, DialogContent, DialogHeader, DialogTitle as DialogTitleModal, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import Image from 'next/image';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import Link from 'next/link';
import { Label as FormLabel } from '@/components/ui/label';
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem } from '@/components/ui/dropdown-menu';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import * as XLSX from 'xlsx';

const SchoolSurveyForm = ({ onSave, onCancel, surveyToEdit }: { onSave: (data: Partial<TASSchoolSurvey>) => void, onCancel: () => void, surveyToEdit?: TASSchoolSurvey | null }) => {
    const currentYear = getYear(new Date());
    const [year, setYear] = useState(surveyToEdit?.year || currentYear);
    const [surveyDate, setSurveyDate] = useState(surveyToEdit?.surveyDate ? format(parseISO(surveyToEdit.surveyDate), 'yyyy-MM-dd') : '');
    const [schoolName, setSchoolName] = useState(surveyToEdit?.schoolName || '');
    const [totalChildren, setTotalChildren] = useState(surveyToEdit?.totalChildren || 0);

    const handleSave = () => {
        onSave({ year, surveyDate, schoolName, totalChildren, standardWiseTotal: [] });
    };

    return (
        <DialogContent>
            <DialogHeader><DialogTitleModal>{surveyToEdit ? 'Edit School Survey' : 'Add New School Survey'}</DialogTitleModal></DialogHeader>
            <div className="space-y-4 py-4">
                <div className="space-y-1">
                    <Label>Year</Label>
                    <Select value={String(year)} onValueChange={v => setYear(Number(v))}>
                        <SelectTrigger><SelectValue/></SelectTrigger>
                        <SelectContent>
                            {Array.from({length: 10}, (_, i) => currentYear - 5 + i).map(y => <SelectItem key={y} value={String(y)}>{y}</SelectItem>)}
                        </SelectContent>
                    </Select>
                </div>
                <div className="space-y-1"><Label>School Name</Label><Input value={schoolName} onChange={e => setSchoolName(e.target.value)} /></div>
                <div className="space-y-1"><Label>Survey Date</Label><Input type="date" value={surveyDate} onChange={e => setSurveyDate(e.target.value)} /></div>
                <div className="space-y-1"><Label>Total Children for TAS</Label><Input type="number" value={totalChildren} onChange={e => setTotalChildren(Number(e.target.value))} /></div>
            </div>
            <DialogFooter>
                <Button variant="ghost" onClick={onCancel}>Cancel</Button>
                <Button onClick={handleSave}>Save Survey</Button>
            </DialogFooter>
        </DialogContent>
    );
};


const StudentForm = ({ onSave, onCancel, studentToEdit }: { onSave: (student: Omit<TASStudent, 'id'>) => void, onCancel: () => void, studentToEdit?: TASStudent | null }) => {
    const [name, setName] = useState(studentToEdit?.name || '');
    const [age, setAge] = useState<number | ''>(studentToEdit?.age || '');
    const [gender, setGender] = useState<Gender>(studentToEdit?.gender || 'Male');
    const [address, setAddress] = useState(studentToEdit?.address || '');
    const [result, setResult] = useState<'Positive' | 'Negative'>(studentToEdit?.result || 'Negative');

    return (
        <DialogContent>
            <DialogHeader><DialogTitleModal>{studentToEdit ? 'Edit Student' : 'Add Student'}</DialogTitleModal></DialogHeader>
            <div className="space-y-4 py-4">
                <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1"><Label>Name</Label><Input value={name} onChange={e => setName(e.target.value)} /></div>
                    <div className="space-y-1"><Label>Age</Label><Input type="number" value={age} onChange={e => setAge(Number(e.target.value))} /></div>
                </div>
                <div className="space-y-1"><Label>Gender</Label><Select value={gender} onValueChange={(v: Gender) => setGender(v)}><SelectTrigger><SelectValue/></SelectTrigger><SelectContent><SelectItem value="Male">Male</SelectItem><SelectItem value="Female">Female</SelectItem><SelectItem value="Other">Other</SelectItem></SelectContent></Select></div>
                <div className="space-y-1"><Label>Address</Label><Input value={address} onChange={e => setAddress(e.target.value)} /></div>
                <div className="space-y-1"><Label>Result</Label><Select value={result} onValueChange={(v: 'Positive' | 'Negative') => setResult(v)}><SelectTrigger><SelectValue/></SelectTrigger><SelectContent><SelectItem value="Negative">Negative</SelectItem><SelectItem value="Positive">Positive</SelectItem></SelectContent></Select></div>
            </div>
            <DialogFooter>
                <Button variant="ghost" onClick={onCancel}>Cancel</Button>
                <Button onClick={() => onSave({ name, age: Number(age), gender, address, result })}>Save</Button>
            </DialogFooter>
        </DialogContent>
    )
}

const FamilyMemberForm = ({ onSave, onCancel, memberToEdit }: { onSave: (member: Omit<TASSurveyFamilyMember, 'id'>) => void, onCancel: () => void, memberToEdit?: TASSurveyFamilyMember | null }) => {
    const [name, setName] = useState(memberToEdit?.name || '');
    const [age, setAge] = useState<number | ''>(memberToEdit?.age || '');
    const [gender, setGender] = useState<Gender>(memberToEdit?.gender || 'Male');
    const [address, setAddress] = useState(memberToEdit?.address || '');
    const [nbsCollected, setNbsCollected] = useState<'Yes' | 'No' | undefined>(memberToEdit?.nbsCollected);
    const [nbsResult, setNbsResult] = useState<'Positive' | 'Negative' | 'Pending' | undefined>(memberToEdit?.nbsResult);


    const handleSave = () => {
        onSave({ 
            name, 
            age: Number(age), 
            gender, 
            address,
            nbsCollected,
            nbsResult: nbsCollected === 'Yes' ? nbsResult : undefined
        });
    }

    return (
        <DialogContent>
            <DialogHeader><DialogTitleModal>{memberToEdit ? 'Edit Family Member' : 'Add Family Member'}</DialogTitleModal></DialogHeader>
             <div className="space-y-4 py-4">
                <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1"><Label>Name</Label><Input value={name} onChange={e => setName(e.target.value)} /></div>
                    <div className="space-y-1"><Label>Age</Label><Input type="number" value={age} onChange={e => setAge(Number(e.target.value))} /></div>
                </div>
                <div className="space-y-1"><Label>Gender</Label><Select value={gender} onValueChange={(v: Gender) => setGender(v)}><SelectTrigger><SelectValue/></SelectTrigger><SelectContent><SelectItem value="Male">Male</SelectItem><SelectItem value="Female">Female</SelectItem><SelectItem value="Other">Other</SelectItem></SelectContent></Select></div>
                <div className="space-y-1"><Label>Address</Label><Input value={address} onChange={e => setAddress(e.target.value)} /></div>
                <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1"><Label>NBS Collected?</Label><Select value={nbsCollected} onValueChange={(v: 'Yes' | 'No') => setNbsCollected(v)}><SelectTrigger><SelectValue placeholder="Select Status" /></SelectTrigger><SelectContent><SelectItem value="Yes">Yes</SelectItem><SelectItem value="No">No</SelectItem></SelectContent></Select></div>
                    {nbsCollected === 'Yes' && <div className="space-y-1"><Label>NBS Result</Label><Select value={nbsResult} onValueChange={(v: 'Positive' | 'Negative' | 'Pending') => setNbsResult(v)}><SelectTrigger><SelectValue placeholder="Select Result" /></SelectTrigger><SelectContent><SelectItem value="Positive">Positive</SelectItem><SelectItem value="Negative">Negative</SelectItem><SelectItem value="Pending">Pending</SelectItem></SelectContent></Select></div>}
                </div>
            </div>
            <DialogFooter>
                <Button variant="ghost" onClick={onCancel}>Cancel</Button>
                <Button onClick={handleSave}>Save</Button>
            </DialogFooter>
        </DialogContent>
    )
}


export default function TASProgramRegisterPage() {
    const router = useRouter();
    const { toast } = useToast();
    const { settings, updateSettings } = useAppContext();
    const [tasPrograms, setTasPrograms] = useState<TASProgram[]>(settings.tasPrograms || []);
    const [editingSurvey, setEditingSurvey] = useState<TASSchoolSurvey | null>(null);
    const [addingStudentTo, setAddingStudentTo] = useState<TASSchoolSurvey | null>(null);
    const [editingStudent, setEditingStudent] = useState<{surveyId: string, student: TASStudent} | null>(null);
    const [addingFamilyTo, setAddingFamilyTo] = useState<{surveyId: string, studentId: string} | null>(null);
    const [editingFamilyMember, setEditingFamilyMember] = useState<{surveyId: string, studentId: string, member: TASSurveyFamilyMember} | null>(null);
    const [showSchoolSurveyForm, setShowSchoolSurveyForm] = useState(false);
    const [editingNbsFor, setEditingNbsFor] = useState<string | null>(null);
    
    useEffect(() => {
        setTasPrograms(settings.tasPrograms || []);
    }, [settings.tasPrograms]);

    const updatePrograms = (programs: TASProgram[]) => {
        setTasPrograms(programs);
        updateSettings({...settings, tasPrograms: programs });
    }

    const handleSaveSchoolSurvey = (surveyData: Partial<TASSchoolSurvey>) => {
        const year = surveyData.year!;
        let programs = [...tasPrograms];
        let yearProgram = programs.find(p => p.year === year);
        
        if (!yearProgram) {
            yearProgram = { year: year, schoolSurveys: [] };
            programs.push(yearProgram);
        }

        if (editingSurvey) {
            yearProgram.schoolSurveys = yearProgram.schoolSurveys.map(s => s.id === editingSurvey.id ? { ...s, ...surveyData } as TASSchoolSurvey : s);
        } else {
            const newSurvey: TASSchoolSurvey = {
                id: `tas-survey-${Date.now()}`,
                ...surveyData,
                students: [],
            } as TASSchoolSurvey;
            yearProgram.schoolSurveys.push(newSurvey);
        }
        
        updatePrograms(programs);
        toast({ title: editingSurvey ? "School Survey Updated" : "School Survey Added"});
        setShowSchoolSurveyForm(false);
        setEditingSurvey(null);
    }
    
    const handleSaveStudent = (surveyId: string, studentData: Omit<TASStudent, 'id'>) => {
        let programs = [...tasPrograms];
        programs.forEach(p => {
            p.schoolSurveys.forEach(survey => {
                if (survey.id === surveyId) {
                    if (editingStudent) {
                         survey.students = survey.students.map(s => s.id === editingStudent.student.id ? { ...editingStudent.student, ...studentData } : s);
                    } else {
                        const newStudent: TASStudent = { ...studentData, id: `tas-student-${Date.now()}` };
                        survey.students.push(newStudent);
                    }
                }
            });
        });
        updatePrograms(programs);
        setAddingStudentTo(null);
        setEditingStudent(null);
    }
    
     const handleSaveFamilyMember = (surveyId: string, studentId: string, memberData: Omit<TASSurveyFamilyMember, 'id'>) => {
        let programs = [...tasPrograms];
        programs.forEach(p => {
            p.schoolSurveys.forEach(survey => {
                if (survey.id === surveyId) {
                    survey.students.forEach(student => {
                        if(student.id === studentId) {
                            if (editingFamilyMember) {
                                student.familyMembers = (student.familyMembers || []).map(m => m.id === editingFamilyMember.member.id ? {...editingFamilyMember.member, ...memberData} : m);
                            } else {
                                const newMember: TASSurveyFamilyMember = { ...memberData, id: `tas-family-${Date.now()}`};
                                student.familyMembers = [...(student.familyMembers || []), newMember];
                            }
                        }
                    });
                }
            });
        });
        updatePrograms(programs);
        setAddingFamilyTo(null);
        setEditingFamilyMember(null);
    }

    const handleDeleteSurvey = (surveyId: string) => {
        let programs = [...tasPrograms];
        programs.forEach(p => {
            p.schoolSurveys = p.schoolSurveys.filter(s => s.id !== surveyId);
        });
        updatePrograms(programs.filter(p => p.schoolSurveys.length > 0));
        toast({title: "Survey Removed", variant: 'destructive'});
    }

    const handleDeleteStudent = (surveyId: string, studentId: string) => {
        let programs = [...tasPrograms];
         programs.forEach(p => {
            p.schoolSurveys.forEach(survey => {
                if (survey.id === surveyId) {
                    survey.students = survey.students.filter(s => s.id !== studentId);
                }
            });
        });
        updatePrograms(programs);
        toast({title: "Student Removed", variant: 'destructive'});
    }

    const handleStudentNbsChange = (surveyId: string, studentId: string, field: 'nbsCollected' | 'nbsResult', value: string) => {
        let programs = [...tasPrograms];
        programs.forEach(p => {
            p.schoolSurveys.forEach(survey => {
                if(survey.id === surveyId) {
                    survey.students = survey.students.map(student => {
                        if(student.id === studentId) {
                             const updatedStudent = {...student, [field]: value};
                             if (field === 'nbsResult' && (value === 'Positive' || value === 'Negative')) {
                                setEditingNbsFor(null);
                             }
                             return updatedStudent;
                        }
                        return student;
                    })
                }
            })
        });
        updatePrograms(programs);
    }

    const programsByYear = useMemo(() => {
        return [...tasPrograms].sort((a,b) => b.year - a.year);
    }, [tasPrograms]);

    const exportData = (data: any[], filename: string, format: 'pdf' | 'excel', survey?: TASSchoolSurvey) => {
        if (data.length === 0) {
            toast({ variant: 'destructive', title: 'No Data', description: 'There is nothing to export.'});
            return;
        }
        if (format === 'pdf') {
            const doc = new jsPDF();
            if (survey) {
                const surveyDate = parseISO(survey.surveyDate);
                const month = format(surveyDate, 'MMMM');
                const year = format(surveyDate, 'yyyy');
                doc.setFontSize(18);
                doc.text("TAS Report", doc.internal.pageSize.getWidth() / 2, 20, { align: 'center' });
                doc.setFontSize(12);
                doc.text(`${month}, ${year}`, doc.internal.pageSize.getWidth() / 2, 27, { align: 'center' });
                doc.setFontSize(14);
                doc.text(survey.schoolName, doc.internal.pageSize.getWidth() / 2, 34, { align: 'center' });
                 (doc as any).autoTable({
                    head: [Object.keys(data[0])],
                    body: data.map(d => Object.values(d)),
                    startY: 40,
                });
            } else {
                 (doc as any).autoTable({
                    head: [Object.keys(data[0])],
                    body: data.map(d => Object.values(d)),
                });
            }

            doc.save(`${filename}.pdf`);
        } else {
            const ws = XLSX.utils.json_to_sheet(data);
            const wb = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(wb, ws, 'Data');
            XLSX.writeFile(wb, `${filename}.xlsx`);
        }
    }

    const handleYearExport = (year: number, format: 'pdf' | 'excel') => {
        const program = programsByYear.find(p => p.year === year);
        if (!program) return;
        
        const allStudents = program.schoolSurveys.flatMap(s => s.students.map(st => ({
            School: s.schoolName,
            Name: st.name,
            Age: st.age,
            Gender: st.gender,
            Address: st.address,
            Result: st.result,
        })));
        
        exportData(allStudents, `TAS_Report_${year}`, format);
    }

    const handleSurveyExport = (survey: TASSchoolSurvey, format: 'pdf' | 'excel') => {
        const students = survey.students.map(st => ({
            Name: st.name,
            Age: st.age,
            Gender: st.gender,
            Address: st.address,
            Result: st.result,
        }));
         exportData(students, `TAS_Survey_${survey.schoolName}`, format, survey);
    }

    const handlePositiveCaseExport = (dataType: 'positive-forms' | 'nbs-positive' | 'table-7', format: 'pdf' | 'excel') => {
        // This is a placeholder for future implementation
        toast({ title: "Not Implemented", description: `Export for ${dataType} is not yet available.` });
    }

    return (
        <div className="flex-1 space-y-4 p-8 pt-6">
            <div className="flex items-center gap-4">
                <Button variant="default" size="lg" className="h-12 w-12 p-0" onClick={() => router.back()}>
                    <ArrowLeft className="h-6 w-6" />
                </Button>
                <div>
                    <h2 className="text-3xl font-bold tracking-tight">TAS Program Register</h2>
                    <p className="text-muted-foreground">Manage Transmission Assessment Surveys.</p>
                </div>
            </div>

             <Card>
                <CardHeader>
                    <CardTitle>Positive Case Reports</CardTitle>
                    <CardDescription>Download consolidated reports for positive cases across all surveys.</CardDescription>
                </CardHeader>
                <CardContent className="flex flex-wrap gap-2">
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild><Button variant="outline"><Download className="mr-2"/>Positive Forms</Button></DropdownMenuTrigger>
                        <DropdownMenuContent>
                            <DropdownMenuItem onClick={() => handlePositiveCaseExport('positive-forms', 'pdf')}><FileText className="mr-2"/>PDF</DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handlePositiveCaseExport('positive-forms', 'excel')}><FileSpreadsheet className="mr-2"/>Excel</DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild><Button variant="outline"><Download className="mr-2"/>NBS Positive List</Button></DropdownMenuTrigger>
                        <DropdownMenuContent>
                            <DropdownMenuItem onClick={() => handlePositiveCaseExport('nbs-positive', 'pdf')}><FileText className="mr-2"/>PDF</DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handlePositiveCaseExport('nbs-positive', 'excel')}><FileSpreadsheet className="mr-2"/>Excel</DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild><Button variant="outline" disabled><Download className="mr-2"/>Table No. 7</Button></DropdownMenuTrigger>
                        <DropdownMenuContent>
                            <DropdownMenuItem onClick={() => handlePositiveCaseExport('table-7', 'pdf')}><FileText className="mr-2"/>PDF</DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handlePositiveCaseExport('table-7', 'excel')}><FileSpreadsheet className="mr-2"/>Excel</DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                </CardContent>
             </Card>

            <Card>
                <CardHeader>
                    <div className="flex justify-between items-center">
                        <CardTitle>School Surveys</CardTitle>
                        <Button onClick={() => { setEditingSurvey(null); setShowSchoolSurveyForm(true);}}><PlusCircle className="mr-2"/>Add School Survey</Button>
                    </div>
                </CardHeader>
                <CardContent>
                    <Accordion type="multiple" className="w-full space-y-4" defaultValue={programsByYear.length > 0 ? [String(programsByYear[0].year)] : []}>
                        {programsByYear.map(program => (
                            <AccordionItem value={String(program.year)} key={program.year}>
                                <div className="flex items-center bg-muted/50 px-4 rounded-t-lg border">
                                    <AccordionTrigger className="text-2xl font-bold flex-1 py-4 hover:no-underline">{program.year} Surveys</AccordionTrigger>
                                     <DropdownMenu>
                                        <DropdownMenuTrigger asChild><Button variant="ghost" size="icon"><MoreHorizontal/></Button></DropdownMenuTrigger>
                                        <DropdownMenuContent>
                                            <DropdownMenuItem onClick={() => handleYearExport(program.year, 'pdf')}><FileText className="mr-2"/>Download Year PDF</DropdownMenuItem>
                                            <DropdownMenuItem onClick={() => handleYearExport(program.year, 'excel')}><FileSpreadsheet className="mr-2"/>Download Year Excel</DropdownMenuItem>
                                        </DropdownMenuContent>
                                    </DropdownMenu>
                                </div>
                                <AccordionContent className="p-4 border border-t-0 rounded-b-lg">
                                    <div className="space-y-4">
                                        {program.schoolSurveys.map(survey => (
                                            <Card key={survey.id}>
                                                <CardHeader>
                                                    <div className="flex justify-between items-start">
                                                        <div>
                                                            <CardTitle>{survey.schoolName}</CardTitle>
                                                            <CardDescription>Date: {format(parseISO(survey.surveyDate), 'dd MMM, yyyy')}</CardDescription>
                                                        </div>
                                                         <div className="flex gap-1">
                                                            <Button size="sm" variant="outline" onClick={() => setAddingStudentTo(survey)}><PlusCircle className="mr-2"/>Add Student</Button>
                                                            <DropdownMenu>
                                                                <DropdownMenuTrigger asChild><Button variant="ghost" size="icon"><MoreHorizontal/></Button></DropdownMenuTrigger>
                                                                <DropdownMenuContent>
                                                                    <DropdownMenuItem onClick={() => {setEditingSurvey(survey); setShowSchoolSurveyForm(true);}}><Edit className="mr-2"/>Edit Survey</DropdownMenuItem>
                                                                    <DropdownMenuItem onClick={() => handleSurveyExport(survey, 'pdf')}><FileText className="mr-2"/>Download PDF</DropdownMenuItem>
                                                                    <DropdownMenuItem onClick={() => handleSurveyExport(survey, 'excel')}><FileSpreadsheet className="mr-2"/>Download Excel</DropdownMenuItem>
                                                                    <DropdownMenuItem onClick={() => handleDeleteSurvey(survey.id)} className="text-destructive"><Trash2 className="mr-2"/>Delete Survey</DropdownMenuItem>
                                                                </DropdownMenuContent>
                                                            </DropdownMenu>
                                                         </div>
                                                    </div>
                                                </CardHeader>
                                                <CardContent>
                                                    <Accordion type="multiple" className="w-full">
                                                        {survey.students.map(student => (
                                                             <AccordionItem value={student.id} key={student.id} className="border-b-0">
                                                                <AccordionTrigger className="p-2 hover:bg-muted rounded-md hover:no-underline">
                                                                    <div className="flex justify-between w-full items-start text-left gap-4">
                                                                        <div className="flex-1">
                                                                            <p className="font-semibold">{student.name} ({student.age}, {student.gender})</p>
                                                                            <p className="text-xs text-muted-foreground">{student.address}</p>
                                                                        </div>
                                                                        <Badge variant={student.result === 'Positive' ? 'destructive' : 'secondary'}>{student.result}</Badge>
                                                                    </div>
                                                                </AccordionTrigger>
                                                                <AccordionContent className="p-2">
                                                                    <div className="px-4 py-2 border rounded-md">
                                                                         <div className="flex justify-end gap-2 mb-2">
                                                                            <Button variant="ghost" size="sm" onClick={() => setEditingStudent({surveyId: survey.id, student: student})}>Edit</Button>
                                                                            <Button variant="ghost" size="sm" className="text-destructive" onClick={() => handleDeleteStudent(survey.id, student.id)}>Delete</Button>
                                                                        </div>
                                                                        {student.result === 'Positive' ? (
                                                                            <div className="bg-destructive/10 p-3 rounded-md space-y-4">
                                                                                <p className="font-bold text-destructive">Action Required:</p>
                                                                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-2">
                                                                                    <Link href={{ pathname: '/filaria-positive-form', query: { studentId: student.id, surveyId: survey.id } }} className="w-full">
                                                                                         <Button variant="destructive" size="sm" className="w-full"><FileText className="mr-2"/>Fill Positive Patient Form</Button>
                                                                                    </Link>
                                                                                     <Link href={{ pathname: '/table-7-form', query: { studentId: student.id, surveyId: survey.id } }} className="w-full">
                                                                                        <Button size="sm" variant="outline" className="w-full"><CheckCheck className="mr-2"/>Generate Table No. 7 Form</Button>
                                                                                    </Link>
                                                                                </div>
                                                                                <Separator/>
                                                                                <div className="space-y-2">
                                                                                    <p className="font-bold">NBS (Night Blood Slide)</p>
                                                                                    {editingNbsFor === student.id ? (
                                                                                         <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                                                            <div className="space-y-1">
                                                                                                <FormLabel>NBS Collected?</FormLabel>
                                                                                                <Select value={student.nbsCollected} onValueChange={v => handleStudentNbsChange(survey.id, student.id, 'nbsCollected', v as string)}>
                                                                                                    <SelectTrigger><SelectValue placeholder="Select Status"/></SelectTrigger>
                                                                                                    <SelectContent><SelectItem value="Yes">Yes</SelectItem><SelectItem value="No">No</SelectItem></SelectContent>
                                                                                                </Select>
                                                                                            </div>
                                                                                            {student.nbsCollected === 'Yes' && (
                                                                                                <div className="space-y-1">
                                                                                                    <FormLabel>NBS Result</FormLabel>
                                                                                                    <Select value={student.nbsResult} onValueChange={v => handleStudentNbsChange(survey.id, student.id, 'nbsResult', v as string)}>
                                                                                                        <SelectTrigger><SelectValue placeholder="Select Result"/></SelectTrigger>
                                                                                                        <SelectContent><SelectItem value="Positive">Positive</SelectItem><SelectItem value="Negative">Negative</SelectItem><SelectItem value="Pending">Pending</SelectItem></SelectContent>
                                                                                                    </Select>
                                                                                                </div>
                                                                                            )}
                                                                                        </div>
                                                                                    ) : (
                                                                                        <div className="flex items-center gap-2">
                                                                                             <Badge variant={student.nbsResult === 'Positive' ? 'destructive' : 'secondary'}>
                                                                                                NBS {student.nbsResult || (student.nbsCollected ? 'Collected' : 'Not Collected')}
                                                                                            </Badge>
                                                                                            <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => setEditingNbsFor(student.id)}><Edit className="h-3 w-3"/></Button>
                                                                                        </div>
                                                                                    )}
                                                                                </div>
                                                                                <Separator/>
                                                                                <div className="flex justify-between items-center">
                                                                                    <p className="font-bold">Family Members:</p>
                                                                                    <Button size="sm" variant="outline" onClick={() => setAddingFamilyTo({surveyId: survey.id, studentId: student.id})}>Add Family Member</Button>
                                                                                </div>
                                                                                 {(student.familyMembers || []).map(member => (
                                                                                    <div key={member.id} className="text-xs p-2 border-b grid grid-cols-4 gap-2 items-center">
                                                                                        <span>{member.name} ({member.age}, {member.gender})</span>
                                                                                        <Badge variant={member.nbsCollected === 'Yes' ? 'default' : 'outline'}>{member.nbsCollected || 'N/A'}</Badge>
                                                                                        <Badge variant={member.nbsResult === 'Positive' ? 'destructive' : (member.nbsResult === 'Negative' ? 'secondary' : 'default')}>{member.nbsResult || 'N/A'}</Badge>
                                                                                        <div className="text-right">
                                                                                            <Button size="icon" variant="ghost" onClick={() => setEditingFamilyMember({surveyId: survey.id, studentId: student.id, member})}><Edit className="h-3 w-3"/></Button>
                                                                                        </div>
                                                                                    </div>
                                                                                ))}
                                                                                <div className="mt-2">
                                                                                    <p className="font-bold">Kit Photos:</p>
                                                                                     <div className="flex gap-2 flex-wrap">
                                                                                        {(student.photos || []).map(photo => <Image key={photo.id} src={photo.dataUrl} alt={photo.caption || ''} width={64} height={64} className="rounded-md"/>)}
                                                                                        <Button size="icon" variant="outline"><ImageIcon/></Button>
                                                                                    </div>
                                                                                </div>
                                                                            </div>
                                                                        ) : <p className="text-muted-foreground p-3 text-center">No additional actions for negative result.</p>}
                                                                    </div>
                                                                </AccordionContent>
                                                             </AccordionItem>
                                                        ))}
                                                    </Accordion>
                                                </CardContent>
                                            </Card>
                                        ))}
                                    </div>
                                </AccordionContent>
                            </AccordionItem>
                        ))}
                    </Accordion>
                </CardContent>
            </Card>

            <Dialog open={showSchoolSurveyForm} onOpenChange={setShowSchoolSurveyForm}>
                <SchoolSurveyForm onSave={handleSaveSchoolSurvey} onCancel={() => { setShowSchoolSurveyForm(false); setEditingSurvey(null);}} surveyToEdit={editingSurvey} />
            </Dialog>

            {addingStudentTo && (
                <Dialog open={!!addingStudentTo} onOpenChange={() => setAddingStudentTo(null)}>
                    <StudentForm onSave={(student) => handleSaveStudent(addingStudentTo.id, student)} onCancel={() => setAddingStudentTo(null)} />
                </Dialog>
            )}

            {editingStudent && (
                 <Dialog open={!!editingStudent} onOpenChange={() => setEditingStudent(null)}>
                    <StudentForm onSave={(student) => handleSaveStudent(editingStudent.surveyId, student)} onCancel={() => setEditingStudent(null)} studentToEdit={editingStudent.student} />
                </Dialog>
            )}

            {addingFamilyTo && (
                 <Dialog open={!!addingFamilyTo} onOpenChange={() => setAddingFamilyTo(null)}>
                    <FamilyMemberForm onSave={(member) => handleSaveFamilyMember(addingFamilyTo.surveyId, addingFamilyTo.studentId, member)} onCancel={() => setAddingFamilyTo(null)} />
                </Dialog>
            )}
             {editingFamilyMember && (
                <Dialog open={!!editingFamilyMember} onOpenChange={() => setEditingFamilyMember(null)}>
                    <FamilyMemberForm onSave={(member) => handleSaveFamilyMember(editingFamilyMember.surveyId, editingFamilyMember.studentId, member)} onCancel={() => setEditingFamilyMember(null)} memberToEdit={editingFamilyMember.member} />
                </Dialog>
            )}
        </div>
    );
}
