
"use client";

import React, { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Download, FileSpreadsheet, FileText, Loader2, Database, Table as TableIcon, CheckCircle2, AlertCircle, Info, Mail, Globe, Share2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useAppContext } from '@/context/app-context';
import * as XLSX from 'xlsx';
import { useToast } from '@/hooks/use-toast';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import { addFontAndSet } from '@/lib/fonts/PTSans-Regular-normal';
import { format } from 'date-fns';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';

const dataCategories = [
    { key: 'denguePatients', name: 'Dengue Patients', icon: Database },
    { key: 'malariaPatients', name: 'Malaria Patients', icon: Database },
    { key: 'leprosyPatients', name: 'Leprosy Patients', icon: Database },
    { key: 'tbPatients', name: 'TB Patients', icon: Database },
    { key: 'sickleCellPatients', name: 'Sickle Cell Patients', icon: Database },
    { key: 'animalBitePatients', name: 'Animal Bite Patients', icon: Database },
    { key: 'filariaPatients', name: 'Filaria Positive Patients', icon: Database },
    { key: 'cataractPatients', name: 'Cataract Patients', icon: Database },
    { key: 'handicappedPeople', name: 'Handicapped Records', icon: TableIcon },
    { key: 'industries', name: 'Industries Information', icon: TableIcon },
    { key: 'chawls', name: 'Chawls Information', icon: TableIcon },
    { key: 'shops', name: 'Shops Information', icon: TableIcon },
    { key: 'schools', name: 'Schools Information', icon: TableIcon },
    { key: 'anganwadis', name: 'Anganwadi Information', icon: TableIcon },
    { key: 'wells', name: 'Wells Records', icon: TableIcon },
    { key: 'waterTanks', name: 'Water Tanks Records', icon: TableIcon },
    { key: 'deathRecords', name: 'Death Registry', icon: TableIcon },
    { key: 'notes', name: 'Personal/Official Notes', icon: FileText },
    { key: 'stockEntries', name: 'Stock Register', icon: Database },
];

export default function MasterDownloadPage() {
    const router = useRouter();
    const { settings } = useAppContext();
    const { toast } = useToast();
    const [isDownloadingAll, setIsDownloadingAll] = useState(false);
    const [isDownloadingAllPdf, setIsDownloadingAllPdf] = useState(false);

    const handleBackupToGmail = () => {
        const stats = dataCategories.map(cat => {
            const count = (settings[cat.key] || []).length;
            return `${cat.name}: ${count} records`;
        }).join('\n');

        const subject = encodeURIComponent(`Master Data Backup - ${settings.aamCentreName} - ${format(new Date(), 'PPP')}`);
        const body = encodeURIComponent(`
OFFICIAL DATA BACKUP LOG
-------------------------
Centre: ${settings.aamCentreName}
PHC: ${settings.phcName}
District: ${settings.districtName}
Timestamp: ${format(new Date(), 'PPP p')}

REGISTRY SUMMARY:
${stats}

INSTRUCTIONS:
You can use the 'Download All (Excel)' feature in the application to get the full data file and attach it to this email for manual backup to Google Drive or your Gmail storage.
`.trim());

        window.open(`mailto:?subject=${subject}&body=${body}`);
        toast({ title: "Email Client Opened", description: "You can now send the summary to your Gmail." });
    };

    const handleDownloadAllExcel = () => {
        setIsDownloadingAll(true);
        toast({ title: "Compiling Master Record", description: "Preparing all-in-one Excel workbook..." });

        setTimeout(() => {
            try {
                const workbook = XLSX.utils.book_new();
                let hasData = false;

                dataCategories.forEach(category => {
                    const data = (settings as any)[category.key];
                    if (data && Array.isArray(data) && data.length > 0) {
                        const worksheet = XLSX.utils.json_to_sheet(data);
                        XLSX.utils.book_append_sheet(workbook, worksheet, category.name.substring(0, 31));
                        hasData = true;
                    }
                });
                
                if (!hasData) {
                    toast({ variant: 'destructive', title: 'No Records Found' });
                    setIsDownloadingAll(false);
                    return;
                }

                XLSX.writeFile(workbook, `MASTER_REPORT_${settings.aamCentreName}_${format(new Date(), 'yyyy-MM-dd')}.xlsx`);
                toast({ title: "Master Excel Downloaded" });
            } catch (error) {
                toast({ variant: 'destructive', title: 'Export Failed' });
            } finally {
                setIsDownloadingAll(false);
            }
        }, 500);
    };

    const handleDownloadAllPdf = () => {
        setIsDownloadingAllPdf(true);
        toast({ title: "Generating Master PDF", description: "Compiling all registers into one document..." });

        setTimeout(() => {
            try {
                const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
                addFontAndSet(doc);
                const pageWidth = doc.internal.pageSize.getWidth();
                const pageHeight = doc.internal.pageSize.getHeight();
                let firstPage = true;

                dataCategories.forEach((category) => {
                    const data = (settings as any)[category.key];
                    if (data && Array.isArray(data) && data.length > 0) {
                        if (!firstPage) doc.addPage();
                        firstPage = false;

                        // Header for category
                        doc.setFontSize(18).setFont('helvetica', 'bold');
                        doc.text(settings.aamCentreName.toUpperCase(), pageWidth / 2, 15, { align: 'center' });
                        doc.setFontSize(12).setFont('helvetica', 'normal');
                        doc.text(`PHC: ${settings.phcName} | Master Registry Audit`, pageWidth / 2, 22, { align: 'center' });
                        doc.setFontSize(14).setFont('helvetica', 'bold');
                        doc.text(category.name.toUpperCase(), pageWidth / 2, 30, { align: 'center' });

                        const filteredData = data.map((item: any) => {
                            const newItem = { ...item };
                            // Remove large/blob fields
                            ['id', 'photo', 'profilePhotoUri', 'distributionPhoto', 'dataUri', 'signature', 'receiverSignature', 'media', 'records'].forEach(key => delete newItem[key]);
                            return newItem;
                        });

                        const headers = Object.keys(filteredData[0]).map(h => h.replace(/([A-Z])/g, ' $1').toUpperCase());
                        const rows = filteredData.map((item: any) => Object.values(item).map(v => String(v)));

                        (doc as any).autoTable({
                            startY: 35,
                            head: [headers],
                            body: rows,
                            theme: 'grid',
                            headStyles: { fillColor: [30, 41, 59], fontSize: 8, halign: 'center' },
                            styles: { fontSize: 7, font: 'helvetica', halign: 'center' },
                            margin: { left: 10, right: 10, bottom: 20 },
                            didDrawPage: (data: any) => {
                                // Double Border Frame
                                doc.setDrawColor(0);
                                doc.setLineWidth(0.5);
                                doc.rect(5, 5, pageWidth - 10, pageHeight - 10);
                                doc.setLineWidth(0.1);
                                doc.rect(6, 6, pageWidth - 12, pageHeight - 12);
                                
                                const footerText = `System Compiled Master Record | Page ${data.pageNumber}`;
                                doc.setFontSize(7).text(footerText, pageWidth - 15, pageHeight - 15, { align: 'right' });
                            }
                        });
                    }
                });

                if (firstPage) {
                    toast({ variant: 'destructive', title: 'No Data Found', description: 'All categories appear to be empty.' });
                } else {
                    doc.save(`MASTER_PDF_${settings.aamCentreName}_${format(new Date(), 'yyyy-MM-dd')}.pdf`);
                    toast({ title: "Bulk PDF Downloaded" });
                }
            } catch (error) {
                console.error("Master PDF Error:", error);
                toast({ variant: 'destructive', title: 'Consolidation Failed' });
            } finally {
                setIsDownloadingAllPdf(false);
            }
        }, 500);
    };

    const handleSingleExcel = (category: typeof dataCategories[0]) => {
        const data = (settings as any)[category.key];
        if (!data || data.length === 0) {
            toast({ variant: 'destructive', title: 'Category Empty' });
            return;
        }
        const worksheet = XLSX.utils.json_to_sheet(data);
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, category.name);
        XLSX.writeFile(workbook, `${category.name.replace(/\s/g, '_')}_${settings.aamCentreName}.xlsx`);
        toast({ title: `${category.name} Excel Saved` });
    };

    const handleSinglePdf = (category: typeof dataCategories[0]) => {
        const data = (settings as any)[category.key];
        if (!data || data.length === 0) {
            toast({ variant: 'destructive', title: 'Category Empty' });
            return;
        }

        const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
        addFontAndSet(doc);
        const pageWidth = doc.internal.pageSize.getWidth();
        const pageHeight = doc.internal.pageSize.getHeight();

        const drawFrame = () => {
            doc.setDrawColor(0);
            doc.setLineWidth(0.5);
            doc.rect(5, 5, pageWidth - 10, pageHeight - 10);
            doc.setLineWidth(0.1);
            doc.rect(6, 6, pageWidth - 12, pageHeight - 12);
        };

        doc.setFontSize(18).setFont('helvetica', 'bold');
        doc.text(settings.aamCentreName.toUpperCase(), pageWidth / 2, 15, { align: 'center' });
        doc.setFontSize(12).setFont('helvetica', 'normal');
        doc.text(`PHC: ${settings.phcName} | Official Registry Report`, pageWidth / 2, 22, { align: 'center' });
        doc.setFontSize(14).setFont('helvetica', 'bold');
        doc.text(category.name.toUpperCase(), pageWidth / 2, 30, { align: 'center' });

        const filteredData = data.map((item: any) => {
            const newItem = { ...item };
            ['id', 'photo', 'profilePhotoUri', 'distributionPhoto', 'dataUri', 'signature', 'receiverSignature', 'media', 'records'].forEach(key => delete newItem[key]);
            return newItem;
        });

        const headers = Object.keys(filteredData[0]).map(h => h.replace(/([A-Z])/g, ' $1').toUpperCase());
        const rows = filteredData.map((item: any) => Object.values(item).map(v => String(v)));

        (doc as any).autoTable({
            startY: 38,
            head: [headers],
            body: rows,
            theme: 'grid',
            headStyles: { fillColor: [30, 41, 59], fontSize: 8, halign: 'center' },
            styles: { fontSize: 7, font: 'helvetica', halign: 'center' },
            margin: { left: 10, right: 10 },
            didDrawPage: (data: any) => {
                drawFrame();
                const footerText = `Generated via Health Track Pro | Page ${data.pageNumber}`;
                doc.setFontSize(7).text(footerText, pageWidth - 15, pageHeight - 15, { align: 'right' });
            }
        });

        doc.save(`${category.name.replace(/\s/g, '_')}_Report.pdf`);
        toast({ title: `${category.name} PDF Downloaded` });
    };

    return (
        <div className="flex-1 space-y-6 p-4 md:p-8 pt-6 bg-slate-50/30 overflow-x-hidden max-w-full">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                    <Button variant="default" size="lg" className="h-12 w-12 p-0 shadow-lg" onClick={() => router.back()}>
                        <ArrowLeft className="h-6 w-6" />
                    </Button>
                    <div>
                        <h2 className="text-3xl font-black tracking-tighter uppercase text-slate-800">Master Export Terminal</h2>
                        <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.3em] opacity-60">Consolidated Registry Audit Hub</p>
                    </div>
                </div>
                <div className="flex flex-wrap gap-2 w-full md:w-auto">
                    <Button 
                        size="lg" 
                        variant="outline"
                        onClick={handleBackupToGmail}
                        className="flex-1 md:flex-none font-black uppercase tracking-widest border-2 h-12 px-8 border-primary/20 text-primary bg-white shadow-xl hover:bg-primary hover:text-white"
                    >
                        <Mail className="mr-2 h-5 w-5" />
                        BACKUP TO GMAIL
                    </Button>
                    <Button 
                        size="lg" 
                        onClick={handleDownloadAllExcel}
                        disabled={isDownloadingAll}
                        className="flex-1 md:flex-none font-black uppercase tracking-widest shadow-xl shadow-primary/30 h-12 px-8"
                    >
                        {isDownloadingAll ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : <Download className="mr-2 h-5 w-5" />}
                        {isDownloadingAll ? 'PREPARING...' : 'DOWNLOAD MASTER EXCEL'}
                    </Button>
                </div>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Alert className="border-primary/20 bg-primary/5 rounded-3xl p-6">
                    <div className="flex items-start gap-4">
                        <Globe className="h-8 w-8 text-primary opacity-40" />
                        <div>
                            <AlertTitle className="font-black text-sm uppercase tracking-widest text-primary mb-2">Cloud Ecosystem Integration</AlertTitle>
                            <AlertDescription className="text-xs font-bold text-slate-600 leading-relaxed">
                                आपका डेटा पहले से ही **Firebase Cloud** में सुरक्षित है। बाहरी बैकअप के लिए 'Gmail' विकल्प का उपयोग करें या डेटा को अपने **Google Drive** पर सुरक्षित रखने के लिए 'Master Excel' डाउनलोड करें।
                            </AlertDescription>
                        </div>
                    </div>
                </Alert>
                <div className="bg-slate-800 rounded-[2rem] p-6 text-white flex items-center justify-between shadow-2xl relative overflow-hidden">
                    <Share2 className="absolute -right-4 -bottom-4 h-24 w-24 opacity-5" />
                    <div className="space-y-1 relative z-10">
                        <p className="text-[9px] font-black uppercase tracking-widest text-slate-400">Registry Integrity Protocol</p>
                        <h4 className="text-xl font-black uppercase tracking-tight">Portable Archive Export</h4>
                        <p className="text-[10px] font-bold opacity-60">Generate cross-compatible JSON/Excel archives</p>
                    </div>
                    <Button variant="outline" size="sm" className="bg-white/10 border-white/20 text-white font-black text-[9px] uppercase h-9 rounded-xl px-6 hover:bg-white hover:text-slate-900 transition-all" onClick={handleDownloadAllPdf}>
                        COMPUTE PDF BUNDLE
                    </Button>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {dataCategories.map((category) => {
                    const count = (settings[category.key] || []).length;
                    const isEmpty = count === 0;

                    return (
                        <Card key={category.key} className={cn(
                            "border-none shadow-xl rounded-3xl overflow-hidden transition-all group",
                            isEmpty ? "opacity-60 bg-slate-100/50" : "bg-white hover:shadow-2xl hover:-translate-y-1"
                        )}>
                            <CardHeader className={cn(
                                "p-6 pb-4 border-b transition-colors",
                                isEmpty ? "bg-slate-200/50" : "bg-slate-50 group-hover:bg-primary/5"
                            )}>
                                <div className="flex justify-between items-start">
                                    <div className={cn(
                                        "h-10 w-10 rounded-2xl flex items-center justify-center transition-colors shadow-inner",
                                        isEmpty ? "bg-slate-200 text-slate-400" : "bg-primary/10 text-primary group-hover:bg-primary group-hover:text-white"
                                    )}>
                                        <category.icon className="h-5 w-5" />
                                    </div>
                                    <Badge variant={isEmpty ? "secondary" : "default"} className="font-black text-[9px] uppercase tracking-widest">
                                        {count} RECORDS
                                    </Badge>
                                </div>
                                <CardTitle className="text-lg font-black uppercase tracking-tight text-slate-800 mt-4 leading-none">
                                    {category.name}
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="p-6 pt-4 flex flex-col gap-3">
                                <div className="flex gap-2">
                                    <Button 
                                        variant="outline" 
                                        className="flex-1 h-10 font-black text-[9px] uppercase border-2 hover:bg-primary hover:text-white transition-all rounded-xl"
                                        onClick={() => handleSinglePdf(category)}
                                        disabled={isEmpty}
                                    >
                                        <FileText className="mr-1.5 h-3.5 w-3.5"/> PDF Report
                                    </Button>
                                    <Button 
                                        variant="outline" 
                                        className="flex-1 h-10 font-black text-[9px] uppercase border-2 hover:bg-green-600 hover:text-white transition-all rounded-xl"
                                        onClick={() => handleSingleExcel(category)}
                                        disabled={isEmpty}
                                    >
                                        <FileSpreadsheet className="mr-1.5 h-3.5 w-3.5"/> Excel Sheet
                                    </Button>
                                </div>
                            </CardContent>
                            <CardFooter className="bg-slate-50 p-3 flex justify-center border-t border-slate-100">
                                {isEmpty ? (
                                    <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1">
                                        <AlertCircle className="h-2.5 w-2.5"/> DATA SOURCE EMPTY
                                    </span>
                                ) : (
                                    <span className="text-[8px] font-black text-green-600 uppercase tracking-widest flex items-center gap-1">
                                        <CheckCircle2 className="h-2.5 w-2.5"/> EXPORT READY
                                    </span>
                                )}
                            </CardFooter>
                        </Card>
                    );
                })}
            </div>

            <Separator className="my-10" />
            
            <div className="text-center py-10 opacity-30">
                <p className="text-[10px] font-black uppercase tracking-[0.5em]">Health Track Pro Data Management Terminal</p>
            </div>
        </div>
    );
}
