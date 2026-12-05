
"use client";

import React, { useEffect } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Textarea } from './ui/textarea';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Save, User, MapPinned, History, ShieldCheck, Info } from 'lucide-react';
import type { Table7Form as Table7FormType } from '@/lib/types';
import { format, parseISO, isValid } from 'date-fns';
import { Separator } from './ui/separator';
import { Badge } from './ui/badge';
import { cn } from '@/lib/utils';
import { Label } from './ui/label';

const movementHistorySchema = z.object({
  village: z.string().optional(),
  districtState: z.string().optional(),
  ageFrom: z.string().optional(),
  ageTo: z.string().optional(),
});

const formSchema = z.object({
  studentName: z.string().min(1, 'Student name is required'),
  schoolName: z.string().min(1, 'School name is required'),
  schoolAddress: z.string().optional(),
  fatherName: z.string().optional(),
  age: z.string().optional(),
  sex: z.string().optional(),
  presentAddress: z.string().optional(),
  permanentAddress: z.string().optional(),
  ictDate: z.string().min(1, 'ICT Date is required'),
  movementHistory: z.array(movementHistorySchema).optional(),
  decConsumptionDates: z.array(z.string().optional()).optional(),
});

type FormValues = z.infer<typeof formSchema>;

interface Table7FormProps {
    initialData?: Partial<Table7FormType>;
    onSave: (data: FormValues) => void;
    isReadOnly?: boolean;
}

export function Table7Form({ initialData, onSave, isReadOnly = false }: Table7FormProps) {
  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      studentName: '',
      schoolName: '',
      schoolAddress: '',
      fatherName: '',
      age: '',
      sex: '',
      presentAddress: '',
      permanentAddress: '',
      ictDate: '',
      movementHistory: Array(8).fill({ village: '', districtState: '', ageFrom: '', ageTo: '' }),
      decConsumptionDates: Array(12).fill(''),
    },
  });

  useEffect(() => {
    if (initialData) {
      const safeDate = (d?: string) => {
        if (!d) return '';
        try {
          const parsed = parseISO(d);
          return isValid(parsed) ? format(parsed, 'yyyy-MM-dd') : '';
        } catch { return ''; }
      };

      form.reset({
        studentName: initialData.studentName || '',
        schoolName: initialData.schoolName || '',
        schoolAddress: initialData.schoolAddress || '',
        fatherName: initialData.fatherName || '',
        age: initialData.age || '',
        sex: initialData.sex || '',
        presentAddress: initialData.presentAddress || '',
        permanentAddress: initialData.permanentAddress || '',
        ictDate: safeDate(initialData.ictDate),
        movementHistory: initialData.movementHistory && initialData.movementHistory.length > 0 
          ? initialData.movementHistory 
          : Array(8).fill({ village: '', districtState: '', ageFrom: '', ageTo: '' }),
        decConsumptionDates: initialData.decConsumptionDates && initialData.decConsumptionDates.length > 0 
          ? initialData.decConsumptionDates.map(d => safeDate(d))
          : Array(12).fill(''),
      });
    }
  }, [initialData, form]);
  
  const { fields } = useFieldArray({
    control: form.control,
    name: "movementHistory",
  });
  const { fields: decFields } = useFieldArray({
    control: form.control,
    name: "decConsumptionDates"
  });

  return (
      <div className="space-y-6">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSave)} className="space-y-8">
                
                {/* Section 1: Patient Identity */}
                <Card className="border-none shadow-xl rounded-[2rem] overflow-hidden bg-white">
                    <CardHeader className="bg-slate-800 text-white p-6">
                        <div className="flex justify-between items-center">
                            <div className="flex items-center gap-3">
                                <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary border border-primary/20 shadow-inner">
                                    <User className="h-5 w-5" />
                                </div>
                                <div>
                                    <CardTitle className="text-lg font-black uppercase tracking-tight leading-none">Identity Index</CardTitle>
                                    <CardDescription className="text-slate-400 font-bold uppercase text-[8px] tracking-widest mt-1">Personal Subject Metadata</CardDescription>
                                </div>
                            </div>
                            <Badge variant="outline" className="font-black text-[9px] border-white/20 text-white uppercase h-5">Protocol v5.0 Active</Badge>
                        </div>
                    </CardHeader>
                    <CardContent className="p-6 space-y-6">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <FormField control={form.control} name="studentName" render={({ field }) => ( 
                                <FormItem><Label className="text-[10px] font-black uppercase text-slate-500 ml-1">Student / Child Name *</Label><FormControl><Input {...field} className="h-11 font-black uppercase border-slate-200" disabled={isReadOnly} /></FormControl><FormMessage/></FormItem> 
                            )} />
                            <FormField control={form.control} name="fatherName" render={({ field }) => ( 
                                <FormItem><Label className="text-[10px] font-black uppercase text-slate-500 ml-1">Father's Full Name</Label><FormControl><Input {...field} className="h-11 font-bold uppercase border-slate-200" disabled={isReadOnly} /></FormControl></FormItem> 
                            )} />
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <FormField control={form.control} name="schoolName" render={({ field }) => ( 
                                <FormItem><Label className="text-[10px] font-black uppercase text-slate-500 ml-1">School / EA Identification</Label><FormControl><Input {...field} className="h-11 font-bold uppercase border-slate-200" disabled={isReadOnly} /></FormControl><FormMessage/></FormItem> 
                            )} />
                            <FormField control={form.control} name="schoolAddress" render={({ field }) => ( 
                                <FormItem><Label className="text-[10px] font-black uppercase text-slate-500 ml-1">School Village / Ward</Label><FormControl><Input {...field} className="h-11 font-bold uppercase border-slate-200" disabled={isReadOnly} /></FormControl></FormItem> 
                            )} />
                        </div>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                            <FormField control={form.control} name="age" render={({ field }) => ( 
                                <FormItem><Label className="text-[10px] font-black uppercase text-slate-500 ml-1">Age</Label><FormControl><Input {...field} className="h-11 font-black text-lg" disabled={isReadOnly} /></FormControl></FormItem> 
                            )} />
                            <FormField control={form.control} name="sex" render={({ field }) => ( 
                                <FormItem><Label className="text-[10px] font-black uppercase text-slate-500 ml-1">Sex (M/F/TG)</Label><FormControl><Input {...field} className="h-11 font-black" disabled={isReadOnly} /></FormControl></FormItem> 
                            )} />
                            <div className="md:col-span-2">
                                <FormField control={form.control} name="ictDate" render={({ field }) => ( 
                                    <FormItem><Label className="text-[10px] font-black uppercase text-slate-500 ml-1">Date of ICT Performed *</Label><FormControl><Input type="date" {...field} className="h-11 font-bold border-primary/20" disabled={isReadOnly} /></FormControl><FormMessage/></FormItem> 
                                )} />
                            </div>
                        </div>
                        <Separator className="opacity-50" />
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <FormField control={form.control} name="presentAddress" render={({ field }) => ( 
                                <FormItem><Label className="text-[10px] font-black uppercase text-slate-500 ml-1">Complete Present Address</Label><FormControl><Textarea {...field} className="font-medium h-20" disabled={isReadOnly} /></FormControl></FormItem> 
                            )} />
                            <FormField control={form.control} name="permanentAddress" render={({ field }) => ( 
                                <FormItem><Label className="text-[10px] font-black uppercase text-slate-500 ml-1">Complete Permanent Address</Label><FormControl><Textarea {...field} className="font-medium h-20" disabled={isReadOnly} /></FormControl></FormItem> 
                            )} />
                        </div>
                    </CardContent>
                </Card>
                
                {/* Section 2: Movement History with Horizontal Scroll */}
                <Card className="border-none shadow-xl rounded-[2rem] overflow-hidden bg-white">
                    <CardHeader className="bg-slate-800 text-white p-6">
                        <div className="flex items-center gap-3">
                            <div className="h-10 w-10 rounded-xl bg-accent/10 flex items-center justify-center text-accent border border-accent/20 shadow-inner">
                                <MapPinned className="h-5 w-5" />
                            </div>
                            <div>
                                <CardTitle className="text-lg font-black uppercase tracking-tight leading-none">Movement History Registry</CardTitle>
                                <CardDescription className="text-slate-400 font-bold uppercase text-[8px] tracking-widest mt-1">Chronological Location Trail since Birth</CardDescription>
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent className="p-0">
                        <div className="overflow-x-auto w-full scrollbar-hide">
                            <Table className="min-w-[800px]">
                                <TableHeader className="bg-slate-50">
                                    <TableRow className="h-10">
                                        <TableHead className="w-12 text-center font-black text-[9px] uppercase border-r">#</TableHead>
                                        <TableHead className="font-black text-[9px] uppercase border-r">Village / Town Resided</TableHead>
                                        <TableHead className="font-black text-[9px] uppercase border-r">District & State / UT</TableHead>
                                        <TableHead className="text-center font-black text-[9px] uppercase border-r">Age From</TableHead>
                                        <TableHead className="text-center font-black text-[9px] uppercase">Age To</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {fields.map((field, index) => (
                                        <TableRow key={field.id} className="h-12 hover:bg-slate-50 border-slate-100">
                                            <TableCell className="text-center font-black text-[10px] text-slate-400 border-r">{index + 1}</TableCell>
                                            <TableCell className="p-1 border-r"><FormField control={form.control} name={`movementHistory.${index}.village`} render={({ field }) => (<Input {...field} className="h-8 border-none bg-transparent shadow-none font-bold text-xs" placeholder="Village..." disabled={isReadOnly} />)} /></TableCell>
                                            <TableCell className="p-1 border-r"><FormField control={form.control} name={`movementHistory.${index}.districtState`} render={({ field }) => (<Input {...field} className="h-8 border-none bg-transparent shadow-none font-bold text-xs" placeholder="District..." disabled={isReadOnly} />)} /></TableCell>
                                            <TableCell className="p-1 border-r"><FormField control={form.control} name={`movementHistory.${index}.ageFrom`} render={({ field }) => (<Input {...field} className="h-8 border-none bg-transparent shadow-none font-black text-center text-[10px]" placeholder="Y / M" disabled={isReadOnly} />)} /></TableCell>
                                            <TableCell className="p-1"><FormField control={form.control} name={`movementHistory.${index}.ageTo`} render={({ field }) => (<Input {...field} className="h-8 border-none bg-transparent shadow-none font-black text-center text-[10px]" placeholder="Y / M" disabled={isReadOnly} />)} /></TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </div>
                        <div className="p-4 bg-slate-50 border-t border-slate-100">
                            <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                                <Info className="h-3 w-3" /> Note: if no Movement history is found, Please indicate "None"
                            </p>
                        </div>
                    </CardContent>
                </Card>
                
                {/* Section 3: DEC Consumption with Horizontal Scroll */}
                <Card className="border-none shadow-xl rounded-[2rem] overflow-hidden bg-white">
                    <CardHeader className="bg-slate-800 text-white p-6">
                        <div className="flex items-center gap-3">
                            <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary border border-primary/20 shadow-inner">
                                <History className="h-5 w-5" />
                            </div>
                            <div>
                                <CardTitle className="text-lg font-black uppercase tracking-tight leading-none">Clinical DEC Consumption</CardTitle>
                                <CardDescription className="text-slate-400 font-bold uppercase text-[8px] tracking-widest mt-1">12-Day Treatment Commitment Log</CardDescription>
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent className="p-6">
                        <div className="p-4 bg-slate-50 rounded-[1.5rem] border border-slate-100 shadow-inner mb-4">
                            <p className="text-[10px] font-bold text-slate-600 uppercase tracking-tight flex items-center gap-2">
                                <ShieldCheck className="h-3.5 w-3.5 text-primary" /> Dosage Regimen: 2 Tablets Daily
                            </p>
                        </div>
                        <div className="overflow-x-auto w-full scrollbar-hide">
                            <div className="flex gap-3 min-w-[1000px] pb-2">
                                {decFields.map((field, index) => (
                                    <div key={field.id} className="space-y-1.5 p-3 rounded-2xl bg-white border border-slate-100 shadow-sm transition-all hover:border-primary/20 w-[120px] flex-shrink-0">
                                        <Label className="text-[8px] font-black text-slate-400 uppercase tracking-widest leading-none">DAY {index + 1}</Label>
                                        <FormField 
                                            control={form.control} 
                                            name={`decConsumptionDates.${index}`} 
                                            render={({ field }) => (
                                                <Input 
                                                    type="date" 
                                                    {...field} 
                                                    value={field.value ? field.value : ''}
                                                    className="h-8 p-1 text-[10px] font-bold border-none bg-slate-50 shadow-inner"
                                                    disabled={isReadOnly}
                                                />
                                            )} 
                                        />
                                    </div>
                                ))}
                            </div>
                        </div>
                    </CardContent>
                </Card>
                
                <div className="p-6 bg-primary/5 rounded-[2rem] border-2 border-primary/10 border-dashed text-center">
                    <p className="text-[10px] font-black uppercase tracking-[0.3em] text-primary leading-tight">Official Surveillance Voucher Terminal v5.0 Active</p>
                </div>

                {!isReadOnly && (
                    <div className="flex justify-end gap-3 pt-4">
                        <Button variant="ghost" type="button" onClick={() => form.reset()} className="font-black uppercase text-xs text-slate-500">Discard</Button>
                        <Button type="submit" className="font-black uppercase tracking-widest shadow-xl shadow-primary/30 h-12 px-12 rounded-2xl leading-none">
                            <Save className="mr-2 h-4 w-4"/>COMMIT TO REGISTER
                        </Button>
                    </div>
                )}
            </form>
          </Form>
      </div>
  );
}
