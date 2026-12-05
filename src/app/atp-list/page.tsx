
"use client";

import React, { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowLeft, ListChecks, CalendarDays, User, ChevronRight, FileDown, FileText, FileSpreadsheet, Trash2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useAppContext } from '@/context/app-context';
import { format, parseISO, getYear, getMonth } from 'date-fns';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import Link from 'next/link';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { useToast } from '@/hooks/use-toast';

const monthsList = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
];

export default function AtpListPage() {
    const router = useRouter();
    const { settings, updateAtpEntries } = useAppContext();
    const { toast } = useToast();
    const entries = useMemo(() => settings.atpEntries || [], [settings.atpEntries]);
    
    const staffList = useMemo(() => [
        ...(settings.staff || []),
        ...(settings.ashaWorkers || [])
    ], [settings.staff, settings.ashaWorkers]);

    // Hierarchy: Year -> Month -> StaffMember
    // Grouping logic needs to account for snapshots
    const atpIndex = useMemo(() => {
        const index: Record<number, Record<number, Record<string, { name: string, role: string }>>> = {};
        
        entries.forEach(entry => {
            const date = parseISO(entry.date);
            const year = getYear(date);
            const month = getMonth(date);
            const staffId = entry.staffId;

            if (!index[year]) index[year] = {};
            if (!index[year][month]) index[year][month] = {};
            
            // If the staff name is in the snapshot, use it. Otherwise find in current list.
            if (!index[year][month][staffId]) {
                const currentStaff = staffList.find(s => s.id === staffId);
                index[year][month][staffId] = {
                    name: entry.staffName || currentStaff?.name || 'Unknown Staff',
                    role: entry.staffRole || currentStaff?.role || 'N/A'
                };
            }
        });

        return index;
    }, [entries, staffList]);

    const sortedYears = useMemo(() => 
        Object.keys(atpIndex).map(Number).sort((a, b) => b - a)
    , [atpIndex]);

    const handleDeleteRecord = (staffId: string, year: number, month: number) => {
        updateAtpEntries(prev => (prev || []).filter(entry => {
            const d = parseISO(entry.date);
            return !(entry.staffId === staffId && getYear(d) === year && getMonth(d) === month);
        }));
        toast({ title: "Record Deleted", variant: 'destructive' });
    };

    return (
        <div className="flex-1 space-y-6 p-4 md:p-8 pt-6 bg-slate-50/30 overflow-x-hidden max-w-full min-h-screen">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                    <Button variant="default" size="lg" className="h-12 w-12 p-0 shadow-lg" onClick={() => router.back()}>
                        <ArrowLeft className="h-6 w-6" />
                    </Button>
                    <div>
                        <h2 className="text-3xl font-black tracking-tighter uppercase text-slate-800 flex items-center gap-3">
                            <ListChecks className="text-primary h-8 w-8"/> Saved ATP Records
                        </h2>
                        <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest opacity-60">Snapshot Archive of Tour Programmes</p>
                    </div>
                </div>
                <Button asChild className="font-black uppercase tracking-widest h-11 px-8 shadow-xl shadow-primary/20">
                    <Link href="/atp-all-staff">
                        <CalendarDays className="mr-2 h-4 w-4"/>Create New ATP
                    </Link>
                </Button>
            </div>

            <Separator className="bg-slate-200" />

            {sortedYears.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-32 opacity-20 text-slate-400">
                    <ListChecks className="h-24 w-24 mb-4" />
                    <p className="text-2xl font-black uppercase tracking-tighter">No ATP Records Found</p>
                </div>
            ) : (
                <Accordion type="multiple" defaultValue={[String(sortedYears[0])]} className="w-full space-y-6">
                    {sortedYears.map(year => (
                        <AccordionItem key={year} value={String(year)} className="border-none">
                            <h3 className="text-2xl font-black text-slate-800 tracking-tighter border-l-4 border-primary pl-4 uppercase mb-4">{year} REGISTRY</h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                                {Object.entries(atpIndex[year]).sort(([mA], [mB]) => Number(mB) - Number(mA)).map(([month, staffMap]) => (
                                    <Card key={month} className="border-none shadow-xl rounded-[2rem] overflow-hidden bg-white hover:shadow-2xl transition-all group">
                                        <CardHeader className="bg-slate-800 text-white p-6 pb-4">
                                            <div className="flex justify-between items-center">
                                                <div>
                                                    <CardTitle className="text-xl font-black uppercase tracking-tighter">{monthsList[Number(month)]}</CardTitle>
                                                    <CardDescription className="text-white/50 text-[10px] font-bold uppercase tracking-widest">{Object.keys(staffMap).length} Static Snapshots Found</CardDescription>
                                                </div>
                                                <Badge className="bg-primary text-white border-none font-black text-[10px] py-1 px-3 rounded-xl">{year}</Badge>
                                            </div>
                                        </CardHeader>
                                        <CardContent className="p-6 pt-4">
                                            <div className="space-y-2">
                                                {Object.entries(staffMap).map(([staffId, info]) => {
                                                    return (
                                                        <div key={staffId} className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 border border-slate-100 hover:bg-primary/5 transition-colors group/item">
                                                            <div className="flex items-center gap-3">
                                                                <div className="h-8 w-8 rounded-full bg-white flex items-center justify-center text-slate-400 border shadow-sm">
                                                                    <User className="h-4 w-4" />
                                                                </div>
                                                                <div>
                                                                    <p className="font-black text-xs text-slate-800 uppercase leading-none">{info.name}</p>
                                                                    <p className="text-[9px] font-bold text-slate-400 mt-1 uppercase tracking-tighter">{info.role}</p>
                                                                </div>
                                                            </div>
                                                            <div className="flex gap-1">
                                                                <AlertDialog>
                                                                    <AlertDialogTrigger asChild>
                                                                        <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:bg-destructive/10 rounded-full">
                                                                            <Trash2 className="h-3.5 w-3.5" />
                                                                        </Button>
                                                                    </AlertDialogTrigger>
                                                                    <AlertDialogContent className="rounded-2xl">
                                                                        <AlertDialogHeader>
                                                                            <AlertDialogTitle className="font-black uppercase text-destructive tracking-tighter">Delete Snapshot Record?</AlertDialogTitle>
                                                                            <AlertDialogDescription className="font-bold text-slate-600">
                                                                                This will permanently remove the Tour Programme for <span className="text-slate-900">{info.name}</span> in {monthsList[Number(month)]} {year}.
                                                                            </AlertDialogDescription>
                                                                        </AlertDialogHeader>
                                                                        <AlertDialogFooter>
                                                                            <AlertDialogCancel className="font-bold rounded-xl">Cancel</AlertDialogCancel>
                                                                            <AlertDialogAction onClick={() => handleDeleteRecord(staffId, Number(year), Number(month))} className="bg-destructive font-black rounded-xl">DELETE PERMANENTLY</AlertDialogAction>
                                                                        </AlertDialogFooter>
                                                                    </AlertDialogContent>
                                                                </AlertDialog>
                                                                <Button asChild variant="ghost" size="sm" className="h-8 w-8 p-0 rounded-full hover:bg-primary hover:text-white transition-all">
                                                                    <Link href={`/atp-all-staff?staffId=${staffId}&month=${month}&year=${year}`}>
                                                                        <ChevronRight className="h-4 w-4" />
                                                                    </Link>
                                                                </Button>
                                                            </div>
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        </CardContent>
                                        <CardFooter className="bg-slate-50 border-t p-4 flex justify-center gap-2">
                                            <p className="text-[9px] font-black uppercase text-slate-400 tracking-widest">SNAPSHOT PROTOCOL ACTIVE</p>
                                        </CardFooter>
                                    </Card>
                                ))}
                            </div>
                        </AccordionItem>
                    ))}
                </Accordion>
            )}
        </div>
    );
}
