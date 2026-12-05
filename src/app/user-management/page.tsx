"use client";

import React, { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowLeft, User, ShieldCheck, Trash2, Smartphone, Monitor, Laptop, Tablet, UserPlus, Search, MoreHorizontal, Mail, Globe, DeviceLaptop, ListChecks } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useAppContext } from '@/context/app-context';
import { useToast } from '@/hooks/use-toast';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { format, parseISO } from 'date-fns';
import { Loader } from '@/components/loader';
import { 
  collection, 
  doc, 
  setDoc, 
  deleteDoc, 
  query, 
  orderBy 
} from 'firebase/firestore';
import { useFirestore, useCollection } from '@/firebase';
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

export default function UserManagementPage() {
    const router = useRouter();
    const { settings } = useAppContext();
    const { toast } = useToast();
    const db = useFirestore();
    
    const [newUserEmail, setNewUserEmail] = useState('');
    const [searchTerm, setSearchTerm] = useState('');

    const sessionsQuery = useMemo(() => {
        if (!db || !settings.aamCentreId) return null;
        return query(
            collection(db, 'centres', settings.aamCentreId, 'userSessions'),
            orderBy('lastLogin', 'desc')
        );
    }, [db, settings.aamCentreId]);

    const { data: userSessions, loading } = useCollection(sessionsQuery);

    const filteredSessions = useMemo(() => {
        if (!userSessions) return [];
        if (!searchTerm) return userSessions;
        return userSessions.filter((s: any) => 
            s.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
            s.deviceType.toLowerCase().includes(searchTerm.toLowerCase())
        );
    }, [userSessions, searchTerm]);

    const handleRegisterUser = async () => {
        if (!newUserEmail.trim()) return;
        if (!settings.aamCentreId) return;

        try {
            const userRef = doc(db, 'centres', settings.aamCentreId, 'userSessions', newUserEmail.toLowerCase());
            await setDoc(userRef, {
                email: newUserEmail.toLowerCase(),
                deviceType: 'Unknown',
                status: 'Inactive',
                lastLogin: new Date().toISOString(),
                createdAt: new Date().toISOString()
            }, { merge: true });

            toast({ title: "User Registered", description: `${newUserEmail} has been added to the tracking list.` });
            setNewUserEmail('');
        } catch (error) {
            toast({ variant: 'destructive', title: "Error", description: "Could not register user." });
        }
    };

    const handleRemoveUser = async (email: string) => {
        if (!settings.aamCentreId) return;
        try {
            await deleteDoc(doc(db, 'centres', settings.aamCentreId, 'userSessions', email));
            toast({ title: "User Removed", variant: 'destructive' });
        } catch (error) {
            toast({ variant: 'destructive', title: "Error", description: "Could not remove user." });
        }
    };

    const getDeviceIcon = (type: string) => {
        switch (type) {
            case 'iPhone': return <Smartphone className="h-4 w-4 text-blue-500" />;
            case 'Smartphone': return <Smartphone className="h-4 w-4 text-green-500" />;
            case 'Laptop': return <Laptop className="h-4 w-4 text-slate-600" />;
            case 'PC': return <Monitor className="h-4 w-4 text-slate-800" />;
            case 'Tablet': return <Tablet className="h-4 w-4 text-purple-500" />;
            default: return <Globe className="h-4 w-4 text-slate-400" />;
        }
    };

    if (settings.adminProfile?.role !== 'Admin') {
        return <div className="p-8 text-center font-bold">Access Denied. Admin privilege required.</div>;
    }

    return (
        <div className="flex-1 space-y-6 p-4 md:p-8 pt-6 bg-slate-50/30 min-h-screen">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                    <Button variant="default" size="lg" className="h-12 w-12 p-0 shadow-lg" onClick={() => router.back()}>
                        <ArrowLeft className="h-6 w-6" />
                    </Button>
                    <div>
                        <h2 className="text-3xl font-black tracking-tighter uppercase text-slate-800">User Management</h2>
                        <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.3em] opacity-60">Cross-Device Access Registry</p>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Registration Card */}
                <Card className="border-none shadow-xl rounded-3xl bg-white overflow-hidden">
                    <CardHeader className="bg-slate-800 text-white">
                        <CardTitle className="text-sm font-black uppercase tracking-widest flex items-center gap-2">
                            <UserPlus className="h-4 w-4 text-primary"/> Register for Tracking
                        </CardTitle>
                        <CardDescription className="text-slate-400 font-bold uppercase text-[9px]">Add a user to monitor their device activity</CardDescription>
                    </CardHeader>
                    <CardContent className="p-6 space-y-4">
                        <div className="space-y-1.5">
                            <Label className="text-[10px] font-black uppercase text-slate-500 ml-1">User Email Address</Label>
                            <div className="flex flex-col gap-3">
                                <Input 
                                    type="email" 
                                    value={newUserEmail} 
                                    onChange={e => setNewUserEmail(e.target.value)} 
                                    placeholder="user@example.com"
                                    className="h-12 font-bold border-2 border-slate-100 rounded-2xl focus:border-primary transition-all"
                                />
                                <Button onClick={handleRegisterUser} className="h-12 font-black uppercase tracking-widest shadow-lg shadow-primary/20 rounded-2xl w-full">
                                    REGISTER USER
                                </Button>
                            </div>
                        </div>
                    </CardContent>
                    <CardFooter className="bg-slate-50 p-4 border-t">
                        <p className="text-[9px] font-bold text-slate-400 uppercase text-center w-full">Only registered emails can sync device data</p>
                    </CardFooter>
                </Card>

                {/* Tracking List Card */}
                <Card className="lg:col-span-2 border-none shadow-2xl rounded-[2rem] overflow-hidden bg-white">
                    <CardHeader className="bg-white border-b border-slate-100 p-8">
                        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-6">
                            <div className="flex items-center gap-4">
                                <div className="h-14 w-14 rounded-2xl bg-primary/10 flex items-center justify-center text-primary">
                                    <ListChecks className="h-8 w-8"/>
                                </div>
                                <div>
                                    <CardTitle className="text-2xl font-black uppercase tracking-tight">Active User Registry</CardTitle>
                                    <CardDescription className="text-[10px] font-black uppercase tracking-widest text-slate-400">Real-time Cloud Terminal</CardDescription>
                                </div>
                            </div>
                            <div className="relative w-full sm:w-64">
                                <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                                <Input 
                                    placeholder="Search by Email..." 
                                    className="pl-10 h-10 bg-slate-50 border-none font-bold text-xs rounded-xl"
                                    value={searchTerm}
                                    onChange={e => setSearchTerm(e.target.value)}
                                />
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent className="p-0">
                        {loading ? (
                            <div className="p-20 flex justify-center"><Loader className="h-8 w-8"/></div>
                        ) : (
                            <div className="overflow-x-auto">
                                <Table>
                                    <TableHeader className="bg-slate-50">
                                        <TableRow>
                                            <TableHead className="font-black text-[10px] uppercase text-slate-500">USER ENTITY</TableHead>
                                            <TableHead className="text-center font-black text-[10px] uppercase text-slate-500">DEVICE CATEGORY</TableHead>
                                            <TableHead className="text-center font-black text-[10px] uppercase text-slate-500">SYSTEM STATUS</TableHead>
                                            <TableHead className="text-right font-black text-[10px] uppercase text-slate-500">MANAGE</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {filteredSessions.map((session: any) => (
                                            <TableRow key={session.id} className="hover:bg-primary/5 transition-colors border-slate-50">
                                                <TableCell>
                                                    <div className="flex items-center gap-3">
                                                        <div className="h-8 w-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-400">
                                                            <Mail className="h-4 w-4" />
                                                        </div>
                                                        <div className="flex flex-col">
                                                            <span className="font-black text-xs uppercase text-slate-800">{session.email}</span>
                                                            <span className="text-[9px] font-bold text-slate-400">Last Sync: {session.lastLogin ? format(parseISO(session.lastLogin), 'dd MMM, hh:mm a') : 'Never'}</span>
                                                        </div>
                                                    </div>
                                                </TableCell>
                                                <TableCell className="text-center">
                                                    <div className="flex flex-col items-center gap-1">
                                                        {getDeviceIcon(session.deviceType)}
                                                        <span className="text-[9px] font-black uppercase tracking-tighter text-slate-600">{session.deviceType || 'UNKNOWN'}</span>
                                                    </div>
                                                </TableCell>
                                                <TableCell className="text-center">
                                                    <Badge variant={session.status === 'Active' ? 'default' : 'secondary'} className="font-black text-[8px] uppercase h-5">
                                                        {session.status || 'INACTIVE'}
                                                    </Badge>
                                                </TableCell>
                                                <TableCell className="text-right">
                                                    <AlertDialog>
                                                        <AlertDialogTrigger asChild>
                                                            <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:bg-destructive/10 rounded-full">
                                                                <Trash2 className="h-4 w-4" />
                                                            </Button>
                                                        </AlertDialogTrigger>
                                                        <AlertDialogContent className="rounded-[2rem] border-none shadow-2xl">
                                                            <AlertDialogHeader>
                                                                <AlertDialogTitle className="font-black uppercase text-destructive tracking-tighter text-xl">Remove from tracking?</AlertDialogTitle>
                                                                <AlertDialogDescription className="font-bold text-slate-600 pt-2">
                                                                    Deleting <span className="text-slate-900">{session.email}</span> will stop all real-time device monitoring for this user.
                                                                </AlertDialogDescription>
                                                            </AlertDialogHeader>
                                                            <AlertDialogFooter>
                                                                <AlertDialogCancel className="font-bold rounded-xl">Cancel</AlertDialogCancel>
                                                                <AlertDialogAction onClick={() => handleRemoveUser(session.email)} className="bg-destructive font-black rounded-xl uppercase text-[10px]">DELETE ACCESS</AlertDialogAction>
                                                            </AlertDialogFooter>
                                                        </AlertDialogContent>
                                                    </AlertDialog>
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                        {filteredSessions.length === 0 && (
                                            <TableRow>
                                                <TableCell colSpan={4} className="text-center py-20 opacity-20 flex flex-col items-center">
                                                    <User className="h-12 w-12 mb-2" />
                                                    <p className="font-black uppercase tracking-widest text-xs">No users registered for tracking</p>
                                                </TableCell>
                                            </TableRow>
                                        )}
                                    </TableBody>
                                </Table>
                            </div>
                        )}
                    </CardContent>
                    <CardFooter className="bg-slate-50 border-t p-6 flex justify-center">
                        <p className="text-[10px] font-black uppercase text-slate-400 tracking-[0.5em]">Device Protocol Active | Real-time Auth Sync</p>
                    </CardFooter>
                </Card>
            </div>
        </div>
    );
}
