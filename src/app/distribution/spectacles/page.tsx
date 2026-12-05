
"use client";

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import type { SpectacleBeneficiary } from '@/lib/types';
import { format, differenceInYears, isValid, parseISO } from 'date-fns';
import { PlusCircle, Trash2, X, ArrowLeft, Save, Edit, Eye, Download } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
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
import { Dialog, DialogContent, DialogHeader, DialogTitle as DialogTitleModal } from '@/components/ui/dialog';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import * as XLSX from 'xlsx';
import Image from 'next/image';
import { Separator } from '@/components/ui/separator';
import { SpectaclesForm } from '@/components/spectacles-form';
import { useAppContext } from '@/context/app-context';
import { Skeleton } from '@/components/ui/skeleton';

export default function SpectaclesPage() {
  const { settings, updateSpectacleBeneficiaries } = useAppContext();
  const [beneficiaries, setBeneficiaries] = useState<SpectacleBeneficiary[]>(settings.spectacleBeneficiaries || []);
  const [isDataLoaded, setIsDataLoaded] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingBeneficiary, setEditingBeneficiary] = useState<SpectacleBeneficiary | null>(null);
  const [viewingBeneficiary, setViewingBeneficiary] = useState<SpectacleBeneficiary | null>(null);

  const { toast } = useToast();
  const router = useRouter();

  useEffect(() => {
    setBeneficiaries(settings.spectacleBeneficiaries || []);
    setIsDataLoaded(true);
  }, [settings.spectacleBeneficiaries]);

  const updateAndSaveBeneficiaries = (newBeneficiaries: SpectacleBeneficiary[]) => {
      setBeneficiaries(newBeneficiaries);
      updateSpectacleBeneficiaries(newBeneficiaries);
  }

  const reCalculateSrNos = (beneficiaryList: SpectacleBeneficiary[]): SpectacleBeneficiary[] => {
    const sortedByDate = beneficiaryList.sort((a, b) => new Date(a.distributionDate).getTime() - new Date(b.distributionDate).getTime());
    return sortedByDate.map((b, index) => ({ ...b, srNo: index + 1 }));
  };
  
  const sortedBeneficiaries = useMemo(() => {
    if (!beneficiaries) return [];
    return reCalculateSrNos([...beneficiaries]);
  }, [beneficiaries]);


  const handleMasterSave = () => {
    toast({
      title: "Data Synced",
      description: "All Spectacles Distribution data is saved automatically.",
    });
  };

  const handleFormSubmit = (data: Omit<SpectacleBeneficiary, 'id' | 'srNo'>) => {
    if (editingBeneficiary) {
        updateAndSaveBeneficiaries((beneficiaries || []).map(b => b.id === editingBeneficiary.id ? { ...editingBeneficiary, ...data } : b));
        toast({ title: "Success", description: "Beneficiary record updated." });
    } else {
        const newBeneficiary: Omit<SpectacleBeneficiary, 'srNo'> = {
            ...data,
            id: `sp-${Date.now()}`,
        };
        updateAndSaveBeneficiaries([...(beneficiaries || []), newBeneficiary as SpectacleBeneficiary]);
        toast({ title: "Beneficiary Added", description: `${(newBeneficiary as SpectacleBeneficiary).name} has been added.` });
    }
    setShowForm(false);
    setEditingBeneficiary(null);
  }

  const handleDelete = (id: string) => {
    updateAndSaveBeneficiaries((beneficiaries || []).filter(b => b.id !== id));
    toast({ title: "Record Deleted", description: "The beneficiary record has been removed.", variant: "destructive" });
  };
  
  const handleEdit = (beneficiary: SpectacleBeneficiary) => {
    setEditingBeneficiary(beneficiary);
    setShowForm(true);
  };
  
   const handleExport = (formatType: 'pdf' | 'csv') => {
        if (sortedBeneficiaries.length === 0) {
            toast({ variant: "destructive", title: "No Data", description: "There is no data to export." });
            return;
        }

        const doc = new jsPDF();
        const pageHeight = doc.internal.pageSize.getHeight();
        const tableColumn = ["Sr. No", "Name", "Age", "Gender", "Faliya", "Mobile", "Distribution Date"];
        const tableRows = sortedBeneficiaries.map(b => [
            b.srNo,
            b.name,
            differenceInYears(new Date(b.distributionDate), new Date(b.dateOfBirth)),
            b.gender,
            b.faliya,
            b.mobile,
            format(new Date(b.distributionDate), 'dd-MM-yyyy')
        ]);
        
        doc.text("Spectacles Distribution Report", 14, 15);
        (doc as any).autoTable({
            head: [tableColumn],
            body: tableRows,
            startY: 20,
        });

        const footerText = "Generated By - AAM's Health Track Pro Application";
        doc.setFontSize(8);
        doc.text(footerText, doc.internal.pageSize.getWidth() - 15, pageHeight - 10, { align: 'right' });
        
        doc.save(`Spectacles_Distribution.pdf`);
    };

  if (!isDataLoaded) {
    return (
        <div className="flex-1 space-y-4 p-8 pt-6">
            <Skeleton className="h-12 w-1/2"/>
            <Card><CardHeader><Skeleton className="h-8 w-1/4"/></CardHeader><CardContent><Skeleton className="h-40 w-full"/></CardContent></Card>
        </div>
    );
  }

  return (
    <div className="flex-1 space-y-4 p-8 pt-6">
      <div className="flex items-center justify-between space-y-2">
        <div className="flex items-center gap-4">
            <Button variant="default" size="lg" className="h-12 w-12 p-0 border-2 border-primary-foreground/50 shadow-lg" onClick={() => router.push('/distribution')}>
                <ArrowLeft className="h-6 w-6" />
            </Button>
            <h2 className="text-3xl font-bold tracking-tight">Spectacles Distribution</h2>
        </div>
        <Button size="lg" className="text-lg font-bold" onClick={handleMasterSave}>
            <Save className="mr-2 h-6 w-6" />
            Master Save
        </Button>
      </div>

      {showForm ? (
           <Card>
                <CardHeader className="flex flex-row items-start justify-between">
                    <div>
                        <CardTitle>{editingBeneficiary ? 'Edit Beneficiary' : 'Add New Beneficiary'}</CardTitle>
                        <CardDescription>
                            Enter details for the spectacles beneficiary.
                        </CardDescription>
                    </div>
                    <Button variant="ghost" size="icon" onClick={() => { setShowForm(false); setEditingBeneficiary(null); }}>
                        <X className="h-4 w-4" />
                    </Button>
                </CardHeader>
                <CardContent>
                    <SpectaclesForm 
                        onSubmit={handleFormSubmit} 
                        onFinished={() => {setShowForm(false); setEditingBeneficiary(null)}} 
                        beneficiaryToEdit={editingBeneficiary}
                        faliyas={settings.faliyas || []}
                    />
                </CardContent>
            </Card>
      ) : (
        <Card>
            <CardHeader>
                <div className="flex justify-between items-center">
                    <div>
                        <CardTitle>Beneficiary List</CardTitle>
                        <CardDescription>A log of all beneficiaries who received spectacles.</CardDescription>
                    </div>
                    <div className="flex gap-2">
                        <Button onClick={() => handleExport('pdf')}>Download PDF</Button>
                        <Button onClick={() => setShowForm(true)}>
                            <PlusCircle className="mr-2" /> Add Beneficiary
                        </Button>
                    </div>
                </div>
            </CardHeader>
            <CardContent>
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Sr. No</TableHead>
                            <TableHead>Name</TableHead>
                            <TableHead>Age</TableHead>
                            <TableHead>Distribution Date</TableHead>
                            <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {sortedBeneficiaries.length > 0 ? (
                            sortedBeneficiaries.map(b => (
                                <TableRow key={b.id}>
                                    <TableCell>{b.srNo}</TableCell>
                                    <TableCell 
                                        className="cursor-pointer hover:underline"
                                        onClick={() => setViewingBeneficiary(b)}
                                    >
                                        {b.name}
                                    </TableCell>
                                    <TableCell>{differenceInYears(new Date(b.distributionDate), new Date(b.dateOfBirth))}</TableCell>
                                    <TableCell>{format(new Date(b.distributionDate), 'dd-MM-yyyy')}</TableCell>
                                    <TableCell className="text-right">
                                        <Button variant="ghost" size="icon" onClick={() => setViewingBeneficiary(b)}><Eye/></Button>
                                        <Button variant="ghost" size="icon" onClick={() => handleEdit(b)}><Edit/></Button>
                                        <AlertDialog>
                                            <AlertDialogTrigger asChild>
                                                <Button variant="ghost" size="icon" className="text-destructive"><Trash2/></Button>
                                            </AlertDialogTrigger>
                                            <AlertDialogContent>
                                                <AlertDialogHeader><AlertDialogTitle>Are you sure?</AlertDialogTitle><AlertDialogDescription>This will permanently delete the record for {b.name}.</AlertDialogDescription></AlertDialogHeader>
                                                <AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel><AlertDialogAction onClick={() => handleDelete(b.id)}>Delete</AlertDialogAction></AlertDialogFooter>
                                            </AlertDialogContent>
                                        </AlertDialog>
                                    </TableCell>
                                </TableRow>
                            ))
                        ) : (
                            <TableRow><TableCell colSpan={5} className="text-center h-24">No beneficiaries recorded yet.</TableCell></TableRow>
                        )}
                    </TableBody>
                </Table>
            </CardContent>
        </Card>
      )}

      {viewingBeneficiary && (
        <Dialog open={!!viewingBeneficiary} onOpenChange={() => setViewingBeneficiary(null)}>
            <DialogContent className="max-w-2xl">
                <DialogHeader>
                    <DialogTitleModal>Beneficiary Details</DialogTitleModal>
                </DialogHeader>
                <div className="space-y-4 pt-4">
                    <h2 className="text-xl font-bold mt-2">{viewingBeneficiary.name}</h2>
                    <p className="text-muted-foreground">{differenceInYears(new Date(viewingBeneficiary.distributionDate), new Date(viewingBeneficiary.dateOfBirth))} years old</p>
                    <Separator />
                    <p><strong>Faliya:</strong> {viewingBeneficiary.faliya}</p>
                    <p><strong>Distribution Date:</strong> {format(new Date(viewingBeneficiary.distributionDate), 'PPP')}</p>
                     {viewingBeneficiary.distributionPhoto && (
                        <div className="space-y-2 pt-4">
                            <Separator />
                            <h3 className="font-semibold text-lg my-2 text-center">Distribution Photo</h3>
                            <div className="flex justify-center p-1 bg-white border border-black">
                                <Image src={viewingBeneficiary.distributionPhoto} alt={`Distribution for ${viewingBeneficiary.name}`} width={500} height={350} className="rounded-lg object-contain w-full h-auto" />
                            </div>
                        </div>
                    )}
                </div>
            </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
