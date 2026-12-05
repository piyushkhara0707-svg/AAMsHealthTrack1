
"use client";

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import type { AamProfile, AamStaff, StaffMember, StaffRole, AshaWorker, MedicalOfficer, AyushMedicalOfficer, Faliya, Salutation } from '@/lib/types';
import { format, isValid, parseISO, differenceInYears } from 'date-fns';
import { ArrowLeft, Save, Edit, User, MapPin, PlusCircle, ChevronsUpDown, Check, X, Briefcase, Camera, SwitchCamera, GraduationCap, Search, ShieldCheck, Activity, ClipboardList, Trash2, FolderOpen, Upload } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { Loader } from '@/components/loader';
import Image from 'next/image';
import { Separator } from '@/components/ui/separator';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription, DialogTitle as DialogTitleModal } from '@/components/ui/dialog';
import imageCompression from 'browser-image-compression';
import { Progress } from '@/components/ui/progress';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from '@/components/ui/badge';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { cn } from '@/lib/utils';
import Webcam from 'react-webcam';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useAppContext } from '@/context/app-context';
import { Switch } from '@/components/ui/switch';
import { ImageCropDialog } from '@/components/image-crop-dialog';

const createInitialProfile = (centreId: string, centreName: string, phcName: string, districtName: string): AamProfile => ({
    id: centreId, 
    name: centreName,
    aamCentreId: centreId,
    population: { male: 0, female: 0 },
    buildingPhotos: [],
    teamPhotos: [],
    mapPhotos: [],
    location: { latitude: '', longitude: '' },
    phc: { name: phcName, location: { latitude: '', longitude: '' } },
    districtName: districtName,
    stateName: "DNH & DD",
    mapPdf: '',
    staff: [],
    anganwadiCenters: [],
    schools: [],
    industries: [],
    chawls: [],
    medicalOfficers: [],
    ayushMedicalOfficers: [],
    faliyas: [],
});


type AllStaff = StaffMember | AshaWorker;

const CameraCapture = ({ onCapture, onCancel }: { onCapture: (dataUrl: string) => void, onCancel: () => void }) => {
    const webcamRef = useRef<Webcam>(null);
    const { toast } = useToast();
    const [facingMode, setFacingMode] = useState<'user' | 'environment'>('environment');

    const capture = () => {
        const imageSrc = webcamRef.current?.getScreenshot();
        if (imageSrc) {
            onCapture(imageSrc);
        } else {
             toast({
                variant: 'destructive',
                title: 'Camera Error',
                description: 'Could not capture a photo. Please ensure camera permissions are granted.',
            });
        }
    };

    return (
        <DialogContent className="sm:max-w-md p-0 overflow-hidden border-none shadow-2xl rounded-3xl">
            <DialogHeader className="sr-only">
                <DialogTitle>Take Photo</DialogTitle>
            </DialogHeader>
            <div className="relative">
                <Webcam
                    audio={false}
                    ref={webcamRef}
                    screenshotFormat="image/jpeg"
                    className="w-full h-auto"
                    videoConstraints={{ 
                        facingMode,
                        width: { ideal: 1280 },
                        height: { ideal: 720 }
                    }}
                />
            </div>
            <div className="p-6 bg-slate-900 flex justify-between items-center gap-4">
                <Button variant="outline" className="text-white border-white/20 font-bold" onClick={onCancel}>Cancel</Button>
                <div className="flex gap-2">
                    <Button variant="ghost" className="text-white hover:bg-white/10" size="icon" onClick={() => setFacingMode(p => p === 'user' ? 'environment' : 'user')}><SwitchCamera className="h-5 w-5"/></Button>
                    <Button className="font-black uppercase tracking-widest bg-primary px-8" onClick={capture}>CAPTURE</Button>
                </div>
            </div>
        </DialogContent>
    )
};


const StaffForm = ({ allAvailableStaff, onSave, onCancel, staffToEdit, canEdit }: { allAvailableStaff: AllStaff[], onSave: (staff: Omit<AamStaff, 'id' | 'name' | 'role'> & { originalId: string, shortName?: string }) => void, onCancel: () => void, staffToEdit?: AamStaff | null, canEdit: boolean }) => {
    const [selectedStaffId, setSelectedStaffId] = useState(staffToEdit?.originalId || '');
    const [shortName, setShortName] = useState(staffToEdit?.shortName || '');
    const [workingSince, setWorkingSince] = useState(staffToEdit?.workingSince && isValid(parseISO(staffToEdit.workingSince)) ? format(new Date(staffToEdit.workingSince), 'yyyy-MM-dd') : '');
    const [profilePhoto, setProfilePhoto] = useState(staffToEdit?.profilePhoto || '');
    const [contactNumbers, setContactNumbers] = useState<string[]>(staffToEdit?.contactNumbers || ['']);
    const { toast } = useToast();
    const [popoverOpen, setPopoverOpen] = useState(false);
    const photoInputRef = useRef<HTMLInputElement>(null);
    const [uploadProgress, setUploadProgress] = useState(100);
    const [showCamera, setShowCamera] = useState(false);
    const [cropImage, setCropImage] = useState<string | null>(null);
    
    const selectedStaffDetails = allAvailableStaff.find(s => s.id === selectedStaffId);

    const handleSave = () => {
        if (!selectedStaffId || !workingSince) {
            toast({ variant: 'destructive', title: 'Missing Fields', description: 'Please select a staff member and provide the "Working Since" date.' });
            return;
        }
        onSave({ 
            originalId: selectedStaffId, 
            shortName,
            workingSince: new Date(workingSince).toISOString(), 
            profilePhoto, 
            contactNumbers: contactNumbers.filter(cn => cn.trim() !== '') 
        });
    };
    
    const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => setCropImage(reader.result as string);
        reader.readAsDataURL(file);
        if (e.target) e.target.value = '';
    };
    
    const onCropComplete = async (croppedUri: string) => {
        setUploadProgress(0);
        try {
            const blob = await imageCompression.dataUrltoFile(croppedUri, 'staff.jpg');
            const compressedFile = await imageCompression(blob, { 
                maxSizeMB: 0.15, 
                maxWidthOrHeight: 800,
                onProgress: (p) => setUploadProgress(p)
            });
            const dataUrl = await imageCompression.getDataUrlFromFile(compressedFile);
            setProfilePhoto(dataUrl);
        } catch (error) {
            toast({ variant: 'destructive', title: 'Processing Error' });
        } finally {
            setUploadProgress(100);
            setCropImage(null);
        }
    }

    return (
        <div className="space-y-6 bg-white">
            <input type="file" ref={photoInputRef} className="hidden" accept="image/*" onChange={handlePhotoUpload} />
            <div className="flex flex-col items-center space-y-4">
                <div className="w-32 h-32 rounded-full border-4 border-white shadow-xl bg-slate-100 overflow-hidden relative flex items-center justify-center ring-2 ring-primary/10">
                    {profilePhoto ? (
                        <Image src={profilePhoto} alt="Profile" fill className="object-cover" />
                    ) : selectedStaffDetails?.photo ? (
                        <Image src={selectedStaffDetails.photo} alt="Profile" fill className="object-cover" />
                    ): (
                        <User className="h-12 w-12 text-slate-300" />
                    )}
                    {uploadProgress < 100 && (
                        <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm flex flex-col items-center justify-center p-4">
                            <Progress value={uploadProgress} className="h-1 w-full bg-white/20" />
                            <p className="text-[10px] font-black text-white mt-2 uppercase">SYNCING</p>
                        </div>
                    )}
                </div>
                 {canEdit && (
                    <div className="flex gap-2">
                        <Button variant="outline" size="sm" className="font-black uppercase text-[10px] h-8 border-2" onClick={() => setShowCamera(true)}><Camera className="mr-2 h-3.5 w-3.5"/>CAMERA</Button>
                        <Button variant="outline" size="sm" className="font-black uppercase text-[10px] h-8 border-2" onClick={() => photoInputRef.current?.click()}><FolderOpen className="mr-2 h-3.5 w-3.5"/>GALLERY</Button>
                    </div>
                 )}
                <div className="text-center">
                    <h3 className="font-black text-lg uppercase tracking-tight text-slate-800 leading-none">{selectedStaffDetails?.name || 'CHOOSE MEMBER'}</h3>
                    {selectedStaffDetails && <Badge variant="outline" className="mt-2 text-[9px] font-black uppercase border-primary/20 text-primary">{selectedStaffDetails.role}</Badge>}
                </div>
            </div>
            
            <div className="space-y-4 pt-4 border-t">
                <div className="space-y-1.5">
                    <Label className="text-[10px] font-black uppercase text-slate-500 ml-1">Official Staff Entity *</Label>
                    <Popover open={popoverOpen} onOpenChange={setPopoverOpen}>
                        <PopoverTrigger asChild>
                            <Button variant="outline" role="combobox" className="w-full h-11 justify-between font-black uppercase text-xs border-2 border-slate-100 rounded-xl" disabled={!!staffToEdit}>
                                {selectedStaffDetails ? selectedStaffDetails.name : "SELECT FROM DIRECTORY..."}
                                <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                            </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-[--radix-popover-trigger-width] p-0 border-none shadow-2xl rounded-2xl">
                            <Command className="rounded-2xl">
                                <CommandInput placeholder="Filter by Name/Role..." className="h-11 font-bold text-xs" />
                                <CommandList>
                                    <CommandEmpty className="py-6 text-center text-xs font-bold uppercase text-slate-400">No member found</CommandEmpty>
                                    <CommandGroup className="font-black text-[9px] uppercase tracking-widest text-slate-400">
                                        {allAvailableStaff.map((staff) => (
                                            <CommandItem
                                                key={staff.id}
                                                value={staff.name}
                                                onSelect={() => {
                                                    setSelectedStaffId(staff.id);
                                                    setPopoverOpen(false);
                                                }}
                                                className="h-10 cursor-pointer"
                                            >
                                                <Check className={cn("mr-2 h-4 w-4", selectedStaffId === staff.id ? "opacity-100" : "opacity-0")}/>
                                                {staff.name} ({staff.role})
                                            </CommandItem>
                                        ))}
                                    </CommandGroup>
                                </CommandList>
                            </Command>
                        </PopoverContent>
                    </Popover>
                </div>
                <div className="space-y-1.5">
                    <Label className="text-[10px] font-black uppercase text-slate-500 ml-1">Short Name (e.g., Hetal, Viral) *</Label>
                    <Input value={shortName} onChange={e => setShortName(e.target.value)} className="h-11 font-bold uppercase border-2 border-slate-100 rounded-xl" placeholder="Enter nickname" />
                </div>
                <div className="space-y-1.5">
                    <Label htmlFor="workingSince" className="text-[10px] font-black uppercase text-slate-500 ml-1">Deployment Date at this Centre *</Label>
                    <Input id="workingSince" type="date" value={workingSince} onChange={e => setWorkingSince(e.target.value)} className="h-11 font-bold border-2 border-slate-100 rounded-xl" />
                </div>
                <div className="space-y-3">
                    <Label className="text-[10px] font-black uppercase text-slate-500 ml-1">Communication Channels</Label>
                    <div className="space-y-2">
                        {contactNumbers.map((num, index) => (
                            <div key={index} className="flex items-center gap-2">
                                <Input 
                                    type="tel"
                                    value={num}
                                    onChange={(e) => {
                                        const newNumbers = [...contactNumbers];
                                        newNumbers[index] = e.target.value;
                                        setContactNumbers(newNumbers);
                                    }}
                                    placeholder="Enter 10-digit mobile..."
                                    className="h-10 font-mono font-bold text-xs"
                                />
                                {canEdit && (
                                    <Button size="icon" variant="ghost" className="h-10 w-10 text-destructive hover:bg-destructive/5 rounded-xl" onClick={() => {
                                        const newNumbers = contactNumbers.filter((_, i) => i !== index);
                                        if (newNumbers.length === 0) newNumbers.push('');
                                        setContactNumbers(newNumbers);
                                    }}>
                                        <Trash2 className="h-4 w-4"/>
                                    </Button>
                                )}
                            </div>
                        ))}
                    </div>
                    {canEdit && <Button variant="outline" size="sm" className="font-black uppercase text-[9px] h-8 border-2 rounded-lg" onClick={() => setContactNumbers([...contactNumbers, ''])}><PlusCircle className="mr-2 h-3.5 w-3.5"/>ADD CHANNEL</Button>}
                </div>
            </div>

            <DialogFooter className="bg-slate-50 p-6 -mx-6 -mb-6 border-t rounded-b-3xl">
                <Button variant="ghost" onClick={onCancel} className="font-black uppercase text-xs">Discard</Button>
                <Button onClick={handleSave} disabled={!selectedStaffId} className="font-black uppercase tracking-widest shadow-xl shadow-primary/30 h-12 px-12 rounded-2xl">COMMIT MEMBER</Button>
            </DialogFooter>
             {showCamera && <Dialog open={showCamera} onOpenChange={setShowCamera}><CameraCapture onCapture={uri => { setCropImage(uri); setShowCamera(false); }} onCancel={() => setShowCamera(false)} /></Dialog>}
             {cropImage && <ImageCropDialog imgSrc={cropImage} onCancel={() => setCropImage(null)} onSave={onCropComplete} circular={true} />}
        </div>
    );
};

const OfficerForm = ({
  onSave,
  onCancel,
  officerToEdit,
  canEdit,
}: {
  onSave: (data: Omit<MedicalOfficer | AyushMedicalOfficer, 'id'> & { shortName?: string }) => void;
  onCancel: () => void;
  officerToEdit?: MedicalOfficer | AyushMedicalOfficer | null;
  canEdit: boolean;
}) => {
    const [name, setName] = useState(officerToEdit?.name || '');
    const [shortName, setShortName] = useState(officerToEdit?.shortName || '');
    const [salutation, setSalutation] = useState<Salutation>(officerToEdit?.salutation || 'Sir');
    const [photo, setPhoto] = useState(officerToEdit?.photo || '');
    const [contactNumber, setContactNumber] = useState(officerToEdit?.contactNumber || '');
    const [serviceStartDate, setServiceStartDate] = useState(officerToEdit?.serviceStartDate ? format(parseISO(officerToEdit.serviceStartDate), 'yyyy-MM-dd') : '');
    const [serviceEndDate, setServiceEndDate] = useState(officerToEdit?.serviceEndDate ? format(parseISO(officerToEdit.serviceEndDate), 'yyyy-MM-dd') : '');
    const photoInputRef = useRef<HTMLInputElement>(null);
    const [uploadProgress, setUploadProgress] = useState(100);
    const [showCamera, setShowCamera] = useState(false);
    const [cropImage, setCropImage] = useState<string | null>(null);
    const { toast } = useToast();

    const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => setCropImage(reader.result as string);
        reader.readAsDataURL(file);
        if (e.target) e.target.value = '';
    };

    const onCropComplete = async (croppedUri: string) => {
        setUploadProgress(0);
        try {
            const blob = await imageCompression.dataUrltoFile(croppedUri, 'officer.jpg');
            const compressedResult = await imageCompression(blob, { maxSizeMB: 0.15, maxWidthOrHeight: 800, onProgress: p => setUploadProgress(p) });
            const dataUrl = await imageCompression.getDataUrlFromFile(compressedResult);
            setPhoto(dataUrl);
        } catch (error) {
            toast({ variant: 'destructive', title: 'Adjustment Error' });
        } finally {
            setUploadProgress(100);
            setCropImage(null);
        }
    };
    
    const handleSave = () => {
        if (!name || !contactNumber || !serviceStartDate) {
            toast({ variant: 'destructive', title: 'Missing Fields', description: 'Name, contact number, and service start date are required.' });
            return;
        }
        onSave({ name, shortName, salutation, photo, contactNumber, serviceStartDate: new Date(serviceStartDate).toISOString(), serviceEndDate: serviceEndDate ? new Date(serviceEndDate).toISOString() : undefined });
    };

    return (
        <div className="space-y-6 bg-white">
            <input type="file" ref={photoInputRef} className="hidden" accept="image/*" onChange={handlePhotoUpload} />
            <div className="flex flex-col items-center space-y-4">
                <Avatar className="w-32 h-32 rounded-full border-4 border-white shadow-xl relative overflow-hidden bg-slate-100 flex items-center justify-center ring-2 ring-primary/10">
                    <AvatarImage src={photo} alt={name} className="object-cover"/>
                    <AvatarFallback className="rounded-none"><User className="h-12 w-12 text-slate-300"/></AvatarFallback>
                    {uploadProgress < 100 && (
                        <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm flex flex-col items-center justify-center p-4">
                            <Progress value={uploadProgress} className="h-1 w-full bg-white/20" />
                            <p className="text-[10px] font-black text-white mt-2 uppercase">SYNCING</p>
                        </div>
                    )}
                </Avatar>
                {canEdit && (
                     <div className="flex gap-2">
                        <Button variant="outline" size="sm" className="font-black uppercase text-[10px] h-8 border-2" onClick={() => setShowCamera(true)}><Camera className="mr-2 h-3.5 w-3.5 text-primary"/>CAMERA</Button>
                        <Button variant="outline" size="sm" className="font-black uppercase text-[10px] h-8 border-2" onClick={() => photoInputRef.current?.click()}><FolderOpen className="mr-2 h-3.5 w-3.5 text-primary"/>GALLERY</Button>
                    </div>
                )}
            </div>
             <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t">
                <div className="space-y-1.5">
                    <Label className="text-[10px] font-black uppercase text-slate-500 ml-1 leading-none">Salutation</Label>
                    <Select value={salutation} onValueChange={(v: Salutation) => setSalutation(v)} disabled={!canEdit}>
                        <SelectTrigger className="h-11 font-bold border-2 border-slate-100 rounded-xl shadow-sm"><SelectValue/></SelectTrigger>
                        <SelectContent className="rounded-xl">
                            <SelectItem value="Sir" className="font-bold">SIR</SelectItem>
                            <SelectItem value="Madam" className="font-bold">MADAM</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
                <div className="space-y-1.5">
                    <Label className="text-[10px] font-black uppercase text-slate-500 ml-1 leading-none">Full Legal Name *</Label>
                    <Input value={name} onChange={e => setName(e.target.value)} disabled={!canEdit} className="h-11 font-black uppercase border-slate-200 rounded-xl" />
                </div>
            </div>
            <div className="space-y-1.5">
                <Label className="text-[10px] font-black uppercase text-slate-500 ml-1 leading-none">Short Name (Hetal, Viral etc.)</Label>
                <Input value={shortName} onChange={e => setShortName(e.target.value)} disabled={!canEdit} className="h-11 font-bold uppercase border-slate-200 rounded-xl" placeholder="Enter nickname..." />
            </div>
             <div className="space-y-1.5">
                <Label className="text-[10px] font-black uppercase text-slate-500 ml-1 leading-none">Official Comms Channel *</Label>
                <Input type="tel" value={contactNumber} onChange={e => setContactNumber(e.target.value)} disabled={!canEdit} className="h-11 font-mono font-bold border-slate-200 rounded-xl" placeholder="10-digit mobile" />
            </div>
             <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-1.5">
                    <Label className="text-[10px] font-black uppercase text-slate-500 ml-1 leading-none">Deployment Date *</Label>
                    <Input type="date" value={serviceStartDate} onChange={e => setServiceStartDate(e.target.value)} disabled={!canEdit} className="h-11 font-bold border-slate-200 rounded-xl" />
                </div>
                <div className="space-y-1.5">
                    <Label className="text-[10px] font-black uppercase text-slate-500 ml-1 leading-none">End Date (Optional)</Label>
                    <Input type="date" value={serviceEndDate} onChange={e => setServiceEndDate(e.target.value)} disabled={!canEdit} className="h-11 font-bold border-slate-200 rounded-xl" />
                </div>
            </div>
            <DialogFooter className="bg-slate-50 p-6 -mx-6 -mb-6 border-t rounded-b-3xl text-left">
                <Button variant="ghost" onClick={onCancel} className="font-black uppercase text-xs text-slate-500">Discard</Button>
                <Button onClick={handleSave} className="font-black uppercase tracking-widest shadow-xl shadow-primary/30 h-12 px-12 rounded-2xl leading-none">COMMIT TO REGISTER</Button>
            </DialogFooter>
            {showCamera && <Dialog open={showCamera} onOpenChange={setShowCamera}><CameraCapture onCapture={uri => { setCropImage(uri); setShowCamera(false); }} onCancel={() => setShowCamera(false)} /></Dialog>}
            {cropImage && <ImageCropDialog imgSrc={cropImage} onCancel={() => setCropImage(null)} onSave={onCropComplete} circular={true} />}
        </div>
    );
};


export default function AamProfilePage() {
    const router = useRouter();
    const { toast } = useToast();
    const { settings, updateAamProfile } = useAppContext();
    const [profile, setProfile] = useState<AamProfile | null>(null);
    const [isDataLoaded, setIsDataLoaded] = useState(false);
    const [canEdit, setCanEdit] = useState(false);
    const [editingStaff, setEditingStaff] = useState<AamStaff | null>(null);
    const [isAddingStaff, setIsAddingStaff] = useState(false);
    const [editingOfficer, setEditingOfficer] = useState<{type: 'mo' | 'ayush'; data: MedicalOfficer | AyushMedicalOfficer | null} | null>(null);

    useEffect(() => {
        if (settings.aamCentreId) {
            const profileKey = `aam_profile_${settings.aamCentreId}`;
            const savedProfile = localStorage.getItem(profileKey);
            if (savedProfile) {
                setProfile(JSON.parse(savedProfile));
            } else {
                setProfile(createInitialProfile(settings.aamCentreId, settings.aamCentreName, settings.phcName, settings.districtName));
            }
            setIsDataLoaded(true);
        }
    }, [settings.aamCentreId, settings.aamCentreName, settings.phcName, settings.districtName]);

    const allAvailableStaff: AllStaff[] = useMemo(() => {
        const combinedStaff = [...(settings.staff || []), ...(settings.ashaWorkers || [])];
        return Array.from(new Map(combinedStaff.map(s => [s.id, s])).values());
    }, [settings.staff, settings.ashaWorkers]);


    const updateProfileData = (updatedProfile: AamProfile) => {
        setProfile(updatedProfile);
        if(settings.aamCentreId) {
            localStorage.setItem(`aam_profile_${settings.aamCentreId}`, JSON.stringify(updatedProfile));
        }
    }
    
    if (!isDataLoaded) {
        return <Loader />;
    }
    
    if (!profile) {
        return <div className="p-20 text-center opacity-30 font-black uppercase">Archive Interface Disconnected</div>;
    }
    
    const handleSave = () => {
        updateProfileData(profile);
        setCanEdit(false);
        toast({ title: "Profile Synced", description: "Centre infrastructure data updated." });
    };

    const handleStaffSave = (staffData: Omit<AamStaff, 'id' | 'name' | 'role'> & { originalId: string, shortName?: string }) => {
        const staffDetails = allAvailableStaff.find(s => s.id === staffData.originalId);
        if (!staffDetails) return;

        let updatedStaffList;
        if(editingStaff) {
            updatedStaffList = profile.staff.map(s => s.id === editingStaff.id ? { ...s, ...staffData, name: staffDetails.name, role: staffDetails.role } : s);
        } else {
            const newStaff: AamStaff = {
                id: `aam-staff-${Date.now()}`,
                ...staffData,
                name: staffDetails.name,
                role: staffDetails.role as StaffRole,
            };
            updatedStaffList = [...profile.staff, newStaff];
        }
        updateProfileData({...profile, staff: updatedStaffList });
        setEditingStaff(null);
        setIsAddingStaff(false);
    };

    const handleDeleteStaff = (staffId: string) => {
        updateProfileData({...profile, staff: profile.staff.filter(s => s.id !== staffId)});
    };
    
    const handleOfficerSave = (officerData: Omit<MedicalOfficer | AyushMedicalOfficer, 'id'> & { shortName?: string }) => {
        if (!editingOfficer) return;
        const { type, data } = editingOfficer;
        const officerListKey = type === 'mo' ? 'medicalOfficers' : 'ayushMedicalOfficers';
        
        let updatedList;
        if (data) { // Editing existing
            updatedList = (profile[officerListKey] || []).map((o: any) => o.id === data.id ? { ...o, ...officerData } : o);
        } else { // Adding new
            const newOfficer = { ...officerData, id: `${type}-${Date.now()}` };
            updatedList = [...(profile[officerListKey] || []), newOfficer];
        }
        updateProfileData({ ...profile, [officerListKey]: updatedList });
        setEditingOfficer(null);
    };

    const handleDeleteOfficer = (officerId: string, type: 'mo' | 'ayush') => {
        const officerListKey = type === 'mo' ? 'medicalOfficers' : 'ayushMedicalOfficers';
        updateProfileData({ ...profile, [officerListKey]: (profile[officerListKey] || []).filter((o: any) => o.id !== officerId) });
    };

    return (
        <div className="flex-1 space-y-6 p-4 md:p-8 pt-6 bg-slate-50/30 overflow-x-hidden max-w-full min-h-screen text-slate-900 text-left">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-2 text-left text-left">
                <div className="flex items-center gap-4 text-left text-left">
                    <Button variant="default" size="lg" className="h-12 w-12 p-0 shadow-lg text-left" onClick={() => router.back()}>
                        <ArrowLeft className="h-6 w-6 text-left" />
                    </Button>
                    <div className="flex flex-col text-left text-left">
                        <h2 className="text-3xl font-black tracking-tighter uppercase text-slate-800 leading-none text-left">Centre Hub</h2>
                        <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.3em] opacity-60 mt-0.5 leading-none text-left">Infrastructure & Personnel Monitoring</p>
                    </div>
                </div>
                <div className="flex items-center gap-4 bg-white p-3 rounded-2xl border-2 border-primary/10 shadow-sm transition-all hover:shadow-md text-left">
                    <div className="flex items-center gap-2 px-2 border-r pr-4 text-left">
                        <Switch checked={canEdit} onCheckedChange={setCanEdit} id="edit-mode-switch" className="scale-75 text-left" />
                        <Label htmlFor="edit-mode-switch" className="text-[9px] font-black uppercase text-slate-500 tracking-widest leading-none cursor-pointer text-left">Terminal Unlocked</Label>
                    </div>
                    {canEdit && (
                        <Button onClick={handleSave} className="font-black uppercase tracking-widest text-[10px] h-9 px-6 shadow-lg shadow-primary/20 animate-in zoom-in-95 duration-300 leading-none text-left">
                            <Save className="mr-2 h-3.5 w-3.5 text-left"/>COMMIT SYNC
                        </Button>
                    )}
                    <Badge variant="outline" className="h-9 px-4 border-2 border-primary/20 bg-white flex items-center gap-2 text-left">
                        <ShieldCheck className="h-4 w-4 text-primary text-left" />
                        <span className="font-black text-[10px] uppercase tracking-widest text-slate-600 text-left">Protocol Active Sync</span>
                    </Badge>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mt-6 text-left">
                <div className="lg:col-span-12">
                    <Card className="border-none shadow-xl rounded-[2.5rem] overflow-hidden bg-white text-left">
                        <CardHeader className="bg-slate-800 text-white p-8 text-left">
                            <div className="flex items-center gap-4 text-left text-left">
                                <div className="h-14 w-14 rounded-2xl bg-primary/10 flex items-center justify-center text-primary border border-primary/20 shadow-inner text-left">
                                    <Activity className="h-8 w-8 text-left" />
                                </div>
                                <div className="flex flex-col text-left text-left">
                                    <CardTitle className="text-3xl font-black uppercase tracking-tighter leading-none text-left">{profile.name}</CardTitle>
                                    <CardDescription className="text-slate-400 font-bold uppercase text-[9px] tracking-widest mt-2 leading-none text-left">Official Institutional Signature</CardDescription>
                                </div>
                            </div>
                        </CardHeader>
                        <CardContent className="p-8 grid grid-cols-1 sm:grid-cols-3 gap-8 bg-white text-left">
                            <div className="space-y-1 text-left text-left">
                                <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest text-left">PARENT PHC AUTHORITY</p>
                                <p className="text-lg font-black text-slate-800 uppercase leading-none text-left">{profile.phc.name}</p>
                            </div>
                            <div className="space-y-1 text-left text-left">
                                <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest text-left">REGIONAL DISTRICT</p>
                                <p className="text-lg font-black text-slate-800 uppercase leading-none text-left">{profile.districtName}</p>
                            </div>
                            <div className="space-y-1 text-left text-left">
                                <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest text-left">SYSTEM LOCATION</p>
                                <div className="flex items-center gap-2 mt-1 text-left text-left">
                                    <MapPin className="h-4 w-4 text-primary text-left" />
                                    <p className="text-xs font-mono font-bold text-slate-600 tracking-tighter uppercase leading-none text-left">GPS: {profile.location?.latitude || 'PENDING'}, {profile.location?.longitude || 'PENDING'}</p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </div>

                <div className="lg:col-span-12">
                    <Card className="border-none shadow-xl rounded-[2.5rem] overflow-hidden bg-white text-left">
                        <CardHeader className="bg-slate-800 text-white p-8 flex flex-row items-center justify-between text-left">
                            <div className="flex items-center gap-4 text-left">
                                <div className="h-12 w-12 rounded-xl bg-primary/10 flex items-center justify-center text-primary border border-primary/20 text-left">
                                    <GraduationCap className="h-6 w-6 text-left" />
                                </div>
                                <div className="flex flex-col text-left">
                                    <CardTitle className="text-xl font-black uppercase tracking-tight leading-none text-left">Medical Authority Index</CardTitle>
                                    <CardDescription className="text-slate-400 font-bold uppercase text-[9px] tracking-widest leading-none mt-1.5 text-left">Official Clinical Supervisors Log</CardDescription>
                                </div>
                            </div>
                            {canEdit && (
                                <Button size="sm" onClick={() => setEditingOfficer({ type: 'mo', data: null})} className="font-black uppercase text-[10px] h-9 px-6 rounded-xl shadow-lg shadow-primary/20 text-left">
                                    <PlusCircle className="mr-2 h-4 w-4 text-left"/>INDEX MO
                                </Button>
                            )}
                        </CardHeader>
                        <CardContent className="p-8 text-left">
                            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 text-left">
                                {(profile.medicalOfficers || []).length > 0 ? (profile.medicalOfficers || []).map(officer => (
                                    <Card key={officer.id} className="border-2 border-slate-50 shadow-sm rounded-3xl overflow-hidden group hover:border-primary/20 transition-all text-left text-left">
                                        <CardHeader className="bg-slate-50 group-hover:bg-primary/5 p-6 flex flex-row items-center gap-4 transition-colors text-left text-left">
                                            <div className="relative h-16 w-16 rounded-full overflow-hidden border-2 border-white shadow-md ring-2 ring-primary/10 text-left">
                                                {officer.photo ? (
                                                    <Image src={officer.photo} alt={officer.name} fill className="object-cover text-left" />
                                                ) : (
                                                    <div className="h-full w-full bg-slate-200 flex items-center justify-center text-slate-400 text-left"><User className="h-6 w-6 text-left"/></div>
                                                )}
                                            </div>
                                            <div className="flex flex-col text-left text-left">
                                                <CardTitle className="text-lg font-black uppercase tracking-tighter text-slate-800 group-hover:text-primary transition-colors leading-none text-left">{officer.salutation}. {officer.name}</CardTitle>
                                                <div className="flex items-center gap-2 mt-2 text-left text-left text-left">
                                                    <Badge variant="secondary" className="text-[7px] font-black uppercase h-4 px-1.5 border-none bg-slate-800 text-white leading-none text-left">MEDICAL OFFICER</Badge>
                                                </div>
                                                {officer.shortName && <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mt-1.5 leading-none text-left text-left">AKA: {officer.shortName}</p>}
                                            </div>
                                        </CardHeader>
                                        <CardContent className="p-6 space-y-3 text-left">
                                            <div className="flex items-center justify-between text-xs border-b border-slate-50 pb-2 text-left">
                                                <span className="text-[9px] font-black text-slate-400 uppercase text-left">CONTACT</span>
                                                <span className="font-mono font-bold text-slate-700 tracking-tighter text-left">{officer.contactNumber}</span>
                                            </div>
                                            <div className="flex items-center justify-between text-xs text-left">
                                                <span className="text-[9px] font-black text-slate-400 uppercase text-left">DEPLOYED</span>
                                                <span className="font-bold text-slate-700 uppercase tracking-tighter text-[10px] text-left">{format(parseISO(officer.serviceStartDate), 'dd MMM yyyy')}</span>
                                            </div>
                                        </CardContent>
                                        {canEdit && (
                                            <CardFooter className="bg-slate-50 p-2 flex justify-end gap-1 text-left">
                                                <Button variant="ghost" size="icon" className="h-8 w-8 text-blue-600 hover:bg-blue-50 rounded-full text-left" onClick={() => setEditingOfficer({type: 'mo', data: officer})}><Edit className="h-4 w-4 text-left"/></Button>
                                                <AlertDialog>
                                                    <AlertDialogTrigger asChild>
                                                        <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:bg-destructive/5 rounded-full text-left"><Trash2 className="h-4 w-4 text-left"/></Button>
                                                    </AlertDialogTrigger>
                                                    <AlertDialogContent className="rounded-3xl border-none shadow-2xl text-left">
                                                        <AlertDialogHeader className="text-left text-left text-left text-left">
                                                            <AlertDialogTitle className="font-black uppercase tracking-tighter text-destructive text-xl leading-none text-left">Decommission Authority?</AlertDialogTitle>
                                                            <AlertDialogDescription className="font-bold text-slate-600 pt-2 leading-relaxed text-left text-left text-left">Permanently remove clinical records for <span className="text-slate-900 font-black">"{officer.name}"</span>?</AlertDialogDescription>
                                                        </AlertDialogHeader>
                                                        <AlertDialogFooter><AlertDialogCancel className="font-bold rounded-xl text-left">Cancel</AlertDialogCancel><AlertDialogAction onClick={() => handleDeleteOfficer(officer.id, 'mo')} className="bg-destructive font-black rounded-xl uppercase text-[10px] leading-none text-left">PURGE</AlertDialogAction></AlertDialogFooter>
                                                    </AlertDialogContent>
                                                </AlertDialog>
                                            </CardFooter>
                                        )}
                                    </Card>
                                )) : (
                                    <div className="col-span-full py-20 text-center opacity-20 flex flex-col items-center text-left">
                                        <GraduationCap className="h-16 w-16 mb-4 text-left" />
                                        <p className="font-black text-xl uppercase tracking-widest leading-none text-left text-left">Registry Idle: No Medical Officers Indexed</p>
                                    </div>
                                )}
                            </div>
                        </CardContent>
                    </Card>
                </div>

                <div className="lg:col-span-12 text-left">
                    <Card className="border-none shadow-xl rounded-[2.5rem] overflow-hidden bg-white text-left text-left">
                        <CardHeader className="bg-slate-800 text-white p-8 flex flex-row items-center justify-between text-left text-left text-left">
                            <div className="flex items-center gap-4 text-left text-left">
                                <div className="h-12 w-12 rounded-xl bg-primary/10 flex items-center justify-center text-primary border border-primary/20 text-left text-left">
                                    <Briefcase className="h-6 w-6 text-left text-left" />
                                </div>
                                <div className="flex flex-col text-left">
                                    <CardTitle className="text-xl font-black uppercase tracking-tight leading-none text-left text-left text-left">Active Staff Register</CardTitle>
                                    <CardDescription className="text-slate-400 font-bold uppercase text-[9px] tracking-widest leading-none mt-1.5 text-left text-left">Official Centre Personnel Directory</CardDescription>
                                </div>
                            </div>
                            {canEdit && (
                                <Button size="sm" onClick={() => { setIsAddingStaff(true); setEditingStaff(null); }} className="font-black uppercase text-[10px] h-9 px-6 rounded-xl shadow-lg shadow-primary/20 text-left">
                                    <PlusCircle className="mr-2 h-4 w-4 text-left"/>INDEX STAFF
                                </Button>
                            )}
                        </CardHeader>
                        <CardContent className="p-8 text-left">
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 text-left">
                                {profile.staff.length > 0 ? profile.staff.map(staffMember => (
                                    <Card key={staffMember.id} className="border-2 border-slate-50 shadow-sm rounded-3xl overflow-hidden group hover:border-primary/20 transition-all flex flex-col bg-white text-left text-left">
                                        <CardHeader className="bg-slate-50 group-hover:bg-primary/5 p-6 flex flex-row items-center gap-4 transition-colors text-left text-left">
                                            <div className="relative h-14 w-14 rounded-full overflow-hidden border-2 border-white shadow-md ring-2 ring-primary/5 text-left">
                                                {staffMember.profilePhoto ? (
                                                    <Image src={staffMember.profilePhoto} alt={staffMember.name} fill className="object-cover text-left" />
                                                ) : (
                                                    <div className="h-full w-full bg-slate-200 flex items-center justify-center text-slate-400 text-left"><User className="h-5 w-5 text-left"/></div>
                                                )}
                                            </div>
                                            <div className="flex flex-col text-left text-left">
                                                <CardTitle className="text-sm font-black uppercase tracking-tight text-slate-800 group-hover:text-primary transition-colors leading-none text-left">{staffMember.name}</CardTitle>
                                                <Badge variant="secondary" className="mt-2 text-[7px] font-black uppercase h-4 px-1.5 border-none bg-slate-200 text-slate-600 leading-none w-fit text-left">{staffMember.role}</Badge>
                                                {staffMember.shortName && <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mt-1.5 leading-none text-left">{staffMember.shortName}</p>}
                                            </div>
                                        </CardHeader>
                                        <CardContent className="p-6 space-y-3 flex-grow text-left text-left">
                                            <div className="flex flex-col gap-1 text-left text-left">
                                                <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest leading-none text-left">DEPLOYMENT DATE</p>
                                                <p className="text-xs font-bold text-slate-700 uppercase leading-none mt-1 text-left">{staffMember.workingSince ? format(parseISO(staffMember.workingSince), 'dd MMM yyyy') : 'NOT RECORDED'}</p>
                                            </div>
                                            <Separator className="opacity-50 text-left" />
                                            <div className="flex flex-col gap-1 text-left text-left">
                                                <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest leading-none text-left">COMMUNICATION CHANNELS</p>
                                                <div className="flex flex-wrap gap-1.5 mt-1.5 text-left text-left">
                                                    {(staffMember.contactNumbers || []).map(num => <Badge key={num} variant="outline" className="text-[9px] font-mono border-primary/10 text-slate-500 h-4 text-left">{num}</Badge>)}
                                                    {(staffMember.contactNumbers || []).length === 0 && <span className="text-[10px] font-bold text-slate-300 italic text-left">No channels logged</span>}
                                                </div>
                                            </div>
                                        </CardContent>
                                        {canEdit && (
                                            <CardFooter className="bg-slate-50 p-2 flex justify-end gap-1 border-t border-slate-100 text-left">
                                                <Button variant="ghost" size="icon" className="h-8 w-8 text-blue-600 hover:bg-blue-50 rounded-full text-left" onClick={() => { setIsAddingStaff(true); setEditingStaff(staffMember); }}><Edit className="h-4 w-4 text-left"/></Button>
                                                <AlertDialog>
                                                    <AlertDialogTrigger asChild>
                                                        <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:bg-destructive/10 rounded-full text-left"><Trash2 className="h-4 w-4 text-left"/></Button>
                                                    </AlertDialogTrigger>
                                                    <AlertDialogContent className="rounded-3xl border-none shadow-2xl text-left">
                                                        <AlertDialogHeader className="text-left text-left text-left text-left">
                                                            <AlertDialogTitle className="font-black uppercase tracking-tighter text-destructive text-xl leading-none text-left text-left">Purge Personnel Record?</AlertDialogTitle>
                                                            <AlertDialogDescription className="font-bold text-slate-600 pt-2 leading-relaxed text-left text-left text-left">Remove <span className="text-slate-900 font-black">"{staffMember.name}"</span> from the centre personnel register?</AlertDialogDescription>
                                                        </AlertDialogHeader>
                                                        <AlertDialogFooter><AlertDialogCancel className="font-bold rounded-xl text-left">Cancel</AlertDialogCancel><AlertDialogAction onClick={() => handleDeleteStaff(staffMember.id)} className="bg-destructive font-black rounded-xl uppercase text-[10px] leading-none text-left">PURGE</AlertDialogAction></AlertDialogFooter>
                                                    </AlertDialogContent>
                                                </AlertDialog>
                                            </CardFooter>
                                        )}
                                    </Card>
                                )) : (
                                    <div className="col-span-full py-20 text-center opacity-20 flex flex-col items-center text-left">
                                        <Briefcase className="h-16 w-16 mb-4 text-left" />
                                        <p className="font-black text-xl uppercase tracking-widest leading-none text-left text-left">Register Interface Standby: No Staff Indexed</p>
                                    </div>
                                )}
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </div>

             {(isAddingStaff || editingStaff) && (
                <Dialog open={true} onOpenChange={(v) => { if(!v) { setIsAddingStaff(false); setEditingStaff(null); } }}>
                    <DialogContent className="max-w-2xl rounded-[2.5rem] border-none shadow-2xl overflow-hidden p-0 bg-white text-left">
                        <DialogHeader className="bg-slate-800 text-white p-8 text-left">
                            <DialogTitleModal className="text-3xl font-black uppercase tracking-tighter leading-none text-left">{editingStaff ? 'Update Deployment Record' : 'New Personnel Commitment'}</DialogTitleModal>
                            <DialogDescription className="text-slate-400 font-bold uppercase text-[10px] tracking-widest mt-1 text-left">Official Centre Personnel Management Interface</DialogDescription>
                        </DialogHeader>
                        <div className="p-8 text-left">
                            <StaffForm 
                                allAvailableStaff={allAvailableStaff} 
                                onSave={handleStaffSave} 
                                onCancel={() => {setIsAddingStaff(false); setEditingStaff(null)}} 
                                staffToEdit={editingStaff}
                                canEdit={canEdit}
                            />
                        </div>
                    </DialogContent>
                </Dialog>
            )}

             {editingOfficer && (
                 <Dialog open={true} onOpenChange={(v) => { if(!v) setEditingOfficer(null); }}>
                     <DialogContent className="max-w-2xl rounded-[2.5rem] border-none shadow-2xl overflow-hidden p-0 bg-white text-left text-left">
                        <DialogHeader className="bg-slate-800 text-white p-8 text-left text-left">
                            <DialogTitleModal className="text-3xl font-black uppercase tracking-tighter leading-none text-left text-left">{editingOfficer.data ? 'Update Authority Record' : 'Authority Register Entry'}</DialogTitleModal>
                            <DialogDescription className="text-slate-400 font-bold uppercase text-[10px] tracking-widest mt-1 text-left text-left">Official Clinical Supervisor Register Interface</DialogDescription>
                        </DialogHeader>
                        <div className="p-8 text-left text-left">
                            <OfficerForm 
                                onSave={(data) => handleOfficerSave(data)}
                                onCancel={() => setEditingOfficer(null)}
                                officerToEdit={editingOfficer.data}
                                canEdit={canEdit}
                            />
                        </div>
                     </DialogContent>
                 </Dialog>
            )}

            <div className="text-center py-10 opacity-20 text-left text-left">
                <p className="text-[10px] font-black uppercase tracking-[0.5em] leading-none text-center">AAM Global Terminal Infrastructure Sync Active</p>
            </div>
        </div>
    );
}

