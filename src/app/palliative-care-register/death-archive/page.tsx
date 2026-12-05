
"use client";

import React, { useMemo, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Skull, User, Eye, Trash2, Search, ClipboardList, ShieldCheck, Activity } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useAppContext } from '@/context/app-context';
import { format, parseISO } from 'date-fns';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { useToast } from '@/hooks/use-toast';

export default function PalliativeDeathArchivePage() {
    const router = useRouter();
    const { settings, updatePalliativePatients } = useAppContext();
    const { toast } = useToast();
    const [searchTerm, setSearchTerm] = useState('');

    const deceasedPatients = useMemo(() => {
        const list = (settings.palliativePatients || []).filter(p => p.status === 'Death');
        if (!searchTerm) return list;
        const term = searchTerm.toLowerCase();
        return list.filter(p => p.name.toLowerCase().includes(term));
    }, [settings.palliativePatients, searchTerm]);

    const handleHardPurge = (id: string) => {
        updatePalliativePatients(prev => prev.filter(p => p.id !== id));
        toast({ title: 'Record Purged', variant: 'destructive' });
    };

    return (
        <div className="flex-1 space-y-6 p-4 md:p-8 pt-6 bg-slate-50/30 overflow-x-hidden max-w-full min-h-screen">
            <div className="flex items-center gap-4 mb-2">
                <Button variant="default" size="lg" className="h-12 w-12 p-0 shadow-lg" onClick={() => router.back()}>
                    <ArrowLeft className="h-6 w-6" />
                </Button>
                <div className="flex flex-col">
                    <h2 className="text-3xl font-black tracking-tighter uppercase text-slate-800 leading-none">Deceased Registry</h2>
                    <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.3em] opacity-60 mt-1 leading-none">Palliative Case Mortality Archive</p>
                </div>
            </div>

            <Card className="border-none shadow-xl rounded-[2.5rem] overflow-hidden bg-white">
                <CardHeader className="bg-slate-900 text-white p-8">
                    <div className="flex flex-col sm:flex-row justify-between items-center gap-6">
                        <div className="flex items-center gap-4">
                            <div className="h-14 w-14 rounded-2xl bg-white/10 flex items-center justify-center text-primary border border-white/10 shadow-inner">
                                <Skull className="h-8 w-8 text-rose-500" />
                            </div>
                            <div>
                                <CardTitle className="text-2xl font-black uppercase tracking-tight">Mortality Archive</CardTitle>
                                <CardDescription className="text-slate-400 font-bold uppercase text-[9px] tracking-widest mt-1">Permanent record of decommissioned clinical cases</CardDescription>
                            </div>
                        </div>
                        <div className="relative w-full sm:w-72">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                            <Input
                                placeholder="Search by name..."
                                className="pl-10 h-11 bg-slate-800 border-none text-white font-bold text-xs rounded-xl"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                        </div>
                    </div>
                </CardHeader>
                <CardContent className="p-0">
                    <div className="overflow-x-auto scrollbar-hide">
                        <Table>
                            <TableHeader className="bg-slate-50">
                                <TableRow className="h-12 hover:bg-transparent">
                                    <TableHead className="font-black text-[9px] uppercase border-r min-w-[220px]">PATIENT ENTITY</TableHead>
                                    <TableHead className="font-black text-[9px] uppercase border-r min-w-[180px]">LAST KNOWN CONDITION</TableHead>
                                    <TableHead className="text-center font-black text-[9px] uppercase border-r">DEATH DATE</TableHead>
                                    <TableHead className="text-right font-black text-[9px] uppercase pr-8">MANAGE</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {deceasedPatients.length > 0 ? deceasedPatients.map(p => (
                                    <TableRow key={p.id} className="h-20 hover:bg-slate-50 transition-colors border-slate-50 group">
                                        <TableCell className="border-r border-slate-50 opacity-60">
                                            <div className="flex items-center gap-3">
                                                <div className="h-10 w-10 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-400 border shadow-sm">
                                                    <User className="h-5 w-5" />
                                                </div>
                                                <div className="flex flex-col">
                                                    <span className="font-black text-sm uppercase text-slate-800 leading-none">{p.name}</span>
                                                    <span className="text-[8px] font-bold text-slate-400 mt-1.5 uppercase tracking-widest">{p.gender} | {p.age} Yrs</span>
                                                </div>
                                            </div>
                                        </TableCell>
                                        <TableCell className="border-r border-slate-50 opacity-60">
                                            <div className="flex flex-col">
                                                <Badge variant="outline" className="w-fit font-black text-[8px] uppercase border-slate-200 text-slate-500 h-4 px-2 leading-none">{p.condition}</Badge>
                                                <span className="text-[10px] font-bold text-slate-400 mt-1 uppercase truncate max-w-[150px]">{p.address}</span>
                                            </div>
                                        </TableCell>
                                        <TableCell className="text-center border-r border-slate-50">
                                            <div className="flex flex-col items-center">
                                                <span className="text-xs font-black text-rose-600 leading-none">{p.deathDate ? format(parseISO(p.deathDate), 'dd MMM yyyy') : 'N/A'}</span>
                                                <span className="text-[7px] font-black uppercase text-slate-400 mt-1 tracking-widest leading-none">ARCHIVE TIMESTAMP</span>
                                            </div>
                                        </TableCell>
                                        <TableCell className="text-right pr-6">
                                            <div className="flex justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                                <AlertDialog>
                                                    <AlertDialogTrigger asChild>
                                                        <Button variant="ghost" size="icon" className="h-9 w-9 text-destructive hover:bg-destructive/10 rounded-full"><Trash2 className="h-4 w-4"/></Button>
                                                    </AlertDialogTrigger>
                                                    <AlertDialogContent className="rounded-3xl border-none shadow-2xl">
                                                        <AlertDialogHeader>
                                                            <AlertDialogTitle className="font-black uppercase tracking-tighter text-destructive text-xl leading-none">Hard Purge Archive?</AlertDialogTitle>
                                                            <AlertDialogDescription className="font-bold text-slate-600 pt-2 leading-relaxed">Permanently erase archived mortality data for <span className="text-slate-900 font-black">"{p.name}"</span>? This data is currently in cold storage.</AlertDialogDescription>
                                                        </AlertDialogHeader>
                                                        <AlertDialogFooter><AlertDialogCancel className="font-bold rounded-xl">Cancel</AlertDialogCancel><AlertDialogAction onClick={() => handleHardPurge(p.id)} className="bg-destructive font-black rounded-xl uppercase text-[10px] tracking-widest leading-none">FINAL PURGE</AlertDialogAction></AlertDialogFooter>
                                                    </AlertDialogContent>
                                                </AlertDialog>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                )) : (
                                    <TableRow><TableCell colSpan={4} className="text-center py-24 italic opacity-20 uppercase font-black tracking-[0.2em] text-xs">Archive Empty: No Deceased Records</TableCell></TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </div>
                </CardContent>
                <CardFooter className="bg-slate-50 border-t p-6 flex justify-center">
                    <p className="text-[10px] font-black uppercase text-slate-400 tracking-[0.5em] leading-none italic">AAM Palliative Mortality Cold Storage Terminal v5.0</p>
                </CardFooter>
            </Card>
        </div>
    );
}
