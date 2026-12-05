
"use client";

import { useSearchParams, useRouter } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { useAppContext } from '@/context/app-context';
import type { Patient, TASSchoolSurvey, TASStudent } from '@/lib/types';
import { Loader } from '@/components/loader';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { FilariaPositivePatientForm } from '@/components/filaria-positive-patient-form';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Save, Download } from 'lucide-react';
import { useForm } from 'react-hook-form'; 
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { filariaPositiveSchema } from '@/components/filaria-positive-patient-form';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import { format, parseISO } from 'date-fns';
import { useToast } from '@/hooks/use-toast';
import { generateBlankTable7Pdf } from '@/lib/blank-pdf-forms';

type FormValues = z.infer<typeof filariaPositiveSchema>;

const generatePdf = (formData: FormValues) => {
    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();
    let y = 15;

    doc.setFontSize(16);
    doc.setFont("helvetica", "bold");
    doc.text("Filaria Positive Patient Form", pageWidth / 2, y, { align: 'center' });
    y += 8;
    doc.setFontSize(10);
    doc.text("Line list / Follow up of Micro Filaria positive patient", pageWidth / 2, y, { align: 'center' });
    y += 10;
    
    doc.setLineWidth(0.5);
    doc.line(10, y, pageWidth - 10, y);
    y+= 5;
    
    const addSection = (title: string, data: [string, string | undefined][]) => {
        if (y > 260) {
            doc.addPage();
            y = 15;
        }
        doc.setFontSize(12);
        doc.setFont("helvetica", "bold");
        doc.text(title, 14, y);
        y += 6;
        (doc as any).autoTable({
            startY: y,
            theme: 'grid',
            head: [['Field', 'Details']],
            body: data.filter(([, value]) => value), // Filter out empty values
            styles: { fontSize: 9 },
            headStyles: { fillColor: [240, 240, 240], textColor: 20, fontStyle: 'bold' },
            columnStyles: { 0: { cellWidth: 60, fontStyle: 'bold' } },
        });
        y = (doc as any).lastAutoTable.finalY + 10;
    }
    
    addSection("Personal Information", [
        ["Name", formData.name],
        ["Father's Name", formData.headOfFamily],
        ["Age / Gender", `${formData.age || 'N/A'} / ${formData.gender || 'N/A'}`],
        ["Contact", formData.contactNumber],
        ["Govt. ID", `${formData.govtIdType || ''}: ${formData.govtIdNumber || ''}`]
    ]);

    addSection("Address Information", [
        ["Current Address", formData.address],
        ["Native Address", formData.nativeAddress],
        ["AAM / HWC", formData.aamCentre],
        ["PHC", formData.phc],
        ["Village", formData.village],
    ]);
    
    addSection("Survey & MDA Details", [
        ["Duration of Stay", formData.stayDurationInDistrict],
        ["Date of Survey/NBS", formData.dateOfNbsOrSurvey ? format(parseISO(formData.dateOfNbsOrSurvey), 'PPP') : 'N/A'],
        ["Survey Type", formData.surveyType],
        ["Methodology", formData.surveyMethodology],
        ["MDA Consumed?", formData.mdaConsumption],
        ["MDA Frequency", formData.mdaConsumption === 'Yes' ? formData.mdaConsumptionFrequency : 'N/A'],
        ["Last MDA Year", formData.mdaConsumption === 'Yes' ? formData.mdaLastConsumptionYear : 'N/A'],
    ]);

    addSection("Treatment Details", [
        ["Treatment Provided?", formData.treatmentProvided],
        ["Initiation Date", formData.treatmentProvided === 'Yes' && formData.treatmentInitiationDate ? format(parseISO(formData.treatmentInitiationDate), 'PPP') : 'N/A'],
        ["Completion Date", formData.treatmentProvided === 'Yes' && formData.treatmentCompletionDate ? format(parseISO(formData.treatmentCompletionDate), 'PPP') : 'N/A'],
        ["Treatment Details", formData.treatmentProvided === 'Yes' ? formData.treatmentDetails : 'N/A'],
    ]);

    addSection("Follow-up Details", [
        ["6 Months Follow-up", formData.followUp6Months],
        ["6 Months Date", formData.followUp6Months === 'Yes' && formData.followUp6MonthsDate ? format(parseISO(formData.followUp6MonthsDate), 'PPP') : 'N/A'],
        ["6 Months Status", formData.followUp6Months === 'Yes' ? formData.followUp6MonthsStatus : 'N/A'],
        ["12 Months Follow-up", formData.followUp12Months],
        ["12 Months Date", formData.followUp12Months === 'Yes' && formData.followUp12MonthsDate ? format(parseISO(formData.followUp12MonthsDate), 'PPP') : 'N/A'],
        ["12 Months Status", formData.followUp12Months === 'Yes' ? formData.followUp12MonthsStatus : 'N/A'],
    ]);

    doc.save(`Filaria_Positive_${formData.name}.pdf`);
};


function FilariaPositiveFormContent() {
    const searchParams = useSearchParams();
    const router = useRouter();
    const { settings, updateSettings, updateFilariaPatients } = useAppContext();
    const [patient, setPatient] = useState<Partial<Patient & TASStudent> | null>(null);
    const { toast } = useToast();

    const studentId = searchParams.get('studentId');
    const surveyId = searchParams.get('surveyId');
    const patientId = searchParams.get('patientId');

    const form = useForm<FormValues>({
        resolver: zodResolver(filariaPositiveSchema),
        defaultValues: {},
    });

    useEffect(() => {
        let initialData: Partial<Patient & TASStudent & FormValues> = {
            village: settings.aamCentreName,
            phc: settings.phcName,
            aamCentre: settings.aamCentreName,
            address: '',
            headOfFamily: '',
            familyMembers: [],
        };

        if (studentId && surveyId) {
            let foundStudent: TASStudent | undefined;
            for (const program of settings.tasPrograms || []) {
                const foundSurvey = program.schoolSurveys.find(s => s.id === surveyId);
                if (foundSurvey) {
                    foundStudent = foundSurvey.students.find(s => s.id === studentId);
                    if (foundStudent) break;
                }
            }

            if (foundStudent) {
                initialData = {
                    ...initialData,
                    ...foundStudent,
                    name: foundStudent.name,
                    age: foundStudent.age,
                    gender: foundStudent.gender,
                    address: foundStudent.address,
                };
            }
        } else if (patientId) {
            const foundPatient = (settings.filariaPatients || []).find(p => p.id === patientId);
            if (foundPatient) {
                 initialData = {
                    ...initialData,
                    ...foundPatient,
                    name: foundPatient.name,
                    age: foundPatient.ageAtIdentification,
                    gender: foundPatient.gender,
                    address: foundPatient.address,
                    headOfFamily: foundPatient.headOfFamily,
                    contactNumber: foundPatient.mobile,
                };
            }
        }
        setPatient(initialData);
        form.reset(initialData);
    }, [studentId, surveyId, patientId, settings, form]);

    const handleSave = (data: FormValues) => {
        if (studentId && surveyId) {
            let programs = [...(settings.tasPrograms || [])];
            let updated = false;
            programs.forEach(p => {
                p.schoolSurveys.forEach(survey => {
                    if (survey.id === surveyId) {
                        survey.students = survey.students.map(student => {
                            if (student.id === studentId) {
                                updated = true;
                                return { ...student, ...data, filariaPositiveFormFilled: true };
                            }
                            return student;
                        });
                    }
                });
            });
            if (updated) {
                updateSettings({ ...settings, tasPrograms: programs });
                toast({ title: 'Form Saved', description: 'The Filaria Positive form has been marked as completed.' });
            }
        } else if (patientId) {
            const filariaPatients = [...(settings.filariaPatients || [])];
            const patientIndex = filariaPatients.findIndex(p => p.id === patientId);
            if (patientIndex > -1) {
                const updatedPatient = {
                    ...filariaPatients[patientIndex],
                    ...data,
                    filariaPositiveFormFilled: true,
                };
                const updatedPatients = filariaPatients.map(p => p.id === patientId ? updatedPatient : p);
                updateFilariaPatients(updatedPatients);
                toast({ title: 'Form Saved', description: 'The Filaria Positive form has been marked as completed.' });
            }
        }
        router.back();
    };

    if (!patient) {
        return <Loader />;
    }
    
    const handleDownload = () => {
        generatePdf(form.getValues());
    };
    
    const handleDownloadBlankTable7 = () => {
        const doc = generateBlankTable7Pdf();
        doc.save(`Blank_Table-7.pdf`);
        toast({ title: 'Blank Table-7 Downloaded' });
    }

    return (
        <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
            <div className="flex items-center gap-4">
                <Button variant="default" size="lg" className="h-12 w-12 p-0" onClick={() => router.back()}>
                    <ArrowLeft className="h-6 w-6" />
                </Button>
                <div>
                    <h2 className="text-3xl font-bold tracking-tight">Filaria Positive Patient Form</h2>
                    <p className="text-muted-foreground">Line list / Follow up of Micro Filaria positive patient</p>
                </div>
            </div>

            <Card>
                 <CardHeader>
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                        <div>
                            <CardTitle>UT of Dadra and Nagar Haveli and Daman and Diu</CardTitle>
                            <CardDescription>National Vector Borne Disease Control Programme</CardDescription>
                        </div>
                         <div className="flex gap-2">
                             <Button onClick={handleDownloadBlankTable7} variant="secondary"><Download className="mr-2"/>Blank Table-7</Button>
                             <Button onClick={handleDownload} variant="outline"><Download className="mr-2"/>Download PDF</Button>
                        </div>
                    </div>
                </CardHeader>
                <CardContent>
                    <FilariaPositivePatientForm 
                        form={form}
                        patient={patient} 
                    />
                </CardContent>
                <CardFooter className="flex justify-end gap-2">
                    <Button variant="ghost" onClick={() => router.back()}>Cancel</Button>
                    <Button onClick={form.handleSubmit(handleSave)}><Save className="mr-2"/>Save Form</Button>
                </CardFooter>
            </Card>
        </div>
    );
}


export default function FilariaPositiveFormPage() {
    return (
        <Suspense fallback={<Loader />}>
            <FilariaPositiveFormContent />
        </Suspense>
    )
}
