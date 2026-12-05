
"use client";

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import type { IECActivity, StaffMember, AshaWorker, MediaItem, ManualStaff, AppSettings } from '@/lib/types';
import { format, parseISO } from 'date-fns';
import { PlusCircle, Trash2, X, ArrowLeft, Save, Calendar, Clock, MapPin, Users, Info, Upload, UserPlus, Image as ImageIcon, Download, Eye, Replace, FileUp, Video, Camera, FolderOpen, SwitchCamera, ShieldCheck, Activity, Presentation } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { Separator } from '@/components/ui/separator';
import Image from 'next/image';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Dialog, DialogContent, DialogHeader, DialogTitle as DialogTitleModal, DialogTrigger, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Checkbox } from '@/components/ui/checkbox';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import imageCompression from 'browser-image-compression';
import { Progress } from '@/components/ui/progress';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import Webcam from 'react-webcam';
import { useAppContext } from '@/context/app-context';
import SetupScreen from '@/components/setup-screen';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { addFontAndSet } from '@/lib/fonts/PTSans-Regular-normal';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

const generateActivityPdf = async (activity: IECActivity, settings: AppSettings) => {
    const doc = new jsPDF();
    addFontAndSet(doc);
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const margin = 15;
    const contentWidth = pageWidth - margin * 2;
    let y = 15;

    doc.setDrawColor(30, 41, 59);
    doc.setLineWidth(0.5);
    doc.rect(5, 5, pageWidth - 10, pageHeight - 10);
    doc.setLineWidth(0.1);
    doc.rect(6, 6, pageWidth - 12, pageHeight - 12);

    doc.setFontSize(18).setFont('helvetica', 'bold').setTextColor(30, 41, 59);
    doc.text(settings.aamCentreName.toUpperCase(), pageWidth / 2, y, { align: 'center' });
    y += 7;
    doc.setFontSize(10).setFont('helvetica', 'normal').setTextColor(100);
    doc.text(`Official IEC Activity Voucher | PHC: ${settings.phcName}`, pageWidth / 2, y, { align: 'center' });
    y += 12;

    doc.setFontSize(16).setFont('helvetica', 'bold').setTextColor(0);
    doc.text(activity.title.toUpperCase(), pageWidth / 2, y, { align: 'center', maxWidth: contentWidth });
    y += 12;

    const presentStaffRoles = (activity.presentStaff?.roles || []).join(', ');
    const presentManualStaff = (activity.presentStaff?.manualStaff || []).map(s => `${s.name} (${s.designation})`).join(', ');
    const allPresentStaff = [presentStaffRoles, presentManualStaff].filter(Boolean).join(', ');

    (doc as any).autoTable({
        startY: y,
        head: [['DETAIL CATEGORY', 'INFORMATION INDEX']],
        body: [
            ['Place of Conduct', activity.generatedAddress || activity.place],
            ['Event Timestamp', `${format(new Date(activity.date), 'PPP')} at ${activity.time}`],
            ['Participant Count', activity.participants.toString()],
            ['Deployed Personnel', allPresentStaff || 'N/A'],
        ],
        theme: 'grid',
        headStyles: { fillColor: [30, 41, 59], fontSize: 9 },
        styles: { fontSize: 9, font: 'helvetica' },
        margin: { left: margin, right: margin },
    });
    y = (doc as any).lastAutoTable.finalY + 10;

    doc.setFontSize(12).setFont('helvetica', 'bold').text('ACTIVITY NARRATIVE / INFORMATION:', margin, y);
    y += 7;
    doc.setFontSize(10).setFont('helvetica', 'normal').setTextColor(50);
    const splitInfo = doc.splitTextToSize(activity.information, contentWidth);
    doc.text(splitInfo, margin, y);
    y += (splitInfo.length * 5) + 15;
    
    if (activity.media && activity.media.length > 0) {
        if (y > pageHeight - 60) { doc.addPage(); y = 20; }
        doc.setFontSize(12).setFont('helvetica', 'bold').setTextColor(0).text('VERIFIED VISUAL DOCUMENTATION:', margin, y);
        y += 10;

        for (const media of activity.media) {
            if (media.type === 'image' && media.dataUrl) {
                if (y + 80 > pageHeight - 20) { doc.addPage(); y = 20; }
                doc.addImage(media.dataUrl, 'JPEG', margin, y, 180, 100, undefined, 'FAST');
                y += 105;
            }
        }
    }
    
    const footerText = `System Generated Official Hub Record | ${format(new Date(), 'PPP p')}`;
    doc.setFontSize(7).setTextColor(150);
    doc.text(footerText, pageWidth - 15, pageHeight - 15, { align: 'right' });
    doc.save(`IEC_VOUCHER_${activity.title.replace(/\s/g, '_')}.pdf`);
};

export default function IECActivityPage() {
    const { settings, updateIecActivities, isInitialSetup } = useAppContext();
    const [activities, setActivities] = useState<IECActivity[]>(settings.iecActivities || []);
    const [isDataLoaded, setIsDataLoaded] = useState(false);
    const [editingActivity, setEditingActivity] = useState<IECActivity | 'new' | null>(null);
    const [viewingActivity, setViewingActivity] = useState<IECActivity | null>(null);
    const router = useRouter();
    const { toast } = useToast();
    const allStaff = useMemo(() => [...(settings.staff || []), ...(settings.ashaWorkers || [])], [settings.staff, settings.ashaWorkers]);
    const allFaliyas = useMemo(() => (settings.faliyas || []).map(f => f.name), [settings.faliyas]);

    useEffect(() => {
        setActivities(settings.iecActivities || []);
        setIsDataLoaded(true);
    }, [settings.iecActivities]);
    
    const handleSave = (data: any) => {
        if (!settings.aamCentreId) return;
        let updated;
        if (editingActivity && typeof editingActivity === 'object') {
            updated = activities.map(act => act.id === editingActivity.id ? { ...act, ...data } : act);
            toast({ title: 'Record Updated' });
        } else {
            const newAct = { ...data, id: `iec-${Date.now()}`, createdAt: new Date().toISOString(), aamCentreId: settings.aamCentreId, aamCentreName: settings.aamCentreName };
            updated = [newAct, ...activities];
            toast({ title: 'Activity Indexed' });
        }
        updateIecActivities(updated);
        setEditingActivity(null);
    };

    if (isInitialSetup) return <SetupScreen />;
    if (!isDataLoaded) return <Loader />;

    return (
        <div className="flex-1 space-y-6 p-4 md:p-8 pt-6 bg-slate-50/30 overflow-x-hidden max-w-full min-h-screen text-left">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-2">
                <div className="flex items-center gap-4">
                    <Button variant="default" size="lg" className="h-12 w-12 p-0 shadow-lg" onClick={() => router.back()}>
                        <ArrowLeft className="h-6 w-6" />
                    </Button>
                    <div className="flex flex-col">
                        <h2 className="text-3xl font-black tracking-tighter uppercase text-slate-800 leading-none">IEC Hub</h2>
                        <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.3em] opacity-60 mt-1 leading-none">Activity & Awareness Register</p>
                    </div>
                </div>
                <div className="flex gap-2 w-full md:w-auto">
                    <Badge variant="outline" className="h-11 px-4 border-2 border-primary/20 bg-white flex items-center gap-2">
                        <ShieldCheck className="h-4 w-4 text-primary" />
                        <span className="font-black text-[10px] uppercase tracking-widest text-slate-600">Protocol v5.0 Active Sync</span>
                    </Badge>
                    <Button onClick={() => setEditingActivity('new')} className="font-black uppercase tracking-widest shadow-xl shadow-primary/30 h-11 px-8 rounded-2xl leading-none">
                        <PlusCircle className="mr-2 h-4 w-4"/>INDEX NEW CAMP
                    </Button>
                </div>
            </div>

            {editingActivity ? (
                <Card className="border-none shadow-2xl rounded-[2rem] overflow-hidden bg-white animate-in slide-in-from-top-4 duration-500 text-left">
                    <CardHeader className="bg-slate-800 text-white p-8">
                        <CardTitle className="text-xl font-black uppercase tracking-tighter leading-none">{editingActivity === 'new' ? 'New Activity Commitment' : 'Update Camp Record'}</CardTitle>
                    </CardHeader>
                    <CardContent className="p-8">
                        <IECForm onSave={handleSave} onCancel={() => setEditingActivity(null)} activityToEdit={typeof editingActivity === 'object' ? editingActivity : null} allStaff={allStaff} allFaliyas={allFaliyas} />
                    </CardContent>
                </Card>
            ) : (
                <div className="space-y-6">
                    {activities.length === 0 ? (
                        <div className="text-center py-32 opacity-20 flex flex-col items-center border-2 border-dashed rounded-[3rem] bg-white">
                            <Activity className="h-20 w-20 mb-4" />
                            <p className="font-black text-xl uppercase tracking-[0.2em] leading-none">Registry Interface Standby</p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {activities.map(activity => (
                                <Card key={activity.id} className="border-none shadow-lg rounded-3xl overflow-hidden bg-white group hover:shadow-2xl transition-all">
                                    <CardHeader className="p-0">
                                        <div className="aspect-video relative overflow-hidden bg-slate-100">
                                            {activity.media?.[0]?.dataUrl ? (
                                                <Image src={activity.media[0].dataUrl} alt="sig" fill className="object-cover transition-transform group-hover:scale-110 duration-700" />
                                            ) : <div className="h-full w-full flex items-center justify-center text-slate-300"><Presentation className="h-12 w-12"/></div>}
                                            <div className="absolute top-4 right-4">
                                                <Badge className="font-black text-[8px] bg-slate-900 border-none h-5 px-3 uppercase">{format(parseISO(activity.date), 'dd MMM yy')}</Badge>
                                            </div>
                                        </div>
                                    </CardHeader>
                                    <CardContent className="p-6 space-y-4">
                                        <div className="space-y-1">
                                            <CardTitle className="text-lg font-black uppercase tracking-tight text-slate-800 truncate">{activity.title}</CardTitle>
                                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest leading-none flex items-center gap-1.5"><MapPin className="h-3 w-3 text-primary"/> {activity.place}</p>
                                        </div>
                                        <p className="text-xs font-medium text-slate-500 line-clamp-2 italic">"{activity.information}"</p>
                                        <div className="flex items-center justify-between pt-2">
                                            <Badge variant="outline" className="font-black text-[8px] border-primary/20 text-primary h-5 px-2">{activity.participants} ATTENDEES</Badge>
                                            <div className="flex gap-1">
                                                <Button variant="ghost" size="icon" className="h-8 w-8 text-primary hover:bg-primary/10 rounded-full" onClick={() => setViewingActivity(activity)}><Eye className="h-4 w-4"/></Button>
                                                <Button variant="ghost" size="icon" className="h-8 w-8 text-green-600 hover:bg-green-50 rounded-full" onClick={() => generateActivityPdf(activity, settings as any)}><FileDown className="h-4 w-4"/></Button>
                                                <Button variant="ghost" size="icon" className="h-8 w-8 text-blue-600 hover:bg-blue-50 rounded-full" onClick={() => setEditingActivity(activity)}><Edit className="h-4 w-4"/></Button>
                                                <AlertDialog>
                                                    <AlertDialogTrigger asChild>
                                                        <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:bg-destructive/5 rounded-full"><Trash2 className="h-4 w-4"/></Button>
                                                    </AlertDialogTrigger>
                                                    <AlertDialogContent className="rounded-3xl">
                                                        <AlertDialogHeader><AlertDialogTitle className="font-black uppercase tracking-tighter text-destructive">Purge Activity Record?</AlertDialogTitle><AlertDialogDescription className="font-bold text-slate-600 pt-2 leading-relaxed text-left">Permanently erase awareness records for <span className="text-slate-900 font-black">"{activity.title}"</span>?</AlertDialogDescription></AlertDialogHeader>
                                                        <AlertDialogFooter><AlertDialogCancel className="font-bold rounded-xl">Cancel</AlertDialogCancel><AlertDialogAction onClick={() => updateIecActivities(activities.filter(it=>it.id!==activity.id))} className="bg-destructive font-black rounded-xl uppercase text-[10px]">PURGE</AlertDialogAction></AlertDialogFooter>
                                                    </AlertDialogContent>
                                                </AlertDialog>
                                            </div>
                                        </div>
                                    </CardContent>
                                </Card>
                            ))}
                        </div>
                    )}
                </div>
            )}

            {/* NEW REDESIGNED VIEW DIALOG */}
            <Dialog open={!!viewingActivity} onOpenChange={() => setViewingActivity(null)}>
                <DialogContent className="max-w-4xl w-[95vw] rounded-[2.5rem] border-none shadow-2xl overflow-hidden p-0 bg-white text-left">
                    <DialogHeader className="bg-slate-800 text-white p-8 space-y-1 text-left">
                        <div className="flex justify-between items-start">
                            <div className="flex flex-col text-left">
                                <p className="text-primary font-black uppercase text-[9px] tracking-[0.3em] leading-none text-left">AWARENESS CAMPAIGN AUDIT</p>
                                <DialogTitleModal className="text-3xl font-black uppercase tracking-tighter leading-none mt-2 text-left">{viewingActivity?.title}</DialogTitleModal>
                                <p className="text-primary font-bold uppercase text-xs tracking-widest mt-1 text-left">{viewingActivity?.date ? format(parseISO(viewingActivity.date), 'dd MMMM yyyy') : ''} | {viewingActivity?.time}</p>
                            </div>
                            <Button size="icon" variant="ghost" className="text-white hover:bg-white/10 rounded-full h-10 w-10" onClick={() => setViewingActivity(null)}><X/></Button>
                        </div>
                    </DialogHeader>
                    <ScrollArea className="max-h-[70vh] overflow-y-auto pr-2 scrollbar-hide text-left">
                        <div className="p-8 space-y-10 text-left">
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-left">
                                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 shadow-inner text-center space-y-1">
                                    <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest leading-none">PARTICIPANTS</p>
                                    <p className="text-xl font-black text-slate-800 leading-none py-1">{viewingActivity?.participants}</p>
                                </div>
                                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 shadow-inner text-center space-y-1 md:col-span-2">
                                    <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest leading-none">LOCALE SIGNATURE</p>
                                    <p className="text-sm font-black text-slate-800 leading-none py-1 uppercase">{viewingActivity?.generatedAddress}</p>
                                </div>
                            </div>

                            <Separator className="opacity-50" />

                            <div className="space-y-4 text-left">
                                <h4 className="font-black text-xs uppercase tracking-widest text-slate-800 flex items-center gap-2 leading-none text-left">
                                    <ClipboardList className="h-4 w-4 text-primary" /> Activity Narrative
                                </h4>
                                <div className="p-6 bg-slate-50 rounded-3xl border border-slate-100 italic text-sm font-medium text-slate-700 leading-relaxed shadow-inner text-left">
                                    {viewingActivity?.information}
                                </div>
                            </div>

                            <div className="space-y-4 text-left">
                                <h4 className="font-black text-xs uppercase tracking-widest text-slate-800 flex items-center gap-2 leading-none text-left">
                                    <ImageIcon className="h-4 w-4 text-primary" /> Verified Evidence Log
                                </h4>
                                {viewingActivity?.media && viewingActivity.media.length > 0 ? (
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-left">
                                        {viewingActivity.media.map(m => (
                                            <div key={m.id} className="relative aspect-video rounded-3xl overflow-hidden border-4 border-slate-100 shadow-xl group text-left">
                                                {m.type === 'image' ? (
                                                    <Image src={m.dataUrl} alt="IEC Evidence" fill className="object-cover transition-transform group-hover:scale-110 duration-500" />
                                                ) : <video src={m.dataUrl} className="w-full h-full object-cover" controls />}
                                            </div>
                                        ))}
                                    </div>
                                ) : <div className="p-16 text-center border-2 border-dashed rounded-[2.5rem] opacity-20 font-black uppercase text-xs tracking-widest leading-none">No Visual Documentation Indexed</div>}
                            </div>
                        </div>
                    </ScrollArea>
                    <DialogFooter className="p-4 bg-slate-50 border-t flex flex-row gap-3 rounded-b-[2.5rem]">
                        <Button variant="outline" onClick={() => viewingActivity && generateActivityPdf(viewingActivity, settings as any)} className="flex-1 font-black text-[9px] uppercase h-12 rounded-2xl border-2 shadow-sm leading-none"><FileDown className="mr-2 h-4 w-4 text-primary"/>EXPORT VOUCHER</Button>
                        <Button className="flex-1 font-black uppercase tracking-widest h-12 text-[10px] rounded-2xl shadow-xl shadow-primary/30 leading-none" onClick={() => setViewingActivity(null)}>CLOSE TERMINAL</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
