
"use client";

import React, { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import type { Faliya, HeadOfFamily, DeathRecord } from '@/lib/types';
import { format, parseISO, getYear } from 'date-fns';
import { ArrowLeft, PlusCircle, Trash2, Edit, Save, X, FileDown, ClipboardPaste, ListPlus, Skull, Users, ChevronDown, ShieldCheck, ClipboardList, Activity } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { useAppContext } from '@/context/app-context';
import SetupScreen from '@/components/setup-screen';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription, DialogTitle as DialogTitleModal } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';
import { addFontAndSet } from '@/lib/fonts/PTSans-Regular-normal';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';

const BulkPasteDialog = ({ faliyas, onSave, onCancel }: { faliyas: Faliya[], onSave: (faliyaId: string, names: string[]) => void, onCancel: () => void }) => {
    const [pastedText, setPastedText] = useState('');
    const [targetFaliyaId, setTargetFaliyaId] = useState('');
    
    const handleProcess = () => {
        const names = pastedText.split('\n').map(n => n.trim()).filter(n => n !== '');
        if (!targetFaliyaId) {
            alert("Please select a Faliya first.");
            return;
        }
        if (names.length === 0) {
            alert("Please paste some names.");
            return;
        }
        onSave(targetFaliyaId, names);
    };

    return (
        <DialogContent className="max-w-2xl rounded-3xl border-none shadow-2xl overflow-hidden p-0 bg-white">
            <DialogHeader className="bg-slate-800 text-white p-8">
                <DialogTitle className="text-2xl font-black uppercase tracking-tighter text-left leading-none">Bulk Import Hub</DialogTitle>
                <DialogDescription className="font-bold text-slate-400 uppercase text-[9px] tracking-widest mt-2 leading-none text-left">Fast-track regional head registration</DialogDescription>
            </DialogHeader>
            <div className="p-8 space-y-6 text-left">
                <div className="space-y-1.5 text-left text-left">
                    <Label className="text-[10px] font-black uppercase text-slate-500 ml-1 leading-none text-left">1. Destination Area</Label>
                    <Select value={targetFaliyaId} onValueChange={setTargetFaliyaId}>
                        <SelectTrigger className="h-11 font-bold border-slate-200 rounded-xl shadow-sm text-left"><SelectValue placeholder="Which Faliya to add to?" /></SelectTrigger>
                        <SelectContent className="rounded-xl text-left">
                            {faliyas.map(f => <SelectItem key={f.id} value={f.id} className="font-bold text-left">{f.name}</SelectItem>)}
                        </SelectContent>
                    </Select>
                </div>
                <div className="space-y-1.5 text-left text-left">
                    <Label className="text-[10px] font-black uppercase text-slate-500 ml-1 leading-none text-left">2. Payload (Paste Names Here)</Label>
                    <Textarea 
                        placeholder="Name 1&#10;Name 2&#10;Name 3..." 
                        rows={10} 
                        value={pastedText} 
                        onChange={(e) => setPastedText(e.target.value)}
                        className="font-bold border-2 border-slate-100 shadow-inner rounded-2xl resize-none text-left"
                    />
                </div>
            </div>
            <DialogFooter className="bg-slate-50 p-6 border-t flex justify-end gap-3 text-left">
                <Button variant="ghost" onClick={onCancel} className="font-black uppercase text-xs">Discard</Button>
                <Button onClick={handleProcess} className="font-black uppercase tracking-widest shadow-xl shadow-primary/30 h-12 px-12 rounded-2xl leading-none text-left">PROCESS IMPORT</Button>
            </DialogFooter>
        </DialogContent>
    );
};

const FaliyaHeadOfFamilyManager = ({ faliya, onUpdate, onMortality }: { faliya: Faliya, onUpdate: (updatedFaliya: Faliya) => void, onMortality: (head: HeadOfFamily, faliyaName: string) => void }) => {
    const [newHeadName, setNewHeadName] = useState('');
    const [editingHead, setEditingHead] = useState<HeadOfFamily | null>(null);
    const { toast } = useToast();

    const heads = faliya.headsOfFamily || [];

    const reassignSrNos = (list: HeadOfFamily[]) => {
        return list.sort((a,b) => (a.srNo || 0) - (b.srNo || 0)).map((item, index) => ({ ...item, srNo: index + 1 }));
    };
    
    const handleAddHead = () => {
        const trimmedName = newHeadName.trim();
        if (!trimmedName) return;

        const newHead: HeadOfFamily = { 
            id: `hof-${Date.now()}`, 
            srNo: (heads.length || 0) + 1, 
            name: trimmedName.toUpperCase(),
            status: 'Alive'
        };
        const updatedList = [...heads, newHead];
        
        onUpdate({ ...faliya, headsOfFamily: reassignSrNos(updatedList) });
        setNewHeadName('');
        toast({ title: 'Record Committed' });
    };

    const handleSaveEdit = () => {
        if (!editingHead || !editingHead.name.trim()) return;
        const updatedList = heads.map(h => h.id === editingHead.id ? { ...editingHead, name: editingHead.name.toUpperCase() } : h);
        onUpdate({ ...faliya, headsOfFamily: reassignSrNos(updatedList) });
        setEditingHead(null);
        toast({ title: 'Update Applied' });
    };

    const handleDeleteHead = (id: string) => {
        const updatedList = reassignSrNos(heads.filter(h => h.id !== id));
        onUpdate({ ...faliya, headsOfFamily: updatedList });
        toast({ title: 'Record Purged', variant: 'destructive' });
    };

    const handleStatusChange = (head: HeadOfFamily, newStatus: 'Alive' | 'Dead') => {
        if (newStatus === 'Dead') {
            onMortality(head, faliya.name);
            const updatedList = reassignSrNos(heads.filter(h => h.id !== head.id));
            onUpdate({ ...faliya, headsOfFamily: updatedList });
        } else {
            const updatedList = heads.map(h => h.id === head.id ? { ...h, status: newStatus } : h);
            onUpdate({ ...faliya, headsOfFamily: updatedList });
        }
    };

    return (
        <div className="space-y-6 text-left">
             <div className="flex items-center gap-3 p-4 bg-slate-50 rounded-[1.5rem] border-2 border-slate-100 shadow-inner text-left">
                <Input 
                    value={newHeadName} 
                    onChange={e => setNewHeadName(e.target.value)} 
                    placeholder="Type legal name of head..." 
                    onKeyDown={e => e.key === 'Enter' && handleAddHead()}
                    className="bg-white border-slate-200 font-black uppercase text-sm h-11 rounded-xl shadow-sm"
                />
                 <Button onClick={handleAddHead} className="font-black uppercase text-[10px] h-11 px-8 rounded-xl shadow-lg leading-none">COMMIT</Button>
            </div>
            <div className="rounded-2xl border border-slate-100 shadow-sm bg-white overflow-hidden text-left">
                <Table className="text-left">
                    <TableHeader className="bg-slate-50 text-left">
                        <TableRow className="h-10 text-left">
                            <TableHead className="w-16 text-center font-black text-[9px] uppercase tracking-widest text-slate-500 border-r">SR.</TableHead>
                            <TableHead className="font-black text-[9px] uppercase tracking-widest text-slate-500 border-r text-left">OFFICIAL HEAD OF FAMILY NAME</TableHead>
                            <TableHead className="text-center font-black text-[9px] uppercase tracking-widest text-slate-500 border-r">STATUS</TableHead>
                            <TableHead className="text-right font-black text-[9px] uppercase tracking-widest text-slate-500 pr-8">ACTIONS</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody className="text-left">
                        {(heads || []).length > 0 ? heads.map(head => (
                            <TableRow key={head.id} className="hover:bg-primary/5 transition-all h-14 border-slate-50 group text-left">
                                <TableCell className="text-center font-black text-[11px] text-slate-400 border-r border-slate-100">{head.srNo}</TableCell>
                                <TableCell className="border-r border-slate-100 p-0 text-left">
                                    {editingHead?.id === head.id ? (
                                        <Input value={editingHead.name} onChange={(e) => setEditingHead({ ...editingHead, name: e.target.value })} className="h-14 font-black uppercase text-sm border-none bg-primary/5 rounded-none shadow-none focus-visible:ring-0 text-left" autoFocus />
                                    ) : (
                                        <span className="font-black text-sm uppercase text-slate-700 block px-4 leading-none text-left">{head.name}</span>
                                    )}
                                </TableCell>
                                <TableCell className="text-center border-r border-slate-100 p-0">
                                    <Select value={head.status || 'Alive'} onValueChange={(v: any) => handleStatusChange(head, v)}>
                                        <SelectTrigger className={cn("h-14 font-black text-[10px] uppercase border-none shadow-none w-full rounded-none justify-center", head.status === 'Dead' ? "text-rose-600 bg-rose-50" : "text-green-600 bg-green-50/30")}>
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent className="rounded-xl border-none shadow-2xl text-left">
                                            <SelectItem value="Alive" className="font-black text-[10px] uppercase text-green-600">ALIVE (COMMITTED)</SelectItem>
                                            <SelectItem value="Dead" className="font-black text-[10px] uppercase text-rose-600">DEAD (PURGE/SYNC)</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </TableCell>
                                <TableCell className="text-right pr-6">
                                    <div className="flex justify-end gap-1 text-left">
                                        {editingHead?.id === head.id ? (
                                            <>
                                                <Button size="icon" variant="ghost" className="h-9 w-9 text-green-600 hover:bg-green-50 rounded-full" onClick={handleSaveEdit}><Save className="h-4 w-4" /></Button>
                                                <Button size="icon" variant="ghost" className="h-9 w-9 text-slate-400 rounded-full" onClick={() => setEditingHead(null)}><X className="h-4 w-4" /></Button>
                                            </>
                                        ) : (
                                            <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity text-left">
                                                <Button size="icon" variant="ghost" className="h-9 w-9 text-blue-600 hover:bg-blue-50 rounded-full text-left" onClick={() => setEditingHead(head)}><Edit className="h-4 w-4"/></Button>
                                                <AlertDialog>
                                                    <AlertDialogTrigger asChild>
                                                        <Button size="icon" variant="ghost" className="h-9 w-9 text-destructive hover:bg-destructive/5 rounded-full"><Trash2 className="h-4 w-4"/></Button>
                                                    </AlertDialogTrigger>
                                                    <AlertDialogContent className="rounded-3xl border-none shadow-2xl text-left text-left">
                                                        <AlertDialogHeader className="text-left text-left">
                                                            <AlertDialogTitle className="font-black uppercase tracking-tighter text-destructive text-left leading-none text-left">Purge Family Record?</AlertDialogTitle>
                                                            <AlertDialogDescription className="font-bold text-slate-600 pt-2 text-left leading-relaxed text-left">This will remove <span className="text-slate-900 font-black">"{head.name}"</span> from the global registry permanently. This action is irreversible.</AlertDialogDescription>
                                                        </AlertDialogHeader>
                                                        <AlertDialogFooter className="text-left text-left text-left"><AlertDialogCancel className="font-bold rounded-xl text-left">Cancel</AlertDialogCancel><AlertDialogAction onClick={() => handleDeleteHead(head.id)} className="bg-destructive font-black rounded-xl uppercase text-[10px] leading-none text-left">DELETE</AlertDialogAction></AlertDialogFooter>
                                                    </AlertDialogContent>
                                                </AlertDialog>
                                            </div>
                                        )}
                                    </div>
                                </TableCell>
                            </TableRow>
                        )) : (
                            <TableRow><TableCell colSpan={4} className="text-center py-20 italic opacity-20 uppercase font-black tracking-[0.2em] text-xs">Registry Interface Standby</TableCell></TableRow>
                        )}
                    </TableBody>
                </Table>
            </div>
        </div>
    )
};

export default function FamilyHealthRegisterPage() {
    const router = useRouter();
    const { settings, updateFaliyas, updateDeathRecords, isInitialSetup } = useAppContext();
    const { toast } = useToast();
    const [showBulkDialog, setShowBulkDialog] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');

    const faliyas = useMemo(() => {
        const list = settings.faliyas || [];
        return [...list].sort((a,b) => a.name.localeCompare(b.name));
    }, [settings.faliyas]);

    const filteredFaliyas = useMemo(() => {
        if (!searchTerm) return faliyas;
        const term = searchTerm.toLowerCase();
        return faliyas.filter(f => f.name.toLowerCase().includes(term));
    }, [faliyas, searchTerm]);

    const handleUpdateFaliya = (updatedFaliya: Faliya) => {
        updateFaliyas(prev => (prev || []).map(f => f.id === updatedFaliya.id ? updatedFaliya : f));
    };

    const handleMortalityTransfer = (head: HeadOfFamily, faliyaName: string) => {
        const deathRecord: DeathRecord = {
            id: `death-hof-${Date.now()}`,
            srNo: (settings.deathRecords?.length || 0) + 1,
            year: getYear(new Date()),
            name: head.name,
            age: 0, 
            deathDate: new Date().toISOString(),
            deathPlace: 'Home',
            faliya: faliyaName,
            remarks: `[AUTO-TRANSFER] Head of Family moved from register due to mortality audit.`,
            aamCentreId: settings.aamCentreId!,
            aamCentreName: settings.aamCentreName
        };
        updateDeathRecords(prev => [...(prev || []), deathRecord]);
        toast({ title: 'Terminal Protocol: Mortality Synced', description: `${head.name} archived in Death Register.` });
    };

    const handleBulkSave = (faliyaId: string, names: string[]) => {
        const faliya = faliyas.find(f => f.id === faliyaId);
        if (!faliya) return;

        const currentHeads = faliya.headsOfFamily || [];
        const newHeads: HeadOfFamily[] = names.map((name, index) => ({
            id: `hof-bulk-${Date.now()}-${index}-${Math.random()}`,
            srNo: currentHeads.length + index + 1,
            name: name.toUpperCase(),
            status: 'Alive'
        }));

        const updatedHeads = [...currentHeads, ...newHeads].map((h, i) => ({ ...h, srNo: i + 1 }));
        handleUpdateFaliya({ ...faliya, headsOfFamily: updatedHeads });
        
        setShowBulkDialog(false);
        toast({ title: "Bulk Sync Successful", description: `${names.length} entities indexed to ${faliya.name}.` });
    };
    
    const handleExport = (faliya: Faliya) => {
        const doc = new jsPDF();
        addFontAndSet(doc);
        const pageWidth = doc.internal.pageSize.getWidth();
        const pageHeight = doc.internal.pageSize.getHeight();
        
        doc.setDrawColor(30, 41, 59);
        doc.setLineWidth(0.5);
        doc.rect(5, 5, pageWidth - 10, pageHeight - 10);
        doc.setLineWidth(0.1);
        doc.rect(6, 6, pageWidth - 12, pageHeight - 12);

        doc.setFontSize(18).setFont('helvetica', 'bold').setTextColor(30, 41, 59);
        doc.text("FAMILY HEALTH MASTER REGISTER", pageWidth / 2, 15, { align: 'center' });
        doc.setFontSize(10).setFont('helvetica', 'normal').setTextColor(100);
        doc.text(`Official Protocol Record | Centre: ${settings.aamCentreName.toUpperCase()}`, pageWidth / 2, 21, { align: 'center' });

        const tableRows = (faliya.headsOfFamily || []).sort((a,b) => a.srNo - b.srNo).map(h => [h.srNo, h.name.toUpperCase(), h.status?.toUpperCase() || 'ALIVE']);
        
        (doc as any).autoTable({
            head: [["SR. NO", "OFFICIAL HEAD OF FAMILY NAME", "CURRENT STATUS"]],
            body: tableRows,
            startY: 32,
            theme: 'grid',
            headStyles: { fillColor: [30, 41, 59], fontSize: 10, halign: 'center' },
            styles: { fontSize: 9, halign: 'left', font: 'helvetica' },
            columnStyles: { 0: { halign: 'center', cellWidth: 25 }, 2: { halign: 'center', cellWidth: 40 } },
            margin: { left: 15, right: 15 }
        });

        const footerText = `System Generated Satellite Report | ${format(new Date(), 'PPP p')}`;
        doc.setFontSize(7).setTextColor(150);
        doc.text(footerText, pageWidth - 15, pageHeight - 15, { align: 'right' });
        doc.save(`FAMILY_LEDGER_${faliya.name.replace(/\s/g, '_')}.pdf`);
    };

    if (isInitialSetup) return <SetupScreen />;

    return (
        <div className="flex-1 space-y-6 p-4 md:p-8 pt-6 bg-slate-50/30 overflow-x-hidden max-w-full min-h-screen text-left">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-2 text-left">
                <div className="flex items-center gap-4 text-left">
                    <Button variant="default" size="lg" className="h-12 w-12 p-0 shadow-lg text-left" onClick={() => router.back()}>
                        <ArrowLeft className="h-6 w-6 text-left" />
                    </Button>
                    <div className="flex flex-col text-left">
                        <h2 className="text-3xl font-black tracking-tighter uppercase text-slate-800 leading-none text-left">Family Register</h2>
                        <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.3em] opacity-60 mt-1 leading-none text-left">Heads of Family Demographic Hub</p>
                    </div>
                </div>
                <div className="flex gap-2 w-full md:w-auto text-left">
                    <Button onClick={() => setShowBulkDialog(true)} variant="outline" className="flex-1 md:flex-none font-black uppercase text-[10px] tracking-widest border-2 h-11 border-primary/20 text-primary hover:bg-primary/5 bg-white shadow-sm px-8 leading-none">
                        <ClipboardPaste className="mr-2 h-4 w-4"/> BULK IMPORT HUB
                    </Button>
                    <Badge variant="outline" className="h-11 px-4 border-2 border-primary/20 bg-white flex items-center gap-2 text-left">
                        <ShieldCheck className="h-4 w-4 text-primary text-left" />
                        <span className="font-black text-[10px] uppercase tracking-widest text-slate-600 leading-none text-left">Protocol Active</span>
                    </Badge>
                </div>
            </div>

            <Card className="border-none shadow-xl rounded-[2.5rem] overflow-hidden bg-white text-left">
                <CardHeader className="bg-slate-800 text-white p-8 text-left">
                    <div className="flex flex-col sm:flex-row justify-between items-center gap-6 text-left">
                        <div className="flex items-center gap-4 text-left">
                            <div className="h-14 w-14 rounded-2xl bg-primary/10 flex items-center justify-center text-primary border border-primary/20 shadow-inner text-left">
                                <ClipboardList className="h-8 w-8 text-left" />
                            </div>
                            <div className="text-left">
                                <CardTitle className="text-2xl font-black uppercase tracking-tight text-left leading-none">Master Registry Index</CardTitle>
                                <CardDescription className="text-slate-400 font-bold uppercase text-[9px] tracking-widest mt-2 leading-none text-left">Official regional population ledger</CardDescription>
                            </div>
                        </div>
                        <div className="relative w-full sm:w-72 text-left">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500 text-left" />
                            <Input 
                                placeholder="Filter areas..." 
                                className="pl-10 h-11 bg-slate-700/50 border-none text-white font-bold text-xs rounded-xl placeholder:text-slate-500 focus:ring-primary/20 text-left"
                                value={searchTerm}
                                onChange={e => setSearchTerm(e.target.value)}
                            />
                        </div>
                    </div>
                </CardHeader>
                <CardContent className="p-0 text-left">
                    <ScrollArea className="w-full text-left">
                        <Accordion type="single" collapsible className="w-full text-left">
                            {filteredFaliyas.map(faliya => (
                                <AccordionItem key={faliya.id} value={faliya.id} className="border-b last:border-0 hover:bg-slate-50 transition-all group text-left">
                                    <div className="flex items-center p-2 w-full text-left text-left">
                                        <AccordionTrigger className="hover:no-underline py-4 px-6 flex-1 group-data-[state=open]:bg-primary group-data-[state=open]:text-white rounded-2xl transition-colors text-left text-left">
                                            <div className="flex items-center justify-between w-full pr-4 text-left text-left">
                                                <div className="flex items-center gap-4 text-left text-left">
                                                    <div className="h-10 w-10 rounded-xl bg-slate-100 text-slate-800 border-none flex items-center justify-center font-black text-lg group-data-[state=open]:bg-white/20 group-data-[state=open]:text-white transition-colors shadow-inner text-left text-left">
                                                        {faliya.name.charAt(0)}
                                                    </div>
                                                    <div className="text-left text-left">
                                                        <h3 className="text-lg font-black uppercase tracking-tighter leading-none text-left text-left">{faliya.name}</h3>
                                                        <p className="text-[10px] font-bold opacity-60 uppercase tracking-widest mt-1.5 leading-none text-left text-left">{(faliya.headsOfFamily || []).length} LOGGED ENTITIES</p>
                                                    </div>
                                                </div>
                                                <Badge variant="outline" className="font-black text-[9px] border-primary/20 bg-white/10 uppercase h-5 group-data-[state=open]:border-white/20 leading-none text-left text-left">REGIONAL INDEX</Badge>
                                            </div>
                                        </AccordionTrigger>
                                        <div className="flex items-center gap-2 pl-4 pr-6 text-left" onClick={(e) => e.stopPropagation()}>
                                            <Button size="sm" variant="ghost" className="h-10 font-black uppercase text-[10px] text-slate-400 hover:text-primary transition-all rounded-full px-6 leading-none text-left" onClick={() => handleExport(faliya)}>
                                                <FileDown className="mr-2 h-4 w-4 text-left"/> VOUCHER PDF
                                            </Button>
                                        </div>
                                    </div>
                                    <AccordionContent className="p-8 pt-2 bg-slate-50/50 text-left text-left text-left">
                                        <Separator className="mb-6 opacity-50 text-left" />
                                        <FaliyaHeadOfFamilyManager
                                            faliya={faliya}
                                            onUpdate={handleUpdateFaliya}
                                            onMortality={handleMortalityTransfer}
                                        />
                                    </AccordionContent>
                                </AccordionItem>
                            ))}
                        </Accordion>
                        <ScrollBar orientation="horizontal" />
                    </ScrollArea>
                    {faliyas.length === 0 && (
                        <div className="text-center py-32 opacity-20 flex flex-col items-center border-t text-left">
                            <Users className="h-24 w-24 mb-4 text-left" />
                            <p className="font-black text-xl uppercase tracking-tighter text-left">Registry Terminal Standby</p>
                        </div>
                    )}
                </CardContent>
                <CardFooter className="bg-slate-50 border-t p-6 flex justify-center text-left">
                    <p className="text-[10px] font-black uppercase text-slate-400 tracking-[0.5em] leading-none text-center">AAM Official Health Documentation Network Protocol Active</p>
                </CardFooter>
            </Card>

            <Dialog open={showBulkDialog} onOpenChange={setShowBulkDialog}>
                <BulkPasteDialog faliyas={faliyas} onSave={handleBulkSave} onCancel={() => setShowBulkDialog(false)} />
            </Dialog>

            <div className="text-center py-10 opacity-20 text-left">
                <p className="text-[10px] font-black uppercase tracking-[0.5em] leading-none text-center">Official Digital Signature Sync Enabled</p>
            </div>
        </div>
    );
}
