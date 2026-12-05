

'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { useAppContext } from '@/context/app-context';
import type { AppSettings } from '@/lib/types';
import { ShieldPlus } from 'lucide-react';
import { initialFaliyas } from '@/lib/data';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

const districts = ["Dadra and Nagar Haveli", "Daman", "Diu"] as const;

const setupSchema = z.object({
  aamCentreName: z.string().min(2, "AAM Centre name is required."),
  phcName: z.string().min(2, "PHC name is required."),
  districtName: z.enum(districts, { required_error: "You need to select a district." }),
  districtHospitalName: z.string().min(2, "District Hospital name is required."),
});

type SetupFormValues = z.infer<typeof setupSchema>;

export default function SetupScreen() {
  const { updateSettings } = useAppContext();

  const form = useForm<SetupFormValues>({
    resolver: zodResolver(setupSchema),
    defaultValues: {
      aamCentreName: '',
      phcName: '',
      districtName: undefined,
      districtHospitalName: '',
    },
  });

  const handleFormSubmit = (values: SetupFormValues) => {
    const aamCentreId = values.aamCentreName.toLowerCase().replace(/\s+/g, '-');
    const newSettings: AppSettings = {
        ...values,
        aamCentreId: aamCentreId,
        faliyas: initialFaliyas,
    }
    updateSettings(newSettings);
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-100 dark:bg-gray-900 p-4">
      <Card className="w-full max-w-lg shadow-2xl">
        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleFormSubmit)}>
            <CardHeader className="text-center">
                <div className="mx-auto bg-primary text-primary-foreground rounded-full h-16 w-16 flex items-center justify-center mb-4">
                    <ShieldPlus className="h-8 w-8" />
                </div>
              <CardTitle className="text-2xl">Welcome to Health Register</CardTitle>
              <CardDescription>Please set up your centre details to begin.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <FormField
                control={form.control}
                name="aamCentreName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>AAM Centre Name</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g., Sili" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="phcName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>PHC Name</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g., Kilvani" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
               <FormField
                  control={form.control}
                  name="districtName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>District Name</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select a district" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                           {districts.map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
               <FormField
                control={form.control}
                name="districtHospitalName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>District Hospital Name</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g., Shri Vinoba Bhave Civil Hospital" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
            <CardFooter>
              <Button type="submit" className="w-full">
                Save and Continue
              </Button>
            </CardFooter>
          </form>
        </Form>
      </Card>
    </div>
  );
}
