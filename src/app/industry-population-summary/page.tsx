
"use client";

import React, { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Factory, Users, TrendingUp, TrendingDown, Download, FileText, FileSpreadsheet } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableFooter } from '@/components/ui/table';
import { useAppContext } from '@/context/app-context';
import SetupScreen from '@/components/setup-screen';
import { Badge } from '@/components/ui/badge';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import * as XLSX from 'xlsx';
import { useToast } from '@/hooks/use-toast';
import { addFontAndSet } from '@/lib/fonts/PTSans-Regular-normal';
import { Progress } from '@/components/ui/progress';

export default function IndustryPopulationSummaryPage() {
    const router = useRouter();
    const { settings, isInitialSetup } = useAppContext();
    const { toast } = useToast();

    const industries = useMemo(() => settings.industries || [], [settings.industries]);

    const totals = useMemo(() => {
        return industries.reduce((acc, ind) => {
            acc.male += Number(ind.maleWorkers) || 0;
            acc.female += Number(ind.femaleWorkers) || 0;
            acc.total += (Number(ind.maleWorkers) || 0) + (Number(ind.femaleWorkers) || 0);
            return acc;
        }, { male: 0, female: 0, total: 0 });
    }, [industries]);

    const handleExport = (format: 'pdf' | 'excel') => {
        if (industries.length === 0) {
            toast({ variant: 'destructive', title: 'No Data to Export' });
            return;
        }

        const headers = ["Sr. No", "Industry Name", "Male Workers", "Female Workers", "Total Workers"];
        const data = industries.map((ind, i) => [
            i + 1,
            ind.name,
            ind.maleWorkers || 0,
            ind.femaleWorkers || 0,
            (ind.maleWorkers || 0) + (ind.femaleWorkers || 0)
        ]);

        if (format === 'pdf') {
            const doc = new jsPDF();
            addFontAndSet(doc);
            const pageWidth = doc.internal.pageSize.getWidth();
            const pageHeight = doc.internal.pageSize.getHeight();

            // Border
            doc.setDrawColor(0);
            doc.setLineWidth(0.5);
            doc.rect(5, 5, pageWidth - 10, pageHeight - 10);
            doc.setLineWidth(0.1);
            doc.rect(6, 6, pageWidth - 12, pageHeight - 12);

            doc.setFontSize(18).setFont('helvetica', 'bold');
            doc.text(settings.aamCentreName.toUpperCase(), pageWidth / 2, 15, { align: 'center' });
            doc.setFontSize(12);
            doc.text(`PHC: ${settings.phcName} | Industry Workforce Summary`, pageWidth / 2, 22, { align: 'center' });

            (doc as any).autoTable({
                head: [headers],
                body: data,
                startY: 30,
                theme: 'grid',
                headStyles: { fillColor: [30, 41, 59], halign: 'center' },
                styles: { halign: 'center', fontSize: 9 },
                columnStyles: { 1: { halign: 'left' } },
                foot: [['', 'GRAND TOTAL', totals.male, totals.female, totals.total]],
                footStyles: { fillColor: [30, 41, 59], textColor: 255, fontStyle: 'bold', halign: 'center' }
            });

            const footerText = `Generated via Health Track Pro System`;
            doc.setFontSize(7);
            doc.text(footerText, pageWidth - 15, pageHeight - 15, { align: 'right' });

            doc.save(`Industry_Workforce_Summary_${settings.aamCentreName}.pdf`);
        } else {
            const worksheet = XLSX.utils.aoa_to_sheet([headers, ...data, ['', 'GRAND TOTAL', totals.male, totals.female, totals.total]]);
            const workbook = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(workbook, worksheet, "Workforce");
            XLSX.writeFile(workbook, `Industry_Workforce_Summary_${settings.aamCentreName}.xlsx`);
        }
        toast({ title: 'Export Successful' });
    };

    if (isInitialSetup) return <SetupScreen />;

    return (
        <div className="flex-1 space-y-6 p-4 md:p-8 pt-6 bg-slate-50/30 min-h-screen">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                    <Button variant="default" size="lg" className="h-12 w-12 p-0 shadow-lg" onClick={() => router.back()}>
                        <ArrowLeft className="h-6 w-6" />
                    </Button>
                    <div>
                        <h2 className="text-3xl font-black tracking-tighter uppercase text-slate-800 flex items-center gap-3">
                            <Factory className="text-primary h-8 w-8"/> Industry Workforce
                        </h2>
                        <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.3em] opacity-60">Consolidated Labor Demographics</p>
                    </div>
                </div>
                <div className="flex gap-2">
                    <Button variant="outline" className="font-bold border-2 h-11" onClick={() => handleExport('pdf')}><FileText className="mr-2 h-4 w-4 text-primary"/>PDF REPORT</Button>
                    <Button variant="outline" className="font-bold border-2 h-11" onClick={() => handleExport('excel')}><FileSpreadsheet className="mr-2 h-4 w-4 text-green-600"/>EXCEL SHEET</Button>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <Card className="border-none shadow-xl rounded-3xl bg-slate-800 text-white p-8 relative overflow-hidden">
                    <Users className="absolute -right-4 -bottom-4 h-24 w-24 opacity-10" />
                    <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Total Working Population</p>
                    <p className="text-5xl font-black tracking-tighter mt-2 leading-none">{totals.total.toLocaleString()}</p>
                    <p className="text-[10px] font-bold text-slate-500 mt-4 uppercase">Across {industries.length} Industrial Units</p>
                </Card>
                <Card className="border-none shadow-xl rounded-3xl bg-white p-8 group hover:bg-primary/5 transition-colors">
                    <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest leading-none">Male Workforce</p>
                    <div className="flex items-baseline justify-between mt-2">
                        <p className="text-5xl font-black tracking-tighter text-blue-600 leading-none">{totals.male.toLocaleString()}</p>
                        <TrendingUp className="h-8 w-8 text-blue-600 opacity-20 group-hover:opacity-100 transition-opacity" />
                    </div>
                    <Progress value={(totals.male / (totals.total || 1)) * 100} className="h-1.5 mt-6 bg-slate-100" />
                </Card>
                <Card className="border-none shadow-xl rounded-3xl bg-white p-8 group hover:bg-rose-50/50 transition-colors">
                    <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest leading-none">Female Workforce</p>
                    <div className="flex items-baseline justify-between mt-2">
                        <p className="text-5xl font-black tracking-tighter text-rose-600 leading-none">{totals.female.toLocaleString()}</p>
                        <TrendingDown className="h-8 w-8 text-rose-600 opacity-20 group-hover:opacity-100 transition-opacity" />
                    </div>
                    <Progress value={(totals.female / (totals.total || 1)) * 100} className="h-1.5 mt-6 bg-slate-100" />
                </Card>
            </div>

            <Card className="border-none shadow-2xl rounded-[2.5rem] overflow-hidden bg-white">
                <CardHeader className="bg-white border-b border-slate-100 p-8">
                    <CardTitle className="text-2xl font-black uppercase tracking-tight text-slate-800">Industrial Unit Breakdown</CardTitle>
                    <CardDescription className="text-xs font-bold uppercase tracking-widest text-slate-400 mt-1">Staff Strength Analysis Per Registered Unit</CardDescription>
                </CardHeader>
                <CardContent className="p-0">
                    <div className="overflow-x-auto scrollbar-hide">
                        <Table>
                            <TableHeader className="bg-slate-50">
                                <TableRow className="h-12 hover:bg-transparent">
                                    <TableHead className="w-16 text-center font-black text-[10px] uppercase text-slate-500 border-r border-slate-200">#</TableHead>
                                    <TableHead className="font-black text-[10px] uppercase text-slate-500 border-r border-slate-200 min-w-[200px]">NAME OF INDUSTRIAL UNIT</TableHead>
                                    <TableHead className="text-center font-black text-[10px] uppercase border-r border-slate-200">M/F SEGMENTATION</TableHead>
                                    <TableHead className="text-center font-black text-[10px] uppercase bg-primary/5 text-primary">UNIT TOTAL</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {industries.length > 0 ? industries.map((ind, idx) => (
                                    <TableRow key={ind.id} className="h-20 hover:bg-primary/5 transition-colors border-slate-50">
                                        <TableCell className="text-center font-black text-slate-400 text-[10px] border-r border-slate-50">{idx + 1}</TableCell>
                                        <TableCell className="font-black text-xs uppercase text-slate-800 border-r border-slate-50">{ind.name}</TableCell>
                                        <TableCell className="text-center border-r border-slate-50 p-0">
                                            <div className="flex items-center justify-center gap-4 bg-slate-50/50 h-full py-2">
                                                <div className="flex flex-col items-center">
                                                    <span className="text-lg font-black text-blue-600 font-mono leading-none tracking-tighter">{ind.maleWorkers || 0}</span>
                                                    <span className="text-[7px] font-black text-slate-400 uppercase tracking-widest mt-1">MALE</span>
                                                </div>
                                                <div className="w-px h-8 bg-slate-200" />
                                                <div className="flex flex-col items-center">
                                                    <span className="text-lg font-black text-rose-600 font-mono leading-none tracking-tighter">{ind.femaleWorkers || 0}</span>
                                                    <span className="text-[7px] font-black text-slate-400 uppercase tracking-widest mt-1">FEMALE</span>
                                                </div>
                                            </div>
                                        </TableCell>
                                        <TableCell className="text-center bg-primary/5 border-l-2 border-primary/10">
                                            <div className="inline-flex flex-col items-center justify-center bg-primary text-white rounded-2xl px-6 py-2 shadow-xl ring-2 ring-primary/20 animate-in zoom-in-95">
                                                <span className="text-xl font-black font-mono leading-none tracking-tighter">{(ind.maleWorkers || 0) + (ind.femaleWorkers || 0)}</span>
                                                <span className="text-[8px] font-black uppercase tracking-[0.2em] mt-1 opacity-60">WORKERS</span>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                )) : (
                                    <TableRow>
                                        <TableCell colSpan={4} className="text-center py-24 opacity-20 flex flex-col items-center">
                                            <Factory className="h-16 w-16 mb-4" />
                                            <p className="font-black uppercase tracking-[0.2em] text-xs">No Industrial Units Registered In The System</p>
                                        </TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                            <TableFooter className="bg-slate-800 text-white font-black uppercase text-[10px] border-none">
                                <TableRow className="h-20 hover:bg-slate-800">
                                    <TableCell colSpan={2} className="text-right pr-10 text-slate-400 tracking-widest border-r border-white/5">GRAND TOTAL REGISTRY COMMITMENT</TableCell>
                                    <TableCell className="text-center border-r border-white/5">
                                        <div className="flex justify-center gap-6">
                                            <div className="flex flex-col">
                                                <span className="text-blue-400 text-xl font-mono">{totals.male}</span>
                                                <span className="text-[7px] opacity-50">MALE</span>
                                            </div>
                                            <div className="flex flex-col">
                                                <span className="text-rose-400 text-xl font-mono">{totals.female}</span>
                                                <span className="text-[7px] opacity-50">FEMALE</span>
                                            </div>
                                        </div>
                                    </TableCell>
                                    <TableCell className="text-center bg-primary text-white p-0">
                                        <div className="flex flex-col items-center justify-center h-full">
                                            <span className="text-3xl font-black tracking-tighter">{totals.total}</span>
                                            <span className="text-[8px] opacity-60">TOTAL WORKFORCE</span>
                                        </div>
                                    </TableCell>
                                </TableRow>
                            </TableFooter>
                        </Table>
                    </div>
                </CardContent>
            </Card>
            
            <div className="text-center py-10 opacity-20">
                <p className="text-[10px] font-black uppercase tracking-[0.5em]">AAM Workforce Analytics Terminal v5.0</p>
            </div>
        </div>
    );
}
