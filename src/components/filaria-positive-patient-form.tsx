
"use client";

import { useForm, UseFormReturn, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Textarea } from './ui/textarea';
import { Patient, TASSurveyFamilyMember } from '@/lib/types';
import { format, parseISO } from 'date-fns';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from './ui/card';
import { Separator } from './ui/separator';
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from './ui/table';

const familyMemberSchema = z.object({
  id: z.string(),
  name: z.string(),
  age: z.coerce.number(),
  gender: z.enum(['Male', 'Female', 'Other', 'Transgender']),
  address: z.string(),
  nbsCollected: z.enum(['Yes', 'No']).optional(),
  nbsResult: z.enum(['Positive', 'Negative', 'Pending']).optional(),
});

export const filariaPositiveSchema = z.object({
  name: z.string().min(1, 'First name is required'),
  headOfFamily: z.string().optional(),
  contactNumber: z.string().optional(),
  dateOfBirth: z.string().optional(),
  age: z.coerce.number().optional(),
  gender: z.enum(['Male', 'Female', 'Other']).optional(),
  govtIdType: z.string().optional(),
  govtIdNumber: z.string().optional(),
  address: z.string().optional(),
  village: z.string().optional(),
  phc: z.string().optional(),
  aamCentre: z.string().optional(),
  nativeAddress: z.string().optional(),
  stayDurationInDistrict: z.string().optional(),
  dateOfNbsOrSurvey: z.string().optional(),
  mdaConsumption: z.enum(['Yes', 'No']).optional(),
  mdaConsumptionFrequency: z.enum(['Once', 'Twice', 'More than two']).optional(),
  mdaLastConsumptionYear: z.string().optional(),
  surveyType: z.enum(['MF Survey', 'Pre-TAS', 'TAS', 'Filaria Unit Survey', 'NBS Positive Survey']).optional(),
  surveyMethodology: z.enum(['NBS', 'Only FTS', 'FTS Followed by NBS']).optional(),
  treatmentProvided: z.enum(['Yes', 'No']).optional(),
  treatmentInitiationDate: z.string().optional(),
  treatmentCompletionDate: z.string().optional(),
  treatmentDetails: z.enum(['Single dose of DA / IDA+12 Day DEC']).optional(),
  followUp6Months: z.enum(['Yes', 'No', 'Lost to follow up']).optional(),
  followUp6MonthsDate: z.string().optional(),
  followUp6MonthsStatus: z.enum(['MF Positive', 'MF Negative']).optional(),
  followUp12Months: z.enum(['Yes', 'No', 'Lost to follow up']).optional(),
  followUp12MonthsDate: z.string().optional(),
  followUp12MonthsStatus: z.enum(['MF Positive', 'MF Negative']).optional(),
  familyMembers: z.array(familyMemberSchema).optional(),
});

type FormValues = z.infer<typeof filariaPositiveSchema>;

interface FilariaPositivePatientFormProps {
  form: UseFormReturn<FormValues>;
  patient: Partial<Patient>;
}

export function FilariaPositivePatientForm({ form, patient }: FilariaPositivePatientFormProps) {
  
  const mdaConsumption = form.watch('mdaConsumption');
  const treatmentProvided = form.watch('treatmentProvided');
  const followUp6Months = form.watch('followUp6Months');
  const followUp12Months = form.watch('followUp12Months');

   const { fields } = useFieldArray({
    control: form.control,
    name: "familyMembers",
  });

  return (
    <Form {...form}>
      <form className="space-y-6">
        
        <Card>
            <CardHeader><CardTitle>Personal Information</CardTitle></CardHeader>
            <CardContent className="space-y-4">
                 <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <FormField control={form.control} name="name" render={({ field }) => (
                        <FormItem><FormLabel>Full Name</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                    <FormField control={form.control} name="headOfFamily" render={({ field }) => (
                        <FormItem><FormLabel>Head of Family</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                    <FormField control={form.control} name="contactNumber" render={({ field }) => (
                        <FormItem><FormLabel>Contact Number</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <FormField control={form.control} name="dateOfBirth" render={({ field }) => (
                        <FormItem><FormLabel>Date of Birth</FormLabel><FormControl><Input type="date" {...field} value={field.value ? format(parseISO(field.value), 'yyyy-MM-dd') : ''} /></FormControl><FormMessage /></FormItem>
                    )} />
                    <FormField control={form.control} name="age" render={({ field }) => (
                        <FormItem><FormLabel>Age</FormLabel><FormControl><Input type="number" {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                    <FormField control={form.control} name="gender" render={({ field }) => (
                        <FormItem><FormLabel>Gender</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                                <FormControl><SelectTrigger><SelectValue/></SelectTrigger></FormControl>
                                <SelectContent><SelectItem value="Male">Male</SelectItem><SelectItem value="Female">Female</SelectItem><SelectItem value="Other">Other</SelectItem></SelectContent>
                            </Select>
                        <FormMessage /></FormItem>
                    )} />
                </div>
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField control={form.control} name="govtIdType" render={({ field }) => (
                        <FormItem><FormLabel>Govt. ID Type</FormLabel><FormControl><Input {...field} placeholder="e.g., Aadhar, Voter ID" /></FormControl><FormMessage /></FormItem>
                    )} />
                    <FormField control={form.control} name="govtIdNumber" render={({ field }) => (
                        <FormItem><FormLabel>ID Number</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                 </div>
            </CardContent>
        </Card>

        <Card>
            <CardHeader><CardTitle>Address & Survey Information</CardTitle></CardHeader>
            <CardContent className="space-y-4">
                <FormField control={form.control} name="address" render={({ field }) => (
                    <FormItem><FormLabel>Current Address (House/Room No.)</FormLabel><FormControl><Textarea {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                 <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <FormField control={form.control} name="village" render={({ field }) => ( <FormItem><FormLabel>Village</FormLabel><FormControl><Input {...field} /></FormControl></FormItem> )} />
                    <FormField control={form.control} name="phc" render={({ field }) => ( <FormItem><FormLabel>PHC</FormLabel><FormControl><Input {...field} /></FormControl></FormItem> )} />
                    <FormField control={form.control} name="aamCentre" render={({ field }) => ( <FormItem><FormLabel>AAM/HWC</FormLabel><FormControl><Input {...field} /></FormControl></FormItem> )} />
                </div>
                <FormField control={form.control} name="nativeAddress" render={({ field }) => (
                    <FormItem><FormLabel>Full Native Address</FormLabel><FormControl><Textarea {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField control={form.control} name="stayDurationInDistrict" render={({ field }) => (
                        <FormItem><FormLabel>Duration of Stay in District</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                    <FormField control={form.control} name="dateOfNbsOrSurvey" render={({ field }) => (
                        <FormItem><FormLabel>Date of NBS / Survey</FormLabel><FormControl><Input type="date" {...field} value={field.value ? format(parseISO(field.value), 'yyyy-MM-dd') : ''} /></FormControl><FormMessage /></FormItem>
                    )} />
                </div>
            </CardContent>
        </Card>

        <Card>
            <CardHeader><CardTitle>MDA & Survey Details</CardTitle></CardHeader>
            <CardContent className="space-y-4">
                <FormField control={form.control} name="mdaConsumption" render={({ field }) => (
                    <FormItem><FormLabel>Consumed drugs during MDA?</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl><SelectTrigger><SelectValue/></SelectTrigger></FormControl>
                            <SelectContent><SelectItem value="Yes">Yes</SelectItem><SelectItem value="No">No</SelectItem></SelectContent>
                        </Select>
                    <FormMessage /></FormItem>
                )} />
                {mdaConsumption === 'Yes' && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <FormField control={form.control} name="mdaConsumptionFrequency" render={({ field }) => (
                            <FormItem><FormLabel>If yes, how many times?</FormLabel>
                                <Select onValueChange={field.onChange} defaultValue={field.value}>
                                    <FormControl><SelectTrigger><SelectValue/></SelectTrigger></FormControl>
                                    <SelectContent>
                                        <SelectItem value="Once">Once</SelectItem>
                                        <SelectItem value="Twice">Twice</SelectItem>
                                        <SelectItem value="More than two">More than two</SelectItem>
                                    </SelectContent>
                                </Select>
                            <FormMessage /></FormItem>
                        )} />
                        <FormField control={form.control} name="mdaLastConsumptionYear" render={({ field }) => (
                            <FormItem><FormLabel>Year of last consumption</FormLabel><FormControl><Input {...field} placeholder="e.g., 2023" /></FormControl><FormMessage /></FormItem>
                        )} />
                    </div>
                )}
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                     <FormField control={form.control} name="surveyType" render={({ field }) => (
                        <FormItem><FormLabel>Type of Survey</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                                <FormControl><SelectTrigger><SelectValue/></SelectTrigger></FormControl>
                                <SelectContent>
                                    <SelectItem value="MF Survey">MF Survey</SelectItem>
                                    <SelectItem value="Pre-TAS">Pre-TAS</SelectItem>
                                    <SelectItem value="TAS">TAS</SelectItem>
                                    <SelectItem value="Filaria Unit Survey">Filaria Unit Survey</SelectItem>
                                    <SelectItem value="NBS Positive Survey">NBS Positive Survey</SelectItem>
                                </SelectContent>
                            </Select>
                        <FormMessage /></FormItem>
                    )} />
                     <FormField control={form.control} name="surveyMethodology" render={({ field }) => (
                        <FormItem><FormLabel>Type of Methodology</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                                <FormControl><SelectTrigger><SelectValue/></SelectTrigger></FormControl>
                                <SelectContent><SelectItem value="NBS">NBS</SelectItem><SelectItem value="Only FTS">Only FTS</SelectItem><SelectItem value="FTS Followed by NBS">FTS Followed by NBS</SelectItem></SelectContent>
                            </Select>
                        <FormMessage /></FormItem>
                    )} />
                 </div>
            </CardContent>
        </Card>
        
        <Card>
            <CardHeader>
                <CardTitle>Family Member / Roommate NBS Details</CardTitle>
                <CardDescription>
                    Record Night Blood Slide (NBS) collection status for family members or roommates of the positive case.
                </CardDescription>
            </CardHeader>
            <CardContent>
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Name</TableHead>
                            <TableHead>Age/Gender</TableHead>
                            <TableHead>NBS Collected?</TableHead>
                            <TableHead>NBS Result</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {fields.map((field, index) => (
                            <TableRow key={field.id}>
                                <TableCell>{field.name}</TableCell>
                                <TableCell>{field.age} / {field.gender}</TableCell>
                                <TableCell>
                                    <FormField
                                        control={form.control}
                                        name={`familyMembers.${index}.nbsCollected`}
                                        render={({ field }) => (
                                            <FormItem>
                                                <Select onValueChange={field.onChange} defaultValue={field.value}>
                                                    <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                                                    <SelectContent>
                                                        <SelectItem value="Yes">Yes</SelectItem>
                                                        <SelectItem value="No">No</SelectItem>
                                                    </SelectContent>
                                                </Select>
                                            </FormItem>
                                        )}
                                    />
                                </TableCell>
                                <TableCell>
                                    <FormField
                                        control={form.control}
                                        name={`familyMembers.${index}.nbsResult`}
                                        render={({ field }) => (
                                            <FormItem>
                                                <Select onValueChange={field.onChange} defaultValue={field.value} disabled={form.watch(`familyMembers.${index}.nbsCollected`) !== 'Yes'}>
                                                    <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                                                    <SelectContent>
                                                        <SelectItem value="Positive">Positive</SelectItem>
                                                        <SelectItem value="Negative">Negative</SelectItem>
                                                        <SelectItem value="Pending">Pending</SelectItem>
                                                    </SelectContent>
                                                </Select>
                                            </FormItem>
                                        )}
                                    />
                                </TableCell>
                            </TableRow>
                        ))}
                         {fields.length === 0 && (
                            <TableRow>
                                <TableCell colSpan={4} className="text-center h-24 text-muted-foreground">
                                No family members recorded for this student.
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </CardContent>
        </Card>


        <Card>
            <CardHeader><CardTitle>Treatment & Follow-up</CardTitle></CardHeader>
            <CardContent className="space-y-4">
                 <FormField control={form.control} name="treatmentProvided" render={({ field }) => (
                    <FormItem><FormLabel>Treatment provided after testing positive?</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl><SelectTrigger><SelectValue/></SelectTrigger></FormControl>
                            <SelectContent><SelectItem value="Yes">Yes</SelectItem><SelectItem value="No">No</SelectItem></SelectContent>
                        </Select>
                    <FormMessage /></FormItem>
                )} />
                 {treatmentProvided === 'Yes' && (
                    <>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <FormField control={form.control} name="treatmentInitiationDate" render={({ field }) => (
                                <FormItem><FormLabel>Date of Initiation of Treatment</FormLabel><FormControl><Input type="date" {...field} value={field.value ? format(parseISO(field.value), 'yyyy-MM-dd') : ''} /></FormControl><FormMessage /></FormItem>
                            )} />
                            <FormField control={form.control} name="treatmentCompletionDate" render={({ field }) => (
                                <FormItem><FormLabel>Date of Completion of Treatment</FormLabel><FormControl><Input type="date" {...field} value={field.value ? format(parseISO(field.value), 'yyyy-MM-dd') : ''}/></FormControl><FormMessage /></FormItem>
                            )} />
                        </div>
                        <FormField control={form.control} name="treatmentDetails" render={({ field }) => (
                            <FormItem><FormLabel>Treatment Details</FormLabel>
                                <Select onValueChange={field.onChange} defaultValue={field.value}>
                                    <FormControl><SelectTrigger><SelectValue/></SelectTrigger></FormControl>
                                    <SelectContent><SelectItem value="Single dose of DA / IDA+12 Day DEC">Single dose of DA / IDA+12 Day DEC</SelectItem></SelectContent>
                                </Select>
                            <FormMessage /></FormItem>
                        )} />
                    </>
                 )}
                 <Separator/>
                 <div className="space-y-2">
                     <h4 className="font-medium">6 Months Follow-up</h4>
                     <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <FormField control={form.control} name="followUp6Months" render={({ field }) => (
                            <FormItem><FormLabel>Status</FormLabel>
                                <Select onValueChange={field.onChange} defaultValue={field.value}>
                                    <FormControl><SelectTrigger><SelectValue/></SelectTrigger></FormControl>
                                    <SelectContent><SelectItem value="Yes">Yes</SelectItem><SelectItem value="No">No</SelectItem><SelectItem value="Lost to follow up">Lost to follow up</SelectItem></SelectContent>
                                </Select>
                            <FormMessage /></FormItem>
                        )} />
                        {followUp6Months === 'Yes' && (
                        <>
                            <FormField control={form.control} name="followUp6MonthsDate" render={({ field }) => (
                                <FormItem><FormLabel>Date</FormLabel><FormControl><Input type="date" {...field} value={field.value ? format(parseISO(field.value), 'yyyy-MM-dd') : ''} /></FormControl><FormMessage /></FormItem>
                            )} />
                            <FormField control={form.control} name="followUp6MonthsStatus" render={({ field }) => (
                                <FormItem><FormLabel>Result</FormLabel>
                                <Select onValueChange={field.onChange} defaultValue={field.value}>
                                    <FormControl><SelectTrigger><SelectValue/></SelectTrigger></FormControl>
                                    <SelectContent><SelectItem value="MF Positive">MF Positive</SelectItem><SelectItem value="MF Negative">MF Negative</SelectItem></SelectContent>
                                </Select><FormMessage /></FormItem>
                            )} />
                        </>
                        )}
                     </div>
                 </div>
                 <Separator/>
                 <div className="space-y-2">
                     <h4 className="font-medium">12 Months Follow-up</h4>
                     <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <FormField control={form.control} name="followUp12Months" render={({ field }) => (
                            <FormItem><FormLabel>Status</FormLabel>
                                <Select onValueChange={field.onChange} defaultValue={field.value}>
                                    <FormControl><SelectTrigger><SelectValue/></SelectTrigger></FormControl>
                                    <SelectContent><SelectItem value="Yes">Yes</SelectItem><SelectItem value="No">No</SelectItem><SelectItem value="Lost to follow up">Lost to follow up</SelectItem></SelectContent>
                                </Select>
                            <FormMessage /></FormItem>
                        )} />
                        {followUp12Months === 'Yes' && (
                        <>
                            <FormField control={form.control} name="followUp12MonthsDate" render={({ field }) => (
                                <FormItem><FormLabel>Date</FormLabel><FormControl><Input type="date" {...field} value={field.value ? format(parseISO(field.value), 'yyyy-MM-dd') : ''} /></FormControl><FormMessage /></FormItem>
                            )} />
                            <FormField control={form.control} name="followUp12MonthsStatus" render={({ field }) => (
                                <FormItem><FormLabel>Result</FormLabel>
                                <Select onValueChange={field.onChange} defaultValue={field.value}>
                                    <FormControl><SelectTrigger><SelectValue/></SelectTrigger></FormControl>
                                    <SelectContent><SelectItem value="MF Positive">MF Positive</SelectItem><SelectItem value="MF Negative">MF Negative</SelectItem></SelectContent>
                                </Select><FormMessage /></FormItem>
                            )} />
                        </>
                        )}
                     </div>
                 </div>
            </CardContent>
        </Card>
        
        <div className="text-center italic text-muted-foreground pt-4">
            “OUR VISION: FUTURE GENERATION FREE FROM FILARIASIS”
        </div>
        
      </form>
    </Form>
  );
}
