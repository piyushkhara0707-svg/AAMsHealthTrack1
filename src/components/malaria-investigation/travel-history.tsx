
"use client";

import { Control, useFieldArray } from 'react-hook-form';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { FormField, FormItem, FormLabel, FormControl, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '../ui/button';
import { PlusCircle, Trash2 } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../ui/table';

interface TravelHistoryProps {
    control: Control<any>;
}

export default function TravelHistory({ control }: TravelHistoryProps) {
    const { fields: indiaTravel, append: appendIndia, remove: removeIndia } = useFieldArray({ control, name: "indiaTravel" });
    const { fields: indiaContacts, append: appendIndiaContact, remove: removeIndiaContact } = useFieldArray({ control, name: "indiaTravelContacts" });
    const { fields: outsideTravel, append: appendOutside, remove: removeOutside } = useFieldArray({ control, name: "outsideTravel" });
    const { fields: outsideContacts, append: appendOutsideContact, remove: removeOutsideContact } = useFieldArray({ control, name: "outsideTravelContacts" });

    return (
        <Card>
            <CardHeader><CardTitle>4. Travel History</CardTitle></CardHeader>
            <CardContent className="space-y-4">
                 <FormField control={control} name="travelHistoryIndia" render={({ field }) => (
                    <FormItem><FormLabel>4.a. Any travel history to a known endemic area within India in past 12 months?</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                           <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                           <SelectContent><SelectItem value="Yes">Yes</SelectItem><SelectItem value="No">No</SelectItem></SelectContent>
                        </Select><FormMessage/></FormItem>
                )} />
                
                <div className="overflow-x-auto">
                     <FormLabel>i) Patient movement in past 12 months (within India)</FormLabel>
                     <Table><TableHeader><TableRow><TableHead>Travel Period</TableHead><TableHead>From</TableHead><TableHead>To</TableHead><TableHead>Village/Locality</TableHead><TableHead>District</TableHead><TableHead>State</TableHead><TableHead>Preventive Measures</TableHead></TableRow></TableHeader>
                        <TableBody>
                        {indiaTravel.map((field, index) => (
                             <TableRow key={field.id}><TableCell>
                                <FormField control={control} name={`indiaTravel.${index}.period`} render={({field})=>(<Input {...field} />)} />
                             </TableCell><TableCell>
                                <FormField control={control} name={`indiaTravel.${index}.from`} render={({field})=>(<Input type="date" {...field} />)} />
                             </TableCell><TableCell>
                                <FormField control={control} name={`indiaTravel.${index}.to`} render={({field})=>(<Input type="date" {...field} />)} />
                             </TableCell><TableCell>
                                <FormField control={control} name={`indiaTravel.${index}.village`} render={({field})=>(<Input {...field} />)} />
                             </TableCell><TableCell>
                                <FormField control={control} name={`indiaTravel.${index}.district`} render={({field})=>(<Input {...field} />)} />
                             </TableCell><TableCell>
                                <FormField control={control} name={`indiaTravel.${index}.state`} render={({field})=>(<Input {...field} />)} />
                             </TableCell><TableCell>
                                <FormField control={control} name={`indiaTravel.${index}.prevention`} render={({field})=>(<Input {...field} />)} />
                             </TableCell></TableRow>
                        ))}
                        </TableBody>
                     </Table>
                </div>

                 <div className="overflow-x-auto">
                     <FormLabel>A. Travel Contacts (India)</FormLabel>
                     <Table><TableHeader><TableRow><TableHead>Name</TableHead><TableHead>Address</TableHead><TableHead>Phone No.</TableHead><TableHead></TableHead></TableRow></TableHeader>
                        <TableBody>
                        {indiaContacts.map((field, index) => (
                             <TableRow key={field.id}><TableCell>
                                <FormField control={control} name={`indiaTravelContacts.${index}.name`} render={({field})=>(<Input {...field} />)} />
                             </TableCell><TableCell>
                                <FormField control={control} name={`indiaTravelContacts.${index}.address`} render={({field})=>(<Input {...field} />)} />
                             </TableCell><TableCell>
                                <FormField control={control} name={`indiaTravelContacts.${index}.phone`} render={({field})=>(<Input type="tel" {...field} />)} />
                             </TableCell><TableCell>
                                <Button type="button" variant="ghost" size="icon" onClick={()=>removeIndiaContact(index)}><Trash2/></Button>
                             </TableCell></TableRow>
                        ))}
                        </TableBody>
                     </Table>
                     <Button type="button" size="sm" variant="outline" className="mt-2" onClick={()=>appendIndiaContact({})}><PlusCircle className="mr-2"/>Add India Contact</Button>
                </div>

                 <FormField control={control} name="travelHistoryOutside" render={({ field }) => (
                    <FormItem><FormLabel>4.b. Any travel history to a known endemic area Outside India in past 12 months?</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                           <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                           <SelectContent><SelectItem value="Yes">Yes</SelectItem><SelectItem value="No">No</SelectItem></SelectContent>
                        </Select><FormMessage/></FormItem>
                )} />
                 <div className="overflow-x-auto">
                     <FormLabel>i) Patient movement in past 12 months (Outside India)</FormLabel>
                     <Table><TableHeader><TableRow><TableHead>Travel Period</TableHead><TableHead>Travel Date</TableHead><TableHead>Country</TableHead><TableHead>Places Visited</TableHead><TableHead>Return Date</TableHead><TableHead>Prevention</TableHead><TableHead></TableHead></TableRow></TableHeader>
                        <TableBody>
                        {outsideTravel.map((field, index) => (
                             <TableRow key={field.id}>
                                <TableCell><FormField control={control} name={`outsideTravel.${index}.period`} render={({field})=>(<Input {...field} />)} /></TableCell>
                                <TableCell><FormField control={control} name={`outsideTravel.${index}.travelDate`} render={({field})=>(<Input type="date" {...field} />)} /></TableCell>
                                <TableCell><FormField control={control} name={`outsideTravel.${index}.country`} render={({field})=>(<Input {...field} />)} /></TableCell>
                                <TableCell><FormField control={control} name={`outsideTravel.${index}.places`} render={({field})=>(<Input {...field} />)} /></TableCell>
                                <TableCell><FormField control={control} name={`outsideTravel.${index}.returnDate`} render={({field})=>(<Input type="date" {...field} />)} /></TableCell>
                                <TableCell><FormField control={control} name={`outsideTravel.${index}.prevention`} render={({field})=>(<Input {...field} />)} /></TableCell>
                                <TableCell><Button type="button" variant="ghost" size="icon" onClick={()=>removeOutside(index)}><Trash2/></Button></TableCell>
                             </TableRow>
                        ))}
                        </TableBody>
                     </Table>
                     <Button type="button" size="sm" variant="outline" className="mt-2" onClick={()=>appendOutside({})}><PlusCircle className="mr-2"/>Add Outside Travel</Button>
                </div>

                 <div className="overflow-x-auto">
                     <FormLabel>A. Travel Contacts (Outside India)</FormLabel>
                     <Table><TableHeader><TableRow><TableHead>Name</TableHead><TableHead>Address</TableHead><TableHead>Phone No.</TableHead><TableHead></TableHead></TableRow></TableHeader>
                        <TableBody>
                        {outsideContacts.map((field, index) => (
                             <TableRow key={field.id}>
                                <TableCell><FormField control={control} name={`outsideTravelContacts.${index}.name`} render={({field})=>(<Input {...field} />)} /></TableCell>
                                <TableCell><FormField control={control} name={`outsideTravelContacts.${index}.address`} render={({field})=>(<Input {...field} />)} /></TableCell>
                                <TableCell><FormField control={control} name={`outsideTravelContacts.${index}.phone`} render={({field})=>(<Input type="tel" {...field} />)} /></TableCell>
                                <TableCell><Button type="button" variant="ghost" size="icon" onClick={()=>removeOutsideContact(index)}><Trash2/></Button></TableCell>
                             </TableRow>
                        ))}
                        </TableBody>
                     </Table>
                     <Button type="button" size="sm" variant="outline" className="mt-2" onClick={()=>appendOutsideContact({})}><PlusCircle className="mr-2"/>Add Outside Contact</Button>
                </div>

                 <FormField control={control} name="travelAfterSymptom" render={({ field }) => (
                    <FormItem><FormLabel>4.c. Had the patient travelled in between the onset of symptom and diagnosis?</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                           <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                           <SelectContent><SelectItem value="Yes">Yes</SelectItem><SelectItem value="No">No</SelectItem></SelectContent>
                        </Select><FormMessage/></FormItem>
                )} />
                 <FormField control={control} name="travelAfterSymptomPlaces" render={({ field }) => (
                    <FormItem><FormLabel>i) If yes, places visited:</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                )} />

            </CardContent>
        </Card>
    );
}
