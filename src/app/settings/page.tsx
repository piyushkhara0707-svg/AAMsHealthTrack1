
'use client';

import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { useToast } from '@/hooks/use-toast';
import { useAppContext } from '@/context/app-context';
import type { AppSettings } from '@/lib/types';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Archive, Save, Edit, Calendar, Cloud, Globe, ShieldCheck, Mail } from 'lucide-react';
import { Checkbox } from '@/components/ui/checkbox';
import { getYear } from 'date-fns';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import Link from 'next/link';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';

const districts = ["Dadra and Nagar Haveli", "Daman", "Diu"] as const;

const settingsSchema = z.object({
  aamCentreName: z.string().min(2, "AAM Centre name is required."),
  phcName: z.string().min(2, "PHC name is required."),
  districtName: z.enum(districts, {
    required_error: "You need to select a district.",
  }),
  districtHospitalName: z.string().min(2, "District Hospital name is required."),
});

type SettingsFormValues = z.infer<typeof settingsSchema>;

export default function SettingsPage() {
  const { settings, updateSettings, archiveAllData, archiveCurrentYearData } = useAppContext();
  const { toast } = useToast();
  const [isEditEnabled, setIsEditEnabled] = useState(false);
  
  const [isArchiveCentreDialogOpen, setIsArchiveCentreDialogOpen] = useState(false);
  const [archiveCentreStep, setArchiveCentreStep] = useState(1);
  const [centreNameConfirm, setCentreNameConfirm] = useState('');
  const [confirmStep2, setConfirmStep2] = useState(false);
  const [confirmStep3, setConfirmStep3] = useState(false);
  
  const [isArchiveYearDialogOpen, setIsArchiveYearDialogOpen] = useState(false);
  const [yearConfirm, setYearConfirm] = useState('');
  const [confirmYearArchive, setConfirmYearArchive] = useState(false);

  const form = useForm<SettingsFormValues>({
    resolver: zodResolver(settingsSchema),
    defaultValues: {
      aamCentreName: settings.aamCentreName || '',
      phcName: settings.phcName || '',
      districtName: (settings.districtName as any) || "Dadra and Nagar Haveli",
      districtHospitalName: settings.districtHospitalName || '',
    },
  });

  useEffect(() => {
    if (settings) {
        form.reset({
            aamCentreName: settings.aamCentreName || '',
            phcName: settings.phcName || '',
            districtName: (settings.districtName as any) || "Dadra and Nagar Haveli",
            districtHospitalName: settings.districtHospitalName || '',
        });
    }
  }, [settings, form]);

  const resetCentreArchiveState = () => {
    setArchiveCentreStep(1);
    setCentreNameConfirm('');
    setConfirmStep2(false);
    setConfirmStep3(false);
    setIsArchiveCentreDialogOpen(false);
  }

  const resetYearArchiveState = () => {
    setYearConfirm('');
    setConfirmYearArchive(false);
    setIsArchiveYearDialogOpen(false);
  };

  const handleFormSubmit = (values: SettingsFormValues) => {
    const newAamCentreId = values.aamCentreName.toLowerCase().replace(/\s+/g, '-');
    const newSettings: AppSettings = {
        ...settings,
        ...values,
        aamCentreId: newAamCentreId,
    }
    updateSettings(newSettings);
    toast({
      title: 'Settings Updated',
      description: 'Your centre information has been saved.',
    });
    setIsEditEnabled(false);
  };

  const handleCentreArchiveExecution = () => {
    archiveAllData();
    resetCentreArchiveState();
    toast({
        title: 'Data Archived',
        description: 'All current data has been archived. The app will now reset for a new centre.',
    });
  }

  const handleYearArchiveExecution = () => {
    archiveCurrentYearData(); 
    resetYearArchiveState();
    toast({
        title: 'Yearly Data Archived',
        description: `All data for ${getYear(new Date())} has been archived.`,
    });
  };

  const renderCentreArchiveSteps = () => {
    switch (archiveCentreStep) {
        case 1:
            return (
                <>
                    <AlertDialogTitle className="font-black uppercase tracking-tighter">Step 1: Confirm Centre Identity</AlertDialogTitle>
                    <AlertDialogDescription className="font-bold text-slate-600 pt-2 text-left">
                        To proceed, please type the name of the centre you want to archive: <strong className="text-slate-900">{settings.aamCentreName}</strong>
                    </AlertDialogDescription>
                    <Input 
                        value={centreNameConfirm}
                        onChange={(e) => setCentreNameConfirm(e.target.value)}
                        placeholder="Type centre name to confirm"
                        className="h-12 font-black uppercase text-center mt-4 border-2"
                    />
                    <AlertDialogFooter className="pt-6">
                        <AlertDialogCancel onClick={resetCentreArchiveState} className="rounded-xl font-bold">Cancel</AlertDialogCancel>
                        <Button onClick={() => setArchiveCentreStep(2)} disabled={centreNameConfirm !== settings.aamCentreName} className="font-black uppercase rounded-xl">Next Step</Button>
                    </AlertDialogFooter>
                </>
            );
        case 2:
            return (
                <>
                    <AlertDialogTitle className="font-black uppercase tracking-tighter text-left">Step 2: Irreversible Action</AlertDialogTitle>
                    <AlertDialogDescription className="font-bold text-slate-600 pt-2 text-left leading-relaxed">
                        Archived data cannot be edited or restored. It will be moved to cold storage in a read-only state.
                    </AlertDialogDescription>
                    <div className="flex items-center space-x-2 mt-4 p-4 bg-rose-50 rounded-2xl border border-rose-100 text-left">
                        <Checkbox id="confirm-step2" checked={confirmStep2} onCheckedChange={(checked) => setConfirmStep2(!!checked)} />
                        <label htmlFor="confirm-step2" className="text-xs font-black uppercase text-rose-700 cursor-pointer">I understand this action cannot be undone.</label>
                    </div>
                    <AlertDialogFooter className="pt-6">
                         <Button variant="ghost" onClick={() => setArchiveCentreStep(1)} className="font-bold">Previous</Button>
                        <Button onClick={() => setArchiveCentreStep(3)} disabled={!confirmStep2} className="font-black uppercase rounded-xl">Final Step</Button>
                    </AlertDialogFooter>
                </>
            );
        case 3:
            return (
                <>
                    <AlertDialogTitle className="font-black uppercase tracking-tighter text-destructive text-left">Step 3: Execution</AlertDialogTitle>
                    <AlertDialogDescription className="font-bold text-slate-600 pt-2 text-left leading-relaxed">
                        After archiving, the application will reset for a new centre setup. You will be logged out of '{settings.aamCentreName}'.
                    </AlertDialogDescription>
                     <div className="flex items-center space-x-2 mt-4 p-4 bg-rose-50 rounded-2xl border border-rose-100 text-left">
                        <Checkbox id="confirm-step3" checked={confirmStep3} onCheckedChange={(checked) => setConfirmStep3(!!checked)} />
                        <label htmlFor="confirm-step3" className="text-xs font-black uppercase text-rose-700 cursor-pointer">I understand the app will reset.</label>
                    </div>
                    <AlertDialogFooter className="pt-6">
                         <Button variant="ghost" onClick={() => setArchiveCentreStep(2)} className="font-bold">Previous</Button>
                         <AlertDialogAction onClick={handleCentreArchiveExecution} disabled={!confirmStep3} className="bg-destructive font-black rounded-xl h-11 px-8">
                            COMMIT TO ARCHIVE
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </>
            );
        default: return null;
    }
  }


  return (
    <div className="p-4 md:p-8 space-y-8 bg-slate-50/30 min-h-screen overflow-x-hidden w-full max-w-full">
      <div className="grid gap-8 max-w-5xl mx-auto text-left">
        
        <Card className="border-none shadow-xl rounded-[2.5rem] overflow-hidden bg-white text-left">
            <CardHeader className="bg-slate-800 text-white p-8">
                <div className="flex flex-col sm:flex-row justify-between items-center gap-6 text-left">
                    <div className="flex items-center gap-4 text-left">
                        <div className="h-14 w-14 rounded-2xl bg-primary/10 flex items-center justify-center text-primary border border-primary/20 shadow-inner">
                            <Cloud className="h-8 w-8" />
                        </div>
                        <div className="text-left">
                            <CardTitle className="text-2xl font-black uppercase tracking-tight text-left">Cloud Hub</CardTitle>
                            <CardDescription className="text-slate-400 font-bold uppercase text-[9px] tracking-widest mt-1.5 text-left">Official Google Drive & Gmail Connectivity</CardDescription>
                        </div>
                    </div>
                    <Badge variant="outline" className="bg-white/10 text-white border-white/20 font-black h-8 px-4 text-xs">
                        <ShieldCheck className="mr-2 h-4 w-4 text-primary" /> SECURE SYNC ACTIVE
                    </Badge>
                </div>
            </CardHeader>
            <CardContent className="p-8 text-left">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 text-left">
                    <div className="p-6 bg-slate-50 rounded-3xl border-2 border-slate-100 flex flex-col justify-between text-left">
                        <div className="space-y-3 text-left">
                            <div className="flex items-center gap-2 text-left">
                                <Mail className="h-5 w-5 text-primary" />
                                <h4 className="font-black text-sm uppercase tracking-tight text-slate-800">Gmail Backup</h4>
                            </div>
                            <p className="text-xs font-bold text-slate-500 leading-relaxed text-left">
                                अपने पूरे केंद्रનું ડેટા એક સત્તાવાર સારાંશ તરીકે તમારા Gmail પર મોકલો. આ તમારા ડેટાનું બીજું સુરક્ષા સ્તર છે.
                            </p>
                        </div>
                        <Button asChild className="mt-6 font-black uppercase tracking-widest h-11 rounded-xl shadow-lg shadow-primary/20">
                            <Link href="/master-download">DISPATCH GMAIL BACKUP</Link>
                        </Button>
                    </div>

                    <div className="p-6 bg-slate-50 rounded-3xl border-2 border-slate-100 flex flex-col justify-between text-left">
                        <div className="space-y-3 text-left">
                            <div className="flex items-center gap-2 text-left">
                                <Globe className="h-5 w-5 text-green-600" />
                                <h4 className="font-black text-sm uppercase tracking-tight text-slate-800">Google Drive Archive</h4>
                            </div>
                            <p className="text-xs font-bold text-slate-500 leading-relaxed text-left">
                                આખા ડેટાબેઝને એક એન્ક્રિપ્ટેડ JSON ફાઇલ તરીકે ડાઉનલોડ કરો જેને તમે તમારા Google Drive પર સુરક્ષિત રાખી શકો છો.
                            </p>
                        </div>
                        <Button variant="outline" asChild className="mt-6 font-black uppercase tracking-widest h-11 rounded-xl border-2 border-green-600/20 text-green-600 hover:bg-green-50 bg-white">
                            <Link href="/master-download">GENERATE DRIVE ARCHIVE</Link>
                        </Button>
                    </div>
                </div>
            </CardContent>
            <CardFooter className="bg-slate-50 border-t p-4 flex justify-center">
                <p className="text-[10px] font-black uppercase text-slate-400 tracking-[0.5em] leading-none italic">Google Ecosystem Integrated</p>
            </CardFooter>
        </Card>

        <Card className="border-none shadow-xl rounded-[2rem] overflow-hidden bg-white">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(handleFormSubmit)}>
              <CardHeader className="p-8 pb-4">
                <div className="flex justify-between items-start text-left">
                    <div className="space-y-1 text-left">
                        <CardTitle className="text-2xl font-black uppercase tracking-tight text-slate-800 leading-none">Centre Infrastructure</CardTitle>
                        <CardDescription className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Manage your Ayushman Arogya Mandir (AAM) core data</CardDescription>
                    </div>
                    <div className="flex items-center gap-3 bg-slate-100 p-2 rounded-2xl border border-slate-200 shadow-inner">
                        <Switch
                            id="edit-mode"
                            checked={isEditEnabled}
                            onCheckedChange={setIsEditEnabled}
                            className="scale-75"
                        />
                        <Label htmlFor="edit-mode" className="flex items-center gap-1.5 text-[9px] font-black uppercase text-slate-500 cursor-pointer">
                            <Edit className="h-3.5 w-3.5"/>
                            {isEditEnabled ? 'UNLOCKED' : 'LOCKED'}
                        </Label>
                    </div>
                </div>
              </CardHeader>
              <CardContent className="p-8 space-y-6 text-left">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-left">
                    <FormField
                    control={form.control}
                    name="aamCentreName"
                    render={({ field }) => (
                        <FormItem className="text-left">
                        <FormLabel className="text-[10px] font-black uppercase text-slate-500 ml-1">AAM Centre Identifier *</FormLabel>
                        <FormControl>
                            <Input placeholder="e.g., Sili" {...field} value={field.value ?? ''} className="h-12 font-black uppercase text-lg border-2 border-slate-100 focus:border-primary rounded-2xl transition-all shadow-sm" />
                        </FormControl>
                        <FormMessage />
                        </FormItem>
                    )}
                    />
                    <FormField
                    control={form.control}
                    name="phcName"
                    render={({ field }) => (
                        <FormItem className="text-left">
                        <FormLabel className="text-[10px] font-black uppercase text-slate-500 ml-1">Parent PHC Name *</FormLabel>
                        <FormControl>
                            <Input placeholder="e.g., Kilvani" {...field} value={field.value ?? ''} className="h-12 font-black uppercase text-lg border-2 border-slate-100 focus:border-primary rounded-2xl transition-all shadow-sm" />
                        </FormControl>
                        <FormMessage />
                        </FormItem>
                    )}
                    />
                </div>
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-left">
                    <FormField
                    control={form.control}
                    name="districtName"
                    render={({ field }) => (
                        <FormItem className="text-left">
                        <FormLabel className="text-[10px] font-black uppercase text-slate-500 ml-1">Regional District *</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl>
                            <SelectTrigger className="h-12 font-black uppercase text-lg border-2 border-slate-100 rounded-2xl shadow-sm text-left">
                                <SelectValue placeholder="Select District" />
                            </SelectTrigger>
                            </FormControl>
                            <SelectContent className="rounded-2xl border-none shadow-2xl">
                            {districts.map(d => <SelectItem key={d} value={d} className="font-bold uppercase text-xs">{d}</SelectItem>)}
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
                    <FormItem className="text-left">
                        <FormLabel className="text-[10px] font-black uppercase text-slate-500 ml-1">District Hospital Authority</FormLabel>
                        <FormControl>
                        <Input placeholder="e.g., Shri Vinoba Bhave Civil Hospital" {...field} value={field.value ?? ''} className="h-12 font-bold border-2 border-slate-100 rounded-2xl shadow-sm" />
                        </FormControl>
                        <FormMessage />
                    </FormItem>
                    )}
                />
                </div>
              </CardContent>
              <CardFooter className="bg-slate-50 p-6 border-t flex justify-end">
                 <Button type="submit" disabled={!isEditEnabled} className="font-black uppercase tracking-widest h-12 px-12 shadow-xl shadow-primary/30 rounded-2xl leading-none">
                    <Save className="mr-2 h-5 w-5" /> COMMIT CHANGES
                 </Button>
              </CardFooter>
            </form>
          </Form>
        </Card>

        <Card className="border-2 border-primary/20 bg-primary/5 rounded-[2rem] overflow-hidden">
            <CardHeader className="p-8 pb-4 text-left">
                <div className="flex items-center gap-4 text-left">
                    <div className="h-12 w-12 rounded-2xl bg-white flex items-center justify-center text-primary shadow-sm">
                        <Calendar className="h-6 w-6" />
                    </div>
                    <div className="text-left">
                        <CardTitle className="text-xl font-black uppercase tracking-tighter text-slate-800 leading-none">Regional Ledger</CardTitle>
                        <CardDescription className="text-[10px] font-bold uppercase tracking-widest text-slate-500 mt-1">Regional population and area management</CardDescription>
                    </div>
                </div>
            </CardHeader>
            <CardContent className="px-8 pb-8 text-left">
                <p className="text-sm font-bold text-slate-600 leading-relaxed mb-6">
                    Faliya-wise population data and area assignments have been moved to a dedicated hub for improved performance.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Button asChild className="h-12 font-black uppercase tracking-widest shadow-xl shadow-primary/30 rounded-2xl">
                        <Link href="/faliya-management">POPULATION REGISTER</Link>
                    </Button>
                    <Button variant="outline" asChild className="h-12 font-black uppercase tracking-widest border-2 border-primary/20 text-primary bg-white hover:bg-primary/5 rounded-2xl">
                        <Link href="/area-assignment">AREA ASSIGNMENT</Link>
                    </Button>
                </div>
            </CardContent>
        </Card>

        <Card className="border-none shadow-xl rounded-[2rem] overflow-hidden bg-white text-left">
            <CardHeader className="bg-slate-50 p-8 text-left">
                <CardTitle className="text-lg font-black uppercase tracking-tighter text-slate-800">Archive & Reset Control</CardTitle>
                <CardDescription className="text-[9px] font-black uppercase tracking-widest text-slate-400">Formal closure of yearly or regional records</CardDescription>
            </CardHeader>
            <CardContent className="p-8 grid grid-cols-1 md:grid-cols-2 gap-8 text-left">
                 <div className="p-6 border-2 border-slate-100 rounded-3xl space-y-4 text-left">
                    <div className="space-y-1 text-left">
                        <h4 className="font-black text-sm uppercase tracking-tight text-slate-800 flex items-center gap-2 text-left"><Calendar className="h-4 w-4 text-primary" /> Yearly Transition</h4>
                        <p className="text-[11px] font-bold text-slate-500 leading-relaxed italic text-left">
                            Move current year records into the historical archives to prepare for the new cycle.
                        </p>
                    </div>
                    <AlertDialog open={isArchiveYearDialogOpen} onOpenChange={setIsArchiveYearDialogOpen}>
                        <AlertDialogTrigger asChild>
                            <Button variant="secondary" className="w-full h-11 font-black uppercase tracking-widest rounded-xl">ARCHIVE YEAR {getYear(new Date())}</Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent className="rounded-3xl border-none shadow-2xl text-left">
                            <AlertDialogHeader className="text-left">
                                <AlertDialogTitle className="font-black uppercase tracking-tighter text-2xl text-left">Confirm Yearly Archive?</AlertDialogTitle>
                                <AlertDialogDescription className="font-bold text-slate-600 pt-2 leading-relaxed text-left">
                                    This will move all active records to historical archives. Type the current year to authorize.
                                </AlertDialogDescription>
                                <Input
                                    value={yearConfirm}
                                    onChange={(e) => setYearConfirm(e.target.value)}
                                    placeholder={`Type '${getYear(new Date())}' to confirm`}
                                    className="h-12 text-center text-xl font-black tracking-widest border-2 border-slate-100 rounded-2xl focus:border-primary transition-all mt-4"
                                />
                                <div className="flex items-center space-x-2 pt-4 text-left">
                                    <Checkbox id="confirm-year-archive" checked={confirmYearArchive} onCheckedChange={(checked) => setConfirmYearArchive(!!checked)} />
                                    <label htmlFor="confirm-year-archive" className="text-[10px] font-black uppercase text-slate-500 cursor-pointer">I understand this will clear the live dashboard</label>
                                </div>
                            </AlertDialogHeader>
                            <AlertDialogFooter className="pt-6 text-left">
                                <AlertDialogCancel onClick={resetYearArchiveState} className="font-bold rounded-xl h-11 text-left">CANCEL</AlertDialogCancel>
                                <AlertDialogAction onClick={handleYearArchiveExecution} disabled={yearConfirm !== String(getYear(new Date())) || !confirmYearArchive} className="bg-primary font-black rounded-xl uppercase text-xs h-11 px-8 text-left">COMMIT YEARLY ARCHIVE</AlertDialogAction>
                            </AlertDialogFooter>
                        </AlertDialogContent>
                    </AlertDialog>
                </div>

                <div className="p-6 border-2 border-destructive/10 bg-destructive/5 rounded-3xl space-y-4 text-left">
                    <div className="space-y-1 text-left text-left">
                        <h4 className="font-black text-sm uppercase tracking-tight text-destructive flex items-center gap-2 text-left"><Archive className="h-4 w-4" /> Transfer Hub</h4>
                        <p className="text-[11px] font-bold text-destructive/60 leading-relaxed italic text-left">
                            Full records closure for centre transfers. Performs a hard system reset.
                        </p>
                    </div>
                    <AlertDialog open={isArchiveCentreDialogOpen} onOpenChange={setIsArchiveCentreDialogOpen}>
                        <AlertDialogTrigger asChild>
                            <Button variant="destructive" className="w-full h-11 font-black uppercase tracking-widest rounded-xl shadow-lg shadow-destructive/20 text-left">HARD SYSTEM RESET</Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent className="rounded-3xl border-none shadow-2xl text-left">
                           {renderCentreArchiveSteps()}
                        </AlertDialogContent>
                    </AlertDialog>
                </div>
            </CardContent>
        </Card>
      </div>
    </div>
  );
}
