
"use client";

import React, { useState, useMemo, useCallback, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowLeft, PlusCircle, Trash2, Edit, Save, FileDown, FileText, ChevronsUpDown, Check, MoreHorizontal, FileSpreadsheet, Eye, X } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useToast } from '@/hooks/use-toast';
import type { Patient, LPEPContact, Gender } from '@/lib/types';
import { format, differenceInYears, isValid, parseISO } from 'date-fns';
import { useAppContext } from '@/context/app-context';
import SetupScreen from '@/components/setup-screen';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import * as XLSX from 'xlsx';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Label } from '@/components/ui/label';
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem } from '@/components/ui/dropdown-menu';


const LPEPContactForm = ({ onSave, onCancel, contactToEdit }: { onSave: (data: Omit<LPEPContact, 'id' | 'srNo'>) => void, onCancel: () => void, contactToEdit?: LPEPContact | null }) => {
    const [name, setName] = useState(contactToEdit?.name || '');
    const [age, setAge] = useState<number | string>(contactToEdit?.age || '');
    const [gender, setGender] = useState<Gender>(contactToEdit?.gender || 'Male');
    const [doseStatus, setDoseStatus] = useState<LPEPContact['doseStatus']>(contactToEdit?.doseStatus || 'Rifampicin 600 Mg');
    const [otherReason, setOtherReason] = useState(contactToEdit?.otherReason || '');
    const [oldPatientYear, setOldPatientYear] = useState(contactToEdit?.oldPatientYear || '');
    const { toast } = useToast();

    const doseOptions: LPEPContact['doseStatus'][] = [
        'Rifampicin 150 Mg', 'Rifampicin 300 Mg', 'Rifampicin 450 Mg', 'Rifampicin 600 Mg', 
        'Refuse', 'Under 2 year', 'ANC', 'PNC', 'Already Contact', 'Out of Town', 
        'Unknown', 'Old Patient', 'Other'
    ];

    useEffect(() => {
        const numericAge = Number(age);
        if (!isNaN(numericAge) && numericAge > 0) {
            const nonDoseStatuses: LPEPContact['doseStatus'][] = ['Refuse', 'Under 2 year', 'ANC', 'PNC', 'Already Contact', 'Out of Town', 'Unknown', 'Old Patient', 'Other'];
            if (!nonDoseStatuses.includes(doseStatus)) {
                if (numericAge >= 2 && numericAge <= 5) {
                    setDoseStatus('Rifampicin 150 Mg');
                } else if (numericAge >= 6 && numericAge <= 8) {
                    setDoseStatus('Rifampicin 300 Mg');
                } else if (numericAge >= 9 && numericAge <= 14) {
                    setDoseStatus('Rifampicin 450 Mg');
                } else if (numericAge >= 15) {
                    setDoseStatus('Rifampicin 600 Mg');
                } else {
                    setDoseStatus('Under 2 year');
                }
            }
        }
    }, [age, doseStatus]);
    
    const handleSave = () => {
        if (!name || !age) {
            toast({ variant: 'destructive', title: 'Missing fields', description: 'Name and Age are required.' });
            return;
        }
        onSave({
            name,
            age: Number(age),
            gender,
            doseStatus,
            otherReason: doseStatus === 'Other' ? otherReason : undefined,
            oldPatientYear: doseStatus === 'Old Patient' ? oldPatientYear : undefined,
        });
    }

    return (
        <DialogContent>
            <DialogHeader>
                <DialogTitle>{contactToEdit ? 'Edit Contact' : 'Add New Contact'}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
                <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1"><Label>Name</Label><Input value={name} onChange={e => setName(e.target.value)} /></div>
                    <div className="space-y-1"><Label>Age</Label><Input type="number" value={age} onChange={e => setAge(e.target.value)} placeholder="Enter age in years"/></div>
                </div>
                <div className="space-y-1">
                    <Label>Gender</Label>
                    <Select value={gender} onValueChange={(v: Gender) => setGender(v)}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                            <SelectItem value="Male">Male</SelectItem>
                            <SelectItem value="Female">Female</SelectItem>
                            <SelectItem value="Other">Other</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
                <div className="space-y-1">
                    <Label>Dose / Status</Label>
                    <Select value={doseStatus} onValueChange={(v: LPEPContact['doseStatus']) => setDoseStatus(v)}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                            {doseOptions.map(opt => <SelectItem key={opt} value={opt}>{opt}</SelectItem>)}
                        </SelectContent>
                    </Select>
                </div>
                {doseStatus === 'Other' && (
                    <div className="space-y-1">
                        <Label>Specify Other Reason</Label>
                        <Input value={otherReason} onChange={e => setOtherReason(e.target.value)} />
                    </div>
                )}
                {doseStatus === 'Old Patient' && (
                    <div className="space-y-1">
                        <Label>Year of Treatment</Label>
                        <Input value={oldPatientYear} onChange={e => setOldPatientYear(e.target.value)} placeholder="Enter year, e.g., 2022" />
                    </div>
                )}
            </div>
            <DialogFooter>
                <Button variant="ghost" onClick={onCancel}>Cancel</Button>
                <Button onClick={handleSave}><Save className="mr-2"/>Save Contact</Button>
            </DialogFooter>
        </DialogContent>
    );
};


export default function LpepRegisterPage() {
    const router = useRouter();
    const { toast } = useToast();
    const { settings, updateLeprosyPatients, isInitialSetup } = useAppContext();
    
    const [activePatients, setActivePatients] = useState<Patient[]>([]);
    const [editingContact, setEditingContact] = useState<{patientId: string, contact: LPEPContact | null}>({patientId: '', contact: null});
    const [showContactForm, setShowContactForm] = useState(false);
    const [popoverOpen, setPopoverOpen] = useState(false);
    
    const leprosyPatients = useMemo(() => {
        return (settings.leprosyPatients || [])
            .filter(p => p.patientType !== 'Old')
            .sort((a,b) => new Date(b.dateOfResult).getTime() - new Date(a.dateOfResult).getTime());
    }, [settings.leprosyPatients]);

    const handleSelectPatient = (patientId: string) => {
        const patient = leprosyPatients.find(p => p.id === patientId);
        if (patient && !activePatients.some(p => p.id === patientId)) {
            setActivePatients(prev => [patient, ...prev]);
        }
        setPopoverOpen(false);
    };

    const handleRemovePatientFromList = (patientId: string) => {
        setActivePatients(prev => prev.filter(p => p.id !== patientId));
    };

    const handleSaveContact = (patientId: string, contactData: Omit<LPEPContact, 'id' | 'srNo'>) => {
        const patientToUpdate = leprosyPatients.find(p => p.id === patientId);
        if (!patientToUpdate) return;
        
        let updatedContacts;
        if (editingContact.contact) {
            updatedContacts = (patientToUpdate.lpepContacts || []).map(c => c.id === editingContact.contact!.id ? {...editingContact.contact, ...contactData} : c);
        } else {
            const newContact: LPEPContact = {
                ...contactData,
                id: `lpep-${Date.now()}`,
                srNo: ((patientToUpdate.lpepContacts || []).length) + 1,
            };
            updatedContacts = [...(patientToUpdate.lpepContacts || []), newContact];
        }

        const updatedPatient: Patient = { ...patientToUpdate, lpepContacts: updatedContacts };
        
        // Update main patient list in context
        updateLeprosyPatients(prevPatients => prevPatients.map(p => p.id === patientId ? updatedPatient : p));
        
        // Update local active patient list to reflect changes
        setActivePatients(prevActive => prevActive.map(p => p.id === patientId ? updatedPatient : p));
        
        setEditingContact({patientId: '', contact: null});
        setShowContactForm(false);
        toast({ title: 'Success', description: 'Contact has been saved.' });
    };
    
    const handleDeleteContact = (patientId: string, contactId: string) => {
        const patientToUpdate = leprosyPatients.find(p => p.id === patientId);
        if (!patientToUpdate) return;
        
        const updatedContacts = (patientToUpdate.lpepContacts || []).filter(c => c.id !== contactId);
        const updatedPatient: Patient = { ...patientToUpdate, lpepContacts: updatedContacts };
        
        updateLeprosyPatients(prevPatients => prevPatients.map(p => p.id === patientId ? updatedPatient : p));

        // Update active patient list
        setActivePatients(prevActive => prevActive.map(p => p.id === patientId ? updatedPatient : p));
        
        toast({ title: 'Contact Deleted', variant: 'destructive' });
    }
    
    const handleDownload = (format: 'pdf' | 'excel', patient: Patient) => {
        const headers = ['Sr. No', 'Name', 'Age', 'Gender', 'Dose / Status', 'Details'];
        const data = (patient.lpepContacts || []).map(c => ({
            'Sr. No': c.srNo,
            'Name': c.name,
            'Age': c.age,
            'Gender': c.gender,
            'Dose / Status': c.doseStatus,
            'Details': c.doseStatus === 'Old Patient' ? `Year: ${c.oldPatientYear || ''}` : c.doseStatus === 'Other' ? c.otherReason : ''
        }));
        
        const title = `LPEP Register for: ${patient.name}`;
        const filename = `LPEP_Register_${patient.name}`;

        if(format === 'pdf') {
            const doc = new jsPDF();
            doc.setFontSize(16);
            doc.text(title, 14, 22);
            doc.setFontSize(10);
            doc.text(`Faliya: ${patient.faliya}`, 14, 28);
            doc.text(`Diagnosis Date: ${format(parseISO(patient.dateOfResult), 'dd-MM-yyyy')}`, 14, 34);

            (doc as any).autoTable({
                startY: 40,
                head: [headers],
                body: data.map(row => Object.values(row)),
                theme: 'grid',
                headStyles: { fillColor: [22, 160, 133] },
            });

            doc.save(`${filename}.pdf`);
        } else { // Excel
            const worksheet = XLSX.utils.json_to_sheet(data, { header: headers });
            const workbook = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(workbook, worksheet, `LPEP_${patient.name}`);
            XLSX.writeFile(workbook, `${filename}.xlsx`);
        }
        
        toast({ title: "Export Successful", description: `${format.toUpperCase()} file has been downloaded.` });
    }

    if (isInitialSetup) {
        return <SetupScreen />;
    }

    return (
        <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
            <div className="flex items-center gap-4">
                <Button variant="default" size="lg" className="h-12 w-12 p-0" onClick={() => router.back()}>
                    <ArrowLeft className="h-6 w-6" />
                </Button>
                <div>
                    <h2 className="text-3xl font-bold tracking-tight">Leprosy Contact (LPEP) Register</h2>
                    <p className="text-muted-foreground">Manage Rifampicin administration to contacts of Leprosy patients.</p>
                </div>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>Select Index Case (Patient)</CardTitle>
                    <CardDescription>Search and select a leprosy patient to add them to the list below.</CardDescription>
                </CardHeader>
                <CardContent>
                     <Popover open={popoverOpen} onOpenChange={setPopoverOpen}>
                        <PopoverTrigger asChild>
                            <Button variant="outline" role="combobox" className="w-full md:w-1/2 justify-between">
                                {"Select a patient to add to the list..."}
                                <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                            </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-[--radix-popover-trigger-width] p-0">
                            <Command>
                                <CommandInput placeholder="Search patient by name or faliya..." />
                                <CommandList>
                                    <CommandEmpty>No active patients found.</CommandEmpty>
                                    <CommandGroup>
                                        {leprosyPatients.map((patient) => (
                                            <CommandItem
                                                key={patient.id}
                                                value={`${patient.name} ${patient.faliya}`}
                                                onSelect={() => handleSelectPatient(patient.id)}
                                            >
                                                <Check className={cn("mr-2 h-4 w-4", activePatients.some(p => p.id === patient.id) ? "opacity-100" : "opacity-0")}/>
                                                {patient.name} ({patient.faliya})
                                            </CommandItem>
                                        ))}
                                    </CommandGroup>
                                </CommandList>
                            </Command>
                        </PopoverContent>
                    </Popover>
                </CardContent>
            </Card>
            
            <Accordion type="single" collapsible className="w-full space-y-4">
                {activePatients.map(patient => (
                     <Card key={patient.id}>
                        <AccordionItem value={patient.id} className="border-b-0">
                             <div className="flex items-center p-4">
                                <AccordionTrigger className="p-0 hover:no-underline flex-1 text-left">
                                     <div>
                                        <h3 className="text-xl font-bold">{patient.name}</h3>
                                        <p className="text-sm text-muted-foreground">
                                            Case Type: {patient.leprosyCaseType} | Detection: {format(parseISO(patient.dateOfResult), 'dd-MM-yyyy')} | Faliya: {patient.faliya}
                                        </p>
                                    </div>
                                </AccordionTrigger>
                                <Button variant="ghost" size="icon" onClick={() => handleRemovePatientFromList(patient.id)}>
                                    <X className="h-4 w-4" />
                                </Button>
                             </div>
                            <AccordionContent className="p-4 pt-0">
                                <div className="flex justify-end gap-2 mb-4">
                                     <DropdownMenu>
                                        <DropdownMenuTrigger asChild>
                                            <Button variant="outline"><FileDown className="mr-2"/>Download</Button>
                                        </DropdownMenuTrigger>
                                        <DropdownMenuContent>
                                            <DropdownMenuItem onClick={() => handleDownload('pdf', patient)}><FileText className="mr-2 h-4 w-4"/>PDF</DropdownMenuItem>
                                            <DropdownMenuItem onClick={() => handleDownload('excel', patient)}><FileSpreadsheet className="mr-2 h-4 w-4"/>Excel</DropdownMenuItem>
                                        </DropdownMenuContent>
                                    </DropdownMenu>
                                    <Button onClick={() => { setEditingContact({ patientId: patient.id, contact: null}); setShowContactForm(true); }}><PlusCircle className="mr-2"/>Add Contact</Button>
                                </div>
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Sr.</TableHead><TableHead>Name</TableHead><TableHead>Age</TableHead><TableHead>Gender</TableHead>
                                            <TableHead>Dose / Status</TableHead><TableHead>Details</TableHead><TableHead className="text-right">Actions</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {(patient.lpepContacts || []).length > 0 ? (
                                            (patient.lpepContacts || []).map(contact => (
                                                <TableRow key={contact.id}>
                                                    <TableCell>{contact.srNo}</TableCell>
                                                    <TableCell>{contact.name}</TableCell>
                                                    <TableCell>{contact.age}</TableCell>
                                                    <TableCell>{contact.gender}</TableCell>
                                                    <TableCell>{contact.doseStatus}</TableCell>
                                                    <TableCell>{contact.doseStatus === 'Old Patient' ? `Year: ${contact.oldPatientYear || ''}` : contact.doseStatus === 'Other' ? contact.otherReason : ''}</TableCell>
                                                    <TableCell className="text-right">
                                                        <Button variant="ghost" size="icon" onClick={() => { setEditingContact({ patientId: patient.id, contact }); setShowContactForm(true); }}><Edit className="h-4 w-4"/></Button>
                                                        <Button variant="ghost" size="icon" className="text-destructive" onClick={() => handleDeleteContact(patient.id, contact.id)}><Trash2 className="h-4 w-4"/></Button>
                                                    </TableCell>
                                                </TableRow>
                                            ))
                                        ) : (
                                            <TableRow><TableCell colSpan={7} className="text-center h-24">No contacts added for this patient yet.</TableCell></TableRow>
                                        )}
                                    </TableBody>
                                </Table>
                            </AccordionContent>
                        </AccordionItem>
                     </Card>
                ))}
             </Accordion>

            {showContactForm && (
                <Dialog open={showContactForm} onOpenChange={() => { setShowContactForm(false); setEditingContact({patientId: '', contact: null}); }}>
                    <LPEPContactForm 
                        onSave={(data) => handleSaveContact(editingContact.patientId, data)} 
                        onCancel={() => { setShowContactForm(false); setEditingContact({patientId: '', contact: null}); }} 
                        contactToEdit={editingContact.contact} 
                    />
                </Dialog>
            )}
        </div>
    );
}
