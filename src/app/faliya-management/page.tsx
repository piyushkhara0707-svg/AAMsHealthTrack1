"use client";

import React, { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ArrowLeft, PlusCircle, Trash2, Edit, Save, Search, Map, Users, TrendingUp, TrendingDown, X } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useAppContext } from '@/context/app-context';
import { useToast } from '@/hooks/use-toast';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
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

export default function FaliyaManagementPage() {
    const router = useRouter();
    const { settings, updateFaliyas } = useAppContext();
    const { toast } = useToast();
    
    const [newFaliya, setNewFaliya] = useState('');
    const [searchTerm, setSearchTerm] = useState('');
    const [editingFaliyaId, setEditingFaliyaId] = useState<string | null>(null);

    const faliyas = useMemo(() => settings.faliyas || [], [settings.faliyas]);

    const filteredFaliyas = useMemo(() => {
        if (!searchTerm) return faliyas;
        return faliyas.filter(f => f.name.toLowerCase().includes(searchTerm.toLowerCase()));
    }, [faliyas, searchTerm]);

    const stats = useMemo(() => {
        return faliyas.reduce((acc, f) => {
            acc.male += f.malePopulation || 0;
            acc.female += f.femalePopulation || 0;
            acc.total += (f.malePopulation || 0) + (f.femalePopulation || 0);
            return acc;
        }, { male: 0, female: 0, total: 0 });
    }, [faliyas]);

    const handleAddFaliya = () => {
        if (!newFaliya.trim()) return;
        
        const exists = faliyas.some(f => f.name.toLowerCase() === newFaliya.trim().toLowerCase());
        if (exists) {
            toast({ variant: 'destructive', title: 'Already Exists', description: 'This Faliya name is already in the list.' });
            return;
        }

        const newList = [...faliyas, { 
            id: `faliya-${Date.now()}`, 
            name: newFaliya.trim(), 
            malePopulation: 0, 
            femalePopulation: 0 
        }];
        
        updateFaliyas(newList);
        setNewFaliya('');
        toast({ title: 'Faliya Added', description: `${newFaliya.trim()} has been added to the register.` });
    };

    const handleDeleteFaliya = (id: string, name: string) => {
        const newList = faliyas.filter(f => f.id !== id);
        updateFaliyas(newList);
        toast({ title: 'Faliya Removed', description: `${name} has been deleted.`, variant: 'destructive' });
    };

    const handlePopulationChange = (id: string, field: 'malePopulation' | 'femalePopulation', value: string) => {
        const numValue = parseInt(value) || 0;
        const newList = faliyas.map(f => f.id === id ? { ...f, [field]: numValue } : f);
        updateFaliyas(newList);
    };

    return (
        <div className="flex-1 space-y-6 p-4 md:p-8 pt-6 bg-slate-50/30 min-h-screen">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                    <Button variant="default" size="lg" className="h-12 w-12 p-0 shadow-lg" onClick={() => router.back()}>
                        <ArrowLeft className="h-6 w-6" />
                    </Button>
                    <div>
                        <h2 className="text-3xl font-black tracking-tighter uppercase text-slate-800 flex items-center gap-3">
                            <Map className="text-primary h-8 w-8"/> Faliya Management
                        </h2>
                        <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.3em] opacity-60">Regional Boundary & Population Registry</p>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <Card className="border-none shadow-xl rounded-3xl bg-primary text-primary-foreground overflow-hidden relative">
                    <div className="absolute top-0 right-0 p-8 opacity-10"><Users className="h-24 w-24"/></div>
                    <CardHeader className="pb-2">
                        <p className="text-[10px] font-black uppercase tracking-widest opacity-70">Grand Total Population</p>
                        <CardTitle className="text-4xl font-black tracking-tighter">{stats.total.toLocaleString()}</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="flex gap-4 pt-2">
                            <div><p className="text-[10px] font-bold uppercase opacity-60">Male</p><p className="font-black">{stats.male.toLocaleString()}</p></div>
                            <div className="w-px bg-white/20 h-8 self-center"/>
                            <div><p className="text-[10px] font-bold uppercase opacity-60">Female</p><p className="font-black">{stats.female.toLocaleString()}</p></div>
                        </div>
                    </CardContent>
                </Card>

                <Card className="md:col-span-2 border-none shadow-xl rounded-3xl bg-white flex flex-col justify-center p-6">
                    <div className="flex flex-col sm:flex-row gap-4">
                        <div className="flex-grow space-y-1.5">
                            <Label className="text-[10px] font-black uppercase text-slate-500 ml-1">New Faliya Name</Label>
                            <Input 
                                value={newFaliya} 
                                onChange={e => setNewFaliya(e.target.value)} 
                                placeholder="Enter area name..."
                                className="h-12 border-2 border-slate-100 font-bold text-lg rounded-2xl focus:border-primary transition-all"
                                onKeyDown={e => e.key === 'Enter' && handleAddFaliya()}
                            />
                        </div>
                        <Button 
                            onClick={handleAddFaliya} 
                            className="h-12 px-8 rounded-2xl font-black uppercase tracking-widest shadow-lg shadow-primary/20 self-end w-full sm:w-auto"
                        >
                            <PlusCircle className="mr-2 h-5 w-5"/> ADD AREA
                        </Button>
                    </div>
                </Card>
            </div>

            <Card className="border-none shadow-2xl rounded-[2.5rem] overflow-hidden bg-white">
                <CardHeader className="bg-slate-800 text-white p-8">
                    <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
                        <div>
                            <CardTitle className="text-xl font-black uppercase tracking-tight">Regional Index</CardTitle>
                            <CardDescription className="text-slate-400 font-bold uppercase text-[10px] tracking-widest mt-1">Manage individual faliya data and demographics</CardDescription>
                        </div>
                        <div className="relative w-full md:w-72">
                            <Search className="absolute left-3 top-3.5 h-4 w-4 text-slate-500" />
                            <Input 
                                placeholder="Search areas..." 
                                className="pl-10 h-11 bg-slate-700/50 border-none text-white font-bold text-xs rounded-xl placeholder:text-slate-500"
                                value={searchTerm}
                                onChange={e => setSearchTerm(e.target.value)}
                            />
                        </div>
                    </div>
                </CardHeader>
                <CardContent className="p-8">
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        {filteredFaliyas.length > 0 ? filteredFaliyas.map(faliya => (
                            <Card key={faliya.id} className="border-2 border-slate-50 shadow-sm rounded-3xl overflow-hidden group hover:border-primary/20 transition-all">
                                <div className="p-6">
                                    <div className="flex justify-between items-start mb-6">
                                        <div className="flex items-center gap-3">
                                            <div className="h-10 w-10 rounded-2xl bg-primary/10 flex items-center justify-center text-primary group-hover:bg-primary group-hover:text-white transition-colors">
                                                <Map className="h-5 w-5"/>
                                            </div>
                                            <div>
                                                <h4 className="font-black text-lg uppercase tracking-tight text-slate-800">{faliya.name}</h4>
                                                <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Region ID: {faliya.id.split('-').pop()}</p>
                                            </div>
                                        </div>
                                        <div className="flex gap-1">
                                            <Button 
                                                variant="ghost" 
                                                size="icon" 
                                                className="h-8 w-8 rounded-full text-blue-600 hover:bg-blue-50"
                                                onClick={() => setEditingFaliyaId(editingFaliyaId === faliya.id ? null : faliya.id)}
                                            >
                                                {editingFaliyaId === faliya.id ? <X className="h-4 w-4"/> : <Edit className="h-4 w-4"/>}
                                            </Button>
                                            <AlertDialog>
                                                <AlertDialogTrigger asChild>
                                                    <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full text-destructive hover:bg-destructive/5"><Trash2 className="h-4 w-4"/></Button>
                                                </AlertDialogTrigger>
                                                <AlertDialogContent className="rounded-3xl border-none shadow-2xl">
                                                    <AlertDialogHeader>
                                                        <AlertDialogTitle className="font-black uppercase tracking-tighter text-destructive text-xl">Delete Area?</AlertDialogTitle>
                                                        <AlertDialogDescription className="font-bold text-slate-600 pt-2">
                                                            Removing <span className="text-slate-900">{faliya.name}</span> will affect all reports linked to this area. This action cannot be undone.
                                                        </AlertDialogDescription>
                                                    </AlertDialogHeader>
                                                    <AlertDialogFooter>
                                                        <AlertDialogCancel className="font-bold rounded-xl">Cancel</AlertDialogCancel>
                                                        <AlertDialogAction onClick={() => handleDeleteFaliya(faliya.id, faliya.name)} className="bg-destructive font-black rounded-xl uppercase text-[10px] tracking-widest">CONFIRM DELETE</AlertDialogAction>
                                                    </AlertDialogFooter>
                                                </AlertDialogContent>
                                            </AlertDialog>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-2 gap-6 bg-slate-50 p-4 rounded-2xl shadow-inner mb-4">
                                        <div className="space-y-1">
                                            <div className="flex justify-between items-center px-1">
                                                <Label className="text-[9px] font-black uppercase text-slate-400">Male Pop.</Label>
                                                <TrendingUp className="h-3 w-3 text-green-500 opacity-50"/>
                                            </div>
                                            {editingFaliyaId === faliya.id ? (
                                                <Input 
                                                    type="number" 
                                                    value={faliya.malePopulation} 
                                                    onChange={e => handlePopulationChange(faliya.id, 'malePopulation', e.target.value)}
                                                    className="h-10 font-black text-primary border-primary/20 bg-white"
                                                />
                                            ) : (
                                                <p className="text-2xl font-black text-slate-800 tracking-tighter ml-1">{faliya.malePopulation || 0}</p>
                                            )}
                                        </div>
                                        <div className="space-y-1">
                                            <div className="flex justify-between items-center px-1">
                                                <Label className="text-[9px] font-black uppercase text-slate-500">Female Pop.</Label>
                                                <TrendingDown className="h-3 w-3 text-rose-500 opacity-50"/>
                                            </div>
                                            {editingFaliyaId === faliya.id ? (
                                                <Input 
                                                    type="number" 
                                                    value={faliya.femalePopulation} 
                                                    onChange={e => handlePopulationChange(faliya.id, 'femalePopulation', e.target.value)}
                                                    className="h-10 font-black text-primary border-primary/20 bg-white"
                                                />
                                            ) : (
                                                <p className="text-2xl font-black text-slate-800 tracking-tighter ml-1">{faliya.femalePopulation || 0}</p>
                                            )}
                                        </div>
                                    </div>

                                    <div className="space-y-2">
                                        <div className="flex justify-between items-center text-[9px] font-black uppercase tracking-widest text-slate-400 px-1">
                                            <span>Population Density Balance</span>
                                            <span className="text-slate-800">Total: {((faliya.malePopulation || 0) + (faliya.femalePopulation || 0)).toLocaleString()}</span>
                                        </div>
                                        <Progress value={((faliya.malePopulation || 0) / (((faliya.malePopulation || 0) + (faliya.femalePopulation || 0)) || 1)) * 100} className="h-1.5 bg-slate-200" />
                                    </div>
                                </div>
                                {editingFaliyaId === faliya.id && (
                                    <div className="bg-primary/5 p-3 flex justify-center border-t border-primary/10">
                                        <Button size="sm" className="font-black text-[10px] uppercase h-7 px-6 rounded-lg" onClick={() => setEditingFaliyaId(null)}><Save className="mr-1.5 h-3 w-3"/>Commit Changes</Button>
                                    </div>
                                )}
                            </Card>
                        )) : (
                            <div className="col-span-full py-20 text-center flex flex-col items-center opacity-30">
                                <Search className="h-16 w-16 mb-4" />
                                <p className="font-black text-xl uppercase tracking-tighter">No Regional Matches Found</p>
                            </div>
                        )}
                    </div>
                </CardContent>
                <CardFooter className="bg-slate-50 border-t p-6 flex justify-center">
                    <p className="text-[10px] font-black uppercase text-slate-400 tracking-[0.5em]">AAM Regional Demographics Protocol Active</p>
                </CardFooter>
            </Card>
        </div>
    );
}
