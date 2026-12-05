
"use client";

import React, { useState, useMemo, useRef, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { useToast } from '@/hooks/use-toast';
import type { StaffMember, AshaWorker, StaffRole, MaritalStatus, BloodGroup } from '@/lib/types';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { User, PlusCircle, Pencil, Edit, Save, X, Trash2, Download, Image as ImageIcon, Lock, UserCog, Info, IdCard, Camera, FolderOpen, ChevronRight, ChevronDown, Upload, Eye, Check, MapPinned } from 'lucide-react';
import { format, intervalToDuration, isValid, parseISO, differenceInYears } from 'date-fns';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import imageCompression from 'browser-image-compression';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription, DialogTitle as DialogTitleModal, DialogTrigger } from '@/components/ui/dialog';
import { Switch } from '@/components/ui/switch';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { addFontAndSet } from '@/lib/fonts/PTSans-Regular-normal';
import { useAppContext } from '@/context/app-context';
import { ImageCropDialog } from '@/components/image-crop-dialog';
import Link from 'next/link';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogFooter as AlertDialogFooterComponent,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

type AllStaff = (StaffMember | AshaWorker);

const roles: StaffRole[] = ['ANM', 'CHO', 'MPHW', 'ASHA', 'MTS'];

const roleFullForms: Record<StaffRole, string> = {
    CHO: 'Community Health Officer',
    ANM: 'Auxiliary Nurse Midwife',
    MPHW: 'Multi-Purpose Health Worker',
    ASHA: 'Accredited Social Health Activist',
    MTS: 'Multi-Tasking Staff',
};

const maritalStatuses: MaritalStatus[] = ['Single', 'Married', 'Divorced', 'Widowed'];
const bloodGroups: BloodGroup[] = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

const DetailRow = ({ label, value }: { label: string, value: React.ReactNode }) => (
    <div className="grid grid-cols-3 items-start gap-2 py-1 border-b border-dashed border-slate-100 last:border-0">
        <Label className="text-muted-foreground col-span-1 pt-0.5 font-black uppercase text-[8px] tracking-tight">{label}</Label>
        <div className="col-span-2 text-xs font-bold text-slate-800 leading-tight">{value}</div>
    </div>
);

const DownloadDialog = ({ open, onOpenChange, onConfirm, dob }: { open: boolean, onOpenChange: (open: boolean) => void, onConfirm: (password: string) => void, dob?: string }) => {
    const [password, setPassword] = useState('');
    const birthYear = dob ? format(parseISO(dob), 'yyyy') : '';

    const handleConfirm = () => {
        if (password === birthYear) {
            onConfirm(password);
            setPassword('');
        } else {
            alert('Incorrect password. Please enter the correct 4-digit birth year.');
        }
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2"><Lock className="h-5 w-5 text-primary"/>Password Required</DialogTitle>
                    <DialogDescription className="pt-2 font-bold text-slate-800">To download the biodata, please enter the staff member's 4-digit birth year.</DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4">
                    <div className="bg-primary/5 p-3 rounded-md border border-primary/10">
                        <p className="text-xs font-bold text-primary flex items-center gap-1"><Info className="h-3 w-3"/> HINT:</p>
                        <p className="text-sm text-slate-600">The password is the 4-digit birth year (e.g., 1990).</p>
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="password">Enter Password</Label>
                        <Input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="YYYY" maxLength={4} className="text-center text-lg font-black tracking-[0.5em]" />
                    </div>
                </div>
                <DialogFooter>
                    <Button variant="ghost" onClick={() => { onOpenChange(false); setPassword(''); }}>Cancel</Button>
                    <Button onClick={handleConfirm} disabled={!password} className="font-bold">Download Biodata</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};

const AddStaffForm = ({ onSave, onCancel }: { onSave: (data: Partial<AllStaff>) => void, onCancel: () => void }) => {
    const [formData, setFormData] = useState<Partial<AllStaff>>({
        role: 'ANM',
        maritalStatus: 'Single',
        bloodGroup: 'O+',
        mobile: '',
        age: 0,
    });

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value, type } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleSelectChange = (name: string, value: string) => {
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    // Auto Age Calculation - Staff Protocol v5.8
    useEffect(() => {
        if (formData.dateOfBirth) {
            try {
                const birthDate = parseISO(formData.dateOfBirth);
                if (isValid(birthDate)) {
                    const calculatedAge = differenceInYears(new Date(), birthDate);
                    if (!isNaN(calculatedAge) && calculatedAge >= 0) {
                        if (formData.age !== calculatedAge) {
                            setFormData(prev => ({ ...prev, age: calculatedAge }));
                        }
                    }
                }
            } catch (e) {}
        }
    }, [formData.dateOfBirth, formData.age]);

    return (
        <Dialog open={true} onOpenChange={(open) => !open && onCancel()}>
            <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2"><UserCog className="text-primary"/>Add New Staff Member</DialogTitle>
                    <DialogDescription>Enter full biodata information for official records.</DialogDescription>
                </DialogHeader>
                
                <div className="space-y-6 py-4">
                    <div className="space-y-4">
                        <h3 className="text-sm font-black uppercase tracking-widest text-primary border-b pb-1">1. Basic Details</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label className="text-xs font-bold">Full Name *</Label>
                                <Input name="name" value={formData.name || ''} onChange={handleChange} placeholder="First Middle Lastname" />
                            </div>
                            <div className="space-y-2">
                                <Label className="text-xs font-bold">Designation / Role *</Label>
                                <Select value={formData.role} onValueChange={(v) => handleSelectChange('role', v)}>
                                    <SelectTrigger><SelectValue /></SelectTrigger>
                                    <SelectContent>
                                        {roles.map(role => <SelectItem key={role} value={role}>{role} - {roleFullForms[role]}</SelectItem>)}
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div className="space-y-2">
                                <Label className="text-xs font-bold">Date of Birth</Label>
                                <Input type="date" name="dateOfBirth" value={formData.dateOfBirth || ''} onChange={handleChange} />
                            </div>
                            <div className="space-y-2">
                                <Label className="text-xs font-bold">Current Age (Auto)</Label>
                                <Input value={formData.age} readOnly className="bg-slate-50 font-black text-primary border-primary/20" />
                            </div>
                            <div className="space-y-2">
                                <Label className="text-xs font-bold">Blood Group</Label>
                                <Select value={formData.bloodGroup} onValueChange={(v) => handleSelectChange('bloodGroup', v)}>
                                    <SelectTrigger><SelectValue /></SelectTrigger>
                                    <SelectContent>
                                        {bloodGroups.map(bg => <SelectItem key={bg} value={bg}>{bg}</SelectItem>)}
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>
                    </div>

                    <div className="space-y-4">
                        <h3 className="text-sm font-black uppercase tracking-widest text-primary border-b pb-1">2. Contact Details</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label className="text-xs font-bold">Mobile Number</Label>
                                <Input name="mobile" value={formData.mobile as string || ''} onChange={handleChange} placeholder="10-digit mobile" />
                            </div>
                            <div className="space-y-2">
                                <Label className="text-xs font-bold">Marital Status</Label>
                                <Select value={formData.maritalStatus} onValueChange={(v) => handleSelectChange('maritalStatus', v)}>
                                    <SelectTrigger><SelectValue placeholder="Select Marital Status" /></SelectTrigger>
                                    <SelectContent>
                                        {maritalStatuses.map(ms => <SelectItem key={ms} value={ms}>{ms}</SelectItem>)}
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>
                        <div className="space-y-2">
                            <Label className="text-xs font-bold">Residential Address</Label>
                            <Textarea name="address" value={formData.address || ''} onChange={handleChange} placeholder="Full address with pin code" rows={2} />
                        </div>
                    </div>

                    <div className="space-y-4">
                        <h3 className="text-sm font-black uppercase tracking-widest text-primary border-b pb-1">3. Identity Documents</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label className="text-xs font-bold">Aadhar Card Number</Label>
                                <Input name="aadharCardNumber" value={formData.aadharCardNumber || ''} onChange={handleChange} placeholder="12-digit UID" maxLength={12} />
                            </div>
                            <div className="space-y-2">
                                <Label className="text-xs font-bold">ABHA ID (NDHM)</Label>
                                <Input name="abhaId" value={formData.abhaId || ''} onChange={handleChange} placeholder="14-digit ABHA Number" />
                            </div>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label className="text-xs font-bold">PAN Card Number</Label>
                                <Input name="panCardNumber" value={formData.panCardNumber || ''} onChange={handleChange} placeholder="ABCDE1234F" maxLength={10} />
                            </div>
                            <div className="space-y-2">
                                <Label className="text-xs font-bold">Voting Card Number (EPIC)</Label>
                                <Input name="votingCardNumber" value={formData.votingCardNumber || ''} onChange={handleChange} placeholder="Voter ID No." />
                            </div>
                        </div>
                    </div>

                    <div className="space-y-4">
                        <h3 className="text-sm font-black uppercase tracking-widest text-primary border-b pb-1">4. Official Records</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label className="text-xs font-bold">Shashkt Portal ID</Label>
                                <Input name="shashktPortalId" value={formData.shashktPortalId || ''} onChange={handleChange} placeholder="Official Login ID" />
                            </div>
                            <div className="space-y-2">
                                <Label className="text-xs font-bold">Joined Date at this AAM</Label>
                                <Input type="date" name="thisAAMJoinedDate" value={formData.thisAAMJoinedDate || ''} onChange={handleChange} />
                            </div>
                        </div>
                    </div>
                </div>

                <DialogFooter className="border-t pt-4">
                    <Button variant="ghost" onClick={onCancel}>Discard</Button>
                    <Button onClick={() => onSave(formData)} disabled={!formData.name} className="font-bold">
                        <PlusCircle className="mr-2 h-4 w-4" />
                        Create Staff Record
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};

export default function StaffBiodataPage() {
    const { settings, updateStaff, updateAshaWorkers } = useAppContext();
    const { toast } = useToast();

    const [editingStaffId, setEditingStaffId] = useState<string | null>(null);
    const [editFormData, setEditFormData] = useState<Partial<AllStaff>>({});
    const [isDeleteMode, setIsDeleteMode] = useState(false);
    const [expandedStaff, setExpandedStaff] = useState<string | null>(null);
    const [downloadingFor, setDownloadingFor] = useState<AllStaff | null>(null);
    const [isAddingEnabled, setIsAddingEnabled] = useState(false);
    
    const [uploadProgress, setUploadProgress] = useState<Record<string, number>>({});
    const photoInputRef = useRef<HTMLInputElement>(null);
    const documentInputRef = useRef<HTMLInputElement>(null);
    const [activeDocField, setActiveDocField] = useState<string | null>(null);
    const [cropImage, setCropImage] = useState<{ src: string, field: string, aspect: number } | null>(null);

    const allStaffList = useMemo(() => [...(settings.staff || []), ...(settings.ashaWorkers || [])], [settings.staff, settings.ashaWorkers]);
    const sortedStaff = useMemo(() => [...allStaffList].sort((a,b) => a.name.localeCompare(b.name)), [allStaffList]);
    const allFaliyas = settings.faliyas || [];

    // Real-time edit age tracking
    useEffect(() => {
        if (editFormData.dateOfBirth) {
            try {
                const birthDate = parseISO(editFormData.dateOfBirth);
                if (isValid(birthDate)) {
                    const calculatedAge = differenceInYears(new Date(), birthDate);
                    if (!isNaN(calculatedAge) && calculatedAge >= 0) {
                        if (editFormData.age !== calculatedAge) {
                            setEditFormData(prev => ({ ...prev, age: calculatedAge }));
                        }
                    }
                }
            } catch (e) {}
        }
    }, [editFormData.dateOfBirth, editFormData.age]);

    const handleEditClick = (staff: AllStaff) => {
        setEditingStaffId(staff.id);
        setEditFormData(staff);
        setExpandedStaff(staff.id);
    };

    const handleCancelEdit = () => {
        setEditingStaffId(null);
        setEditFormData({});
    };

    const handleSave = () => {
        if (!editingStaffId) return;

        const staffToUpdate = allStaffList.find(s => s.id === editingStaffId);
        if (!staffToUpdate) return;
        
        if (staffToUpdate.role === 'ASHA') {
            updateAshaWorkers(prev => prev.map(s => s.id === editingStaffId ? { ...s, ...editFormData } as AshaWorker : s));
        } else {
            updateStaff(prev => prev.map(s => s.id === editingStaffId ? { ...s, ...editFormData } as StaffMember : s));
        }
        
        toast({ title: "Success", description: "Staff details updated successfully." });
        handleCancelEdit();
    };

    const handleSaveNewStaff = (formData: Partial<AllStaff>) => {
        const id = `${formData.role}-${Date.now()}`;
        const newStaff = { ...formData, id, assignedAreas: [] } as AllStaff;
        
        if (newStaff.role === 'ASHA') {
            updateAshaWorkers(prev => [...prev, newStaff as AshaWorker]);
        } else {
            updateStaff(prev => [...prev, newStaff as StaffMember]);
        }
        
        setIsAddingEnabled(false);
        toast({ title: "Staff Created", description: `${newStaff.name} has been added to the system.` });
    };

    const handleDeleteStaff = (staffToDelete: AllStaff) => {
        if (staffToDelete.role === 'ASHA') {
            updateAshaWorkers(prev => prev.filter(s => s.id !== staffToDelete.id));
        } else {
            updateStaff(prev => prev.filter(s => s.id !== staffToDelete.id));
        }
        toast({ title: "Success", description: "Staff member removed successfully.", variant: 'destructive' });
    };

    const toggleExpandStaff = (staffId: string) => {
        setExpandedStaff(expandedStaff === staffId ? null : staffId);
        if (editingStaffId && editingStaffId !== staffId) {
            handleCancelEdit();
        }
    };

    const calculateAge = (dob?: string) => {
        if (!dob || !isValid(parseISO(dob))) return "N/A";
        const duration = intervalToDuration({ start: parseISO(dob), end: new Date() });
        return `${duration.years || 0} years`;
    };

    const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>, field: string) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => setCropImage({ 
            src: reader.result as string, 
            field, 
            aspect: field === 'photo' ? 3/4 : 4/3 // Portrait for profile, Landscape for docs
        });
        reader.readAsDataURL(file);
        if (e.target) e.target.value = '';
    };

    const onCropComplete = async (croppedUri: string) => {
        if (!cropImage) return;
        const field = cropImage.field;
        setUploadProgress(prev => ({ ...prev, [field]: 0 }));
        try {
            const blob = await imageCompression.dataUrltoFile(croppedUri, `${field}.jpg`);
            const compressedFile = await imageCompression(blob, {
                maxSizeMB: 0.15,
                maxWidthOrHeight: 1024,
                useWebWorker: true,
                onProgress: (p) => setUploadProgress(prev => ({ ...prev, [field]: p }))
            });
            const dataUrl = await imageCompression.getDataUrlFromFile(compressedFile);
            setEditFormData(prev => ({ ...prev, [field]: dataUrl }));
        } catch (error) {
            toast({ variant: 'destructive', title: 'Adjustment failed' });
        } finally {
            setUploadProgress(prev => ({ ...prev, [field]: 100 }));
            setCropImage(null);
        }
    }

    const generatePdf = (staff: AllStaff) => {
        const doc = new jsPDF();
        addFontAndSet(doc);
        const pageWidth = doc.internal.pageSize.getWidth();
        
        doc.setFontSize(22);
        doc.text("Staff Biodata", pageWidth / 2, 20, { align: 'center' });
        
        doc.setFontSize(14);
        doc.text(`Name: ${staff.name}`, 20, 40);
        doc.text(`Designation: ${staff.role} (${roleFullForms[staff.role]})`, 20, 50);
        doc.text(`Date of Birth: ${staff.dateOfBirth ? format(parseISO(staff.dateOfBirth), 'dd/MM/yyyy') : 'N/A'}`, 20, 60);
        doc.text(`Age: ${calculateAge(staff.dateOfBirth)}`, 20, 70);
        doc.text(`Blood Group: ${staff.bloodGroup || 'N/A'}`, 20, 80);
        doc.text(`Marital Status: ${staff.maritalStatus || 'N/A'}`, 20, 90);
        doc.text(`Mobile: ${Array.isArray(staff.mobile) ? staff.mobile.join(', ') : staff.mobile || 'N/A'}`, 20, 100);
        doc.text(`Address: ${staff.address || 'N/A'}`, 20, 110);

        if (staff.photo) {
            try {
                doc.addImage(staff.photo, 'JPEG', pageWidth - 60, 35, 40, 50);
            } catch (e) {}
        }

        const footerText = "Generated By - AAM's Health Track Pro Application";
        doc.setFontSize(8);
        doc.text(footerText, pageWidth - 15, doc.internal.pageSize.getHeight() - 10, { align: 'right' });

        doc.save(`${staff.name}_Biodata.pdf`);
        toast({ title: "Biodata Downloaded" });
    };

    const handleDownloadRequest = (staff: AllStaff) => {
        if (!staff.dateOfBirth) {
            toast({ variant: 'destructive', title: 'Action Denied', description: 'Birth date not set for this staff member. Please set it to enable password protection.' });
            return;
        }
        setDownloadingFor(staff);
    };

    const confirmDownload = () => {
        if (downloadingFor) {
            generatePdf(downloadingFor);
            setDownloadingFor(null);
        }
    };

    const downloadCard = (dataUrl: string, label: string, staffName: string) => {
        const link = document.createElement('a');
        link.href = dataUrl;
        link.download = `${staffName}_${label.replace(/\s/g, '_')}.png`;
        link.click();
    };

    const docFields = [
        { label: 'Aadhar Front', key: 'aadharCardPhotoFront' },
        { label: 'Aadhar Back', key: 'aadharCardPhotoBack' },
        { label: 'Voting Card', key: 'votingCardPhoto' },
        { label: 'ABHA Card', key: 'abhaCardPhoto' },
        { label: 'PAN Card', key: 'panCardPhoto' },
    ];

    return (
        <div className="flex-1 space-y-4 p-4 md:p-8 pt-6 overflow-x-hidden max-w-full">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                <div>
                    <h2 className="text-3xl font-black tracking-tighter flex items-center gap-2 uppercase text-slate-800"><UserCog className="text-primary h-8 w-8"/> Staff Records</h2>
                    <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest opacity-60">Official Database & Documents</p>
                </div>
                <div className="flex items-center gap-4 bg-muted/30 p-2 rounded-xl border border-slate-200">
                    <Button onClick={() => setIsAddingEnabled(true)} className="font-black uppercase tracking-tight shadow-lg shadow-primary/20 h-9 text-xs px-6">
                        <PlusCircle className="mr-2 h-4 w-4"/>Add New Staff
                    </Button>
                    <div className="h-8 w-px bg-slate-300 mx-1"/>
                    <div className="flex items-center gap-2 px-2">
                        <Switch id="delete-mode" checked={isDeleteMode} onCheckedChange={setIsDeleteMode} className="scale-75" />
                        <Label htmlFor="delete-mode" className="text-[9px] font-black uppercase tracking-wider text-slate-500">Delete Mode</Label>
                    </div>
                </div>
            </div>

            <Card className="shadow-2xl border-none overflow-hidden rounded-2xl">
                <CardHeader className="bg-slate-800 text-white pb-4">
                    <CardTitle className="text-lg font-black uppercase tracking-tighter text-left">Team Directory</CardTitle>
                    <CardDescription className="text-slate-400 text-xs font-bold uppercase text-left">Click on a record to expand full biodata</CardDescription>
                </CardHeader>
                <CardContent className="p-0">
                    <div className="rounded-none border-0 overflow-hidden">
                        <Table className="border-collapse table-auto w-full">
                            <TableHeader className="bg-slate-100">
                                <TableRow className="hover:bg-transparent">
                                    <TableHead className="w-8 px-1 font-black text-[10px] uppercase text-slate-500">#</TableHead>
                                    <TableHead className="px-1 font-black text-[10px] uppercase text-slate-500 text-left">Staff Member Name</TableHead>
                                    <TableHead className="px-1 font-black text-[10px] uppercase text-slate-500 text-center">Designation</TableHead>
                                    <TableHead className="px-1 font-black text-[10px] uppercase text-slate-500">Mobile No.</TableHead>
                                    <TableHead className="px-1 font-black text-[10px] uppercase text-slate-500 text-right">Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {sortedStaff.length === 0 ? (
                                    <TableRow><TableCell colSpan={5} className="text-center py-20 text-muted-foreground font-black uppercase tracking-tighter opacity-20">Database is Empty</TableCell></TableRow>
                                ) : sortedStaff.map((staff, index) => (
                                    <React.Fragment key={staff.id}>
                                        <TableRow className="cursor-pointer hover:bg-primary/5 transition-all group h-8" onClick={() => toggleExpandStaff(staff.id)}>
                                            <TableCell className="font-black text-[10px] px-1 py-0.5 text-slate-400">{index + 1}</TableCell>
                                            <TableCell className="px-1 py-0.5 text-left">
                                                <div className="flex items-center gap-1.5 text-left">
                                                    <Avatar className="h-6 w-6 border border-primary/10">
                                                        <AvatarImage src={staff.photo} className="object-cover" />
                                                        <AvatarFallback className="bg-slate-100 text-[8px] font-black"><User className="h-2.5 w-2.5" /></AvatarFallback>
                                                    </Avatar>
                                                    <span className="font-black text-[11px] text-slate-800 whitespace-nowrap uppercase tracking-tight group-hover:text-primary transition-colors">{staff.name}</span>
                                                </div>
                                            </TableCell>
                                            <TableCell className="px-1 py-0.5 text-center">
                                                <Badge variant="secondary" className="font-black text-[8px] px-1 py-0 rounded h-4">{staff.role}</Badge>
                                            </TableCell>
                                            <TableCell className="px-1 py-0.5 text-[10px] font-bold text-slate-600 font-mono tracking-tighter">
                                                {Array.isArray(staff.mobile) ? staff.mobile[0] : staff.mobile || 'N/A'}
                                            </TableCell>
                                            <TableCell className="px-1 py-0.5 text-right">
                                                <div className="flex justify-end gap-0.5" onClick={(e) => e.stopPropagation()}>
                                                    <Button size="icon" variant="ghost" className="h-6 w-6 text-blue-600 hover:bg-blue-50" onClick={() => handleEditClick(staff)}><Edit className="h-3 w-3"/></Button>
                                                    <Button size="icon" variant="ghost" className="h-6 w-6 text-primary hover:bg-primary/10" onClick={() => handleDownloadRequest(staff)}><Download className="h-3 w-3"/></Button>
                                                    {isDeleteMode && (
                                                        <AlertDialog>
                                                            <AlertDialogTrigger asChild>
                                                                <Button size="icon" variant="ghost" className="h-6 w-6 text-destructive hover:bg-destructive/10"><Trash2 className="h-3 w-3"/></Button>
                                                            </AlertDialogTrigger>
                                                            <AlertDialogContent className="rounded-2xl border-none shadow-2xl">
                                                                <AlertDialogHeader>
                                                                    <AlertDialogTitle className="font-black uppercase text-destructive text-xl tracking-tighter text-left">Remove Staff Member?</AlertDialogTitle>
                                                                    <AlertDialogDescription className="font-bold text-slate-600 pt-2 text-left">Deleting <span className="text-slate-900">{staff.name}</span> will erase all their uploaded documents and biodata from the cloud permanently.</AlertDialogDescription>
                                                                </AlertDialogHeader>
                                                                <AlertDialogFooterComponent className="gap-2">
                                                                    <AlertDialogCancel className="font-bold rounded-xl">Cancel</AlertDialogCancel>
                                                                    <AlertDialogAction onClick={() => handleDeleteStaff(staff)} className="bg-destructive font-black rounded-xl uppercase text-[10px]">DELETE PERMANENTLY</AlertDialogAction>
                                                                </AlertDialogFooterComponent>
                                                            </AlertDialogContent>
                                                        </AlertDialog>
                                                    )}
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                        
                                        {expandedStaff === staff.id && (
                                            <TableRow className="bg-slate-50/50">
                                                <TableCell colSpan={5} className="p-0 border-b-2 border-primary/10">
                                                    <div className="p-6 space-y-8 animate-in fade-in slide-in-from-top-1 duration-300 text-left">
                                                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 text-left">
                                                            <section className="space-y-4 text-left">
                                                                <h3 className="font-black text-[10px] uppercase tracking-[0.2em] text-primary border-b-2 border-primary/10 pb-1.5 flex items-center gap-2 text-left leading-none">
                                                                    <IdCard className="h-3.5 w-3.5 text-left"/> Full Profile Data
                                                                </h3>
                                                                <div className="grid grid-cols-1 gap-0.5 text-left">
                                                                    <DetailRow label="Designation" value={roleFullForms[staff.role]} />
                                                                    <DetailRow label="Faliya Areas" value={
                                                                        <div className="flex flex-wrap gap-1">
                                                                            {(staff.assignedAreas || []).length > 0 ? staff.assignedAreas?.map(id => (
                                                                                <Badge key={id} variant="outline" className="text-[8px] h-4 font-black">{allFaliyas.find(f=>f.id === id)?.name}</Badge>
                                                                            )) : 'No areas assigned'}
                                                                        </div>
                                                                    } />
                                                                    <DetailRow label="Aadhar No." value={staff.aadharCardNumber || 'N/A'} />
                                                                    <DetailRow label="ABHA ID" value={staff.abhaId || 'N/A'} />
                                                                    <DetailRow label="PAN Card" value={staff.panCardNumber || 'N/A'} />
                                                                    <DetailRow label="Voting Card" value={staff.votingCardNumber || 'N/A'} />
                                                                    <DetailRow label="Portal ID" value={staff.shashktPortalId || 'N/A'} />
                                                                    <DetailRow label="Staff Name" value={<span className="font-black text-slate-900 uppercase">{staff.name}</span>} />
                                                                    <DetailRow label="Date of Birth" value={staff.dateOfBirth ? format(parseISO(staff.dateOfBirth), 'dd/MM/yyyy') : 'N/A'} />
                                                                    <DetailRow label="Current Age" value={calculateAge(staff.dateOfBirth)} />
                                                                    <DetailRow label="Blood Group" value={<Badge variant="outline" className="font-black text-primary border-primary/20 bg-primary/5">{staff.bloodGroup || 'N/A'}</Badge>} />
                                                                    <DetailRow label="Marital Status" value={staff.maritalStatus || 'N/A'} />
                                                                    <DetailRow label="AAM Joined" value={staff.thisAAMJoinedDate ? format(parseISO(staff.thisAAMJoinedDate), 'dd MMM yyyy') : 'N/A'} />
                                                                    <div className="pt-2 text-left">
                                                                        <Label className="text-muted-foreground font-black uppercase text-[9px] tracking-tight block mb-1 text-left">Residential Address</Label>
                                                                        <p className="text-xs font-bold text-slate-700 leading-relaxed bg-white p-3 rounded-lg border border-slate-200 text-left">{staff.address || 'Address information not provided.'}</p>
                                                                    </div>
                                                                </div>
                                                            </section>

                                                            <section className="space-y-4 text-left">
                                                                <h3 className="font-black text-[10px] uppercase tracking-[0.2em] text-primary border-b-2 border-primary/10 pb-1.5 flex items-center gap-2 text-left leading-none">
                                                                    <ImageIcon className="h-3.5 w-3.5 text-left"/> Identity Documents
                                                                </h3>
                                                                <div className="grid grid-cols-2 gap-3 text-left">
                                                                    {docFields.map(doc => {
                                                                        const dataUrl = (staff as any)[doc.key];
                                                                        return (
                                                                            <Card key={doc.key} className="p-2 bg-white border-slate-200 flex flex-col items-center gap-2 shadow-sm group/doc overflow-hidden text-center">
                                                                                <div className="w-full aspect-video rounded-lg bg-slate-50 flex items-center justify-center overflow-hidden border border-slate-100 relative shadow-inner">
                                                                                    {dataUrl ? (
                                                                                        <>
                                                                                            <Image src={dataUrl} alt={doc.label} fill className="object-cover transition-transform duration-500 group-hover/doc:scale-110" />
                                                                                            <div className="absolute inset-0 bg-slate-900/60 opacity-0 group-hover/doc:opacity-100 transition-opacity flex items-center justify-center gap-2 backdrop-blur-[2px]">
                                                                                                <Dialog>
                                                                                                    <DialogTrigger asChild><Button size="icon" variant="secondary" className="h-8 w-8 rounded-full shadow-xl"><Eye className="h-4 w-4"/></Button></DialogTrigger>
                                                                                                    <DialogContent className="max-w-4xl w-[95vw] rounded-2xl border-none">
                                                                                                        <DialogHeader><DialogTitleModal className="font-black uppercase tracking-tighter">{doc.label}</DialogTitleModal></DialogHeader>
                                                                                                        <div className="relative aspect-[4/3] w-full mt-2 rounded-xl overflow-hidden shadow-2xl border-4 border-white"><Image src={dataUrl} alt={doc.label} fill className="object-contain bg-slate-100" /></div>
                                                                                                        <DialogFooter className="pt-4"><Button onClick={() => downloadCard(dataUrl, doc.label, staff.name)} className="font-black uppercase tracking-widest"><Download className="mr-2 h-4 w-4"/>Download File</Button></DialogFooter>
                                                                                                    </DialogContent>
                                                                                                </Dialog>
                                                                                                <Button size="icon" variant="secondary" className="h-8 w-8 rounded-full shadow-xl" onClick={() => downloadCard(dataUrl, doc.label, staff.name)}><Download className="mr-2 h-4 w-4"/></Button>
                                                                                            </div>
                                                                                        </>
                                                                                    ) : (
                                                                                        <div className="flex flex-col items-center opacity-30 text-center">
                                                                                            <ImageIcon className="h-6 w-6 mb-1" />
                                                                                            <span className="text-[8px] font-black uppercase tracking-tighter">Missing</span>
                                                                                        </div>
                                                                                    )}
                                                                                </div>
                                                                                <p className="text-[9px] font-black text-slate-500 uppercase tracking-tight">{doc.label}</p>
                                                                            </Card>
                                                                        );
                                                                    })}
                                                                </div>
                                                            </section>
                                                        </div>
                                                    </div>
                                                </TableCell>
                                            </TableRow>
                                        )}
                                    </React.Fragment>
                                ))}
                            </TableBody>
                        </Table>
                    </div>
                </CardContent>
            </Card>

            {isAddingEnabled && <AddStaffForm onSave={handleSaveNewStaff} onCancel={() => setIsAddingEnabled(false)} />}

            <Dialog open={!!editingStaffId} onOpenChange={(open) => !open && handleCancelEdit()}>
                <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto rounded-3xl border-none shadow-2xl text-left">
                    <DialogHeader className="text-left">
                        <DialogTitle className="flex items-center gap-2 font-black text-2xl uppercase tracking-tighter text-left"><Edit className="h-6 w-6 text-primary"/> Update Records</DialogTitle>
                        <DialogDescription className="font-bold text-slate-500 text-left">{editFormData.name}</DialogDescription>
                    </DialogHeader>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-8 py-6 text-left">
                        <div className="md:col-span-2 space-y-6 text-left">
                            <h4 className="font-black text-[10px] uppercase tracking-[0.2em] text-primary border-primary/10 border-b-2 pb-1.5 text-left">Primary Information</h4>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-left">
                                <div className="space-y-2 text-left">
                                    <Label className="text-xs font-bold uppercase tracking-tight">Full Staff Name</Label>
                                    <Input value={editFormData.name || ''} onChange={e => setEditFormData({...editFormData, name: e.target.value})} className="h-11 font-bold border-slate-200" />
                                </div>
                                <div className="space-y-2 text-left">
                                    <Label className="text-xs font-bold uppercase tracking-tight">Designation</Label>
                                    <Select value={editFormData.role} onValueChange={(v: StaffRole) => setEditFormData({...editFormData, role: v})}>
                                        <SelectTrigger className="h-11 font-bold border-slate-200"><SelectValue /></SelectTrigger>
                                        <SelectContent className="rounded-xl">
                                            {roles.map(r => <SelectItem key={r} value={r} className="font-bold uppercase text-[10px]">{r}</SelectItem>)}
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-left">
                                <div className="space-y-2 text-left">
                                    <Label className="text-xs font-bold uppercase tracking-tight">Birth Date</Label>
                                    <Input type="date" value={editFormData.dateOfBirth ? format(parseISO(editFormData.dateOfBirth), 'yyyy-MM-dd') : ''} onChange={e => setEditFormData({...editFormData, dateOfBirth: new Date(e.target.value).toISOString()})} className="h-11 font-bold border-slate-200" />
                                </div>
                                <div className="space-y-2 text-left">
                                    <Label className="text-xs font-bold uppercase tracking-tight">Age (Auto)</Label>
                                    <Input value={editFormData.age || 0} readOnly className="h-11 font-black text-primary bg-primary/5" />
                                </div>
                                <div className="space-y-2 text-left">
                                    <Label className="text-xs font-bold uppercase tracking-tight">Blood Group</Label>
                                    <Select value={editFormData.bloodGroup} onValueChange={(v: BloodGroup) => setEditFormData({...editFormData, bloodGroup: v})}>
                                        <SelectTrigger className="h-11 font-bold border-slate-200"><SelectValue placeholder="Select"/></SelectTrigger>
                                        <SelectContent className="rounded-xl">{bloodGroups.map(bg => <SelectItem key={bg} value={bg} className="font-bold">{bg}</SelectItem>)}</SelectContent>
                                    </Select>
                                </div>
                            </div>
                            
                            <div className="p-4 rounded-2xl bg-slate-50 border-2 border-slate-200 text-left space-y-3">
                                <div className="flex items-center justify-between">
                                    <Label className="text-xs font-black uppercase text-slate-700 flex items-center gap-1.5">
                                        <MapPinned className="h-4 w-4 text-primary"/> Assigned Faliyas / Areas ({(editFormData.assignedAreas || (editFormData as any).assignedFaliyas || []).length})
                                    </Label>
                                    <Link href="/area-assignment" className="text-[10px] font-black text-primary underline uppercase hover:text-primary/80">
                                        Open Assignment Page →
                                    </Link>
                                </div>

                                {allFaliyas.length > 0 ? (
                                    <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto p-1">
                                        {allFaliyas.map(f => {
                                            const assigned = (editFormData.assignedAreas || (editFormData as any).assignedFaliyas || []).includes(f.id);
                                            return (
                                                <button
                                                    key={f.id}
                                                    type="button"
                                                    onClick={() => {
                                                        const cur = editFormData.assignedAreas || (editFormData as any).assignedFaliyas || [];
                                                        const next = cur.includes(f.id) ? cur.filter((id: string) => id !== f.id) : [...cur, f.id];
                                                        setEditFormData({ ...editFormData, assignedAreas: next, assignedFaliyas: next });
                                                    }}
                                                    className={cn(
                                                        "px-2.5 py-1 rounded-lg text-[10px] font-black uppercase transition-all flex items-center gap-1.5 border select-none cursor-pointer",
                                                        assigned 
                                                            ? "bg-primary text-white border-primary shadow-sm" 
                                                            : "bg-white text-slate-600 border-slate-200 hover:border-primary/50 hover:bg-slate-100"
                                                    )}
                                                >
                                                    {assigned && <Check className="h-3 w-3 stroke-[3]" />}
                                                    <span>{f.name}</span>
                                                </button>
                                            );
                                        })}
                                    </div>
                                ) : (
                                    <p className="text-xs font-bold text-slate-400">
                                        No areas registered yet. <Link href="/area-assignment" className="text-primary underline">Add areas in Area Assignment</Link>.
                                    </p>
                                )}
                            </div>
                        </div>

                        <div className="space-y-6 text-left">
                            <h4 className="font-black text-[10px] uppercase tracking-[0.2em] text-primary border-primary/10 border-b-2 pb-1.5 text-left">Identity & Documents</h4>
                            <div className="flex items-center gap-4 bg-primary/5 p-4 rounded-2xl border-2 border-dashed border-primary/20 text-left">
                                <Avatar className="h-20 w-20 border-4 border-white shadow-xl relative overflow-hidden">
                                    <AvatarImage src={editFormData.photo} className="object-cover" />
                                    <AvatarFallback className="bg-slate-100"><User className="h-10 w-10 text-slate-300" /></AvatarFallback>
                                </Avatar>
                                <div className="flex-1 space-y-2 text-left">
                                    <Label className="text-xs font-black uppercase text-slate-600 leading-none">Profile Image</Label>
                                    <Button variant="outline" size="sm" className="w-full h-9 font-bold bg-white text-[10px] uppercase" onClick={() => photoInputRef.current?.click()}>
                                        <Camera className="mr-2 h-4 w-4 text-primary"/> UPDATE PHOTO
                                    </Button>
                                    <input type="file" ref={photoInputRef} className="hidden" accept="image/*" onChange={(e) => handleFileSelect(e, 'photo')} />
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-3 pt-2 text-left">
                                {docFields.map(doc => (
                                    <div key={doc.key} className="space-y-1 text-left">
                                        <Label className="text-[9px] font-black uppercase text-slate-500 tracking-wider leading-none">{doc.label}</Label>
                                        <Button variant="outline" size="sm" className={cn("w-full h-9 text-[9px] font-black uppercase truncate", (editFormData as any)[doc.key] && "border-green-500 text-green-600 bg-green-50")} onClick={() => { setActiveDocField(doc.key); documentInputRef.current?.click(); }}>
                                            <Upload className="h-3 w-3 mr-1"/> { (editFormData as any)[doc.key] ? 'REPLACE' : 'UPLOAD' }
                                        </Button>
                                    </div>
                                ))}
                                <input type="file" ref={documentInputRef} className="hidden" accept="image/*" onChange={(e) => activeDocField && handleFileSelect(e, activeDocField)} />
                            </div>
                        </div>
                    </div>
                    <DialogFooter className="border-t pt-6 gap-2">
                        <Button variant="ghost" onClick={handleCancelEdit} className="font-bold text-xs uppercase">Discard</Button>
                        <Button onClick={handleSave} className="font-black uppercase tracking-widest shadow-xl shadow-primary/30 h-12 px-10 rounded-2xl">COMMIT CHANGES</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            <DownloadDialog 
                open={!!downloadingFor} 
                onOpenChange={(open) => !open && setDownloadingFor(null)} 
                onConfirm={confirmDownload} 
                dob={downloadingFor?.dateOfBirth} 
            />

            {cropImage && (
                <ImageCropDialog 
                    imgSrc={cropImage.src} 
                    onCancel={() => setCropImage(null)} 
                    onSave={onCropComplete} 
                    aspect={cropImage.aspect}
                    circular={cropImage.field === 'photo'}
                />
            )}
        </div>
    );
}
