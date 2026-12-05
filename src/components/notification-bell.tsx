
"use client";

import React, { useMemo } from 'react';
import { Bell, Activity, ClipboardCheck, AlertCircle, Clock, UserCheck, ChevronRight, PlayCircle, CheckCircle2 } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useAppContext } from '@/context/app-context';
import { isAfter, addDays, startOfDay, format, parseISO, isToday, isValid, isBefore } from 'date-fns';
import { useRouter } from 'next/navigation';
import { ScrollArea } from './ui/scroll-area';
import { Badge } from './ui/badge';
import type { Patient } from '@/lib/types';
import { cn } from '@/lib/utils';

/**
 * @fileOverview Intelligent Notification Hub v6.0
 * Respects Panchayat Distribution Toggle.
 */

export function NotificationBell() {
    const { settings } = useAppContext();
    const router = useRouter();
    
    const allPatients = useMemo(() => [
        ...(settings.denguePatients || []),
        ...(settings.malariaPatients || []),
        ...(settings.leprosyPatients || []),
        ...(settings.tbPatients || []),
        ...(settings.sickleCellPatients || []),
        ...(settings.animalBitePatients || []),
        ...(settings.cataractPatients || []),
        ...(settings.filariaPatients || []),
        ...(settings.palliativePatients || []),
    ], [settings]);

    const allFollowUps = useMemo(() => {
        const today = startOfDay(new Date());
        const nextWeek = addDays(today, 7);
        const list: { patient: Patient, date: string, type: string, label: string }[] = [];

        allPatients.forEach(patient => {
            const checkDate = (dateStr: string | undefined, label: string) => {
                if (!dateStr) return;
                try {
                    const date = parseISO(dateStr);
                    if (isValid(date) && !isAfter(startOfDay(date), nextWeek)) {
                        let type = "Upcoming";
                        if (isToday(date)) type = "Today";
                        else if (isBefore(startOfDay(date), today)) type = "Overdue";
                        else type = "Next 7 Days";

                        list.push({ patient, date: dateStr, type, label });
                    }
                } catch (e) {}
            };

            const followUpLabel = patient.followUpType 
                ? `${patient.followUpType.replace('_', ' ').toUpperCase()} FOLLOW-UP`
                : "SCHEDULED REVIEW";

            checkDate(patient.followUpDate, followUpLabel);
            
            patient.additionalFollowUps?.forEach((d, i) => 
                checkDate(d, `EXTRA FOLLOW-UP #${i + 1}`)
            );
            
            if (patient.disease === 'TB') {
                checkDate(patient.treatmentEndDate, "TREATMENT COMPLETION LOG");
                checkDate(patient.followUp6mo, "6 MONTH POST-TB FOLLOW-UP");
                checkDate(patient.followUp12mo, "12 MONTH POST-TB FOLLOW-UP");
                checkDate(patient.followUp18mo, "18 MONTH POST-TB FOLLOW-UP");
                checkDate(patient.followUp24mo, "24 MONTH POST-TB FOLLOW-UP");
            }
            
            if (patient.disease === 'Leprosy') {
                checkDate(patient.rftDate, "RELEASE FROM TREATMENT (RFT)");
            }
        });

        return list.sort((a, b) => parseISO(a.date).getTime() - parseISO(b.date).getTime());
    }, [allPatients]);

    const handleActionClick = (alert: any) => {
        const diseasePathMap: Record<string, string> = {
            'Dengue': '/dengue-register',
            'Malaria': '/malaria-register',
            'Leprosy': '/leprosy-report/monthly-surveillance',
            'TB': '/tb-register/monthly-surveillance',
            'Palliative Care': '/palliative-care-register',
            'Animal Bite': '/animal-bite-register',
            'Filaria': '/filaria-register',
            'Sickle Cell Disease': '/sickle-cell-register'
        };

        const baseUrl = diseasePathMap[alert.patient.disease] || '/';
        router.push(`${baseUrl}?followUpId=${alert.patient.id}`);
    };

    const todayAlerts = useMemo(() => allFollowUps.filter(f => f.type === "Today" || f.type === "Overdue"), [allFollowUps]);
    const upcomingAlerts = useMemo(() => allFollowUps.filter(f => f.type === "Next 7 Days"), [allFollowUps]);
    
    const musterAlert = useMemo(() => {
        const now = new Date();
        const currentMonthKey = `${now.getFullYear()}-${now.getMonth()}`;
        
        // Only show notification if distribution is ON for this month
        const isDistributed = settings.panchayatWorkerAvailability?.[currentMonthKey] === true;

        if (isDistributed && now.getDate() >= 25) {
            const isFinalized = (settings.breedingSiteMusters || []).some(m => m.id === currentMonthKey);
            if (!isFinalized) {
                return {
                    title: "Breeding Muster",
                    message: `Monthly personnel record for ${format(now, 'MMMM')} is pending finalization.`,
                    link: "/panchayat-workers"
                };
            }
        }
        return null;
    }, [settings.breedingSiteMusters, settings.panchayatWorkerAvailability]);

    const totalNotifications = todayAlerts.length + upcomingAlerts.length + (musterAlert ? 1 : 0);

    return (
        <Popover>
            <PopoverTrigger asChild>
                <Button variant="ghost" size="icon" className="relative group rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 transition-all">
                    <Bell className="h-6 w-6 transition-all text-slate-600 dark:text-slate-400 group-hover:rotate-12" />
                    {totalNotifications > 0 && (
                        <span className="absolute top-1 right-1 flex h-4 w-4 items-center justify-center rounded-full bg-destructive text-[8px] font-black text-white shadow-lg border-2 border-white ring-2 ring-destructive/20 animate-in zoom-in-50">
                            {totalNotifications}
                        </span>
                    )}
                </Button>
            </PopoverTrigger>
            <PopoverContent className="w-80 rounded-[2rem] border-none shadow-2xl p-0 overflow-hidden" align="end">
                <div className="bg-slate-800 text-white p-6 text-left">
                    <h4 className="font-black text-lg uppercase tracking-tighter leading-none text-left">Notification Hub</h4>
                    <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mt-1.5 leading-none text-left">Task-Oriented Alerts</p>
                </div>
                <ScrollArea className="max-h-[450px] scrollbar-hide text-left">
                    <div className="p-4 space-y-6 text-left">
                        {musterAlert && (
                            <div onClick={() => router.push(musterAlert.link)} className="p-4 bg-primary/10 border-2 border-primary/20 rounded-2xl space-y-2 group hover:bg-primary/20 transition-all cursor-pointer text-left">
                                <div className="flex items-center gap-2 text-left">
                                    <AlertCircle className="h-4 w-4 text-primary text-left" />
                                    <h5 className="font-black text-[10px] uppercase tracking-tight text-primary text-left">RECORD DETAILS FINALIZATION</h5>
                                </div>
                                <p className="text-xs font-bold text-slate-700 leading-snug text-left">{musterAlert.message}</p>
                            </div>
                        )}

                        {todayAlerts.length > 0 && (
                            <div className="space-y-3 text-left text-left">
                                <h5 className="font-black text-[9px] uppercase tracking-[0.2em] text-slate-400 px-2 flex items-center gap-2 text-left text-left leading-none">
                                    <span className="h-1.5 w-1.5 bg-destructive rounded-full animate-ping text-left" /> CRITICAL PIPELINE
                                </h5>
                                {todayAlerts.map(f => (
                                    <Card 
                                        key={`${f.patient.id}-${f.date}`} 
                                        className="p-4 bg-white rounded-3xl border border-slate-100 shadow-sm flex flex-col gap-3 group hover:border-primary/20 transition-all text-left"
                                    >
                                        <div className="flex justify-between items-start text-left">
                                            <div className="space-y-1 text-left">
                                                <p className="font-black text-[10px] text-primary uppercase tracking-widest text-left leading-none">{f.label}</p>
                                                <h6 className="font-black text-xs text-slate-800 uppercase leading-none text-left pt-1">{f.patient.name}</h6>
                                                <p className={cn("text-[8px] font-black uppercase px-1.5 py-0.5 rounded w-fit mt-1 text-left", f.type === 'Overdue' ? "bg-rose-100 text-rose-600" : "bg-green-100 text-green-600")}>{f.type}</p>
                                            </div>
                                            <Badge variant="outline" className="text-[7px] font-black uppercase h-4 border-slate-200 text-left">{f.patient.disease}</Badge>
                                        </div>
                                        <Button 
                                            size="sm" 
                                            onClick={() => handleActionClick(f)}
                                            className="w-full h-9 font-black uppercase text-[10px] tracking-widest shadow-lg shadow-primary/20 rounded-xl leading-none text-left"
                                        >
                                            <PlayCircle className="mr-1.5 h-3.5 w-3.5 text-left"/> START ACTION
                                        </Button>
                                    </Card>
                                ))}
                            </div>
                        )}

                        {upcomingAlerts.length > 0 && (
                            <div className="space-y-3 text-left">
                                <h5 className="font-black text-[9px] uppercase tracking-[0.2em] text-slate-400 px-2 text-left">Scheduled Queue</h5>
                                {upcomingAlerts.map(f => (
                                    <div 
                                        key={`${f.patient.id}-${f.date}`} 
                                        onClick={() => handleActionClick(f)}
                                        className="p-3 bg-white rounded-2xl border border-slate-100 flex justify-between items-center hover:bg-slate-50 transition-all cursor-pointer group shadow-sm text-left"
                                    >
                                        <div className="space-y-1 text-left">
                                            <p className="text-[8px] font-black text-primary uppercase tracking-tighter leading-none text-left">{f.label}</p>
                                            <p className="font-black text-xs text-slate-800 uppercase tracking-tight group-hover:text-primary transition-colors text-left leading-none pt-1">{f.patient.name}</p>
                                            <p className="text-[8px] font-bold text-slate-400 uppercase text-left">{format(parseISO(f.date), 'dd MMM yyyy')}</p>
                                        </div>
                                        <ChevronRight className="h-3 w-3 text-slate-300 group-hover:text-primary transition-all text-left" />
                                    </div>
                                ))}
                            </div>
                        )}

                        {totalNotifications === 0 && (
                            <div className="flex flex-col items-center justify-center py-20 opacity-20 text-center">
                                <CheckCircle2 className="h-12 w-12 mb-3 text-green-600" />
                                <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 text-center">All Systems Synchronized</p>
                            </div>
                        )}
                    </div>
                </ScrollArea>
                <div className="p-3 bg-slate-50 border-t flex justify-center text-left">
                    <p className="text-[8px] font-black text-slate-400 uppercase tracking-[0.2em] leading-none text-center">AAM Health Register Active</p>
                </div>
            </PopoverContent>
        </Popover>
    )
}
