
"use client";

import React, { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Save, FileDown, PlusCircle, Trash2, Edit, ClipboardCheck } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useToast } from '@/hooks/use-toast';
import { format, getYear, getMonth } from 'date-fns';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableFooter } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { useAppContext } from '@/context/app-context';
import type { ScreeningReport, OPDCaseCount } from '@/lib/types';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import { addFontAndSet } from '@/lib/fonts/PTSans-Regular-normal';

const screeningPrograms = [
    "HTN", "DM", "OC", "BC", "CC", "NAFLD", 
    "EYE care", "ENT care", "ORAL care", 
    "MENTAL care", "ELDERLY care"
];

export default function ScreeningAtAamPage() {
    const router = useRouter();
    const { toast } = useToast();
    const { settings, updateScreeningReports } = useAppContext();
    const currentYear = getYear(new Date());
    
    const [selectedYear, setSelectedYear] = useState(currentYear);
    const [selectedMonth, setSelectedMonth] = useState(getMonth(new Date()));
    const [isEditing, setIsEditing] = useState(false);

    const reportId = useMemo(() => `screening-${selectedYear}-${selectedMonth}`, [selectedYear, selectedMonth]);

    const activeReport = useMemo(() => {
        const found = (settings.screeningReports || []).find(r => r.id === reportId);
        if (found) return found;

        const initialProgramData: any = {};
        screeningPrograms.forEach(p => {
            initialProgramData[p] = {
                screened: { male: 0, female: 0 },
                cumulative: { male: 0, female: 0 }
            };
        });

        return {
            id: reportId,
            year: selectedYear,
            month: selectedMonth,
            programData: initialProgramData,
            aamCentreId: settings.aamCentreId!,
            aamCentreName: settings.aamCentreName,
        } as ScreeningReport;
    }, [settings.screeningReports, reportId, selectedYear, selectedMonth, settings.aamCentreId, settings.aamCentreName]);

    const [tempData, setTempData] = useState<ScreeningReport['programData']>(activeReport.programData);

    React.useEffect(() => {
        setTempData(activeReport.programData);
    }, [activeReport]);

    const handleCountChange = (program: string, type: 'screened' | 'cumulative', gender: 'male' | 'female', value: string) => {
        const numValue = parseInt(value) || 0;
        setTempData(prev => ({
            ...prev,
            [program]: {
                ...prev[program],
                [type]: {
                    ...prev[program][type],
                    [gender]: numValue
                }
            }
        }));
    };

    const handleSave = () => {
        const newReport: ScreeningReport = {
            ...activeReport,
            programData: tempData,
        };

        updateScreeningReports(prev => {
            const others = (prev || []).filter(r => r.id !== reportId);
            return [...others, newReport];
        });

        setIsEditing(false);
        toast({ title: 'Report Saved', description: `Screening data for ${format(new Date(0, selectedMonth), 'MMMM')} ${selectedYear} has been saved.` });
    };

    const calculateProgramTotal = (program: string, type: 'screened' | 'cumulative') => {
        const data = tempData[program]?.[type] || { male: 0, female: 0 };
        return (data.male || 0) + (data.female || 0);
    };

    const grandTotals = useMemo(() => {
        const totals = {
            screened: { male: 0, female: 0, total: 0 },
            cumulative: { male: 0, female: 0, total: 0 }
        };

        screeningPrograms.forEach(p => {
            const pData = tempData[p] || { screened: { male: 0, female: 0 }, cumulative: { male: 0, female: 0 } };
            
            totals.screened.male += (pData.screened.male || 0);
            totals.screened.female += (pData.screened.female || 0);
            totals.screened.total += (pData.screened.male || 0) + (pData.screened.female || 0);

            totals.cumulative.male += (pData.cumulative.male || 0);
            totals.cumulative.female += (pData.cumulative.female || 0);
            totals.cumulative.total += (pData.cumulative.male || 0) + (pData.cumulative.female || 0);
        });

        return totals;
    }, [tempData]);

    const generatePdf = () => {
        const doc = new jsPDF({ orientation: 'landscape' });
        addFontAndSet(doc);
        const pageWidth = doc.internal.pageSize.getWidth();
        const pageHeight = doc.internal.pageSize.getHeight();
        const monthName = format(new Date(0, selectedMonth), 'MMMM');

        // Border
        doc.setDrawColor(0);
        doc.setLineWidth(0.5);
        doc.rect(5, 5, pageWidth - 10, pageHeight - 10);
        doc.setLineWidth(0.1);
        doc.rect(6, 6, pageWidth - 12, pageHeight - 12);

        doc.setFontSize(18);
        doc.setFont('PT Sans', 'bold');
        doc.text(settings.aamCentreName.toUpperCase(), pageWidth / 2, 15, { align: 'center' });
        doc.setFontSize(12);
        doc.text(`PHC: ${settings.phcName}`, pageWidth / 2, 22, { align: 'center' });
        doc.text(`Screening at AAM - ${monthName} ${selectedYear}`, pageWidth / 2, 28, { align: 'center' });

        const headers = [
            ["Program", "Screened Male", "Screened Female", "Screened Total", "Cumulative Male", "Cumulative Female", "Cumulative Total"]
        ];

        const body = screeningPrograms.map(p => {
            const pData = tempData[p];
            return [
                p,
                pData.screened.male,
                pData.screened.female,
                pData.screened.male + pData.screened.female,
                pData.cumulative.male,
                pData.cumulative.female,
                pData.cumulative.male + pData.cumulative.female
            ];
        });

        body.push([
            "GRAND TOTAL",
            grandTotals.screened.male,
            grandTotals.screened.female,
            grandTotals.screened.total,
            grandTotals.cumulative.male,
            grandTotals.cumulative.female,
            grandTotals.cumulative.total
        ]);

        (doc as any).autoTable({
            startY: 35,
            head: headers,
            body: body,
            theme: 'grid',
            headStyles: { fillColor: [30, 41, 59], textColor: 255, fontStyle: 'bold', fontSize: 10 },
            styles: { font: 'PT Sans', halign: 'center', fontSize: 9 },
            didParseCell: (data: any) => {
                if (data.row.index === body.length - 1) {
                    data.cell.styles.fontStyle = 'bold';
                    data.cell.styles.fillColor = [240, 240, 240];
                }
            }
        });

        const footerText = `Report generated from AAM ${settings.aamCentreName} Health Track Pro System`;
        doc.setFontSize(8);
        doc.text(footerText, pageWidth - 15, pageHeight - 15, { align: 'right' });

        doc.save(`Screening_Report_${monthName}_${selectedYear}.pdf`);
    };

    return (
        <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                    <Button variant="default" size="lg" className="h-12 w-12 p-0 shadow-lg" onClick={() => router.back()}>
                        <ArrowLeft className="h-6 w-6" />
                    </Button>
                    <div>
                        <h2 className="text-3xl font-black tracking-tighter uppercase text-slate-800">Screening at AAM</h2>
                        <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest opacity-60">Real-time synced screening registry</p>
                    </div>
                </div>
                <div className="flex gap-2">
                    <Button variant="outline" onClick={generatePdf} className="font-bold border-2"><FileDown className="mr-2 h-4 w-4"/>DOWNLOAD PDF</Button>
                    {!isEditing ? (
                        <Button onClick={() => setIsEditing(true)} className="font-bold"><Edit className="mr-2 h-4 w-4"/>EDIT DATA</Button>
                    ) : (
                        <Button onClick={handleSave} className="font-black bg-primary text-primary-foreground"><Save className="mr-2 h-4 w-4"/>SAVE CHANGES</Button>
                    )}
                </div>
            </div>

            <Card className="border-primary/10 shadow-xl overflow-hidden">
                <CardHeader className="bg-primary/5 border-b border-primary/10">
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                        <div>
                            <CardTitle className="flex items-center gap-2 text-lg font-black tracking-tight"><ClipboardCheck className="text-primary"/> MONTHLY SCREENING LOG</CardTitle>
                            <CardDescription className="text-xs font-bold uppercase">Select period to view or update records.</CardDescription>
                        </div>
                        <div className="flex gap-2">
                            <Select value={String(selectedMonth)} onValueChange={v => setSelectedMonth(Number(v))}>
                                <SelectTrigger className="w-[140px] bg-background font-bold uppercase text-[10px] h-8"><SelectValue/></SelectTrigger>
                                <SelectContent>
                                    {Array.from({length: 12}, (_, i) => ({ value: i, label: format(new Date(0, i), 'MMMM') })).map(m => <SelectItem key={m.value} value={String(m.value)} className="text-[10px] font-bold uppercase">{m.label}</SelectItem>)}
                                </SelectContent>
                            </Select>
                            <Select value={String(selectedYear)} onValueChange={v => setSelectedYear(Number(v))}>
                                <SelectTrigger className="w-[100px] bg-background font-bold uppercase text-[10px] h-8"><SelectValue/></SelectTrigger>
                                <SelectContent>
                                    {Array.from({length: 5}, (_, i) => currentYear - i).map(y => <SelectItem key={y} value={String(y)} className="text-[10px] font-bold uppercase">{y}</SelectItem>)}
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                </CardHeader>
                <CardContent className="p-0">
                    <div className="overflow-x-auto">
                        <Table>
                            <TableHeader className="bg-muted/50">
                                <TableRow>
                                    <TableHead rowSpan={2} className="font-black border-r text-slate-800 uppercase text-[10px] min-w-[150px]">PROGRAM</TableHead>
                                    <TableHead colSpan={3} className="text-center border-r font-black text-primary uppercase text-[10px]">SCREENED (THIS MONTH)</TableHead>
                                    <TableHead colSpan={3} className="text-center font-black text-accent uppercase text-[10px]">CUMULATIVE SCREENED</TableHead>
                                </TableRow>
                                <TableRow className="bg-muted/30">
                                    <TableHead className="text-center border-r font-bold text-[9px] uppercase">Male</TableHead>
                                    <TableHead className="text-center border-r font-bold text-[9px] uppercase">Female</TableHead>
                                    <TableHead className="text-center border-r font-black bg-primary/5 text-[10px] text-primary">TOTAL</TableHead>
                                    <TableHead className="text-center border-r font-bold text-[9px] uppercase">Male</TableHead>
                                    <TableHead className="text-center border-r font-bold text-[9px] uppercase">Female</TableHead>
                                    <TableHead className="text-center font-black bg-accent/5 text-[10px] text-accent">TOTAL</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {screeningPrograms.map(program => (
                                    <TableRow key={program} className="hover:bg-muted/10 transition-colors h-10">
                                        <TableCell className="font-black text-slate-700 text-xs border-r bg-slate-50/50">{program}</TableCell>
                                        <TableCell className="p-1 border-r">
                                            {isEditing ? (
                                                <Input 
                                                    type="number" 
                                                    className="h-8 text-center font-bold text-xs" 
                                                    value={tempData[program]?.screened.male || 0}
                                                    onChange={(e) => handleCountChange(program, 'screened', 'male', e.target.value)}
                                                />
                                            ) : (
                                                <div className="text-center font-medium text-xs">{tempData[program]?.screened.male || 0}</div>
                                            )}
                                        </TableCell>
                                        <TableCell className="p-1 border-r">
                                            {isEditing ? (
                                                <Input 
                                                    type="number" 
                                                    className="h-8 text-center font-bold text-xs" 
                                                    value={tempData[program]?.screened.female || 0}
                                                    onChange={(e) => handleCountChange(program, 'screened', 'female', e.target.value)}
                                                />
                                            ) : (
                                                <div className="text-center font-medium text-xs">{tempData[program]?.screened.female || 0}</div>
                                            )}
                                        </TableCell>
                                        <TableCell className="text-center border-r bg-primary/5 font-black text-xs text-primary">
                                            {calculateProgramTotal(program, 'screened')}
                                        </TableCell>
                                        <TableCell className="p-1 border-r">
                                            {isEditing ? (
                                                <Input 
                                                    type="number" 
                                                    className="h-8 text-center font-bold text-xs" 
                                                    value={tempData[program]?.cumulative.male || 0}
                                                    onChange={(e) => handleCountChange(program, 'cumulative', 'male', e.target.value)}
                                                />
                                            ) : (
                                                <div className="text-center font-medium text-xs">{tempData[program]?.cumulative.male || 0}</div>
                                            )}
                                        </TableCell>
                                        <TableCell className="p-1 border-r">
                                            {isEditing ? (
                                                <Input 
                                                    type="number" 
                                                    className="h-8 text-center font-bold text-xs" 
                                                    value={tempData[program]?.cumulative.female || 0}
                                                    onChange={(e) => handleCountChange(program, 'cumulative', 'female', e.target.value)}
                                                />
                                            ) : (
                                                <div className="text-center font-medium text-xs">{tempData[program]?.cumulative.female || 0}</div>
                                            )}
                                        </TableCell>
                                        <TableCell className="text-center bg-accent/5 font-black text-xs text-accent">
                                            {calculateProgramTotal(program, 'cumulative')}
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                            <TableFooter className="bg-slate-800 text-white font-black uppercase text-[10px]">
                                <TableRow>
                                    <TableCell className="border-r border-slate-700">GRAND TOTAL</TableCell>
                                    <TableCell className="text-center border-r border-slate-700">{grandTotals.screened.male}</TableCell>
                                    <TableCell className="text-center border-r border-slate-700">{grandTotals.screened.female}</TableCell>
                                    <TableCell className="text-center border-r border-slate-700 bg-primary/20 text-white">{grandTotals.screened.total}</TableCell>
                                    <TableCell className="text-center border-r border-slate-700">{grandTotals.cumulative.male}</TableCell>
                                    <TableCell className="text-center border-r border-slate-700">{grandTotals.cumulative.female}</TableCell>
                                    <TableCell className="text-center bg-accent/30 text-white">{grandTotals.cumulative.total}</TableCell>
                                </TableRow>
                            </TableFooter>
                        </Table>
                    </div>
                </CardContent>
                {isEditing && (
                    <CardFooter className="bg-primary/5 p-4 flex justify-end border-t">
                        <Button variant="ghost" onClick={() => setIsEditing(false)} className="mr-2 font-bold">DISCARD</Button>
                        <Button onClick={handleSave} className="font-black uppercase px-10 shadow-lg shadow-primary/30">SAVE ALL CHANGES</Button>
                    </CardFooter>
                )}
            </Card>
        </div>
    );
}
