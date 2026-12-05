
"use client";

import React, { useState, useMemo, useEffect, useCallback, Suspense } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { 
    ArrowLeft, Save, FileDown, 
    ShieldCheck, ClipboardList, Activity, 
    FileText, FileSpreadsheet, Search, Calendar,
    CheckCircle2, AlertCircle, BarChart3, TrendingUp, PlusCircle, Edit, Trash2, MoreHorizontal, Eye, X, ListChecks
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useToast } from '@/hooks/use-toast';
import { format, getYear, getMonth, parseISO, isValid } from 'date-fns';
import { useAppContext } from '@/context/app-context';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableFooter } from '@/components/ui/table';
import { Separator } from '@/components/ui/separator';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import { addFontAndSet } from '@/lib/fonts/PTSans-Regular-normal';
import type { TbReferralReport } from '@/lib/types';
import { cn } from '@/lib/utils';
import { Loader } from '@/components/loader';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Dialog, DialogContent, DialogHeader, DialogTitle as DialogTitleModal, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter as AlertDialogFooterModal,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import * as XLSX from 'xlsx';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';

const monthsList = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
];

const currentYearValue = getYear(new Date());
const yearsList = Array.from({ length: 15 }, (_, i) => currentYearValue - i);

const StatItem = ({ label, value, color }: { label: string, value: string | number, color: string }) => (
    <div className="space-y-1 text-left">
        <p className="text-[9px] font-black uppercase opacity-50 tracking-widest leading-none text-left">{label}</p>
        <p className={cn("text-3xl font-black tracking-tighter leading-none mt-0.5 text-left", color)}>{value.toLocaleString()}</p>
    </div>
);

const ReferralForm = ({ onSave, onCancel, reportToEdit }: { onSave: (data: any) => void, onCancel: () => void, reportToEdit?: TbReferralReport | null }) => {
    const [year, setYear] = useState(reportToEdit?.year || currentYearValue);
    const [month, setMonth] = useState(reportToEdit?.month || getMonth(new Date()));
    const [sputum, setSputum] = useState(reportToEdit?.sputumTotal || 0);
    const [referrals, setReferrals] = useState(reportToEdit?.suspectsReferred || 0);

    return (
        <div className="space-y-6 text-left">
            <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5 text-left">
                    <Label className="text-[10px] font-black uppercase text-slate-500 ml-1 leading-none text-left">Registry Year</Label>
                    <Select value={String(year)} onValueChange={v => setYear(Number(v))} disabled={!!reportToEdit}>
                        <SelectTrigger className="h-11 font-bold border-slate-200 text-left"><SelectValue /></SelectTrigger>
                        <SelectContent className="rounded-xl text-left">
                            {yearsList.map(y => <SelectItem key={y} value={String(y)} className="font-bold text-left">{y}</SelectItem>)}
                        </SelectContent>
                    </Select>
                </div>
                <div className="space-y-1.5 text-left">
                    <Label className="text-[10px] font-black uppercase text-slate-500 ml-1 leading-none text-left">Reporting Month</Label>
                    <Select value={String(month)} onValueChange={v => setMonth(Number(v))} disabled={!!reportToEdit}>
                        <SelectTrigger className="h-11 font-bold uppercase text-[10px] border-slate-200 text-left"><SelectValue /></SelectTrigger>
                        <SelectContent className="rounded-xl text-left">
                            {monthsList.map((m, i) => <SelectItem key={i} value={String(i)} className="font-bold uppercase text-[10px] text-left">{m}</SelectItem>)}
                        </SelectContent>
                    </Select>
                </div>
            </div>

            <Separator />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-left">
                <div className="space-y-1.5 text-left">
                    <Label className="text-[10px] font-black uppercase text-primary ml-1 text-left">Total Sputum Samples</Label>
                    <Input type="number" value={sputum} onChange={e => setSputum(Number(e.target.value))} className="h-12 font-black text-xl border-primary/20 shadow-inner text-left" />
                </div>
                <div className="space-y-1.5 text-left">
                    <Label className="text-[10px] font-black uppercase text-amber-600 ml-1 text-left">Suspects Referred</Label>
                    <Input type="number" value={referrals} onChange={e => setReferrals(Number(e.target.value))} className="h-12 font-black text-xl border-amber-200 shadow-inner text-left" />
                </div>
            </div>

            <DialogFooter className="bg-slate-50 p-6 -mx-6 -mb-6 border-t rounded-b-3xl text-left">
                <Button variant="ghost" onClick={onCancel} className="font-bold uppercase text-xs text-slate-500 text-left">Discard</Button>
                <Button onClick={() => onSave({ year, month, sputumTotal: sputum, suspectsReferred: referrals })} className="font-black uppercase tracking-widest shadow-xl shadow-primary/30 h-12 px-12 rounded-2xl ml-auto text-left">
                    COMMIT RECORD
                </Button>
            </DialogFooter>
        </div>
    );
};

export default function TbReferralReportPage() {
    const router = useRouter();
    const { toast } = useToast();
    const { settings, updateTbReferralReports, isInitialSetup } = useAppContext();
    
    const [selectedYear, setSelectedYear] = useState(currentYearValue);
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [editingReport, setEditingReport] = useState<TbReferralReport | null>(null);
    const [periodMode, setPeriodMode] = useState<'calendar' | 'financial'>('calendar');

    const allReports = useMemo(() => settings.tbReferralReports || [], [settings.tbReferralReports]);

    const activeYearData = useMemo(() => {
        const list = [];
        const startMonth = periodMode === 'calendar' ? 0 : 3; 
        
        for (let i = 0; i < 12; i++) {
            const m = (startMonth + i) % 12;
            const y = (periodMode === 'financial' && m < 3) ? selectedYear + 1 : selectedYear;
            const reportId = `tb-ref-${y}-${m}`;
            const found = allReports.find(r => r.id === reportId);
            list.push(found || { 
                id: `temp-${y}-${m}`, 
                year: y, 
                month: m, 
                sputumTotal: 0, 
                suspectsReferred: 0 
            } as TbReferralReport);
        }
        return list;
    }, [allReports, selectedYear, periodMode]);

    const yearlyTotals = useMemo(() => {
        return activeYearData.reduce((acc, curr) => ({
            sputum: acc.sputum + (Number(curr.sputumTotal) || 0),
            referrals: acc.referrals + (Number(curr.suspectsReferred) || 0)
        }), { sputum: 0, referrals: 0 });
    }, [activeYearData]);

    const handleSaveReport = (data: any) => {
        const reportId = `tb-ref-${data.year}-${data.month}`;
        
        updateTbReferralReports(prev => {
            const current = prev || [];
            const index = current.findIndex(r => r.id === reportId);
            const entryWithMeta = {
                ...data,
                id: reportId,
                aamCentreId: settings.aamCentreId!,
                updatedAt: new Date().toISOString()
            };

            if (index > -1) {
                const updated = [...current];
                updated[index] = entryWithMeta;
                return updated;
            } else {
                return [...current, entryWithMeta];
            }
        });

        setIsFormOpen(false);
        setEditingReport(null);
        toast({ title: 'Record Committed Successfully' });
    };

    const handleDelete = (id: string) => {
        updateTbReferralReports(prev => (prev || []).filter(r => r.id !== id));
        toast({ title: 'Record Purged', variant: 'destructive' });
    };

    const handleExport = (formatType: 'pdf' | 'excel') => {
        const label = periodMode === 'calendar' ? String(selectedYear) : `${selectedYear}-${selectedYear + 1}`;
        const title = `TB Sputum & Referral Record - ${label}`;
        const filename = `TB_Referral_Report_${label.replace('-', '_')}_${settings.aamCentreName.replace(/\s/g, '_')}`;
        
        const data = activeYearData.map(r => ({
            'MONTH': monthsList[r.month].toUpperCase(),
            'TOTAL SPUTUM LOG': r.sputumTotal,
            'SUSPECTS REFERRED': r.suspectsReferred,
            'UPDATED AT': r.updatedAt ? format(parseISO(r.updatedAt), 'dd/MM/yy HH:mm') : '--'
        }));

        if (formatType === 'pdf') {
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
            doc.text(settings.aamCentreName.toUpperCase(), pageWidth / 2, 15, { align: 'center' });
            doc.setFontSize(10).setFont('helvetica', 'normal').setTextColor(100);
            doc.text(`Official NTEP Protocol Record | Period: ${label}`, pageWidth / 2, 22, { align: 'center' });
            
            doc.setFontSize(16).setFont('helvetica', 'bold').setTextColor(0);
            doc.text("SPUTUM & REFERRAL MASTER LOG", pageWidth / 2, 32, { align: 'center' });

            (doc as any).autoTable({
                startY: 40,
                head: [['MONTH ENTITY', 'TOTAL SPUTUM LOG', 'SUSPECTS REFERRED']],
                body: data.map(r => [r.MONTH, r['TOTAL SPUTUM LOG'], r['SUSPECTS REFERRED']]),
                theme: 'grid',
                headStyles: { fillColor: [30, 41, 59], halign: 'center' },
                styles: { halign: 'center', fontSize: 10, font: 'helvetica' },
                foot: [['GRAND TOTALS', yearlyTotals.sputum, yearlyTotals.referrals]],
                footStyles: { fillColor: [30, 41, 59], fontStyle: 'bold' }
            });

            doc.save(`${filename}.pdf`);
        } else {
            const worksheet = XLSX.utils.json_to_sheet([...data, {}, { 'MONTH': 'GRAND TOTAL', 'TOTAL SPUTUM LOG': yearlyTotals.sputum, 'SUSPECTS REFERRED': yearlyTotals.referrals }]);
            const workbook = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(workbook, worksheet, "TB Report");
            XLSX.writeFile(workbook, `${filename}.xlsx`);
        }
        toast({ title: "Export Complete" });
    };

    if (isInitialSetup) return <SetupScreen />;

    return (
        <div className="flex-1 space-y-6 p-4 md:p-8 pt-6 bg-slate-50/30 overflow-x-hidden max-w-full min-h-screen text-left">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-2 text-left">
                <div className="flex items-center gap-4 text-left">
                    <Button variant="default" size="lg" className="h-12 w-12 p-0 shadow-lg text-left text-left" onClick={() => router.push('/tb-register')}>
                        <ArrowLeft className="h-6 w-6 text-left text-left" />
                    </Button>
                    <div className="flex flex-col text-left text-left text-left">
                        <h2 className="text-3xl font-black tracking-tighter uppercase text-slate-800 leading-none text-left text-left">Referral Index</h2>
                        <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.3em] opacity-60 mt-1 leading-none text-left text-left">Yearly total index Month wise Terminal</p>
                    </div>
                </div>
                <div className="flex gap-2 text-left text-left">
                    <Badge variant="outline" className="h-11 px-4 border-2 border-primary/20 bg-white flex items-center gap-2 text-left text-left">
                        <ShieldCheck className="h-4 w-4 text-primary text-left text-left" />
                        <span className="font-black text-[10px] uppercase tracking-widest text-slate-600 leading-none text-left text-left">Protocol Active Sync</span>
                    </Badge>
                    <Button onClick={() => { setEditingReport(null); setIsFormOpen(true); }} className="font-black uppercase tracking-widest shadow-xl shadow-primary/30 h-11 px-8 rounded-2xl leading-none text-left text-left">
                        <PlusCircle className="mr-2 h-4 w-4 text-left text-left"/>FILE NEW RECORD
                    </Button>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-4 gap-8 mt-6 text-left text-left">
                <div className="lg:col-span-1 space-y-6 text-left text-left">
                    <Card className="border-none shadow-xl rounded-3xl bg-slate-800 text-white p-8 relative overflow-hidden h-full text-left text-left text-left">
                        <div className="absolute top-0 right-0 p-8 opacity-10 text-left text-left"><BarChart3 className="h-20 w-20 text-left text-left"/></div>
                        <p className="text-[9px] font-black uppercase text-slate-400 tracking-widest opacity-60 leading-none text-left text-left">Mode: {periodMode.toUpperCase()}</p>
                        <h3 className="text-3xl font-black tracking-tighter mt-1.5 border-b border-white/10 pb-4 leading-none text-left text-left">Master Totals</h3>
                        
                        <div className="space-y-8 mt-8 text-left text-left">
                            <StatItem label="Total Sputum Samples" value={yearlyTotals.sputum} color="text-primary" />
                            <StatItem label="Total Suspects Referred" value={yearlyTotals.referrals} color="text-amber-500" />
                        </div>

                        <div className="mt-auto pt-10 space-y-4 text-left text-left">
                             <div className="space-y-1 text-left text-left">
                                <Label className="text-[9px] font-black uppercase text-slate-500 ml-1 text-left text-left">Period Logic</Label>
                                <Select value={periodMode} onValueChange={(v:any) => setPeriodMode(v)}>
                                    <SelectTrigger className="h-10 bg-slate-700 border-none text-white font-black uppercase text-[10px] rounded-xl text-left text-left"><SelectValue /></SelectTrigger>
                                    <SelectContent className="rounded-xl text-left text-left">
                                        <SelectItem value="calendar" className="font-bold text-[10px] text-left text-left">CALENDAR YEAR (JAN-DEC)</SelectItem>
                                        <SelectItem value="financial" className="font-bold text-[10px] text-left text-left">FINANCIAL YEAR (APR-MAR)</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                             <div className="space-y-1 text-left text-left">
                                <Label className="text-[9px] font-black uppercase text-slate-400 ml-1 text-left text-left">Start Year</Label>
                                <Select value={String(selectedYear)} onValueChange={v => setSelectedYear(Number(v))}>
                                    <SelectTrigger className="h-11 bg-slate-700 border-none text-white font-black text-lg rounded-xl text-left text-left">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent className="rounded-xl border-none shadow-2xl text-left text-left">
                                        {yearsList.map(y => <SelectItem key={y} value={String(y)} className="font-bold text-left text-left">{y}</SelectItem>)}
                                    </SelectContent>
                                </Select>
                            </div>
                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button variant="outline" className="w-full h-11 bg-white/10 border-white/10 text-white font-black uppercase text-[10px] tracking-widest hover:bg-white/20 transition-all rounded-xl leading-none text-left text-left">
                                        <FileDown className="mr-2 h-4 w-4 text-left text-left"/> GENERATE EXPORT
                                    </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="center" className="rounded-xl border-none shadow-2xl text-left text-left">
                                    <DropdownMenuItem onClick={() => handleExport('pdf')} className="font-bold text-xs uppercase tracking-tight text-primary text-left text-left"><FileText className="mr-2 h-4 w-4 text-primary text-left text-left"/>Official Record Record (PDF)</DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => handleExport('excel')} className="font-bold text-xs uppercase tracking-tight text-green-600 text-left text-left"><FileSpreadsheet className="mr-2 h-4 w-4 text-green-600 text-left text-left"/></DropdownMenuItem>
                                </DropdownMenuContent>
                            </DropdownMenu>
                        </div>
                    </Card>
                </div>

                <div className="lg:col-span-3 text-left text-left">
                    <Card className="border-none shadow-xl rounded-[2.5rem] overflow-hidden bg-white h-full text-left text-left">
                        <CardHeader className="bg-slate-50 border-b border-slate-100 p-8 text-left text-left">
                            <div className="flex items-center gap-4 text-left text-left text-left">
                                <div className="h-12 w-12 rounded-xl bg-primary/10 flex items-center justify-center text-primary shadow-inner text-left text-left text-left">
                                    <ClipboardList className="h-6 w-6 text-left text-left text-left" />
                                </div>
                                <div className="text-left text-left">
                                    <CardTitle className="text-2xl font-black uppercase tracking-tight leading-none text-slate-800 text-left text-left">Yearly total index Month wise</CardTitle>
                                    <CardDescription className="text-slate-400 font-bold uppercase text-[9px] tracking-widest mt-1 text-left text-left">Current Period: {periodMode === 'calendar' ? selectedYear : `${selectedYear}-${selectedYear+1}`}</CardDescription>
                                </div>
                            </div>
                        </CardHeader>
                        <CardContent className="p-0 text-left text-left">
                            <div className="overflow-x-auto scrollbar-hide text-left text-left">
                                <ScrollArea className="w-full text-left text-left">
                                    <Table className="text-left text-left text-left">
                                        <TableHeader className="bg-slate-50 text-left text-left">
                                            <TableRow className="h-12 border-slate-100 text-left text-left">
                                                <TableHead className="w-16 text-center font-black text-[9px] uppercase border-r text-slate-500 text-left">SR.</TableHead>
                                                <TableHead className="font-black text-[9px] uppercase border-r min-w-[150px] text-slate-500 text-left">MONTH ENTITY</TableHead>
                                                <TableHead className="text-center font-black text-[10px] uppercase border-r text-primary text-left">TOTAL SPUTUM LOG</TableHead>
                                                <TableHead className="text-center font-black text-[10px] uppercase border-r text-amber-600 text-left">SUSPECTS REFERRED</TableHead>
                                                <TableHead className="text-right font-black text-[9px] uppercase pr-8 text-slate-500 text-left">ACTIONS</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody className="bg-white text-left text-left">
                                            {activeYearData.map((report, idx) => (
                                                <TableRow key={report.id} className="h-16 hover:bg-primary/5 transition-all border-slate-50 group text-left text-left">
                                                    <TableCell className="text-center font-black text-slate-400 text-[10px] border-r text-left">#{idx + 1}</TableCell>
                                                    <TableCell className="border-r text-left text-left">
                                                        <div className="flex flex-col text-left text-left">
                                                            <span className="font-black text-xs uppercase text-slate-800 leading-none text-left">{monthsList[report.month]}</span>
                                                            <span className="text-[8px] font-bold text-slate-400 uppercase tracking-widest mt-1 text-left">Audit Cycle: {report.year}</span>
                                                        </div>
                                                    </TableCell>
                                                    <TableCell className="text-center border-r font-mono text-lg font-black text-slate-700 leading-none text-left">{report.sputumTotal || 0}</TableCell>
                                                    <TableCell className="text-center border-r font-mono text-lg font-black text-amber-600 leading-none text-left">{report.suspectsReferred || 0}</TableCell>
                                                    <TableCell className="text-right pr-6 text-left">
                                                        <div className="flex justify-end gap-1 opacity-100 text-left">
                                                            <Button variant="ghost" size="icon" className="h-9 w-9 text-blue-600 hover:bg-blue-50 rounded-full text-left" onClick={() => { setEditingReport(report); setIsFormOpen(true); }}><Edit className="h-4 w-4 text-left"/></Button>
                                                            {report.updatedAt && (
                                                                <AlertDialog>
                                                                    <AlertDialogTrigger asChild>
                                                                        <Button variant="ghost" size="icon" className="h-9 w-9 text-destructive hover:bg-destructive/10 rounded-full text-left"><Trash2 className="h-4 w-4 text-left"/></Button>
                                                                    </AlertDialogTrigger>
                                                                    <AlertDialogContent className="rounded-3xl border-none shadow-2xl text-left text-left">
                                                                        <AlertDialogHeader className="text-left text-left text-left text-left">
                                                                            <AlertDialogTitle className="font-black uppercase text-destructive tracking-tighter text-xl leading-none text-left text-left text-left">Delete Monthly Record?</AlertDialogTitle>
                                                                            <AlertDialogDescription className="font-bold text-slate-600 pt-2 leading-relaxed text-left text-left">Erase official log for {monthsList[report.month]} {report.year}?</AlertDialogDescription>
                                                                        </AlertDialogHeader>
                                                                        <AlertDialogFooterModal className="gap-2 text-left text-left">
                                                                            <AlertDialogCancel className="font-bold rounded-xl text-left text-left">Cancel</AlertDialogCancel>
                                                                            <AlertDialogAction onClick={() => handleDelete(report.id)} className="bg-destructive font-black rounded-xl uppercase text-[10px] leading-none text-left text-left">DELETE</AlertDialogAction>
                                                                        </AlertDialogFooterModal>
                                                                    </AlertDialogContent>
                                                                </AlertDialog>
                                                            )}
                                                        </div>
                                                    </TableCell>
                                                </TableRow>
                                            ))}
                                        </TableBody>
                                        <TableFooter className="bg-slate-800 text-white font-black h-16 uppercase text-[10px] text-left text-left">
                                            <TableRow className="hover:bg-slate-800 text-left text-left">
                                                <TableCell colSpan={2} className="text-right pr-8 tracking-widest opacity-60 text-left text-left">ANNUAL AGGREGATE TOTALS</TableCell>
                                                <TableCell className="text-center bg-white/10 border-r border-white/5 text-left text-left">
                                                    <p className="text-xs text-primary opacity-60 mb-0.5 text-left text-left">SPUTUM</p>
                                                    <p className="text-2xl font-black text-primary tracking-tighter text-left text-left">{yearlyTotals.sputum}</p>
                                                </TableCell>
                                                <TableCell className="text-center bg-white/10 border-r border-white/5 text-left text-left">
                                                    <p className="text-xs text-amber-500 opacity-60 mb-0.5 text-left text-left">REFERRALS</p>
                                                    <p className="text-2xl font-black text-amber-500 tracking-tighter text-left text-left">{yearlyTotals.referrals}</p>
                                                </TableCell>
                                                <TableCell className="bg-primary text-center text-left text-left">
                                                    <TrendingUp className="h-6 w-6 mx-auto opacity-50 animate-pulse text-left text-left"/>
                                                    <span className="text-[8px] opacity-70 uppercase tracking-tighter text-left text-left">Sync Active</span>
                                                </TableCell>
                                            </TableRow>
                                        </TableFooter>
                                    </Table>
                                    <ScrollBar orientation="horizontal" />
                                </ScrollArea>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </div>

            <Dialog open={isFormOpen} onOpenChange={(v) => { if(!v) { setIsFormOpen(false); setEditingReport(null); } }}>
                <DialogContent className="max-w-2xl rounded-[2.5rem] border-none shadow-2xl overflow-hidden p-0 bg-white text-left text-left">
                    <DialogHeader className="bg-slate-800 text-white p-8 text-left text-left text-left">
                        <DialogTitleModal className="text-3xl font-black uppercase tracking-tighter leading-none text-left text-left">{editingReport ? 'Update Record Data' : 'New Monthly Commitment'}</DialogTitleModal>
                        <DialogDescription className="text-slate-400 font-bold uppercase text-[10px] tracking-widest mt-1 text-left text-left">Official NTEP Record Terminal</DialogDescription>
                    </DialogHeader>
                    <div className="p-8 text-left text-left">
                        <ReferralForm onSave={handleSaveReport} onCancel={() => setIsFormOpen(false)} reportToEdit={editingReport} />
                    </div>
                </DialogContent>
            </Dialog>

            <div className="text-center py-10 opacity-20 text-left text-left">
                <p className="text-[10px] font-black uppercase tracking-[0.5em] leading-none text-center text-left">Official NTEP Referral Log v5.0 Active</p>
            </div>
        </div>
    );
}
