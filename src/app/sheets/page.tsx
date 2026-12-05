
"use client";

import React, { useState, useMemo } from 'react';
import { useAppContext } from '@/context/app-context';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, PlusCircle, Trash2, Edit, Table as TableIcon, FileSpreadsheet, Eye, Save, X } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useToast } from '@/hooks/use-toast';
import type { SheetRecord } from '@/lib/types';
import { format, parseISO } from 'date-fns';
import { Separator } from '@/components/ui/separator';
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

export default function SheetsPage() {
    const router = useRouter();
    const { settings, updateSheets } = useAppContext();
    const { toast } = useToast();

    const sheets = useMemo(() => settings.sheets || [], [settings.sheets]);

    const [title, setTitle] = useState('');
    const [isCreating, setIsCreating] = useState(false);

    const sortedSheets = useMemo(() => {
        return [...sheets].sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
    }, [sheets]);

    const handleCreateSheet = () => {
        if (!title.trim()) {
            toast({ variant: 'destructive', title: 'Name Required' });
            return;
        }

        const newSheet: SheetRecord = {
            id: `sheet-${Date.now()}`,
            title: title.trim().toUpperCase(),
            data: {}, 
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            aamCentreId: settings.aamCentreId!,
        };

        updateSheets(prev => [newSheet, ...(prev || [])]);
        setTitle('');
        setIsCreating(false);
        toast({ title: 'Sheet Created' });
        router.push(`/sheets/${newSheet.id}`);
    };

    const handleDelete = (id: string) => {
        updateSheets(prev => prev.filter(s => s.id !== id));
        toast({ title: 'Sheet Removed', variant: 'destructive' });
    };

    return (
        <div className="flex-1 space-y-6 p-4 md:p-8 pt-6 bg-slate-50/30 min-h-screen">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                    <Button variant="default" size="lg" className="h-12 w-12 p-0 shadow-lg" onClick={() => router.back()}>
                        <ArrowLeft className="h-6 w-6" />
                    </Button>
                    <div>
                        <h2 className="text-3xl font-black tracking-tighter uppercase text-slate-800 flex items-center gap-3">
                            <FileSpreadsheet className="text-primary h-8 w-8"/> Master Sheets
                        </h2>
                        <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest opacity-60">High-Performance Data Grids</p>
                    </div>
                </div>
                <Button onClick={() => setIsCreating(true)} className="font-black uppercase tracking-widest shadow-xl shadow-primary/30 h-11 px-8 rounded-2xl">
                    <PlusCircle className="mr-2 h-4 w-4"/> NEW SPREADSHEET
                </Button>
            </div>

            {isCreating && (
                <Card className="border-primary/20 shadow-xl rounded-3xl overflow-hidden bg-white animate-in slide-in-from-top-4">
                    <CardHeader className="bg-slate-800 text-white p-6">
                        <CardTitle className="text-sm font-black uppercase tracking-widest leading-none">Initialize New Workbook</CardTitle>
                    </CardHeader>
                    <CardContent className="p-6 flex gap-4 items-end">
                        <div className="flex-1 space-y-1.5">
                            <Label className="text-[10px] font-black uppercase text-slate-500 ml-1">Workbook Label</Label>
                            <Input 
                                value={title} 
                                onChange={e => setTitle(e.target.value)} 
                                placeholder="e.g., MONTHLY EXPENDITURE LOG" 
                                className="h-12 font-black uppercase text-lg border-2 border-slate-100 rounded-2xl focus:border-primary transition-all"
                                autoFocus
                                onKeyDown={e => e.key === 'Enter' && handleCreateSheet()}
                            />
                        </div>
                        <div className="flex gap-2">
                            <Button variant="ghost" onClick={() => setIsCreating(false)} className="h-12 rounded-2xl font-bold uppercase text-xs">Cancel</Button>
                            <Button onClick={handleCreateSheet} className="h-12 px-8 rounded-2xl font-black uppercase tracking-widest shadow-lg">CREATE SHEET</Button>
                        </div>
                    </CardContent>
                </Card>
            )}

            <Separator className="bg-slate-200" />

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {sortedSheets.length > 0 ? (
                    sortedSheets.map(sheet => (
                        <Card key={sheet.id} className="border-none shadow-xl rounded-3xl overflow-hidden bg-white hover:shadow-2xl transition-all group">
                            <CardHeader className="bg-slate-50 group-hover:bg-primary/5 transition-colors p-6 pb-4 border-b">
                                <div className="flex justify-between items-start">
                                    <div className="h-10 w-10 rounded-2xl bg-primary/10 flex items-center justify-center text-primary shadow-inner">
                                        <TableIcon className="h-5 w-5" />
                                    </div>
                                    <Badge variant="outline" className="text-[8px] font-black uppercase border-slate-200">1000 X 100 GRID</Badge>
                                </div>
                                <CardTitle className="text-lg font-black uppercase tracking-tight text-slate-800 mt-4 leading-none group-hover:text-primary transition-colors">{sheet.title}</CardTitle>
                                <CardDescription className="text-[9px] font-bold uppercase tracking-widest mt-2">Last Modified: {format(parseISO(sheet.updatedAt), 'PPP p')}</CardDescription>
                            </CardHeader>
                            <CardContent className="p-6 flex flex-col gap-4">
                                <div className="flex gap-2">
                                    <Button asChild className="flex-1 font-black text-[10px] uppercase h-10 rounded-xl shadow-md">
                                        <Link href={`/sheets/${sheet.id}`}>
                                            <Edit className="mr-1.5 h-3.5 w-3.5"/> OPEN TERMINAL
                                        </Link>
                                    </Button>
                                    <AlertDialog>
                                        <AlertDialogTrigger asChild>
                                            <Button variant="ghost" size="icon" className="h-10 w-10 text-destructive hover:bg-destructive/5 rounded-xl">
                                                <Trash2 className="h-4 w-4" />
                                            </Button>
                                        </AlertDialogTrigger>
                                        <AlertDialogContent className="rounded-3xl border-none shadow-2xl">
                                            <AlertDialogHeader>
                                                <AlertDialogTitle className="font-black uppercase text-destructive tracking-tighter text-xl">Purge Spreadsheet?</AlertDialogTitle>
                                                <AlertDialogDescription className="font-bold text-slate-600 pt-2">
                                                    Permanently erase all 100,000 cells of <span className="text-slate-900 font-black">"{sheet.title}"</span>? This data cannot be recovered.
                                                </AlertDialogDescription>
                                            </AlertDialogHeader>
                                            <AlertDialogFooter>
                                                <AlertDialogCancel className="font-bold rounded-xl">Cancel</AlertDialogCancel>
                                                <AlertDialogAction onClick={() => handleDelete(sheet.id)} className="bg-destructive font-black rounded-xl uppercase text-[10px] tracking-widest">DELETE FOREVER</AlertDialogAction>
                                            </AlertDialogFooter>
                                        </AlertDialogContent>
                                    </AlertDialog>
                                </div>
                            </CardContent>
                            <CardFooter className="bg-slate-50 border-t p-3 flex justify-center">
                                <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Official Audit Snapshot Active</span>
                            </CardFooter>
                        </Card>
                    ))
                ) : (
                    <div className="col-span-full py-32 text-center border-2 border-dashed rounded-[2.5rem] bg-muted/10 opacity-20 flex flex-col items-center">
                        <FileSpreadsheet className="h-20 w-20 mb-4" />
                        <p className="text-xl font-black uppercase tracking-[0.2em]">Registry Library Empty</p>
                    </div>
                )}
            </div>
        </div>
    );
}
