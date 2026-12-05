
"use client";

import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { User, Edit, Save, Camera, LogOut, Info } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAppContext } from '@/context/app-context';
import type { AdminProfile } from '@/lib/types';
import imageCompression from 'browser-image-compression';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
  DropdownMenuLabel,
} from "@/components/ui/dropdown-menu";
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

export function AdminProfileCard() {
    const { settings, updateSettings, logout } = useAppContext();
    const [isEditing, setIsEditing] = useState(false);
    const { toast } = useToast();
    const router = useRouter();
    
    const [editForm, setEditForm] = useState<AdminProfile>(settings.adminProfile || {
        name: '',
        shortName: '',
        designation: 'CHO',
        role: 'Admin',
        photo: ''
    });

    const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        try {
            const compressedFile = await imageCompression(file, { maxSizeMB: 0.2, maxWidthOrHeight: 512 });
            const dataUrl = await imageCompression.getDataUrlFromFile(compressedFile);
            setEditForm(prev => ({ ...prev, photo: dataUrl }));
        } catch (error) {
            toast({ variant: 'destructive', title: 'Photo Upload Failed' });
        }
    };
    
    const handleSave = () => {
        if(!editForm.name || !editForm.designation) {
            toast({variant: 'destructive', title: 'Missing Fields', description: 'Name and Designation are required.'});
            return;
        }
        updateSettings({ ...settings, adminProfile: editForm });
        setIsEditing(false);
        toast({ title: 'Profile Updated' });
    };

    const handleLogout = () => {
        logout();
        router.push('/login');
    };

    return (
        <>
            {!settings.adminProfile ? (
                <div className="flex justify-end">
                    <Button 
                        variant="ghost" 
                        className="rounded-xl border-2 border-dashed border-slate-300 h-14 w-auto px-4 flex flex-col gap-0.5 hover:bg-slate-100 dark:hover:bg-slate-800"
                        onClick={() => {
                            setEditForm({ name: '', shortName: '', designation: 'CHO', role: 'Admin', photo: '' });
                            setIsEditing(true);
                        }}
                    >
                        <User className="h-5 w-5 text-slate-400" />
                        <span className="text-[8px] font-black uppercase tracking-widest text-slate-500">Setup Profile</span>
                    </Button>
                </div>
            ) : (
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button variant="ghost" className="relative h-14 w-auto min-w-[70px] flex flex-col items-center justify-center gap-0.5 px-3 py-1 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-all border-none focus-visible:ring-0">
                            <div className="h-8 w-8 rounded-lg overflow-hidden border-2 border-primary/20 shadow-sm bg-white flex-shrink-0">
                                <Avatar className="h-full w-full rounded-none">
                                    <AvatarImage src={settings.adminProfile?.photo || ''} alt={settings.adminProfile?.name} className="object-cover" />
                                    <AvatarFallback className="bg-slate-100 text-slate-400 font-black uppercase text-[10px] rounded-none">{settings.adminProfile.name.charAt(0)}</AvatarFallback>
                                </Avatar>
                            </div>
                            <div className="flex flex-col items-center leading-none mt-0.5">
                                <span className="text-[9px] font-black text-slate-800 dark:text-white uppercase truncate max-w-[80px]">
                                    {settings.adminProfile.shortName || settings.adminProfile.name.split(' ')[0]}
                                </span>
                                <span className="text-[7px] font-black text-primary uppercase tracking-tighter">
                                    {settings.adminProfile.designation}
                                </span>
                            </div>
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent className="w-64 rounded-2xl border-none shadow-2xl p-0 overflow-hidden" align="end" forceMount>
                        <DropdownMenuLabel className="p-0">
                            <div className="bg-slate-800 p-6 text-white text-center space-y-3">
                                <div className="h-20 w-20 mx-auto rounded-2xl overflow-hidden border-4 border-white/10 shadow-xl ring-2 ring-primary/20 bg-slate-700">
                                    <Avatar className="h-full w-full rounded-none">
                                        <AvatarImage src={settings.adminProfile?.photo || ''} className="object-cover" />
                                        <AvatarFallback className="bg-slate-700 rounded-none"><User className="h-10 w-10 text-slate-500"/></AvatarFallback>
                                    </Avatar>
                                </div>
                                <div className="space-y-1">
                                    <p className="text-sm font-black uppercase tracking-tight leading-none">{settings.adminProfile.name}</p>
                                    <Badge variant="secondary" className="bg-primary text-white border-none font-black text-[8px] uppercase h-4 px-2">{settings.adminProfile.designation}</Badge>
                                    {settings.adminProfile.shortName && (
                                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest pt-1">Short Name: {settings.adminProfile.shortName}</p>
                                    )}
                                </div>
                            </div>
                        </DropdownMenuLabel>
                        <div className="p-2">
                            <DropdownMenuItem onClick={() => {setEditForm(settings.adminProfile!); setIsEditing(true)}} className="rounded-xl h-10 font-bold text-xs cursor-pointer">
                                <Edit className="mr-2 h-4 w-4 text-blue-600" />
                                <span>Modify Profile Data</span>
                            </DropdownMenuItem>
                            <DropdownMenuSeparator className="my-1 opacity-50" />
                            <DropdownMenuItem onClick={handleLogout} className="rounded-xl h-10 font-black text-xs text-destructive cursor-pointer uppercase">
                                <LogOut className="mr-2 h-4 w-4" />
                                <span>Sign Out Terminal</span>
                            </DropdownMenuItem>
                        </div>
                    </DropdownMenuContent>
                </DropdownMenu>
            )}

            <Dialog open={isEditing} onOpenChange={setIsEditing}>
                <DialogContent className="max-w-md rounded-[2.5rem] border-none shadow-2xl p-0 overflow-hidden bg-white">
                    <DialogHeader className="bg-slate-800 text-white p-8">
                        <DialogTitle className="text-2xl font-black uppercase tracking-tighter leading-none">Profile Terminal</DialogTitle>
                        <DialogDescription className="text-slate-400 font-bold uppercase text-[9px] mt-2">Manage official identifier metadata</DialogDescription>
                    </DialogHeader>
                    <div className="p-8 space-y-6">
                        <div className="flex flex-col items-center gap-4">
                            <div className="h-24 w-24 rounded-2xl overflow-hidden border-4 border-slate-100 shadow-xl ring-2 ring-primary/10 bg-slate-50 flex items-center justify-center">
                                <Avatar className="h-full w-full rounded-none">
                                    <AvatarImage src={editForm.photo} className="object-cover" />
                                    <AvatarFallback className="bg-slate-100 rounded-none"><User className="h-10 w-10 text-slate-300" /></AvatarFallback>
                                </Avatar>
                            </div>
                            <Button variant="outline" size="sm" className="font-black uppercase text-[10px] h-8 border-2" onClick={() => document.getElementById('admin-photo-upload')?.click()}><Camera className="mr-2 h-3.5 w-3.5 text-primary"/>CHANGE PHOTO</Button>
                            <input id="admin-photo-upload" type="file" accept="image/*" className="hidden" onChange={handlePhotoUpload}/>
                        </div>
                        <div className="space-y-4">
                            <div className="space-y-1.5">
                                <Label className="text-[10px] font-black uppercase text-slate-500 ml-1">Full Legal Name *</Label>
                                <Input value={editForm.name} onChange={e => setEditForm({...editForm, name: e.target.value})} className="h-11 font-black uppercase border-slate-200 rounded-xl" />
                            </div>
                            <div className="space-y-1.5">
                                <Label className="text-[10px] font-black uppercase text-slate-500 ml-1">Short Name (Hetal, Viral etc.)</Label>
                                <Input value={editForm.shortName} onChange={e => setEditForm({...editForm, shortName: e.target.value})} className="h-11 font-bold uppercase border-slate-200 rounded-xl" placeholder="Enter nickname..." />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-1.5">
                                    <Label className="text-[10px] font-black uppercase text-slate-500 ml-1">Official Designation</Label>
                                    <Select value={editForm.designation} onValueChange={(v) => setEditForm({...editForm, designation: v})}>
                                        <SelectTrigger className="h-11 font-black uppercase text-[10px] rounded-xl"><SelectValue/></SelectTrigger>
                                        <SelectContent className="rounded-xl">
                                            {['CHO', 'ANM', 'MPHW', 'ASHA', 'MTS', 'Staff Nurse', 'Medical Officer'].map(d => <SelectItem key={d} value={d} className="font-bold text-[10px] uppercase">{d}</SelectItem>)}
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="space-y-1.5">
                                    <Label className="text-[10px] font-black uppercase text-slate-500 ml-1">Terminal Role</Label>
                                    <Select value={editForm.role} onValueChange={(v: 'Admin'|'User') => setEditForm({...editForm, role: v})}>
                                        <SelectTrigger className="h-11 font-black uppercase text-[10px] rounded-xl"><SelectValue/></SelectTrigger>
                                        <SelectContent className="rounded-xl"><SelectItem value="Admin" className="font-bold">ADMIN</SelectItem><SelectItem value="User" className="font-bold">USER</SelectItem></SelectContent>
                                    </Select>
                                </div>
                            </div>
                        </div>
                    </div>
                    <DialogFooter className="bg-slate-50 p-6 border-t flex justify-end gap-3">
                        <Button variant="ghost" onClick={() => setIsEditing(false)} className="font-black uppercase text-xs">Discard</Button>
                        <Button onClick={handleSave} className="font-black uppercase tracking-widest shadow-xl shadow-primary/30 h-12 px-12 rounded-2xl">COMMIT CHANGES</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );
}
