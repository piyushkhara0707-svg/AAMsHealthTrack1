
"use client";

import React, { useState, useMemo, useEffect, useCallback, Suspense } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { ArrowLeft, Check, ChevronsUpDown, Download, FileSpreadsheet, FileText, PlusCircle, AlertCircle, CalendarDays, User, Save, ListChecks, ChevronDown, Shuffle, Leaf, X, UserCheck, MapPinned, Zap } from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAppContext } from '@/context/app-context';
import { useToast } from '@/hooks/use-toast';
import SetupScreen from '@/components/setup-screen';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { format, getYear, getMonth, getDaysInMonth, setDate, isValid, parseISO, isWednesday, lastDayOfMonth, startOfWeek, endOfWeek, isWithinInterval, subDays, isTuesday, addDays } from 'date-fns';
import { Textarea } from '@/components/ui/textarea';
import type { AtpEntry, StaffMember, AshaWorker } from '@/lib/types';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import { workOptionsByRole } from '@/lib/data';
import { addFontAndSet } from '@/lib/fonts/PTSans-Regular-normal';
import { cn } from '@/lib/utils';
import * as XLSX from 'xlsx';
import Link from 'next/link';
import { Loader } from '@/components/loader';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

const monthsList = Array.from({ length: 12 }, (_, i) => format(new Date(2000, i), 'MMMM'));
const currentYear = getYear(new Date());
const futureYears = Array.from({ length: 2051 - currentYear }, (_, i) => currentYear + i);

const DEFAULT_DUTY_TIME = "09:00 AM to 05:30 PM\n(Lunch: 01:00-02:30 PM)";
const DISCLAIMER_NOTE = "Please Note! This Advance Tour Programme is a plan. It can be changed in case of emergencies, meetings, or training, and staff might have to go to other areas.";

const isLastWeekOfMonth = (date: Date) => {
    const month = getMonth(date);
    const plus7Days = addDays(date, 7);
    return getMonth(plus7Days) !== month;
};

function AtpMainContent() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const { toast } = useToast();
    const { settings, updateAtpEntries, isInitialSetup } = useAppContext();
    
    const paramStaffId = searchParams.get('staffId');
    const paramMonth = searchParams.get('month');
    const paramYear = searchParams.get('year');

    const [selectedMonth, setSelectedMonth] = useState(paramMonth ? Number(paramMonth) : getMonth(new Date()));
    const [selectedYear, setSelectedYear] = useState(paramYear ? Number(paramYear) : currentYear);
    const [selectedStaffId, setSelectedStaffId] = useState(paramStaffId || '');
    
    const allStaff = useMemo(() => [
        ...(settings.staff || []),
        ...(settings.ashaWorkers || [])
    ], [settings.staff, settings.ashaWorkers]);

    useEffect(() => {
        if (!selectedStaffId && allStaff.length > 0 && !paramStaffId) {
            setSelectedStaffId(allStaff[0].id);
        }
    }, [allStaff, selectedStaffId, paramStaffId]);
    
    const selectedStaff = useMemo(() => allStaff.find(s => s.id === selectedStaffId), [allStaff, selectedStaffId]);
    
    const workOptions = useMemo(() => {
        if (!selectedStaff) return [];
        const role = selectedStaff.role as keyof typeof workOptionsByRole;
        return workOptionsByRole[role] || [];
    }, [selectedStaff]);

    const entries = useMemo(() => settings.atpEntries || [], [settings.atpEntries]);

    const daysInMonth = useMemo(() => {
        const date = new Date(selectedYear, selectedMonth, 1);
        const daysCount = getDaysInMonth(date);
        return Array.from({ length: daysCount }, (_, i) => setDate(date, i + 1));
    }, [selectedMonth, selectedYear]);

    useEffect(() => {
        if (!selectedStaffId || !selectedYear || selectedMonth === undefined || !selectedStaff) return;

        updateAtpEntries(prev => {
            const current = prev || [];
            const staffEntriesForMonth = current.filter(e => 
                e.staffId === selectedStaffId && 
                getYear(parseISO(e.date)) === selectedYear && 
                getMonth(parseISO(e.date)) === selectedMonth
            );

            const newEntries: AtpEntry[] = [];
            daysInMonth.forEach(day => {
                const dateStr = format(day, 'yyyy-MM-dd');
                const entryExists = staffEntriesForMonth.some(e => e.date === dateStr);

                if (!entryExists) {
                    const dayName = format(day, 'EEEE');
                    const isSun = dayName === 'Sunday';
                    
                    newEntries.push({
                        id: `${selectedStaffId}-${dateStr}`,
                        staffId: selectedStaffId,
                        staffName: selectedStaff.name,
                        staffRole: selectedStaff.role,
                        date: dateStr,
                        faliya: '',
                        work: [],
                        workLabels: [],
                        time: DEFAULT_DUTY_TIME,
                        remarks: isSun ? 'Weekly Off' : '',
                    });
                }
            });

            if (newEntries.length === 0) return current;
            return [...current, ...newEntries];
        });
    }, [selectedStaffId, selectedYear, selectedMonth, daysInMonth, updateAtpEntries, selectedStaff]);

    const handleEntryChange = useCallback((date: string, field: keyof Omit<AtpEntry, 'id' | 'date' | 'staffId'>, value: any) => {
        if (!selectedStaffId) return;
        const entryId = `${selectedStaffId}-${date}`;
        updateAtpEntries(prevEntries => 
            (prevEntries || []).map(entry => {
                if (entry.id === entryId) return { ...entry, [field]: value };
                return entry;
            })
        );
    }, [selectedStaffId, updateAtpEntries]);
    
    const handleWorkSelectionChange = useCallback((date: string, workId: string, checked: boolean) => {
        const entryId = `${selectedStaffId}-${date}`;
        updateAtpEntries(prevEntries => {
            const current = prevEntries || [];
            const entry = current.find(e => e.id === entryId);
            if (!entry) return current;
            const currentWork = entry.work || [];
            let newWork = checked ? [...currentWork, workId] : currentWork.filter(w => w !== workId);
            const newWorkLabels = newWork.map(wid => {
                const opt = workOptions.find(o => o.id === wid);
                return opt ? opt.label : wid;
            });
            return current.map(e => e.id === entryId ? {...e, work: newWork, workLabels: newWorkLabels} : e);
        });
    }, [selectedStaffId, updateAtpEntries, workOptions]);
    
    const handleRandomizeAreas = () => {
        if (!selectedStaffId || !selectedStaff) return;
        
        const assignedAreaIds = selectedStaff.assignedAreas || (selectedStaff as any).assignedFaliyas || [];
        const allFaliyas = settings.faliyas || [];
        const staffPool = assignedAreaIds.length > 0 
            ? allFaliyas.filter(f => assignedAreaIds.includes(f.id))
            : allFaliyas;

        if (staffPool.length === 0) {
            toast({ variant: 'destructive', title: 'Allocation Failed', description: 'No regional areas assigned to this personnel.' });
            return;
        }

        updateAtpEntries(prev => {
            const current = [...(prev || [])];
            return current.map(entry => {
                if (entry.staffId === selectedStaffId && getYear(parseISO(entry.date)) === selectedYear && getMonth(parseISO(entry.date)) === selectedMonth) {
                    const isSunday = format(parseISO(entry.date), 'EEEE') === 'Sunday';
                    if (isSunday) return entry;

                    const takenFaliyas = current
                        .filter(e => e.date === entry.date && e.staffId !== selectedStaffId && e.faliya)
                        .map(e => e.faliya);
                    
                    const availableFaliyas = staffPool.filter(f => 
                        !takenFaliyas.includes(f.name) && 
                        !f.name.toLowerCase().includes('aam centre') &&
                        !f.name.toLowerCase().includes('ayushman arogya mandir')
                    );
                    
                    const pool = availableFaliyas.length > 0 ? availableFaliyas : staffPool.filter(f => 
                        !f.name.toLowerCase().includes('aam centre') &&
                        !f.name.toLowerCase().includes('ayushman arogya mandir')
                    );
                    
                    if (pool.length === 0) return entry;

                    const randomFaliya = pool[Math.floor(Math.random() * pool.length)];
                    return { ...entry, faliya: randomFaliya.name };
                }
                return entry;
            });
        });
        toast({ title: 'Regional Auto-Fill Complete' });
    };

    const handleRandomizeSpecialTasks = () => {
        if (!selectedStaffId || !selectedStaff) return;

        const lastWeekWorkingDays = daysInMonth.filter(day => 
            isLastWeekOfMonth(day) && format(day, 'EEEE') !== 'Sunday'
        );

        if (lastWeekWorkingDays.length === 0) return;

        const tasksToAssign = [];
        if (selectedStaff.role === 'CHO') {
            tasksToAssign.push('jasMeeting', 'training');
        } else if (selectedStaff.role === 'ANM') {
            tasksToAssign.push('schoolHealth');
        }

        if (tasksToAssign.length === 0) {
            toast({ title: "No special tasks for this role" });
            return;
        }

        updateAtpEntries(prev => {
            const current = [...(prev || [])];
            const updated = current.map(entry => {
                if (entry.staffId === selectedStaffId && getYear(parseISO(entry.date)) === selectedYear && getMonth(parseISO(entry.date)) === selectedMonth) {
                    let newWork = [...(entry.work || [])];
                    newWork = newWork.filter(w => !tasksToAssign.includes(w));
                    return { ...entry, work: newWork };
                }
                return entry;
            });

            tasksToAssign.forEach(taskId => {
                const randomDay = lastWeekWorkingDays[Math.floor(Math.random() * lastWeekWorkingDays.length)];
                const dateStr = format(randomDay, 'yyyy-MM-dd');
                const entryIndex = updated.findIndex(e => e.staffId === selectedStaffId && e.date === dateStr);
                
                if (entryIndex !== -1) {
                    const entry = updated[entryIndex];
                    if (!entry.work?.includes(taskId)) {
                        entry.work = [...(entry.work || []), taskId];
                        entry.workLabels = entry.work.map(wid => {
                            const opt = workOptions.find(o => o.id === wid);
                            return opt ? opt.label : wid;
                        });
                    }
                }
            });

            return updated;
        });

        toast({ title: "Special Tasks Allocated" });
    };

    const handleApplyYoga = () => {
        if (!selectedStaffId) return;
        updateAtpEntries(prev => (prev || []).map(entry => {
            if (entry.staffId === selectedStaffId && getYear(parseISO(entry.date)) === selectedYear && getMonth(parseISO(entry.date)) === selectedMonth) {
                const dayDate = parseISO(entry.date);
                if (isTuesday(dayDate)) {
                    const currentWork = entry.work || [];
                    if (!currentWork.includes('yoga')) {
                        const newWork = [...currentWork, 'yoga'];
                        const newLabels = newWork.map(wid => {
                            const opt = workOptions.find(o => o.id === wid);
                            return opt ? opt.label : wid;
                        });
                        return { ...entry, work: newWork, workLabels: newLabels };
                    }
                }
            }
            return entry;
        }));
        toast({ title: "Yoga Protocol Activated" });
    };

    const handleApplyAll = (field: 'faliya' | 'work' | 'time') => {
        if (!selectedStaffId || !selectedStaff || daysInMonth.length === 0) return;
        
        const firstWorkingDay = daysInMonth.find(day => format(day, 'EEEE') !== 'Sunday');
        if (!firstWorkingDay) return;
        
        const sourceDateStr = format(firstWorkingDay, 'yyyy-MM-dd');
        const sourceEntry = entries.find(e => e.id === `${selectedStaffId}-${sourceDateStr}`);
        if (!sourceEntry || !sourceEntry[field]) return;
        
        const baseValueToApply = sourceEntry[field];

        updateAtpEntries(prevEntries => 
            (prevEntries || []).map(entry => {
                if (entry.staffId === selectedStaffId) {
                    const day = parseISO(entry.date);
                    if (isValid(day) && getYear(day) === selectedYear && getMonth(day) === selectedMonth && format(day, 'EEEE') !== 'Sunday') {
                        let finalValue = baseValueToApply;
                        let finalLabels = entry.workLabels || [];

                        if (field === 'work') {
                            const workArray = Array.isArray(baseValueToApply) ? [...baseValueToApply] : [];
                            if (isWednesday(day)) {
                                if (selectedStaff.role === 'CHO' && !workArray.includes('ancClinic')) workArray.push('ancClinic');
                                else if (selectedStaff.role === 'ANM' && !workArray.includes('routineImmunization')) workArray.push('routineImmunization');
                            }
                            
                            const cleanedWork = workArray.filter(taskId => {
                                if ((taskId === 'ancClinic' || taskId === 'routineImmunization') && !isWednesday(day)) return false;
                                if ((taskId === 'jasMeeting' || taskId === 'training' || taskId === 'schoolHealth') && !isLastWeekOfMonth(day)) return false;
                                return true;
                            });

                            finalValue = cleanedWork;
                            finalLabels = cleanedWork.map(wid => {
                                const opt = workOptions.find(o => o.id === wid);
                                return opt ? opt.label : wid;
                            });
                        }

                        return { ...entry, [field]: finalValue, workLabels: field === 'work' ? finalLabels : entry.workLabels };
                    }
                }
                return entry;
            })
        );
        toast({ title: "Batch synchronization complete." });
    };

    const handleExport = (formatType: 'pdf-p' | 'pdf-l' | 'excel') => {
        if (!selectedStaff) return;
        const staffName = selectedStaff.name;
        const staffRole = selectedStaff.role;
        const monthName = monthsList[selectedMonth];
        const title = `Advance Tour Programme - ${monthName} ${selectedYear}`;
        const filename = `ATP_${staffName.replace(/\s/g, '_')}_${selectedMonth+1}_${selectedYear}`;

        const tableData = daysInMonth.map((day, index) => {
            const dateStr = format(day, 'yyyy-MM-dd');
            const entry = entries.find(e => e.id === `${selectedStaffId}-${dateStr}`);
            const dayName = format(day, 'EEEE');
            const isSunday = dayName === 'Sunday';
            const work = (entry?.workLabels || []).map((l, idx) => `${idx + 1}. ${l}`).join('\n');
            return {
                'Sr.': index + 1,
                'Date': format(day, 'dd/MM/yy'),
                'Day': dayName,
                'Area (Faliya)': entry?.faliya || '',
                'Work Details (Task)': work || '',
                'Duty Time': isSunday ? '' : entry?.time || '',
                'Remarks': isSunday ? 'Weekly Off' : entry?.remarks || ''
            };
        });
        
        if (formatType.startsWith('pdf')) {
            const orientation = formatType === 'pdf-p' ? 'p' : 'l';
            const doc = new jsPDF({ orientation, unit: 'mm', format: 'a4' });
            addFontAndSet(doc);
            const pageWidth = doc.internal.pageSize.getWidth();
            const pageHeight = doc.internal.pageSize.getHeight();

            const drawFrame = () => {
                doc.setDrawColor(30, 41, 59);
                doc.setLineWidth(0.5);
                doc.rect(5, 5, pageWidth - 10, pageHeight - 10);
                doc.setLineWidth(0.1);
                doc.rect(6, 6, pageWidth - 12, pageHeight - 12);
            };

            (doc as any).autoTable({
                head: [Object.keys(tableData[0])],
                body: tableData.map(row => Object.values(row)),
                startY: 45,
                theme: 'grid',
                headStyles: { fillColor: [30, 41, 59], textColor: 255, fontStyle: 'bold', fontSize: orientation === 'p' ? 8 : 10, halign: 'center', valign: 'middle' },
                styles: { fontSize: orientation === 'p' ? 7 : 9, cellPadding: 3, overflow: 'linebreak' },
                columnStyles: { 0: { cellWidth: 10 }, 1: { cellWidth: 20 }, 2: { cellWidth: 20 }, 3: { cellWidth: orientation === 'p' ? 35 : 45 }, 4: { cellWidth: 'auto' }, 5: { cellWidth: 30 }, 6: { cellWidth: 30 } },
                margin: { top: 15, bottom: 35 },
                didDrawPage: (data: any) => {
                    drawFrame();
                    if (data.pageNumber === 1) {
                        doc.setFontSize(orientation === 'p' ? 14 : 18).setFont('helvetica', 'bold');
                        doc.text(settings.aamCentreName.toUpperCase(), pageWidth / 2, 15, { align: 'center' });
                        doc.setFontSize(orientation === 'p' ? 10 : 12).setFont('helvetica', 'normal');
                        doc.text(`PHC: ${settings.phcName} | Official Record Log | ${title}`, pageWidth / 2, 22, { align: 'center' });
                        doc.setFontSize(orientation === 'p' ? 9 : 11);
                        doc.text(`Name: ${staffName}`, 15, 32);
                        doc.text(`Designation: ${staffRole}`, pageWidth - 15, 32, { align: 'right' });
                    }
                }
            });

            const finalY = (doc as any).lastAutoTable.finalY || pageHeight - 50;
            let currentY = finalY + 10;
            if (currentY + 35 > pageHeight) { doc.addPage(); drawFrame(); currentY = 20; }

            doc.setFontSize(orientation === 'p' ? 8 : 10).setFont('helvetica', 'bold');
            const splitNote = doc.splitTextToSize(DISCLAIMER_NOTE, pageWidth - 30);
            doc.text(splitNote, 15, currentY);
            currentY += (splitNote.length * 5) + 15;

            doc.line(15, currentY, 65, currentY);
            doc.text("Signature of Staff", 40, currentY + 5, { align: 'center' });
            doc.line(pageWidth / 2 - 25, currentY, pageWidth / 2 + 25, currentY);
            doc.text("Signature of CHO", pageWidth / 2, currentY + 5, { align: 'center' });
            doc.line(pageWidth - 65, currentY, pageWidth - 15, currentY);
            doc.text("Medical Officer", pageWidth - 40, currentY + 5, { align: 'center' });
            doc.save(`${filename}.pdf`);
        } else {
            const worksheet = XLSX.utils.json_to_sheet([...tableData, {}, { 'Sr.': 'NOTE:', 'Date': DISCLAIMER_NOTE }]);
            const workbook = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(workbook, worksheet, 'ATP');
            XLSX.writeFile(workbook, `${filename}.xlsx`);
        }
        toast({ title: "Export Generation Initiated" });
    };

    if (isInitialSetup) return <SetupScreen />;

    return (
        <div className="flex-1 space-y-4 p-4 md:p-8 pt-6 bg-slate-50/30 overflow-x-hidden max-w-full min-h-screen text-left">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-2 text-left">
                <div className="flex items-center gap-4 text-left">
                    <Button variant="default" size="lg" className="h-12 w-12 p-0 shadow-lg" onClick={() => router.back()}>
                        <ArrowLeft className="h-6 w-6" />
                    </Button>
                    <div className="flex flex-col text-left">
                        <h2 className="text-3xl font-black tracking-tighter uppercase text-slate-800 leading-none text-left">Tour Programme</h2>
                        <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.3em] opacity-60 mt-0.5 leading-none text-left">Strategic Workforce Deployment Hub</p>
                    </div>
                </div>
                <div className="flex gap-2">
                    <Button asChild variant="outline" className="font-bold border-2 h-11 border-primary/20 text-primary hover:bg-primary/5 bg-white">
                        <Link href="/atp-list">
                            <ListChecks className="mr-2 h-4 w-4"/>VIEW SAVED RECORDS
                        </Link>
                    </Button>
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button variant="outline" className="font-bold border-2 h-11" disabled={!selectedStaff}>
                                <Download className="mr-2 h-4 w-4"/>EXPORT OPTIONS
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="rounded-xl border-none shadow-2xl text-left">
                            <DropdownMenuItem onClick={() => handleExport('pdf-p')} className="font-bold text-xs uppercase tracking-tight text-primary text-left"><FileText className="mr-2 h-4 w-4 text-primary"/>Export as PDF (Portrait)</DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleExport('pdf-l')} className="font-bold text-xs uppercase tracking-tight text-blue-600 text-left"><FileText className="mr-2 h-4 w-4 text-blue-600"/>Export as PDF (Landscape)</DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleExport('excel')} className="font-bold text-xs uppercase tracking-tight text-green-600 text-left"><FileSpreadsheet className="mr-2 h-4 w-4 text-green-600"/>Export as Excel</DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                </div>
            </div>

            <Alert className="border-primary/20 bg-primary/5 rounded-2xl">
                <AlertCircle className="h-4 w-4 text-primary" />
                <AlertTitle className="font-black text-xs uppercase tracking-widest text-primary leading-none text-left">DISCLAIMER</AlertTitle>
                <AlertDescription className="text-xs font-bold text-slate-600 italic text-left">
                    {DISCLAIMER_NOTE}
                </AlertDescription>
            </Alert>

            <Card className="border-none shadow-xl rounded-2xl overflow-hidden bg-white text-left">
                <CardHeader className="bg-slate-800 text-white border-b border-slate-700 p-6 text-left">
                    <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 text-left">
                        <div className="space-y-1 text-left">
                            <CardTitle className="text-lg font-black uppercase tracking-tight flex items-center gap-2 text-left">
                                <CalendarDays className="text-primary h-5 w-5"/> Monthly Deployment Plan
                            </CardTitle>
                            <CardDescription className="text-slate-400 text-[10px] font-bold uppercase tracking-widest mt-0.5 leading-none text-left">Assign areas and work details for each day</CardDescription>
                        </div>
                        <div className="flex flex-wrap gap-3 w-full md:w-auto text-left">
                            <div className="space-y-1 text-left">
                                <Label className="text-[9px] font-black uppercase text-slate-400 ml-1 leading-none text-left">STAFF MEMBER</Label>
                                <Select value={selectedStaffId} onValueChange={setSelectedStaffId}>
                                    <SelectTrigger className="w-full md:w-[220px] bg-slate-700 border-none text-white font-bold text-xs h-10 rounded-xl text-left">
                                        <SelectValue placeholder="Select Staff" />
                                    </SelectTrigger>
                                    <SelectContent className="rounded-xl text-left">
                                        {allStaff.map(s => <SelectItem key={s.id} value={s.id} className="font-bold text-xs text-left">{s.name} ({s.role})</SelectItem>)}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-1 text-left">
                                <Label className="text-[9px] font-black uppercase text-slate-400 ml-1 leading-none text-left">MONTH</Label>
                                <Select value={String(selectedMonth)} onValueChange={(v) => setSelectedMonth(Number(v))}>
                                    <SelectTrigger className="w-[140px] bg-slate-700 border-none text-white font-bold uppercase text-[10px] h-10 rounded-xl text-left"><SelectValue /></SelectTrigger>
                                    <SelectContent className="rounded-xl text-left">{monthsList.map((m, i) => <SelectItem key={i} value={String(i)} className="font-bold text-xs uppercase text-left">{m}</SelectItem>)}</SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-1 text-left">
                                <Label className="text-[9px] font-black uppercase text-slate-400 ml-1 leading-none text-left">YEAR</Label>
                                <Select value={String(selectedYear)} onValueChange={(v) => setSelectedYear(Number(v))}>
                                    <SelectTrigger className="w-[100px] bg-slate-700 border-none text-white font-bold h-10 rounded-xl text-left"><SelectValue /></SelectTrigger>
                                    <SelectContent className="rounded-xl text-left">
                                        {futureYears.map(y => <SelectItem key={y} value={String(y)} className="font-bold text-xs text-left">{y}</SelectItem>)}
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>
                    </div>
                </CardHeader>
                <CardContent className="p-0 overflow-hidden text-left">
                    <div className="overflow-x-auto border border-slate-100 rounded-xl m-4 shadow-inner text-left">
                        <Table className="text-left">
                            <TableHeader className="bg-slate-100 text-left">
                                <TableRow className="hover:bg-transparent text-left">
                                    <TableHead className="w-12 text-center font-black text-[10px] uppercase text-slate-500 border-r border-slate-200">#</TableHead>
                                    <TableHead className="w-32 text-center font-black text-[10px] uppercase text-slate-500 border-r border-slate-200">DATE</TableHead>
                                    <TableHead className="w-32 text-center font-black text-[10px] uppercase text-slate-500 border-r border-slate-200">DAY</TableHead>
                                    <TableHead className="min-w-[250px] font-black text-[10px] uppercase text-slate-500 border-r border-slate-200">
                                        <div className="flex flex-col gap-2 py-2 text-left">
                                            <span>TARGET FALIYA (AREA)</span>
                                            <div className="flex gap-1 text-left">
                                                {selectedStaff && <Button size="sm" variant="outline" className="h-6 text-[8px] font-black uppercase border-primary/20 text-primary bg-white hover:bg-primary/5 flex-1" onClick={() => handleApplyAll('faliya')}>Apply 1st</Button>}
                                                {selectedStaff && <Button size="sm" variant="outline" className="h-6 text-[8px] font-black uppercase border-primary/20 text-primary bg-white hover:bg-primary/5 flex-1" onClick={handleRandomizeAreas}><Shuffle className="h-2 w-2 mr-1"/>Randomize</Button>}
                                            </div>
                                        </div>
                                    </TableHead>
                                    <TableHead className="min-w-[450px] font-black text-[10px] uppercase text-slate-500 border-r border-slate-200">
                                        <div className="flex flex-col gap-2 py-2 text-left">
                                            <span>WORK DETAILS (TASK)</span>
                                            <div className="flex flex-wrap gap-2 text-left">
                                                {selectedStaff && <Button size="sm" variant="outline" className="h-6 text-[8px] font-black uppercase border-primary/20 text-primary bg-white hover:bg-primary/5 px-4" onClick={() => handleApplyAll('work')}>Apply 1st to All</Button>}
                                                {selectedStaff && <Button size="sm" variant="outline" className="h-6 text-[8px] font-black uppercase border-green-200 text-green-600 bg-white hover:bg-green-50 px-4" onClick={handleApplyYoga}><Leaf className="h-2 w-2 mr-1"/>Apply Yoga (Tue)</Button>}
                                                {selectedStaff && <Button size="sm" variant="outline" className="h-6 text-[8px] font-black uppercase border-indigo-200 text-indigo-600 bg-white hover:bg-indigo-50 px-4" onClick={handleRandomizeSpecialTasks}><Zap className="h-2 w-2 mr-1"/>Randomize Special</Button>}
                                            </div>
                                        </div>
                                    </TableHead>
                                    <TableHead className="min-w-[250px] text-center font-black text-[10px] uppercase text-slate-500 border-r border-slate-200">
                                        <div className="flex flex-col gap-2 py-2">
                                            <span>DUTY TIME & LUNCH</span>
                                            {selectedStaff && <Button size="sm" variant="outline" className="h-6 text-[8px] font-black uppercase border-primary/20 text-primary bg-white hover:bg-primary/5 w-fit px-4 mx-auto" onClick={() => handleApplyAll('time')}>Apply 1st to All</Button>}
                                        </div>
                                    </TableHead>
                                    <TableHead className="text-center font-black text-[10px] uppercase text-slate-500 min-w-[200px]">REMARKS</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody className="text-left">
                                {daysInMonth.map((day, index) => {
                                    const dateStr = format(day, 'yyyy-MM-dd');
                                    const entry = entries.find(e => e.id === `${selectedStaffId}-${dateStr}`);
                                    const isSunday = format(day, 'EEEE') === 'Sunday';
                                    const dayName = format(day, 'EEEE');
                                    const isWed = dayName === 'Wednesday';
                                    const isTue = dayName === 'Tuesday';
                                    const dateOfMonth = day.getDate();
                                    const is2ndOr4thTue = isTue && ((dateOfMonth >= 8 && dateOfMonth <= 14) || (dateOfMonth >= 22 && dateOfMonth <= 28));
                                    const isLastWk = isLastWeekOfMonth(day);

                                    const filteredOptions = workOptions.filter(opt => {
                                        if (opt.id === 'ancClinic' || opt.id === 'routineImmunization') {
                                            return isWed;
                                        }
                                        if (opt.id === 'schoolHealth' || opt.id === 'training' || opt.id === 'jasMeeting') {
                                            return isLastWk;
                                        }
                                        if (selectedStaff?.role === 'CHO') {
                                            if ((opt.id === 'vhnd' || opt.id === 'vhnsc') && !is2ndOr4thTue) return false;
                                        }
                                        if (selectedStaff?.role === 'ANM') {
                                            if (opt.id === 'vhnd' && !is2ndOr4thTue) return false;
                                        }
                                        return true;
                                    });

                                    return (
                                        <TableRow key={dateStr} className={cn(
                                            "hover:bg-primary/5 transition-colors border-slate-100 text-left",
                                            isSunday && "bg-destructive/5 hover:bg-destructive/10 text-left"
                                        )}>
                                            <TableCell className="text-center text-[10px] font-black text-slate-400 border-r border-slate-100">{index + 1}</TableCell>
                                            <TableCell className="text-center text-[11px] font-mono font-bold text-slate-700 border-r border-slate-100">{format(day, 'dd/MM/yyyy')}</TableCell>
                                            <TableCell className="text-center text-[10px] font-black uppercase text-slate-500 border-r border-slate-100">{dayName}</TableCell>
                                            <TableCell className="border-r border-slate-100 p-2 text-left">
                                                <Select 
                                                    value={entry?.faliya || ''}
                                                    onValueChange={(value) => handleEntryChange(dateStr, 'faliya', value)}
                                                    disabled={!selectedStaff || isSunday}
                                                >
                                                    <SelectTrigger className="w-full h-9 bg-transparent border-slate-200 font-bold text-xs focus:ring-primary/20 rounded-lg shadow-none text-left">
                                                        <SelectValue placeholder="Select Faliya" />
                                                    </SelectTrigger>
                                                    <SelectContent className="rounded-xl text-left">
                                                        {settings.faliyas.map(f => <SelectItem key={f.id} value={f.name} className="font-bold text-xs uppercase text-left">{f.name}</SelectItem>)}
                                                    </SelectContent>
                                                </Select>
                                            </TableCell>
                                            <TableCell className="border-r border-slate-100 p-2 text-left">
                                                <div className="grid grid-cols-1 gap-1.5 py-1 text-left">
                                                    {filteredOptions.map((option) => {
                                                        const isSelected = (entry?.work || []).includes(option.id);
                                                        return (
                                                            <div key={option.id} className={cn(
                                                                "flex items-center space-x-2 p-1.5 rounded-md border border-slate-100 transition-all text-left",
                                                                isSelected ? "bg-primary/10 border-primary/20" : "bg-slate-50/50"
                                                            )}>
                                                                <Checkbox
                                                                    id={`${dateStr}-${option.id}`}
                                                                    checked={isSelected}
                                                                    onCheckedChange={(checked) => handleWorkSelectionChange(dateStr, option.id, !!checked)}
                                                                    disabled={!selectedStaff || isSunday}
                                                                    className="h-3.5 w-3.5 rounded border-2"
                                                                />
                                                                <label htmlFor={`${dateStr}-${option.id}`} className={cn(
                                                                    "text-[9px] font-bold uppercase leading-none truncate cursor-pointer text-left",
                                                                    isSelected ? "text-primary" : "text-slate-600"
                                                                )}>
                                                                    {option.label}
                                                                    {option.id === 'yoga' && <Badge variant="outline" className="ml-2 h-3.5 text-[7px] font-black bg-green-50 text-green-600 border-green-200 leading-none">REQUIRED</Badge>}
                                                                    {isLastWk && (option.id === 'schoolHealth' || option.id === 'training' || option.id === 'jasMeeting') && (
                                                                        <Badge variant="outline" className="ml-2 h-3.5 text-[7px] font-black bg-indigo-50 text-indigo-600 border-indigo-200 leading-none">LAST WEEK</Badge>
                                                                    )}
                                                                </label>
                                                            </div>
                                                        );
                                                    })}
                                                </div>
                                            </TableCell>
                                            <TableCell className="text-center border-r border-slate-100 p-2 text-left">
                                                <Textarea
                                                    id={`time-${dateStr}`}
                                                    defaultValue={entry?.time || DEFAULT_DUTY_TIME}
                                                    onBlur={(e) => handleEntryChange(dateStr, 'time', e.target.value)}
                                                    className="h-16 min-h-[64px] text-center text-[10px] font-bold bg-transparent border-slate-200 resize-none py-1 shadow-inner rounded-xl"
                                                    disabled={!selectedStaff || isSunday}
                                                    placeholder="Timing..."
                                                />
                                            </TableCell>
                                            <TableCell className="p-2 text-left">
                                                <Textarea
                                                    defaultValue={entry?.remarks || ''}
                                                    onBlur={(e) => handleEntryChange(dateStr, 'remarks', e.target.value)}
                                                    className="h-16 min-h-[64px] text-xs font-bold bg-transparent border-slate-200 resize-none py-1 rounded-xl text-left"
                                                    disabled={!selectedStaff}
                                                    readOnly={isSunday && entry?.remarks === 'Weekly Off'}
                                                    placeholder="Operational notes..."
                                                />
                                            </TableCell>
                                        </TableRow>
                                    )
                                })}
                            </TableBody>
                        </Table>
                    </div>
                </CardContent>
                <CardFooter className="bg-slate-50 p-4 flex justify-between items-center border-t border-slate-100 text-left">
                    <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest leading-none text-left">System Sync Status: <span className="text-green-600 font-black text-left">MASTER REGISTER ACTIVE</span></p>
                    <div className="flex gap-2 text-left">
                        <Button variant="ghost" className="font-black text-[10px] uppercase h-10 px-6 text-left" onClick={() => router.back()}>CANCEL</Button>
                        <Button className="font-black text-[10px] uppercase h-10 px-10 shadow-lg shadow-primary/30 rounded-xl text-left" onClick={() => toast({title: "Deployment Plan Saved"})}>
                            <Save className="mr-2 h-4 w-4"/>COMMIT CHANGES
                        </Button>
                    </div>
                </CardFooter>
            </Card>
        </div>
    );
}

export default function AtpAllStaffPage() {
    return (
        <Suspense fallback={<div className="p-20 flex justify-center text-left"><Loader /></div>}>
            <AtpMainContent />
        </Suspense>
    )
}
