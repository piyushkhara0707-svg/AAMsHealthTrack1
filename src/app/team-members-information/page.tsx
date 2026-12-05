
"use client";

import React, { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { ArrowLeft, UserCog, Edit, Save, PlusCircle, Trash2, MapPinned } from 'lucide-react';
import { useRouter } from 'next/navigation';
import type { Faliya, AshaWorker, StaffMember, StaffRole } from '@/lib/types';
import Link from 'next/link';
import { useAppContext } from '@/context/app-context';
import SetupScreen from '@/components/setup-screen';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogHeader, AlertDialogTitle, AlertDialogFooter as AlertDialogFooterComponent, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Separator } from '@/components/ui/separator';
import { User } from 'lucide-react';

type AllStaff = (StaffMember | AshaWorker);

const roles: StaffRole[] = ['CHO', 'ANM', 'MPHW', 'MTS', 'ASHA'];

const roleFullForms: Record<StaffRole, string> = {
    CHO: 'Community Health Officer',
    ANM: 'Auxiliary Nurse Midwife',
    MPHW: 'Multi-Purpose Health Worker',
    ASHA: 'Accredited Social Health Activist',
    MTS: 'Multi-Tasking Staff',
};

const StaffEditorDialog = ({ member, onSave, onCancel }: { member: AllStaff; onSave: (updatedMember: AllStaff) => void; onCancel: () => void; }) => {
    const [editedMember, setEditedMember] = useState(member);

    const handleChange = (field: keyof AllStaff, value: any) => {
        setEditedMember(prev => ({ ...prev, [field]: value }));
    };

    return (
        <Dialog open={true} onOpenChange={onCancel}>
            <DialogContent className="sm:max-w-xl rounded-3xl">
                <DialogHeader>
                    <DialogTitle className="text-2xl font-black uppercase tracking-tighter">Edit Basic Details</DialogTitle>
                    <DialogDescription className="font-bold text-slate-500">Update general information for {member.name}.</DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4">
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1">
                            <Label className="text-[10px] font-black uppercase">Name</Label>
                            <Input value={editedMember.name} onChange={e => handleChange('name', e.target.value)} className="font-bold" />
                        </div>
                         <div className="space-y-1">
                            <Label className="text-[10px] font-black uppercase">Role</Label>
                            <Input value={editedMember.role} disabled className="bg-slate-50 font-bold" />
                        </div>
                    </div>
                     <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1">
                            <Label className="text-[10px] font-black uppercase">Mobile No.</Label>
                            <Input value={Array.isArray(editedMember.mobile) ? editedMember.mobile.join(',') : editedMember.mobile || ''} onChange={e => handleChange('mobile', e.target.value)} className="font-bold" />
                        </div>
                         <div className="space-y-1">
                            <Label className="text-[10px] font-black uppercase">Residential Address</Label>
                            <Input value={editedMember.address || ''} onChange={e => handleChange('address', e.target.value)} className="font-bold" />
                        </div>
                    </div>
                    <div className="p-4 bg-primary/5 rounded-2xl border border-primary/10 flex items-center justify-between">
                        <div>
                            <p className="text-[10px] font-black uppercase text-primary">Need to assign areas?</p>
                            <p className="text-xs font-bold text-slate-600">Faliya allocation is now managed on a separate page.</p>
                        </div>
                        <Button asChild size="sm" variant="outline" className="font-black text-[10px] uppercase border-primary/20 text-primary">
                            <Link href="/area-assignment">GO TO ASSIGNMENT</Link>
                        </Button>
                    </div>
                </div>
                <DialogFooter>
                    <Button variant="ghost" onClick={onCancel} className="font-bold">Cancel</Button>
                    <Button onClick={() => onSave(editedMember)} className="font-black uppercase shadow-lg shadow-primary/20">Save Changes</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};

const StaffRoleSection = ({
  role,
  staff,
  onAdd,
  onUpdate,
  onDelete,
  allFaliyas,
  openEditor
}: {
  role: StaffRole,
  staff: AllStaff[],
  onAdd: (name: string, role: StaffRole) => void,
  onUpdate: (member: AllStaff) => void,
  onDelete: (id: string, role: StaffRole) => void,
  allFaliyas: Faliya[],
  openEditor: (member: AllStaff) => void
}) => {
    const [newName, setNewName] = useState('');

    const handleAdd = () => {
        onAdd(newName, role);
        setNewName('');
    }

    return (
        <Card className="border-none shadow-lg rounded-2xl overflow-hidden mb-6">
            <AccordionItem value={role} className="border-0">
                <AccordionTrigger className="p-6 hover:no-underline group">
                   <div className="flex items-center gap-4">
                        <Badge className="h-10 w-10 rounded-xl bg-slate-800 flex items-center justify-center font-black text-lg p-0">{role}</Badge>
                        <div className="text-left">
                            <p className="text-lg font-black uppercase tracking-tighter text-slate-800">{role === 'ASHA' ? 'ASHA Workers' : `${role}s`}</p>
                            <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">{staff.length} Active Members</p>
                        </div>
                   </div>
                </AccordionTrigger>
                <AccordionContent className="px-6 pb-6 space-y-6">
                    <div className="flex items-center gap-2 bg-slate-50 p-2 rounded-xl border border-slate-100">
                        <Input 
                            value={newName} 
                            onChange={e => setNewName(e.target.value)} 
                            placeholder={`Enter new ${role} name...`}
                            onKeyDown={e => e.key === 'Enter' && handleAdd()}
                            className="bg-white border-slate-200 font-bold h-10"
                        />
                        <Button onClick={handleAdd} className="font-black uppercase tracking-tight h-10 px-6"><PlusCircle className="mr-2 h-4 w-4"/> Add {role}</Button>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {staff.map(member => (
                            <Card key={member.id} className="flex flex-col border-slate-100 shadow-sm hover:shadow-md transition-shadow rounded-2xl group/card">
                                <CardHeader className="pb-3">
                                    <div className="flex justify-between items-start">
                                        <div className="flex items-center gap-3">
                                            <div className="h-10 w-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-400 group-hover/card:text-primary transition-colors">
                                                <User className="h-5 w-5" />
                                            </div>
                                            <div>
                                                <CardTitle className="text-sm font-black uppercase tracking-tight">{member.name}</CardTitle>
                                                <CardDescription className="text-[10px] font-bold uppercase tracking-widest">{member.role}</CardDescription>
                                            </div>
                                        </div>
                                        <div className="flex opacity-0 group-hover/card:opacity-100 transition-opacity">
                                            <Button variant="ghost" size="icon" className="h-8 w-8 text-primary hover:bg-primary/5 rounded-full" onClick={() => openEditor(member)}><Edit className="h-4 w-4"/></Button>
                                            <AlertDialog>
                                                <AlertDialogTrigger asChild>
                                                    <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:bg-destructive/5 rounded-full"><Trash2 className="h-4 w-4"/></Button>
                                                </AlertDialogTrigger>
                                                <AlertDialogContent className="rounded-2xl">
                                                    <AlertDialogHeader>
                                                        <AlertDialogTitle className="font-black uppercase text-destructive text-xl tracking-tighter">Remove Staff Member?</AlertDialogTitle>
                                                        <AlertDialogDescription className="font-bold text-slate-600 pt-2">This will permanently delete {member.name} from the directory.</AlertDialogDescription>
                                                    </AlertDialogHeader>
                                                    <AlertDialogFooterComponent><AlertDialogCancel className="font-bold rounded-xl">Cancel</AlertDialogCancel><AlertDialogAction onClick={() => onDelete(member.id, role)} className="bg-destructive font-black rounded-xl uppercase tracking-widest text-[10px]">DELETE PERMANENTLY</AlertDialogAction></AlertDialogFooterComponent>
                                                </AlertDialogContent>
                                            </AlertDialog>
                                        </div>
                                    </div>
                                </CardHeader>
                                <CardContent className="flex-grow pt-0">
                                    <Separator className="mb-3 opacity-50" />
                                    <p className="text-[10px] font-bold text-slate-500 uppercase flex items-center gap-2 mb-2"><PlusCircle className="h-3 w-3" /> Area Assignment:</p>
                                    {member.assignedAreas && member.assignedAreas.length > 0 ? (
                                        <div className="flex flex-wrap gap-1">
                                            {member.assignedAreas.map(id => (
                                                <Badge key={id} variant="outline" className="text-[8px] h-4 font-black bg-slate-50 border-slate-200">
                                                    {allFaliyas.find(f=>f.id === id)?.name}
                                                </Badge>
                                            ))}
                                        </div>
                                    ) : (
                                        <div className="bg-amber-50 border border-amber-100 p-2 rounded-lg flex items-center justify-between">
                                            <span className="text-[9px] font-bold text-amber-600 uppercase tracking-tighter">No Areas Allocated</span>
                                            <Button asChild size="sm" variant="ghost" className="h-5 px-2 text-[8px] font-black text-amber-700 hover:bg-amber-100 uppercase">
                                                <Link href="/area-assignment">ASSIGN</Link>
                                            </Button>
                                        </div>
                                    )}
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                </AccordionContent>
            </AccordionItem>
        </Card>
    );
}

export default function TeamMembersInformationPage() {
    const router = useRouter();
    const { toast } = useToast();
    const { settings, updateStaff, updateAshaWorkers, isInitialSetup } = useAppContext();
    
    const [editingMember, setEditingMember] = useState<AllStaff | null>(null);

    const staff = settings.staff || [];
    const ashaWorkers = settings.ashaWorkers || [];
    const faliyas = settings.faliyas || [];

    const allStaffAndAsha = useMemo(() => {
        const combinedStaff = [...staff, ...ashaWorkers];
        return Array.from(new Map(combinedStaff.map(s => [s.id, s])).values());
    }, [staff, ashaWorkers]);

    const staffByCategory = useMemo(() => {
        const grouped: Record<StaffRole, AllStaff[]> = {
            'CHO': [], 'MPHW': [], 'ANM': [], 'MTS': [], 'ASHA': []
        };
        allStaffAndAsha.forEach(s => {
            if (s.role in grouped) {
                grouped[s.role as StaffRole].push(s);
            }
        });
        return grouped;
    }, [allStaffAndAsha]);

    const handleSave = (updatedMember: AllStaff) => {
        if (updatedMember.role === 'ASHA') {
            updateAshaWorkers(prev => prev.map(s => s.id === updatedMember.id ? updatedMember as AshaWorker : s));
        } else {
            updateStaff(prev => prev.map(s => s.id === updatedMember.id ? updatedMember as StaffMember : s));
        }
        toast({ title: 'Directory Updated' });
        setEditingMember(null);
    };

    const handleAdd = (name: string, role: StaffRole) => {
        if (!name.trim()) return;
        if (role === 'ASHA') {
            const newAsha: AshaWorker = { id: `asha-${Date.now()}`, name: name.trim(), role: 'ASHA', assignedAreas: [] };
            updateAshaWorkers(prev => [...prev, newAsha]);
        } else {
            const newStaff: StaffMember = { id: `staff-${Date.now()}`, name: name.trim(), role: role as Exclude<StaffRole, 'ASHA'>, assignedAreas: [] };
            updateStaff(prev => [...prev, newStaff]);
        }
        toast({ title: `${role} Added to Team` });
    };

    const handleDelete = (id: string, role: StaffRole) => {
         if (role === 'ASHA') {
            updateAshaWorkers(prev => prev.filter(a => a.id !== id));
        } else {
            updateStaff(prev => prev.filter(s => s.id !== id));
        }
        toast({ title: 'Member Removed', variant: 'destructive' });
    };

    if (isInitialSetup) return <SetupScreen />;
    
    return (
        <div className="flex-1 space-y-6 p-4 md:p-8 pt-6 page-team-members-information bg-slate-50/50">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                    <Button variant="default" size="lg" className="h-12 w-12 p-0 shadow-lg" onClick={() => router.back()}>
                        <ArrowLeft className="h-6 w-6" />
                    </Button>
                    <div>
                        <h2 className="text-3xl font-black tracking-tighter text-slate-800 uppercase">Team Members</h2>
                        <p className="text-muted-foreground text-xs font-bold uppercase tracking-widest opacity-60">Staff Registry for <span className="text-primary">{settings.aamCentreName}</span></p>
                    </div>
                </div>
                 <div className="flex gap-2">
                    <Button asChild variant="outline" className="font-black uppercase text-[10px] tracking-widest border-2 h-11 px-6">
                        <Link href="/area-assignment">
                            <MapPinned className="mr-2 h-4 w-4" />
                            Manage Area Assignments
                        </Link>
                    </Button>
                     <Button asChild className="font-black uppercase text-[10px] tracking-widest shadow-lg shadow-primary/20 h-11 px-6">
                        <Link href="/staff-biodata">
                            <UserCog className="mr-2 h-4 w-4" />
                            Official Biodata Index
                        </Link>
                    </Button>
                </div>
            </div>

            <Accordion type="multiple" defaultValue={roles} className="w-full space-y-6">
               {roles.map(role => (
                   <StaffRoleSection
                        key={role}
                        role={role}
                        staff={staffByCategory[role]}
                        onAdd={handleAdd}
                        onUpdate={handleSave}
                        onDelete={handleDelete}
                        allFaliyas={faliyas}
                        openEditor={setEditingMember}
                   />
               ))}
            </Accordion>

             {editingMember && (
                <StaffEditorDialog 
                    member={editingMember}
                    onSave={handleSave}
                    onCancel={() => setEditingMember(null)}
                />
            )}
        </div>
    );
}
