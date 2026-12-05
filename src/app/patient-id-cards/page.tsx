
"use client";

import React, { useState, useMemo, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowLeft, ChevronsUpDown, Check, Save, Eye, Trash2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { Loader } from '@/components/loader';
import type { Patient, SavedIdCard, PatientStatus } from '@/lib/types';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import { parseISO, format } from 'date-fns';
import { useToast } from '@/hooks/use-toast';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useAppContext } from '@/context/app-context';
import { ModernIdCard } from '@/components/modern-id-card';
import { ClassicIdCard } from '@/components/classic-id-card';


const DoubleConfirmationDialog = ({ onConfirm, triggerText, title, description }: { onConfirm: () => void, triggerText: React.ReactNode, title: string, description: string }) => {
    const [step, setStep] = useState(1);
    const [open, setOpen] = useState(false);

    const handleAction = () => {
        if (step === 1) {
            setStep(2);
        } else {
            onConfirm();
            setOpen(false);
            setStep(1);
        }
    };
    
    const handleCancel = () => {
        setOpen(false);
        setTimeout(() => setStep(1), 150); // Reset after closing animation
    }

    return (
        <AlertDialog open={open} onOpenChange={setOpen}>
            <AlertDialogTrigger asChild>
                {triggerText}
            </AlertDialogTrigger>
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>{step === 1 ? title : "Are you absolutely sure?"}</AlertDialogTitle>
                    <AlertDialogDescription>
                        {step === 1 ? description : "This action cannot be undone. This will permanently delete the item."}
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogCancel onClick={handleCancel}>Cancel</AlertDialogCancel>
                    <AlertDialogAction onClick={handleAction} className={step === 2 ? "bg-destructive hover:bg-destructive/90" : ""}>
                        {step === 1 ? 'Continue' : 'Yes, delete permanently'}
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    )
}

export default function PatientIdCardsPage() {
    const router = useRouter();
    const { toast } = useToast();
    const { 
        settings, 
        updateSettings, 
        updateDenguePatients, 
        updateMalariaPatients, 
        updateLeprosyPatients,
        updateSickleCellPatients,
        updateTbPatients,
        updateAnimalBitePatients,
        updateCataractPatients,
    } = useAppContext();
    
    const allPatients = useMemo(() => [
        ...(settings.denguePatients || []),
        ...(settings.malariaPatients || []),
        ...(settings.leprosyPatients || []),
        ...(settings.sickleCellPatients || []),
        ...(settings.tbPatients || []),
        ...(settings.animalBitePatients || []),
        ...(settings.cataractPatients || []),
    ], [settings.denguePatients, settings.malariaPatients, settings.leprosyPatients, settings.sickleCellPatients, settings.tbPatients, settings.animalBitePatients, settings.cataractPatients]);

    const [savedCards, setSavedCards] = useState<SavedIdCard[]>([]);
    
    useEffect(() => {
        setSavedCards(settings.savedIdCards || []);
    }, [settings.savedIdCards]);


    const [selectedPatientId, setSelectedPatientId] = useState<string | null>(null);
    const [popoverOpen, setPopoverOpen] = useState(false);
    const [generatedCardPatient, setGeneratedCardPatient] = useState<Patient | null>(null);
    
    const selectedPatient = useMemo(() => {
        if (!selectedPatientId) return null;
        return allPatients.find(p => p.id === selectedPatientId) || null;
    }, [selectedPatientId, allPatients]);

    const patientOptions = useMemo(() => {
        return allPatients.map(p => ({
            value: p.id,
            label: `${p.name} (${p.disease})`,
        }));
    }, [allPatients]);
    
    const handleGenerateClick = () => {
        setGeneratedCardPatient(selectedPatient);
    };
    
    const updatePatientList = (updatedPatient: Patient) => {
        const disease = updatedPatient.disease.toLowerCase();
        if (disease.includes('dengue')) {
            updateDenguePatients((settings.denguePatients || []).map(p => p.id === updatedPatient.id ? updatedPatient : p));
        } else if (disease.includes('malaria')) {
            updateMalariaPatients((settings.malariaPatients || []).map(p => p.id === updatedPatient.id ? updatedPatient : p));
        } else if (disease.includes('leprosy')) {
            updateLeprosyPatients((settings.leprosyPatients || []).map(p => p.id === updatedPatient.id ? updatedPatient : p));
        } else if (disease.includes('sickle')) {
            updateSickleCellPatients((settings.sickleCellPatients || []).map(p => p.id === updatedPatient.id ? updatedPatient : p));
        } else if (disease.includes('tb')) {
            updateTbPatients((settings.tbPatients || []).map(p => p.id === updatedPatient.id ? updatedPatient : p));
        } else if (disease.includes('animal bite')) {
            updateAnimalBitePatients((settings.animalBitePatients || []).map(p => p.id === updatedPatient.id ? updatedPatient : p));
        } else if (disease.includes('cataract')) {
            updateCataractPatients((settings.cataractPatients || []).map(p => p.id === updatedPatient.id ? updatedPatient : p));
        }
    }

    const handlePhotoChange = (photoDataUrl: string) => {
        if (generatedCardPatient) {
            const updatedPatient = { ...generatedCardPatient, photo: photoDataUrl };
            setGeneratedCardPatient(updatedPatient);
            updatePatientList(updatedPatient);
        }
    };
    
    const handleStatusChange = (newStatus: PatientStatus) => {
        if (generatedCardPatient) {
            const updatedPatient = { ...generatedCardPatient, status: newStatus };
            setGeneratedCardPatient(updatedPatient);
            updatePatientList(updatedPatient);
            toast({ title: 'Status Updated', description: `${updatedPatient.name}'s status changed to ${newStatus}.`});
        }
    };
    
    const handleSaveCard = () => {
        if (!generatedCardPatient) return;

        if ((savedCards || []).some(c => c.id === generatedCardPatient.id)) {
            toast({ variant: 'destructive', title: 'Already Saved', description: 'This patient\'s ID card has already been saved.' });
            return;
        }

        const newSavedCard: SavedIdCard = {
            id: generatedCardPatient.id,
            patientName: generatedCardPatient.name,
            patientDisease: generatedCardPatient.disease,
            savedAt: new Date().toISOString(),
        };
        const newSavedCards = [...(savedCards || []), newSavedCard];
        setSavedCards(newSavedCards);
        updateSettings({...settings, savedIdCards: newSavedCards});
        toast({ title: 'ID Card Saved!', description: `${generatedCardPatient.name}'s ID card has been saved.` });
    };

    const viewSavedCard = (savedCard: SavedIdCard) => {
        const patient = allPatients.find(p => p.id === savedCard.id)
        if (patient) {
            setGeneratedCardPatient(patient);
        } else {
            toast({ variant: 'destructive', title: 'Patient not found', description: 'The original patient record could not be found.' });
        }
    };

    const handleDeleteSavedCard = (id: string) => {
        const newSavedCards = (savedCards || []).filter(card => card.id !== id);
        setSavedCards(newSavedCards);
        updateSettings({ ...settings, savedIdCards: newSavedCards });
        toast({ title: 'Saved Card Removed', variant: 'destructive'});
    };


    if (!allPatients) {
        return <Loader />;
    }

    return (
        <div className="flex-1 space-y-6 p-4 md:p-8 pt-6">
             <div className="flex items-center gap-4">
                <Button variant="default" size="lg" className="h-12 w-12 p-0 border-2 border-primary-foreground/50 shadow-lg" onClick={() => router.back()}>
                    <ArrowLeft className="h-6 w-6" />
                </Button>
                <h2 className="text-3xl font-bold tracking-tight">Patient ID Cards</h2>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>Select Patient</CardTitle>
                    <CardDescription>Search for and select a patient to generate their ID card.</CardDescription>
                </CardHeader>
                <CardContent>
                    <Popover open={popoverOpen} onOpenChange={setPopoverOpen}>
                        <PopoverTrigger asChild>
                            <Button variant="outline" role="combobox" className="w-full justify-between">
                                {selectedPatient ? selectedPatient.name : "Select a patient..."}
                                <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                            </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-[--radix-popover-trigger-width] p-0">
                            <Command>
                                <CommandInput placeholder="Search patient..." />
                                <CommandList>
                                    <CommandEmpty>No patient found.</CommandEmpty>
                                    <CommandGroup>
                                        {patientOptions.map((option) => (
                                            <CommandItem
                                                key={option.value}
                                                value={option.label}
                                                onSelect={() => {
                                                    setSelectedPatientId(option.value);
                                                    setPopoverOpen(false);
                                                }}
                                            >
                                                {option.label}
                                            </CommandItem>
                                        ))}
                                    </CommandGroup>
                                </CommandList>
                            </Command>
                        </PopoverContent>
                    </Popover>
                </CardContent>
                <CardFooter>
                    <Button onClick={handleGenerateClick} disabled={!selectedPatient}>
                        Generate ID Card
                    </Button>
                </CardFooter>
            </Card>

            {generatedCardPatient && (
                <Card>
                    <CardHeader>
                        <CardTitle>ID Card Previews</CardTitle>
                        <CardDescription>Review the generated cards. You can change the photo and status directly.</CardDescription>
                    </CardHeader>
                    <CardContent className="grid grid-cols-1 xl:grid-cols-2 gap-8">
                        <div>
                            <h3 className="text-lg font-semibold text-center mb-2">Modern ID Card</h3>
                             <ModernIdCard patient={generatedCardPatient} onStatusChange={handleStatusChange} onSave={handleSaveCard} />
                        </div>
                         <div>
                             <h3 className="text-lg font-semibold text-center mb-2">Classic ID Card</h3>
                            <ClassicIdCard patient={generatedCardPatient} onPhotoChange={handlePhotoChange} onStatusChange={handleStatusChange} onSave={handleSaveCard} />
                         </div>
                    </CardContent>
                </Card>
            )}

            <Card>
                <CardHeader>
                    <CardTitle>Saved ID Cards</CardTitle>
                    <CardDescription>A list of all ID cards you have saved for quick access.</CardDescription>
                </CardHeader>
                <CardContent>
                     <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Patient Name</TableHead>
                                <TableHead>Disease</TableHead>
                                <TableHead>Saved On</TableHead>
                                <TableHead className="text-right">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {(savedCards || []).length > 0 ? (savedCards || []).map(card => (
                                <TableRow key={card.id}>
                                    <TableCell>{card.patientName}</TableCell>
                                    <TableCell>{card.patientDisease}</TableCell>
                                    <TableCell>{card.savedAt ? format(parseISO(card.savedAt), 'PPP') : 'N/A'}</TableCell>
                                    <TableCell className="text-right">
                                        <Button variant="ghost" size="sm" onClick={() => viewSavedCard(card)}><Eye className="mr-2 h-4 w-4"/>View</Button>
                                        <DoubleConfirmationDialog 
                                            onConfirm={() => handleDeleteSavedCard(card.id)}
                                            triggerText={<Button variant="ghost" size="sm" className="text-destructive"><Trash2 className="mr-2 h-4 w-4"/>Delete</Button>}
                                            title="Delete Saved Card?"
                                            description="This will remove the card from this list, but will not delete the patient record."
                                        />
                                    </TableCell>
                                </TableRow>
                            )) : (
                                <TableRow>
                                    <TableCell colSpan={4} className="text-center h-24">No ID cards saved yet.</TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>

        </div>
    );
}
