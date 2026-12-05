
"use client";

import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { DialogFooter } from '@/components/ui/dialog';
import type { Complaint, ComplaintStaffFeedback, StaffMember, AshaWorker } from '@/lib/types';
import { parseISO, format } from 'date-fns';
import { Textarea } from './ui/textarea';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from './ui/select';
import { PlusCircle, Trash2 } from 'lucide-react';
import { Card, CardContent } from './ui/card';

const staffFeedbackSchema = z.object({
  staffId: z.string().min(1),
  staffName: z.string(),
  rating: z.coerce.number().min(0).max(5),
  comment: z.string().optional(),
});

const formSchema = z.object({
  date: z.string({ required_error: 'Date is required' }),
  complainantName: z.string().optional(),
  staffFeedback: z.array(staffFeedbackSchema).min(1, "At least one staff feedback is required."),
  generalRemarks: z.string().optional(),
});

type FormValues = z.infer<typeof formSchema>;

interface ComplaintFormProps {
  onSave: (data: Omit<Complaint, 'id'>) => void;
  onCancel: () => void;
  complaintToEdit: Complaint | null;
  allStaff: (StaffMember | AshaWorker)[];
}

export function ComplaintForm({ onSave, onCancel, complaintToEdit, allStaff }: ComplaintFormProps) {
  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: complaintToEdit ? {
      ...complaintToEdit,
      date: format(parseISO(complaintToEdit.date), 'yyyy-MM-dd'),
    } : {
      date: format(new Date(), 'yyyy-MM-dd'),
      complainantName: '',
      staffFeedback: [],
      generalRemarks: '',
    },
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "staffFeedback",
  });

  const handleSubmit = (values: FormValues) => {
    onSave(values as Omit<Complaint, 'id'>);
  };
  
  const handleStaffSelection = (index: number, staffId: string) => {
      const staffMember = allStaff.find(s => s.id === staffId);
      if (staffMember) {
          form.setValue(`staffFeedback.${index}.staffName`, staffMember.name);
          form.setValue(`staffFeedback.${index}.staffId`, staffId);
      }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4 max-h-[70vh] overflow-y-auto p-1 pr-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="date"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Date of Complaint</FormLabel>
                <FormControl><Input type="date" {...field} /></FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="complainantName"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Complainant Name (Optional)</FormLabel>
                <FormControl><Input placeholder="Leave blank for anonymous" {...field} /></FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <div>
            <FormLabel>Staff Feedback</FormLabel>
            <div className="space-y-4 mt-2">
                {fields.map((field, index) => (
                    <Card key={field.id} className="p-4 relative">
                        <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="absolute top-2 right-2 h-6 w-6"
                            onClick={() => remove(index)}
                        >
                            <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                        <div className="space-y-4">
                            <FormField
                                control={form.control}
                                name={`staffFeedback.${index}.staffId`}
                                render={({ field: selectField }) => (
                                    <FormItem>
                                        <FormLabel>Staff Member</FormLabel>
                                        <Select onValueChange={(value) => handleStaffSelection(index, value)} defaultValue={selectField.value}>
                                            <FormControl><SelectTrigger><SelectValue placeholder="Select Staff"/></SelectTrigger></FormControl>
                                            <SelectContent>
                                                {allStaff.map(staff => (
                                                    <SelectItem key={staff.id} value={staff.id}>{staff.name} ({staff.role})</SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                        <FormMessage/>
                                    </FormItem>
                                )}
                            />
                             <FormField
                                control={form.control}
                                name={`staffFeedback.${index}.rating`}
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Rating (0-5)</FormLabel>
                                        <FormControl><Input type="number" min={0} max={5} {...field} /></FormControl>
                                        <FormMessage/>
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name={`staffFeedback.${index}.comment`}
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Comment (Optional)</FormLabel>
                                        <FormControl><Textarea {...field} /></FormControl>
                                        <FormMessage/>
                                    </FormItem>
                                )}
                            />
                        </div>
                    </Card>
                ))}
                <Button 
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => append({ staffId: '', staffName: '', rating: 3, comment: ''})}
                >
                    <PlusCircle className="mr-2 h-4 w-4"/> Add Staff Feedback
                </Button>
            </div>
             <FormMessage>{form.formState.errors.staffFeedback?.root?.message}</FormMessage>
        </div>
        
        <FormField
            control={form.control}
            name="generalRemarks"
            render={({ field }) => (
                <FormItem>
                    <FormLabel>General Remarks (Optional)</FormLabel>
                    <FormControl><Textarea {...field} /></FormControl>
                    <FormMessage />
                </FormItem>
            )}
        />
        
        <DialogFooter className="pt-4">
          <Button type="button" variant="ghost" onClick={onCancel}>Cancel</Button>
          <Button type="submit">Save Complaint</Button>
        </DialogFooter>
      </form>
    </Form>
  );
}
