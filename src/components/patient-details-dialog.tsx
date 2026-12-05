
"use client";

import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import type { Patient } from '@/lib/types';
import { format, parseISO, differenceInYears, isValid } from 'date-fns';
import Image from 'next/image';
import { User, Activity, MapPin, CreditCard, HeartPulse, ShieldCheck, Calendar, Phone, FileText, Info, Skull, IdCard, ClipboardList, SearchCheck, CheckCircle2, AlertCircle } from 'lucide-react';
import { Separator } from './ui/separator';
import { Button } from './ui/button';
import { ScrollArea } from './ui/scroll-area';
import { cn } from '@/lib/utils';

interface PatientDetailsDialogProps {
  patient: Patient | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function PatientDetailsDialog({ patient, open, onOpenChange }: PatientDetailsDialogProps) {
  if (!patient) return null;
  
  const getAge = () => {
    if (patient.ageAtIdentification) return patient.ageAtIdentification;
    if (patient.dateOfBirth) {
        try {
            return differenceInYears(new Date(), parseISO(patient.dateOfBirth));
        } catch(e) { return 'N/A'; }
    }
    return 'N/A';
  }

  const isDeceased = patient.status === 'Death';
  const hasInvestigation = !!patient.dengueCaseInvestigation;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-3xl w-[95vw] rounded-[2.5rem] overflow-hidden p-0 border-none shadow-2xl bg-white">
        <DialogHeader className={cn(
            "p-8 text-white text-left",
            isDeceased ? "bg-slate-900" : "bg-slate-800"
        )}>
          <div className="flex justify-between items-start">
            <div className="space-y-1 text-left">
                <p className="text-primary font-black uppercase text-[10px] tracking-[0.3em] leading-none mb-2">OFFICIAL PATIENT REGISTER RECORD</p>
                <DialogTitle className="text-3xl font-black uppercase tracking-tighter leading-none">{patient.name}</DialogTitle>
                <DialogDescription className="text-slate-400 font-bold uppercase text-[10px] tracking-widest mt-2 leading-none">
                    REGISTER ID: {patient.patientId || 'PENDING SYNC'}
                </DialogDescription>
            </div>
            <Badge className={cn(
                "font-black text-[10px] uppercase h-6 px-3 border-none shadow-lg",
                isDeceased ? "bg-rose-600 animate-pulse" : "bg-primary"
            )}>
                {isDeceased ? <Skull className="h-3 w-3 mr-1"/> : <ShieldCheck className="h-3 w-3 mr-1"/>}
                {patient.status}
            </Badge>
          </div>
        </DialogHeader>

        <ScrollArea className="max-h-[75vh] overflow-y-auto scrollbar-hide">
            <div className="p-8 space-y-8 bg-white">
                {/* Profile Header Section */}
                <div className="flex flex-col sm:flex-row gap-8 items-center sm:items-start border-b border-slate-50 pb-8">
                    <div className="relative w-32 h-40 rounded-3xl overflow-hidden border-4 border-slate-100 shadow-2xl bg-slate-50 p-1 flex-shrink-0">
                        {patient.photo ? (
                            <Image src={patient.photo} alt={patient.name} fill className="object-cover rounded-2xl" />
                        ) : (
                            <div className="h-full w-full flex items-center justify-center text-slate-200">
                                <User className="h-16 w-16" />
                            </div>
                        )}
                    </div>
                    <div className="flex-1 space-y-6 w-full text-left">
                        <div className="grid grid-cols-2 gap-4">
                            <DataPoint label="CURRENT AGE" value={`${getAge()} YEARS`} />
                            <DataPoint label="GENDER" value={patient.gender} />
                            <DataPoint label="DISEASE CATEGORY" value={patient.disease} valueColor="text-rose-600" />
                            <DataPoint label="REGISTER FALIYA" value={patient.faliya} />
                        </div>
                        <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 shadow-inner">
                            <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1.5">OFFICIAL CONTACT HUB</p>
                            <div className="flex items-center gap-2">
                                <Phone className="h-3.5 w-3.5 text-primary" />
                                <span className="font-mono font-bold text-slate-700">{patient.mobile || 'NO CONTACT LOGGED'}</span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Case Investigation Module - MANDATORY */}
                <Card className={cn(
                    "border-2 rounded-[2rem] overflow-hidden shadow-xl animate-in zoom-in-95 duration-500",
                    hasInvestigation ? "border-green-100 bg-green-50/30" : "border-rose-100 bg-rose-50/30"
                )}>
                    <div className="p-6 flex flex-col sm:flex-row items-center justify-between gap-6">
                        <div className="flex items-center gap-4 text-left">
                            <div className={cn(
                                "h-12 w-12 rounded-2xl flex items-center justify-center shadow-inner",
                                hasInvestigation ? "bg-green-600 text-white" : "bg-rose-600 text-white animate-pulse"
                            )}>
                                <SearchCheck className="h-6 w-6" />
                            </div>
                            <div className="text-left">
                                <h4 className="font-black text-sm uppercase tracking-tight text-slate-800">Case Investigation Protocol</h4>
                                <p className="text-[9px] font-bold text-slate-500 uppercase tracking-widest mt-1">Official Verification</p>
                            </div>
                        </div>
                        <div className="flex items-center gap-4">
                            <Badge className={cn(
                                "font-black text-[10px] h-6 px-4 border-none shadow-sm",
                                hasInvestigation ? "bg-green-600" : "bg-rose-600"
                            )}>
                                {hasInvestigation ? "PROTOCOL COMPLETED" : "INVESTIGATION PENDING"}
                            </Badge>
                        </div>
                    </div>
                    {hasInvestigation && (
                        <div className="px-6 pb-6 pt-2 text-left">
                            <Separator className="bg-green-100 mb-4" />
                            <div className="grid grid-cols-2 gap-4">
                                <DataPoint label="INVESTIGATION DATE" value={format(parseISO(patient.dengueCaseInvestigation!.investigationDate), 'dd MMM yyyy')} />
                                <DataPoint label="SEVERITY INDEX" value={patient.dengueCaseInvestigation!.severity || 'MILD'} />
                                <DataPoint label="BREEDING SITES" value={patient.dengueCaseInvestigation!.breedingSitesFound === 'Yes' ? 'DETECTED' : 'NIL'} />
                                <DataPoint label="OUTCOME" value={patient.dengueCaseInvestigation!.provisionalOutcome} />
                            </div>
                        </div>
                    )}
                </Card>

                {/* Identity Cards Section */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                    <Card className="border-2 border-slate-50 shadow-sm p-4 rounded-2xl bg-slate-50/30 text-left">
                        <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest leading-none mb-2">AADHAR UID</p>
                        <div className="flex items-center gap-2">
                            <CreditCard className="h-4 w-4 text-slate-400" />
                            <span className="font-mono font-bold text-slate-800 text-sm">{patient.aadharCardNumber || 'NOT RECORDED'}</span>
                        </div>
                    </Card>
                    <Card className="border-2 border-slate-50 shadow-sm p-4 rounded-2xl bg-slate-50/30 text-left">
                        <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest leading-none mb-2">ABHA ID (NDHM)</p>
                        <div className="flex items-center gap-2">
                            <IdCard className="h-4 w-4 text-slate-400" />
                            <span className="font-mono font-bold text-slate-800 text-sm">{patient.abhaId || 'NOT RECORDED'}</span>
                        </div>
                    </Card>
                </div>

                {/* Address & GPS */}
                <div className="space-y-4 text-left">
                    <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 flex items-center gap-2">
                        <MapPin className="h-3.5 w-3.5" /> Locale Signature
                    </h4>
                    <div className="p-5 bg-white border-2 border-slate-50 rounded-3xl shadow-sm relative overflow-hidden group">
                        <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
                            <MapPin className="h-12 w-12" />
                        </div>
                        <p className="font-bold text-slate-700 leading-relaxed uppercase">{patient.address}</p>
                        {patient.latitude && patient.longitude && (
                            <div className="mt-4 pt-4 border-t border-slate-50 flex items-center justify-between">
                                <div className="flex flex-col gap-1">
                                    <span className="text-[8px] font-black text-slate-400">GPS COORDINATES</span>
                                    <span className="text-[10px] font-mono font-bold text-primary">{patient.latitude}, {patient.longitude}</span>
                                </div>
                                <Button asChild variant="ghost" size="sm" className="font-black text-[9px] uppercase hover:bg-primary/5 text-primary">
                                    <a href={`https://www.google.com/maps?q=${patient.latitude},${patient.longitude}`} target="_blank" rel="noopener noreferrer">OPEN IN MAPS</a>
                                </Button>
                            </div>
                        )}
                    </div>
                </div>

                {/* Clinical Logs / Follow-ups */}
                <div className="space-y-4 text-left">
                    <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 flex items-center gap-2">
                        <Activity className="h-3.5 w-3.5" /> Clinical Master Log
                    </h4>
                    {patient.records && patient.records.length > 0 ? (
                        <div className="space-y-3">
                            {patient.records.map((record, idx) => (
                                <Card key={record.id} className="border-none shadow-sm bg-slate-50 rounded-2xl overflow-hidden">
                                    <div className="p-4 flex justify-between items-center bg-slate-100/50">
                                        <div className="flex items-center gap-2">
                                            <Calendar className="h-3.5 w-3.5 text-primary" />
                                            <span className="text-[10px] font-black text-slate-800">{format(parseISO(record.date), 'dd MMMM yyyy')}</span>
                                        </div>
                                        <Badge variant="outline" className="text-[8px] font-black h-4 px-1.5 bg-white border-slate-200">INTERACTION #{idx + 1}</Badge>
                                    </div>
                                    <div className="p-4 text-left">
                                        <p className="text-xs font-bold text-slate-600 leading-relaxed italic text-left">"{record.notes || 'Routine surveillance check-up.'}"</p>
                                    </div>
                                </Card>
                            ))}
                        </div>
                    ) : (
                        <div className="py-12 text-center border-2 border-dashed border-slate-100 rounded-3xl opacity-20 flex flex-col items-center">
                            <ClipboardList className="h-10 w-10 mb-2" />
                            <p className="font-black text-xs uppercase tracking-widest">No follow-up logs committed</p>
                        </div>
                    )}
                </div>

                {/* Remarks Section */}
                {patient.remarks && (
                    <div className="p-6 bg-amber-50 rounded-[2rem] border-2 border-amber-100 shadow-inner text-left">
                        <h4 className="text-[10px] font-black uppercase tracking-widest text-amber-600 mb-2 flex items-center gap-2">
                            <FileText className="h-3.5 w-3.5" /> Official Remarks
                        </h4>
                        <p className="text-xs font-medium text-slate-700 italic leading-relaxed text-left">"{patient.remarks}"</p>
                    </div>
                )}
            </div>
        </ScrollArea>

        <DialogFooter className="p-6 bg-slate-50 border-t flex flex-row gap-3 rounded-b-[2.5rem]">
            <Button variant="outline" className="flex-1 font-black text-[9px] uppercase h-11 border-2 bg-white shadow-sm" onClick={() => onOpenChange(false)}>CLOSE LOG</Button>
            <Button className="flex-1 font-black uppercase tracking-widest h-11 text-[10px] shadow-lg shadow-primary/30" onClick={() => onOpenChange(false)}>COMMIT & FINISH</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function DataPoint({ label, value, valueColor = "text-slate-800" }: { label: string, value: string | number | undefined, valueColor?: string }) {
    return (
        <div className="space-y-1 text-left">
            <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest leading-none text-left">{label}</p>
            <p className={cn("text-xs font-black uppercase leading-none text-left", valueColor)}>{value || 'N/A'}</p>
        </div>
    );
}
