"use client";

import React, { useState, useEffect, useMemo, lazy, Suspense } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import type { Patient } from '@/lib/types';
import { PlusCircle, Trash2, ArrowLeft, Edit, Eye, Search, FileDown, FileText, FileSpreadsheet, X } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { AlertDialog, AlertDialogTrigger, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogCancel, AlertDialogAction } from '@/components/ui/alert-dialog';
import { useAppContext } from '@/context/app-context';
import SetupScreen from '@/components/setup-screen';
import { Skeleton } from '@/components/ui/skeleton';
import { Input } from '@/components/ui/input';
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem } from '@/components/ui/dropdown-menu';
import { format, parseISO, differenceInYears } from 'date-fns';
import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import 'jspdf-autotable';

const TBPatientForm = lazy(() => import('@/components/tb-patient-form').then(module => ({ default: module.TBPatientForm })));
const PatientDetailsDialog = lazy(() => import('@/components/patient-details-dialog').then(module => ({ default: module.PatientDetailsDialog })));

export default function OldTBPatientsPage() {
  const { settings, isInitialSetup, updateTbPatients } = useAppContext();
  const [patients, setPatients] = useState<Patient[]>([]);
  const [isDataLoaded, setIsDataLoaded] = useState(false);
  const [showPatientForm, setShowPatientForm] = useState(false);
  const [editingPatient, setEditingPatient] = useState<Patient | null>(null);
  const [viewingPatient, setViewingPatient] = useState<Patient | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const { toast } = useToast();
  const router = useRouter();

  useEffect(() => {
    setPatients(settings.tbPatients || []);
    setIsDataLoaded(true);
  }, [settings.tbPatients]);

  const oldTbPatients = useMemo(() => {
    if (!patients) return [];
    return patients.filter(p => p.patientType === 'Old').sort((a, b) => a.name.localeCompare(b.name));
  }, [patients]);
  
  const filteredPatients = useMemo(() => {
    if (!searchTerm) return oldTbPatients;
    const lowercasedFilter = searchTerm.toLowerCase();
    return oldTbPatients.filter(p =>
      p.name.toLowerCase().includes(lowercasedFilter) ||
      (p.address && p.address.toLowerCase().includes(lowercasedFilter)) ||
      (p.mobile && p.mobile.includes(lowercasedFilter))
    );
  }, [oldTbPatients, searchTerm]);

  const handleFormSubmit = (patientData: Omit<Patient, "id" | "records" | "createdAt" | "caseId">) => {
    const allPatients = settings.tbPatients || [];
    if (editingPatient) {
        updateTbPatients(allPatients.map(p => p.id === editingPatient.id ? { ...editingPatient, ...patientData, patientType: 'Old' } as Patient : p));
        toast({ title: "Success", description: "TB record updated." });
    } else {
        const newPatient: Patient = {
            ...patientData,
            id: `tb-old-${Date.now()}`,
            patientType: 'Old',
            createdAt: new Date().toISOString(),
            disease: 'TB',
        } as Patient;
        updateTbPatients([newPatient, ...allPatients]);
        toast({ title: "Old TB Case Added", description: `${newPatient.name} has been added to the list.` });
    }
    setShowPatientForm(false);
    setEditingPatient(null);
  };
  
  const handleEdit = (patient: Patient) => {
    setEditingPatient(patient);
    setShowPatientForm(true);
  };

  const handleDelete = (patientId: string) => {
    updateTbPatients((settings.tbPatients || []).filter(p => p.id !== patientId));
    toast({ title: "Record Deleted", description: "The patient record has been removed.", variant: "destructive" });
  };
  
  const handleExport = (formatType: 'csv' | 'pdf') => {
    if (filteredPatients.length === 0) {
      toast({ variant: "destructive", title: "No Data", description: "There are no patients to export." });
      return;
    }
    const exportData = filteredPatients.map(p => ({
        'Sr. No': p.caseId || '-',
        'Detection Year': p.caseDetectionYear || (p.dateOfResult ? new Date(p.dateOfResult).getFullYear() : 'N/A'),
        'Name': p.name,
        'Age': p.ageAtIdentification ?? (p.dateOfBirth ? differenceInYears(new Date(), new Date(p.dateOfBirth)) : 'N/A'),
        'Gender': p.gender || 'N/A',
        'Address': p.address,
        'Mobile': p.mobile || 'N/A',
        'Treatment Start': p.treatmentStartDate ? format(new Date(p.treatmentStartDate), 'dd-MM-yyyy') : 'N/A',
        'Treatment End': p.rftDate ? format(new Date(p.rftDate), 'dd-MM-yyyy') : 'N/A',
        'Status': p.status,
    }));

    const title = `Old TB Patient List`;
    const filename = `Old_TB_Patient_List`;
    
    if (formatType === 'pdf') {
        const doc = new jsPDF({ orientation: 'landscape' });
        doc.text(title, 14, 15);
        (doc as any).autoTable({
            head: [Object.keys(exportData[0]).map(h => h.toUpperCase())],
            body: exportData.map(Object.values),
            startY: 20,
            theme: 'grid',
        });
        doc.save(`${filename}.pdf`);
    } else if (formatType === 'csv') {
        const worksheet = XLSX.utils.json_to_sheet(exportData);
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, "Old TB Patients");
        XLSX.writeFile(workbook, `${filename}.csv`);
    }
    toast({ title: "Export Successful", description: `Data exported as ${formatType.toUpperCase()}.` });
  };

  if (isInitialSetup) {
    return <SetupScreen />;
  }

  if (!isDataLoaded) {
    return (
        <div className="flex-1 space-y-4 p-8 pt-6">
            <Skeleton className="h-12 w-1/2"/>
            <Card><CardHeader><Skeleton className="h-8 w-1/4"/></CardHeader><CardContent><Skeleton className="h-20 w-full"/></CardContent></Card>
            <Card><CardHeader><Skeleton className="h-8 w-1/4"/></CardHeader><CardContent><Skeleton className="h-40 w-full"/></CardContent></Card>
        </div>
    );
  }
  
  return (
    <div className="flex-1 space-y-4 p-8 pt-6">
      <div className="flex items-center justify-between space-y-2">
        <div className="flex items-center gap-4">
            <Button variant="default" size="lg" className="h-12 w-12 p-0" onClick={() => router.push('/tb-register')}>
                <ArrowLeft className="h-6 w-6" />
            </Button>
            <h2 className="text-3xl font-bold tracking-tight">TB Old Patient List</h2>
        </div>
      </div>

       <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <div>
              <CardTitle>{editingPatient ? 'Edit Patient' : 'Add Old TB Patient'}</CardTitle>
              <CardDescription>
                {editingPatient ? 'Update the details for the existing patient.' : 'Add a new old TB patient to the list.'}
              </CardDescription>
            </div>
            <Button onClick={() => { setEditingPatient(null); setShowPatientForm(!showPatientForm); }}>
              {showPatientForm ? <X className="mr-2" /> : <PlusCircle className="mr-2" />}
              {showPatientForm ? 'Close Form' : 'Add Patient'}
            </Button>
          </div>
        </CardHeader>
        {showPatientForm && (
          <CardContent>
            <Suspense fallback={<div>Loading form...</div>}>
                <TBPatientForm
                open={showPatientForm}
                onOpenChange={(isOpen) => {
                    if (!isOpen) {
                        setEditingPatient(null);
                        setShowPatientForm(false);
                    }
                }}
                onSubmit={handleFormSubmit}
                faliyas={settings.faliyas || []}
                patientToEdit={editingPatient}
                isOldPatientForm={true}
                />
            </Suspense>
          </CardContent>
        )}
      </Card>
      
       <Card>
        <CardHeader>
          <CardTitle>Search & Export</CardTitle>
          <div className="flex flex-col md:flex-row gap-4 mt-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
              <Input
                placeholder="Search by name, address, or mobile..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
             <DropdownMenu>
              <DropdownMenuTrigger asChild>
                  <Button variant="outline" className="w-full md:w-auto">
                      <FileDown className="mr-2"/> Export List
                  </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                  <DropdownMenuItem onClick={() => handleExport('pdf')}><FileText className="mr-2"/>Export as PDF</DropdownMenuItem>
                  <DropdownMenuItem onClick={() => handleExport('csv')}><FileSpreadsheet className="mr-2"/>Export as CSV</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Detection Year</TableHead>
                <TableHead>Age</TableHead>
                <TableHead>Treatment Start</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredPatients.length > 0 ? (
                filteredPatients.map(p => (
                  <TableRow key={p.id}>
                    <TableCell className="font-medium cursor-pointer hover:underline" onClick={() => setViewingPatient(p)}>
                      {p.name}
                    </TableCell>
                    <TableCell>{p.caseDetectionYear || (p.dateOfResult ? new Date(p.dateOfResult).getFullYear() : 'N/A')}</TableCell>
                    <TableCell>{p.ageAtIdentification ?? (p.dateOfBirth ? differenceInYears(new Date(), new Date(p.dateOfBirth)) : 'N/A')}</TableCell>
                    <TableCell>{p.treatmentStartDate ? format(new Date(p.treatmentStartDate), 'dd-MM-yyyy') : 'N/A'}</TableCell>
                    <TableCell>{p.status}</TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="icon" onClick={() => setViewingPatient(p)}><Eye/></Button>
                      <Button variant="ghost" size="icon" onClick={() => handleEdit(p)}><Edit/></Button>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button variant="ghost" size="icon" className="text-destructive"><Trash2/></Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader><AlertDialogTitle>Are you sure?</AlertDialogTitle><AlertDialogDescription>This will permanently delete the record for {p.name}.</AlertDialogDescription></AlertDialogHeader>
                          <AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel><AlertDialogAction onClick={() => handleDelete(p.id)}>Delete</AlertDialogAction></AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={6} className="text-center h-24">No old TB patients found.</TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
       </Card>
      
       {viewingPatient && (
            <Suspense fallback={null}>
                <PatientDetailsDialog
                patient={viewingPatient}
                open={!!viewingPatient}
                onOpenChange={(isOpen) => {
                    if(!isOpen) setViewingPatient(null);
                }}
                />
            </Suspense>
       )}
    </div>
  );
}