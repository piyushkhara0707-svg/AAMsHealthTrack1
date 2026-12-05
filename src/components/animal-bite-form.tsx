
"use client";

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import type { Faliya, Patient } from '@/lib/types';
import { Label } from './ui/label';
import { Textarea } from './ui/textarea';
import { useEffect } from 'react';
import { format, parseISO } from 'date-fns';
import { Separator } from './ui/separator';

const animalBiteSchema = z.object({
  name: z.string().min(2, "Name is required."),
  ageAtRegistration: z.coerce.number().optional().nullable(),
  dateOfBirth: z.string().optional().nullable(),
  faliya: z.string().min(1, "Faliya is required."),
  address: z.string().optional().nullable(),
  mobile: z.string().optional().nullable(),
  abhaId: z.string().optional().nullable(),
  aadharCardNumber: z.string().optional().nullable(),
  animalBiteDetails: z.object({
    animal: z.enum(['Dog', 'Cat', 'Monkey', 'Snake', 'Scorpion', 'Other'], { required_error: "Animal is required." }),
    otherAnimal: z.string().optional().nullable(),
    incidentDate: z.string({ required_error: "Incident date is required." }),
    injuryType: z.enum(['Category I', 'Category II', 'Category III'], { required_error: "Injury type is required." }),
    dogType: z.enum(['Pet', 'Stray', 'Unknown']).optional().nullable(),
    vaccinationStatus: z.string().optional().nullable(),
    outcome: z.object({
        status: z.string().optional().nullable(),
        date: z.string().optional().nullable(),
    }).optional().nullable(),
  }),
});

type FormValues = z.infer<typeof animalBiteSchema>;

interface AnimalBiteFormProps {
  onSubmit: (data: Omit<Patient, "id" | "records" | "createdAt" | "caseId">) => void;
  onFinished: () => void;
  faliyas: Faliya[];
  patientToEdit?: Patient | null;
}

export function AnimalBiteForm({ onSubmit, onFinished, faliyas, patientToEdit }: AnimalBiteFormProps) {
    const form = useForm<FormValues>({
        resolver: zodResolver(animalBiteSchema),
        defaultValues: patientToEdit ? {
            ...patientToEdit,
             animalBiteDetails: {
                ...patientToEdit.animalBiteDetails,
                incidentDate: patientToEdit.animalBiteDetails?.incidentDate ? format(parseISO(patientToEdit.animalBiteDetails.incidentDate), "yyyy-MM-dd'T'HH:mm") : '',
            }
        } : {
            name: '',
            faliya: faliyas[0]?.name || '',
            animalBiteDetails: {
                animal: 'Dog',
                injuryType: 'Category II',
                dogType: 'Stray',
            },
        },
    });

    useEffect(() => {
        if(patientToEdit) {
            form.reset({
                ...patientToEdit,
                animalBiteDetails: {
                    ...patientToEdit.animalBiteDetails,
                    incidentDate: patientToEdit.animalBiteDetails?.incidentDate ? format(parseISO(patientToEdit.animalBiteDetails.incidentDate), "yyyy-MM-dd'T'HH:mm") : '',
                }
            })
        }
    }, [patientToEdit, form]);

    const watchFaliya = form.watch('faliya');
    const watchAddress = form.watch('address');

    useEffect(() => {
        const addressParts = [];
        if (watchAddress) addressParts.push(watchAddress);
        if (watchFaliya) addressParts.push(watchFaliya);
        const newAddress = addressParts.join(', ');
        
        if (form.getValues('address') !== newAddress) {
            form.setValue('address', newAddress);
        }
    }, [watchFaliya, watchAddress, form]);


    const handleFormSubmit = (values: FormValues) => {
        onSubmit(values as Omit<Patient, "id" | "records" | "createdAt" | "caseId">);
    };

    return (
        <Form {...form}>
            <form onSubmit={form.handleSubmit(handleFormSubmit)} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <FormField control={form.control} name="name" render={({ field }) => (
                        <FormItem><Label className="text-[10px] font-black uppercase text-slate-500">Patient Full Name *</Label><FormControl><Input {...field} value={field.value ?? ''} className="h-11 font-black uppercase" /></FormControl><FormMessage /></FormItem>
                    )} />
                    <FormField control={form.control} name="faliya" render={({ field }) => (
                        <FormItem>
                            <Label className="text-[10px] font-black uppercase text-slate-500">Regional Faliya *</Label>
                            <Select onValueChange={field.onChange} value={field.value || undefined}>
                                <FormControl><SelectTrigger className="h-11 font-bold border-slate-200"><SelectValue placeholder="Select Area" /></SelectTrigger></FormControl>
                                <SelectContent className="rounded-xl">
                                    {faliyas.map((f) => <SelectItem key={f.id} value={f.name} className="font-bold uppercase">{f.name}</SelectItem>)}
                                </SelectContent>
                            </Select>
                            <FormMessage />
                        </FormItem>
                    )} />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <FormField control={form.control} name="animalBiteDetails.incidentDate" render={({ field }) => (
                        <FormItem><Label className="text-[10px] font-black uppercase text-slate-500">Incident Date & Time *</Label><FormControl><Input type="datetime-local" {...field} value={field.value ?? ''} className="h-11 font-bold" /></FormControl><FormMessage /></FormItem>
                    )} />
                    <FormField control={form.control} name="animalBiteDetails.animal" render={({ field }) => (
                        <FormItem>
                            <Label className="text-[10px] font-black uppercase text-slate-500">Animal Species *</Label>
                            <Select onValueChange={field.onChange} value={field.value || undefined}>
                                <FormControl><SelectTrigger className="h-11 font-bold border-slate-200"><SelectValue /></SelectTrigger></FormControl>
                                <SelectContent className="rounded-xl">
                                    <SelectItem value="Dog">DOG</SelectItem>
                                    <SelectItem value="Cat">CAT</SelectItem>
                                    <SelectItem value="Monkey">MONKEY</SelectItem>
                                    <SelectItem value="Snake">SNAKE</SelectItem>
                                    <SelectItem value="Scorpion">SCORPION</SelectItem>
                                    <SelectItem value="Other">OTHER</SelectItem>
                                </SelectContent>
                            </Select>
                            <FormMessage />
                        </FormItem>
                    )} />
                    <FormField control={form.control} name="animalBiteDetails.injuryType" render={({ field }) => (
                        <FormItem><Label className="text-[10px] font-black uppercase text-slate-500">Injury Classification *</Label>
                        <Select onValueChange={field.onChange} value={field.value || undefined}>
                            <FormControl><SelectTrigger className="h-11 font-bold border-slate-200 shadow-sm"><SelectValue /></SelectTrigger></FormControl>
                            <SelectContent className="rounded-xl">
                                <SelectItem value="Category I" className="font-bold">CAT I (SKIN CONTACT)</SelectItem>
                                <SelectItem value="Category II" className="font-bold">CAT II (SCRATCH)</SelectItem>
                                <SelectItem value="Category III" className="font-bold text-destructive">CAT III (SEVERE/BLEEDING)</SelectItem>
                            </SelectContent>
                        </Select>
                        </FormItem>
                    )} />
                </div>

                <Separator />

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <FormField control={form.control} name="mobile" render={({ field }) => (
                        <FormItem><Label className="text-[10px] font-black uppercase text-slate-500">Contact Number</Label><FormControl><Input type="tel" {...field} value={field.value ?? ''} className="h-11 font-mono font-bold" placeholder="10-digit number" /></FormControl></FormItem>
                    )} />
                    <FormField control={form.control} name="ageAtRegistration" render={({ field }) => (
                        <FormItem><Label className="text-[10px] font-black uppercase text-slate-500">Age</Label><FormControl><Input type="number" {...field} value={field.value ?? ''} className="h-11 font-bold" /></FormControl></FormItem>
                    )} />
                </div>

                 <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <FormField control={form.control} name="aadharCardNumber" render={({ field }) => (
                        <FormItem><Label className="text-[10px] font-black uppercase text-slate-500">Aadhar UID</Label><FormControl><Input maxLength={12} {...field} value={field.value ?? ''} className="h-11 font-bold" /></FormControl></FormItem>
                    )} />
                    <FormField control={form.control} name="abhaId" render={({ field }) => (
                        <FormItem><Label className="text-[10px] font-black uppercase text-slate-500">ABHA ID (Digital Health)</Label><FormControl><Input {...field} value={field.value ?? ''} className="h-11 font-bold" /></FormControl></FormItem>
                    )} />
                </div>

                 <FormField control={form.control} name="address" render={({ field }) => (
                    <FormItem><Label className="text-[10px] font-black uppercase text-slate-500">Detailed Premises Address</Label><FormControl><Textarea {...field} value={field.value ?? ''} className="font-medium min-h-[80px]" /></FormControl></FormItem>
                )} />

                <div className="flex justify-end gap-3 pt-6 bg-slate-50 p-6 -mx-8 -mb-8 border-t rounded-b-3xl">
                    <Button type="button" variant="ghost" onClick={onFinished} className="font-black uppercase text-xs">Discard</Button>
                    <Button type="submit" className="font-black uppercase tracking-widest shadow-xl shadow-primary/30 h-12 px-12 rounded-2xl">COMMIT CASE</Button>
                </div>
            </form>
        </Form>
    );
}

export default AnimalBiteForm;
