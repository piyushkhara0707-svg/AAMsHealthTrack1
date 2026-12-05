"use client";

import React, { useState, useMemo, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowLeft, PlusCircle, Trash2, Edit, Save, FileDown, ChevronsUpDown, Check } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useToast } from '@/hooks/use-toast';
import type { Patient, TptFamilyMember, Gender } from '@/lib/types';
import { format, parseISO, differenceInYears } from 'date-fns';
import { useAppContext } from '@/context/app-context';
import SetupScreen from '@/components/setup-screen';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';

const TPTContactForm = ({ onSave, onCancel, contactToEdit }: { onSave: (data: Omit<TptFamilyMember, 'id'>) => void, onCancel: () => void, contactToEdit?: TptFamilyMember | null }) => {
    const [formData, setFormData] = useState<Omit<TptFamilyMember, 'id'>>({
        name: contactToEdit?.name || '',
        dateOfBirth: contactToEdit?.dateOfBirth ? format(parseISO(contactToEdit.dateOfBirth), 'yyyy-MM-dd') : '',
        age: contactToEdit?.age || 0,
        gender: contactToEdit?.gender || 'Male',
        relation: contactToEdit?.relation || 'Child',
        tptStartDate: contactToEdit?.tptStartDate ? format(parseISO(contactToEdit.tptStartDate), 'yyyy-MM-dd') : '',
        mobile: contactToEdit?.mobile || '',
        address: contactToEdit?.address || '',
        tptStatus: contactToEdit?.tptStatus || 'Ongoing',
    });
    const { toast } = useToast();

    useEffect(() => {
        if (formData.dateOfBirth) {
            try {
                const age = differenceInYears(new Date(), new Date(formData.dateOfBirth));
                setFormData(prev => ({ ...prev, age }));
            } catch (e) {}
        }
    }, [formData.dateOfBirth]);
    
    const handleSave = () => {
        if (!formData.name || !formData.dateOfBirth || !formData.tptStartDate) {
            toast({ variant: 'destructive', title: 'Missing fields', description: 'Name, Date of Birth, and TPT Start Date are required.' });
            return;
        }
        onSave({
            ...formData,
            dateOfBirth: new Date(formData.dateOfBirth).toISOString(),
            tptStartDate: new Date(formData.tptStartDate).toISOString(),
        });
    }

    return (
        <DialogContent>
            <DialogHeader><DialogTitle>{contactToEdit ? 'Edit TPT Contact' : 'Add New TPT Contact'}</DialogTitle></DialogHeader>
            <div className="space-y-4 py-4">
                 <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1"><Label>Name</Label><Input value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} /></div>
                    <div className="space-y-1"><Label>Date of Birth</Label><Input type="date" value={formData.dateOfBirth} onChange={e => setFormData({...formData, dateOfBirth: e.target.value})} /></div>
                </div>
                 <div className="grid grid-cols-2 gap-4">
                     <div className="space-y-1"><Label>Age (auto-calculated)</Label><Input type="number" value={formData.age} disabled /></div>
                    <div className="space-y-1"><Label>Gender</Label><Select value={formData.gender} onValueChange={(v: Gender) => setFormData({...formData, gender: v})}><SelectTrigger><SelectValue/></SelectTrigger><SelectContent><SelectItem value="Male">Male</SelectItem><SelectItem value="Female">Female</SelectItem><SelectItem value="Other">Other</SelectItem></SelectContent></Select></div>
                </div>
                <div className="space-y-1"><Label>Relation to Patient</Label><Select value={formData.relation} onValueChange={(v: any) => setFormData({...formData, relation: v})}><SelectTrigger><SelectValue/></SelectTrigger><SelectContent><SelectItem value="Spouse">Spouse</SelectItem><SelectItem value="Child">Child</SelectItem><SelectItem value="Parent">Parent</SelectItem><SelectItem value="Sibling">Sibling</SelectItem><SelectItem value="Other">Other</SelectItem></SelectContent></Select></div>
                <div className="space-y-1"><Label>TPT Start Date</Label><Input type="date" value={formData.tptStartDate} onChange={e => setFormData({...formData, tptStartDate: e.target.value})} /></div>
                <div className="space-y-1"><Label>TPT Status</Label><Select value={formData.tptStatus} onValueChange={(v: any) => setFormData({...formData, tptStatus: v})}><SelectTrigger><SelectValue/></SelectTrigger><SelectContent><SelectItem value="Ongoing">Ongoing</SelectItem><SelectItem value="Completed">Completed</SelectItem><SelectItem value="Defaulted">Defaulted</SelectItem></SelectContent></Select></div>
                <div className="space-y-1"><Label>Mobile</Label><Input value={formData.mobile} onChange={e => setFormData({...formData, mobile: e.target.value})} /></div>
                <div className="space-y-1"><Label>Address</Label><Input value={formData.address} onChange={e => setFormData({...formData, address: e.target.value})} /></div>
            </div>
            <DialogFooter>
                <Button variant="ghost" onClick={onCancel}>Cancel</Button>
                <Button onClick={handleSave}><Save className="mr-2"/>Save Contact</Button>
            </DialogFooter>
        </DialogContent>
    );
};

export default function TptRegisterPage() {
    const router = useRouter();
    const { toast } = useToast();
    const { settings, updateTbPatients, isInitialSetup } = useAppContext();
    
    const [activePatientId, setActivePatientId] = useState<string | null>(null);
    const [popoverOpen, setPopoverOpen] = useState(false);
    const [editingContact, setEditingContact] = useState<TptFamilyMember | null>(null);
    const [showContactForm, setShowContactForm] = useState(false);

    const tbPatients = useMemo(() => {
        return (settings.tbPatients || []).filter(p => p.patientType !== 'Old');
    }, [settings.tbPatients]);

    const activePatient = useMemo(() => {
        return tbPatients.find(p => p.id === activePatientId) || null;
    }, [tbPatients, activePatientId]);

    const handleSaveContact = (contactData: Omit<TptFamilyMember, 'id'>) => {
        if (!activePatient) return;
        
        let updatedContacts;
        if (editingContact) {
            updatedContacts = (activePatient.tptFamilyMembers || []).map(c => c.id === editingContact.id ? {...editingContact, ...contactData} : c);
        } else {
            const newContact: TptFamilyMember = {
                ...contactData,
                id: `tpt-${Date.now()}`,
            };
            updatedContacts = [...(activePatient.tptFamilyMembers || []), newContact];
        }

        const updatedPatient: Patient = { ...activePatient, tptFamilyMembers: updatedContacts };
        
        updateTbPatients(prevPatients => prevPatients.map(p => p.id === activePatientId ? updatedPatient : p));
        
        setEditingContact(null);
        setShowContactForm(false);
        toast({ title: 'Success', description: 'TPT Contact has been saved.' });
    };

    const handleDeleteContact = (contactId: string) => {
        if (!activePatient) return;
        const updatedContacts = (activePatient.tptFamilyMembers || []).filter(c => c.id !== contactId);
        const updatedPatient: Patient = { ...activePatient, tptFamilyMembers: updatedContacts };
        updateTbPatients(prev => prev.map(p => p.id === activePatientId ? updatedPatient : p));
        toast({ title: 'Contact Deleted', variant: 'destructive' });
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
                    <h2 className="text-3xl font-bold tracking-tight">TB Patient TPT Register</h2>
                    <p className="text-muted-foreground">Manage TPT for contacts of TB patients.</p>
                </div>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>Select Index Case (TB Patient)</CardTitle>
                </CardHeader>
                <CardContent>
                    <Popover open={popoverOpen} onOpenChange={setPopoverOpen}>
                        <PopoverTrigger asChild>
                            <Button variant="outline" role="combobox" className="w-full md:w-1/2 justify-between">
                                {activePatient ? `${activePatient.name} (${activePatient.faliya})` : "Select a patient..."}
                                <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                            </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-[--radix-popover-trigger-width] p-0">
                            <Command>
                                <CommandInput placeholder="Search patient..." />
                                <CommandList>
                                    <CommandEmpty>No patients found.</CommandEmpty>
                                    <CommandGroup>
                                        {tbPatients.map((patient) => (
                                            <CommandItem
                                                key={patient.id}
                                                value={`${patient.name} ${patient.faliya}`}
                                                onSelect={() => {
                                                    setActivePatientId(patient.id);
                                                    setPopoverOpen(false);
                                                }}
                                            >
                                                <Check className={cn("mr-2 h-4 w-4", activePatientId === patient.id ? "opacity-100" : "opacity-0")}/>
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

            {activePatient && (
                <Card>
                    <CardHeader className="flex flex-row justify-between items-center">
                        <div>
                            <CardTitle>TPT Contacts for: {activePatient.name}</CardTitle>
                            <CardDescription>
                                {activePatient.tptFamilyMembers?.length || 0} contact(s) recorded.
                            </CardDescription>
                        </div>
                        <Button onClick={() => { setEditingContact(null); setShowContactForm(true); }}>
                            <PlusCircle className="mr-2"/>Add TPT Contact
                        </Button>
                    </CardHeader>
                    <CardContent>
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Name</TableHead>
                                    <TableHead>Age</TableHead>
                                    <TableHead>Relation</TableHead>
                                    <TableHead>TPT Start Date</TableHead>
                                    <TableHead>Status</TableHead>
                                    <TableHead className="text-right">Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {(activePatient.tptFamilyMembers || []).length > 0 ? (
                                    (activePatient.tptFamilyMembers || []).map(contact => (
                                        <TableRow key={contact.id}>
                                            <TableCell>{contact.name}</TableCell>
                                            <TableCell>{contact.age}</TableCell>
                                            <TableCell>{contact.relation}</TableCell>
                                            <TableCell>{format(parseISO(contact.tptStartDate), 'dd-MM-yyyy')}</TableCell>
                                            <TableCell>{contact.tptStatus}</TableCell>
                                            <TableCell className="text-right">
                                                <Button variant="ghost" size="icon" onClick={() => { setEditingContact(contact); setShowContactForm(true); }}><Edit className="h-4 w-4"/></Button>
                                                <Button variant="ghost" size="icon" className="text-destructive" onClick={() => handleDeleteContact(contact.id)}><Trash2 className="h-4 w-4"/></Button>
                                            </TableCell>
                                        </TableRow>
                                    ))
                                ) : (
                                    <TableRow><TableCell colSpan={6} className="text-center h-24">No TPT contacts added for this patient yet.</TableCell></TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>
            )}

            {showContactForm && (
                <Dialog open={showContactForm} onOpenChange={() => {setShowContactForm(false); setEditingContact(null); }}>
                    <TPTContactForm
                        onSave={handleSaveContact}
                        onCancel={() => { setShowContactForm(false); setEditingContact(null); }}
                        contactToEdit={editingContact}
                    />
                </Dialog>
            )}
        </div>
    );
}
