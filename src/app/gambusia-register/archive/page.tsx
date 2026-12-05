
"use client";

import React, { useMemo, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Archive, Search, Eye, Trash2, Waves, ListChecks, FileDown, History, User, MapPin } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useAppContext } from '@/context/app-context';
import { format, parseISO } from 'date-fns';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Dialog, DialogContent, DialogHeader, DialogTitle as DialogTitleModal, DialogFooter } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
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

export default function GambusiaArchivePage() {
    const router = useRouter();
    const { settings, updateFishReleases } = useAppContext();
    const { toast } = useToast();
    const [searchTerm, setSearchTerm] = useState('');
    const [viewingRelease, setViewingRelease] = useState<any | null>(null);

    const archivedReleases = useMemo(() => {
        const list = (settings.fishReleases || []).filter(r => r.isArchived);
        if (!searchTerm) return list;
        const term = searchTerm.toLowerCase();
        return list.filter(r => r.faliyaName.toLowerCase().includes(term) || r.address.toLowerCase().includes(term));
    }, [settings.fishReleases, searchTerm]);

    const groupedByYear = useMemo(() => {
        const grouped: Record<number, any[]> = {};
        archivedReleases.forEach(r => {
            if (!grouped[r.year]) grouped[r.year] = [];
            grouped[r.year].push(r);
        });
        return Object.entries(grouped).sort(([yA], [yB]) => Number(yB) - Number(yA));
    }, [archivedReleases]);

    const handleRestore = (id: string) => {
        updateFishReleases(prev => prev.map(r => r.id === id ? { ...r, isArchived: false } : r));
        toast({ title: 'Record Restored', description: 'Entry moved back to active registry.' });
    };

    const handleDelete = (id: string) => {
        updateFishReleases(prev => prev.filter(r => r.id !== id));
        toast({ title: 'Archive Purged', variant: 'destructive' });
    };

    return (
        <div className="flex-1 space-y-6 p-4 md:p-8 pt-6 bg-slate-50/30 overflow-x-hidden max-w-full min-h-screen">
            <div className="flex items-center gap-4 mb-2">
                <Button variant="default" size="lg" className="h-12 w-12 p-0 shadow-lg" onClick={() => router.back()}>
                    <ArrowLeft className="h-6 w-6" />
                </Button>
                <div className="flex flex-col">
                    <h2 className="text-3xl font-black tracking-tighter uppercase text-slate-800 leading-none">Biological Archive</h2>
                    <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.3em] opacity-60 mt-1 leading-none">Historical Gambusia Release Terminal</p>
                </div>
            </div>

            <Card className="border-none shadow-xl rounded-[2.5rem] overflow-hidden bg-white">
                <CardHeader className="bg-slate-900 text-white p-8">
                    <div className="flex flex-col sm:flex-row justify-between items-center gap-6">
                        <div className="flex items-center gap-4">
                            <div className="h-14 w-14 rounded-2xl bg-white/10 flex items-center justify-center text-primary border border-white/10 shadow-inner">
                                <Archive className="h-8 w-8 text-amber-500" />
                            </div>
                            <div>
                                <CardTitle className="text-2xl font-black uppercase tracking-tight">Master Archives</CardTitle>
                                <CardDescription className="text-slate-400 font-bold uppercase text-[9px] tracking-widest mt-1">Cold storage of biological deployment history</CardDescription>
                            </div>
                        </div>
                        <div className="relative w-full sm:w-72">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                            <Input
                                placeholder="Search by area..."
                                className="pl-10 h-11 bg-slate-800 border-none text-white font-bold text-xs rounded-xl"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                        </div>
                    </div>
                </CardHeader>
                <CardContent className="p-0">
                    <div className="overflow-x-auto scrollbar-hide">
                        <Accordion type="multiple" className="w-full">
                            {groupedByYear.map(([year, yearReleases]) => (
                                <AccordionItem key={year} value={year} className="border-b last:border-0 border-slate-50">
                                    <AccordionTrigger className="hover:no-underline py-6 px-8 bg-slate-50 group hover:bg-slate-100 transition-all">
                                        <div className="flex items-center gap-4">
                                            <Badge className="bg-slate-900 text-white font-black text-sm px-4 h-8 rounded-xl leading-none">{year}</Badge>
                                            <span className="font-black text-xs uppercase tracking-widest text-slate-500">{yearReleases.length} DEPLOYMENTS ARCHIVED</span>
                                        </div>
                                    </AccordionTrigger>
                                    <AccordionContent className="p-0 bg-white">
                                        <Table>
                                            <TableHeader className="bg-slate-100">
                                                <TableRow className="h-10">
                                                    <TableHead className="font-black text-[9px] uppercase border-r min-w-[220px]">LOCATION ENTITY</TableHead>
                                                    <TableHead className="text-center font-black text-[9px] uppercase border-r">RELEASE DATE</TableHead>
                                                    <TableHead className="text-center font-black text-[9px] uppercase border-r">FOLLOW-UPS</TableHead>
                                                    <TableHead className="text-right font-black text-[9px] uppercase pr-8">MANAGE</TableHead>
                                                </TableRow>
                                            </TableHeader>
                                            <TableBody>
                                                {yearReleases.map(r => (
                                                    <TableRow key={r.id} className="h-16 border-slate-50 group">
                                                        <TableCell className="border-r border-slate-50 opacity-60">
                                                            <div className="flex flex-col">
                                                                <span className="font-black text-xs uppercase text-slate-800">{r.faliyaName}</span>
                                                                <span className="text-[8px] font-bold text-slate-400 mt-1.5 uppercase tracking-widest truncate max-w-[250px]">{r.address}</span>
                                                            </div>
                                                        </TableCell>
                                                        <TableCell className="text-center border-r border-slate-50 opacity-60">
                                                            <span className="text-[10px] font-black text-slate-600">{format(parseISO(r.releaseDate), 'dd MMM yyyy')}</span>
                                                        </TableCell>
                                                        <TableCell className="text-center border-r border-slate-50">
                                                            <Badge variant="secondary" className="font-black text-[8px] uppercase border-none bg-slate-100 text-slate-400 h-4">{r.followUps?.length || 0} LOGS</Badge>
                                                        </TableCell>
                                                        <TableCell className="text-right pr-6">
                                                            <div className="flex justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                                                <Button variant="ghost" size="icon" className="h-8 w-8 text-primary hover:bg-primary/10 rounded-full" onClick={() => setViewingRelease(r)}><Eye className="h-4 w-4"/></Button>
                                                                <Button variant="ghost" size="icon" className="h-8 w-8 text-green-600 hover:bg-green-50 rounded-full" onClick={() => handleRestore(r.id)} title="Restore to Registry"><History className="h-4 w-4"/></Button>
                                                                <AlertDialog>
                                                                    <AlertDialogTrigger asChild>
                                                                        <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:bg-destructive/10 rounded-full"><Trash2 className="h-4 w-4"/></Button>
                                                                    </AlertDialogTrigger>
                                                                    <AlertDialogContent className="rounded-3xl border-none shadow-2xl">
                                                                        <AlertDialogHeader>
                                                                            <AlertDialogTitle className="font-black uppercase tracking-tighter text-destructive text-xl leading-none">Hard Purge Archive?</AlertDialogTitle>
                                                                            <AlertDialogDescription className="font-bold text-slate-600 pt-2 leading-relaxed">Permanently erase archived audit trail for <span className="text-slate-900 font-black">"{r.faliyaName}"</span> from the cloud? This action cannot be reversed.</AlertDialogDescription>
                                                                        </AlertDialogHeader>
                                                                        <AlertDialogFooter><AlertDialogCancel className="font-bold rounded-xl">Cancel</AlertDialogCancel><AlertDialogAction onClick={() => handleDelete(r.id)} className="bg-destructive font-black rounded-xl uppercase text-[10px] tracking-widest leading-none">FINAL PURGE</AlertDialogAction></AlertDialogFooter>
                                                                    </AlertDialogContent>
                                                                </AlertDialog>
                                                            </div>
                                                        </TableCell>
                                                    </TableRow>
                                                ))}
                                            </TableBody>
                                        </Table>
                                    </AccordionContent>
                                </AccordionItem>
                            ))}
                        </Accordion>
                        {groupedByYear.length === 0 && (
                            <div className="text-center py-24 italic opacity-20 uppercase font-black tracking-[0.2em] text-xs">Archive Empty: No Historical Data Points</div>
                        )}
                    </div>
                </CardContent>
                <CardFooter className="bg-slate-50 border-t p-6 flex justify-center">
                    <p className="text-[10px] font-black uppercase text-slate-400 tracking-[0.5em] leading-none italic">AAM Biological Archive Repository v5.0</p>
                </CardFooter>
            </Card>

            <Dialog open={!!viewingRelease} onOpenChange={() => setViewingRelease(null)}>
                <DialogContent className="max-w-2xl rounded-[2.5rem] border-none shadow-2xl p-0 overflow-hidden bg-white">
                    <DialogHeader className="bg-slate-900 text-white p-8 space-y-1 text-left">
                        <div className="flex justify-between items-start">
                            <div className="flex flex-col">
                                <p className="text-amber-500 font-black uppercase text-[9px] tracking-[0.3em] leading-none">ARCHIVED SATELLITE AUDIT</p>
                                <DialogTitleModal className="text-3xl font-black uppercase tracking-tighter leading-none mt-2">{viewingRelease?.faliyaName}</DialogTitleModal>
                                <p className="text-slate-400 font-bold uppercase text-xs tracking-widest mt-1">{viewingRelease?.year} REGISTRY SESSION</p>
                            </div>
                            <Badge className="bg-white/10 text-white border-none font-black text-[10px] py-1 px-3 leading-none">READ ONLY</Badge>
                        </div>
                    </DialogHeader>
                    <ScrollArea className="max-h-[60vh] overflow-y-auto scrollbar-hide">
                        {viewingRelease && (
                            <div className="p-8 space-y-8 bg-white">
                                <div className="grid grid-cols-2 gap-6">
                                    <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 shadow-inner space-y-1">
                                        <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest leading-none">DEPLOYMENT DATE</p>
                                        <p className="text-sm font-black text-slate-800 uppercase leading-none mt-1">{format(parseISO(viewingRelease.releaseDate), 'dd MMM yyyy')}</p>
                                    </div>
                                    <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 shadow-inner space-y-1">
                                        <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest leading-none">TOTAL AUDITS</p>
                                        <p className="text-sm font-black text-slate-800 leading-none mt-1">{(viewingRelease.followUps || []).length}</p>
                                    </div>
                                </div>

                                <div className="space-y-4">
                                    <h4 className="font-black text-xs uppercase tracking-widest text-slate-800 flex items-center gap-2 leading-none">
                                        <History className="h-4 w-4 text-primary" /> Archived Surveillance Logs
                                    </h4>
                                    <div className="space-y-3">
                                        {(viewingRelease.followUps || []).map((f: any) => (
                                            <div key={f.id} className="p-4 bg-slate-50 rounded-2xl border border-slate-100 shadow-sm opacity-70">
                                                <div className="flex justify-between items-start mb-3">
                                                    <p className="font-black text-[10px] text-slate-500 uppercase">{format(parseISO(f.date), 'dd MMM yyyy')}</p>
                                                    <Badge variant="outline" className="text-[7px] h-4 font-black bg-white">{f.inspectorName.toUpperCase()}</Badge>
                                                </div>
                                                <div className="grid grid-cols-2 gap-4">
                                                    <div className="flex flex-col gap-1">
                                                        <span className="text-[8px] font-black text-slate-400 uppercase">FISH STATUS</span>
                                                        <span className="text-[10px] font-bold uppercase text-slate-700">{f.fishStatus}</span>
                                                    </div>
                                                    <div className="flex flex-col gap-1">
                                                        <span className="text-[8px] font-black text-slate-400 uppercase">WATER LEVEL</span>
                                                        <span className="text-[10px] font-bold text-slate-700 uppercase">{f.waterStatus}</span>
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        )}
                    </ScrollArea>
                    <DialogFooter className="p-4 bg-slate-50 border-t rounded-b-[2.5rem]">
                        <Button className="w-full font-black uppercase tracking-widest h-12 text-[10px] rounded-2xl shadow-xl leading-none" onClick={() => setViewingRelease(null)}>CLOSE ARCHIVE TERMINAL</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
