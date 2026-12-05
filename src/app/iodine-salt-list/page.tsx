"use client";

import React, { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowLeft, ListChecks, User, ChevronRight, Trash2, Beaker, PlusCircle } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useAppContext } from '@/context/app-context';
import { parseISO, getYear, getMonth } from 'date-fns';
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
import { cn } from "@/lib/utils";

const monthsList = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
];

export default function IodineSaltListPage() {
    const router = useRouter();
    const { settings, updateIodineSaltReports } = useAppContext();
    const { toast } = useToast();
    const reports = useMemo(() => settings.iodineSaltReports || [], [settings.iodineSaltReports]);
    
    const staffList = useMemo(() => [
        ...(settings.staff || []),
        ...(settings.ashaWorkers || [])
    ], [settings.staff, settings.ashaWorkers]);

    // Hierarchy: Year -> Month -> StaffID
    const reportIndex = useMemo(() => {
        const index: Record<number, Record<number, Record<string, { name: string, role: string, entriesCount: number, zeroLevels: number }>>> = {};
        
        reports.forEach(report => {
            const year = report.year;
            const month = report.month;
            const staffId = report.staffId;

            if (!index[year]) index[year] = {};
            if (!index[year][month]) index[year][month] = {};
            
            if (!index[year][month][staffId]) {
                const zeroCount = (report.entries || []).filter(e => e.iodineLevel === 0).length;
                index[year][month][staffId] = {
                    name: report.staffName || 'Unknown Staff',
                    role: report.staffRole || 'N/A',
                    entriesCount: (report.entries || []).length,
                    zeroLevels: zeroCount
                };
            }
        });

        return index;
    }, [reports]);

    const sortedYears = useMemo(() => 
        Object.keys(reportIndex).map(Number).sort((a, b) => b - a)
    , [reportIndex]);

    const handleDeleteRecord = (staffId: string, year: number, month: number) => {
        updateIodineSaltReports(prev => (prev || []).filter(r => 
            !(r.staffId === staffId && r.year === year && r.month === month)
        ));
        toast({ title: "Report Removed", variant: 'destructive' });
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
                            <Beaker className="text-primary h-8 w-8"/> Iodine Salt Records
                        </h2>
                        <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest opacity-60">Official Salt Monitoring Archive</p>
                    </div>
                </div>
                <Button asChild className="font-black uppercase tracking-widest h-11 px-8 shadow-xl shadow-primary/20">
                    <Link href="/iodine-salt-testing">
                        <PlusCircle className="mr-2 h-4 w-4"/>NEW TEST REPORT
                    </Link>
                </Button>
            </div>

            <Separator className="bg-slate-200" />

            {sortedYears.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-32 opacity-20 text-slate-400">
                    <ListChecks className="h-24 w-24 mb-4" />
                    <p className="text-2xl font-black uppercase tracking-tighter">No Salt Records Found</p>
                </div>
            ) : (
                <Accordion type="multiple" defaultValue={[String(sortedYears[0])]} className="w-full space-y-6">
                    {sortedYears.map(year => (
                        <AccordionItem key={year} value={String(year)} className="border-none">
                            <h3 className="text-2xl font-black text-slate-800 tracking-tighter border-l-4 border-primary pl-4 uppercase mb-4">{year} ARCHIVE</h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                                {Object.entries(reportIndex[year]).sort(([mA], [mB]) => Number(mB) - Number(mA)).map(([month, staffMap]) => (
                                    <Card key={month} className="border-none shadow-xl rounded-[2rem] overflow-hidden bg-white hover:shadow-2xl transition-all group">
                                        <CardHeader className="bg-slate-800 text-white p-6 pb-4">
                                            <div className="flex justify-between items-center">
                                                <div>
                                                    <CardTitle className="text-xl font-black uppercase tracking-tighter">{monthsList[Number(month)]}</CardTitle>
                                                    <CardDescription className="text-white/50 text-[10px] font-bold uppercase tracking-widest">{Object.keys(staffMap).length} Staff Reports</CardDescription>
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
                                                                    <div className="flex gap-2 mt-1">
                                                                        <span className="text-[8px] font-black text-slate-400 uppercase tracking-tighter">{info.role}</span>
                                                                        <span className={cn("text-[8px] font-black uppercase tracking-tighter", info.zeroLevels > 0 ? "text-destructive" : "text-green-600")}>{info.zeroLevels} UNITS (0%)</span>
                                                                    </div>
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
                                                                            <AlertDialogTitle className="font-black uppercase text-destructive tracking-tighter">Delete Salt Report?</AlertDialogTitle>
                                                                            <AlertDialogDescription className="font-bold text-slate-600">
                                                                                This will permanently remove the record for <span className="text-slate-900">{info.name}</span> in {monthsList[Number(month)]} {year}.
                                                                            </AlertDialogDescription>
                                                                        </AlertDialogHeader>
                                                                        <AlertDialogFooter>
                                                                            <AlertDialogCancel className="font-bold rounded-xl">Cancel</AlertDialogCancel>
                                                                            <AlertDialogAction onClick={() => handleDeleteRecord(staffId, Number(year), Number(month))} className="bg-destructive font-black rounded-xl uppercase text-[10px]">CONFIRM DELETE</AlertDialogAction>
                                                                        </AlertDialogFooter>
                                                                    </AlertDialogContent>
                                                                </AlertDialog>
                                                                <Button asChild variant="ghost" size="sm" className="h-8 w-8 p-0 rounded-full hover:bg-primary hover:text-white transition-all">
                                                                    <Link href={`/iodine-salt-testing?staffId=${staffId}&month=${month}&year=${year}`}>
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
                                            <p className="text-[9px] font-black uppercase text-slate-400 tracking-widest">OFFICIAL MONITORING LOG</p>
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