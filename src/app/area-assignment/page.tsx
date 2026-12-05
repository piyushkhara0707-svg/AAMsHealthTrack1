"use client";

import React, { useMemo, useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { 
    ArrowLeft, 
    MapPinned, 
    User, 
    Check, 
    X, 
    Search, 
    ChevronDown, 
    ListChecks, 
    Info, 
    Plus, 
    CheckSquare, 
    Square, 
    AlertCircle, 
    Users, 
    CheckCircle2, 
    Layers,
    UserCheck,
    ArrowRightLeft
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useAppContext } from '@/context/app-context';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import type { StaffMember, AshaWorker, Faliya } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';

type AllStaff = StaffMember | AshaWorker;

export default function AreaAssignmentPage() {
    const router = useRouter();
    const { settings, updateStaff, updateAshaWorkers, updateFaliyas } = useAppContext();
    const { toast } = useToast();

    const [staffSearchTerm, setStaffSearchTerm] = useState('');
    const [areaSearchTerm, setAreaSearchTerm] = useState('');
    const [selectedStaffId, setSelectedStaffId] = useState<string | null>(null);
    const [areaFilter, setAreaFilter] = useState<'all' | 'assigned' | 'unassigned'>('all');
    
    // Quick Add Area state
    const [isAddAreaOpen, setIsAddAreaOpen] = useState(false);
    const [newAreaName, setNewAreaName] = useState('');
    const [newAreaPopulation, setNewAreaPopulation] = useState('');

    const allStaff = useMemo<AllStaff[]>(() => [
        ...(settings.staff || []),
        ...(settings.ashaWorkers || [])
    ], [settings.staff, settings.ashaWorkers]);

    const faliyas = useMemo<Faliya[]>(() => settings.faliyas || [], [settings.faliyas]);

    // Auto-select first staff member if none selected and staff exist
    useEffect(() => {
        if (!selectedStaffId && allStaff.length > 0) {
            setSelectedStaffId(allStaff[0].id);
        }
    }, [allStaff, selectedStaffId]);

    const filteredStaff = useMemo(() => {
        if (!staffSearchTerm) return allStaff;
        return allStaff.filter(s => 
            s.name.toLowerCase().includes(staffSearchTerm.toLowerCase()) ||
            s.role.toLowerCase().includes(staffSearchTerm.toLowerCase())
        );
    }, [allStaff, staffSearchTerm]);

    const selectedStaff = useMemo(() => 
        allStaff.find(s => s.id === selectedStaffId) || null
    , [allStaff, selectedStaffId]);

    const currentAssignedAreaIds = useMemo(() => {
        if (!selectedStaff) return [];
        return selectedStaff.assignedAreas || (selectedStaff as any).assignedFaliyas || [];
    }, [selectedStaff]);

    const getAreaOwner = (faliyaId: string, role: string, currentStaffId: string) => {
        // Exclusive assignment reference for ASHA and ANM
        if (role !== 'ASHA' && role !== 'ANM') return null;
        const owner = allStaff.find(s => 
            s.id !== currentStaffId && 
            s.role === role && 
            ((s.assignedAreas || []).includes(faliyaId) || ((s as any).assignedFaliyas || []).includes(faliyaId))
        );
        return owner ? { id: owner.id, name: owner.name, role: owner.role } : null;
    };

    const handleToggleArea = (faliyaId: string, willAssign: boolean, reassignFromOther = false) => {
        if (!selectedStaffId || !selectedStaff) return;

        const currentAreas = selectedStaff.assignedAreas || (selectedStaff as any).assignedFaliyas || [];
        let newAreas: string[];
        if (willAssign) {
            newAreas = currentAreas.includes(faliyaId) ? currentAreas : [...currentAreas, faliyaId];
        } else {
            newAreas = currentAreas.filter((id: string) => id !== faliyaId);
        }

        // Apply updates
        if (willAssign && reassignFromOther) {
            // Remove from other staff of same role
            if (selectedStaff.role === 'ASHA') {
                updateAshaWorkers(prev => (prev || []).map(s => {
                    if (s.id !== selectedStaffId) {
                        const cur = s.assignedAreas || s.assignedFaliyas || [];
                        const cleaned = cur.filter(id => id !== faliyaId);
                        return { ...s, assignedAreas: cleaned, assignedFaliyas: cleaned };
                    }
                    return { ...s, assignedAreas: newAreas, assignedFaliyas: newAreas };
                }));
            } else {
                updateStaff(prev => (prev || []).map(s => {
                    if (s.id !== selectedStaffId && s.role === selectedStaff.role) {
                        const cur = s.assignedAreas || (s as any).assignedFaliyas || [];
                        const cleaned = cur.filter(id => id !== faliyaId);
                        return { ...s, assignedAreas: cleaned, assignedFaliyas: cleaned };
                    }
                    return s.id === selectedStaffId ? { ...s, assignedAreas: newAreas, assignedFaliyas: newAreas } : s;
                }));
            }
        } else {
            if (selectedStaff.role === 'ASHA') {
                updateAshaWorkers(prev => (prev || []).map(s => 
                    s.id === selectedStaffId 
                        ? { ...s, assignedAreas: newAreas, assignedFaliyas: newAreas } 
                        : s
                ));
            } else {
                updateStaff(prev => (prev || []).map(s => 
                    s.id === selectedStaffId 
                        ? { ...s, assignedAreas: newAreas, assignedFaliyas: newAreas } 
                        : s
                ));
            }
        }

        const faliya = faliyas.find(f => f.id === faliyaId);
        const areaName = faliya ? faliya.name : 'Area';
        if (willAssign) {
            toast({
                title: "Area Allocated",
                description: `${areaName} assigned to ${selectedStaff.name}.`,
            });
        } else {
            toast({
                title: "Area Removed",
                description: `${areaName} removed from ${selectedStaff.name}.`,
            });
        }
    };

    const handleSelectAllFiltered = () => {
        if (!selectedStaffId || !selectedStaff) return;
        const currentAreas = new Set(currentAssignedAreaIds);
        filteredFaliyas.forEach(f => currentAreas.add(f.id));
        const newAreas = Array.from(currentAreas);

        if (selectedStaff.role === 'ASHA') {
            updateAshaWorkers(prev => (prev || []).map(s => s.id === selectedStaffId ? { ...s, assignedAreas: newAreas, assignedFaliyas: newAreas } : s));
        } else {
            updateStaff(prev => (prev || []).map(s => s.id === selectedStaffId ? { ...s, assignedAreas: newAreas, assignedFaliyas: newAreas } : s));
        }
        toast({ title: "Updated", description: `All selected areas assigned to ${selectedStaff.name}.` });
    };

    const handleClearAllAssignments = () => {
        if (!selectedStaffId || !selectedStaff) return;
        if (selectedStaff.role === 'ASHA') {
            updateAshaWorkers(prev => (prev || []).map(s => s.id === selectedStaffId ? { ...s, assignedAreas: [], assignedFaliyas: [] } : s));
        } else {
            updateStaff(prev => (prev || []).map(s => s.id === selectedStaffId ? { ...s, assignedAreas: [], assignedFaliyas: [] } : s));
        }
        toast({ title: "Cleared", description: `All area allocations cleared for ${selectedStaff.name}.` });
    };

    const handleAddNewArea = () => {
        const trimmed = newAreaName.trim();
        if (!trimmed) {
            toast({ variant: 'destructive', title: 'Name Required', description: 'Please enter a valid Faliya/Area name.' });
            return;
        }

        const exists = faliyas.some(f => f.name.toLowerCase() === trimmed.toLowerCase());
        if (exists) {
            toast({ variant: 'destructive', title: 'Already Exists', description: 'This Faliya name already exists in the system.' });
            return;
        }

        const newId = `faliya-${Date.now()}`;
        const popNum = parseInt(newAreaPopulation) || 0;
        const newFaliyaObj: Faliya = {
            id: newId,
            name: trimmed,
            malePopulation: Math.round(popNum / 2),
            femalePopulation: Math.round(popNum / 2),
        };

        updateFaliyas(prev => [...(prev || []), newFaliyaObj]);
        setNewAreaName('');
        setNewAreaPopulation('');
        setIsAddAreaOpen(false);

        // Automatically assign newly created area to current staff
        if (selectedStaffId && selectedStaff) {
            handleToggleArea(newId, true);
        }

        toast({ title: "Area Created & Assigned", description: `${trimmed} created and allocated to ${selectedStaff?.name}.` });
    };

    // Filtered areas based on search and tab filter
    const filteredFaliyas = useMemo(() => {
        return faliyas.filter(f => {
            const matchesSearch = f.name.toLowerCase().includes(areaSearchTerm.toLowerCase());
            if (!matchesSearch) return false;

            const isAssigned = currentAssignedAreaIds.includes(f.id);
            if (areaFilter === 'assigned') return isAssigned;
            if (areaFilter === 'unassigned') return !isAssigned;
            return true;
        });
    }, [faliyas, areaSearchTerm, areaFilter, currentAssignedAreaIds]);

    const totalAssignedUniqueAreas = useMemo(() => {
        const set = new Set<string>();
        allStaff.forEach(s => {
            const areas = s.assignedAreas || (s as any).assignedFaliyas || [];
            areas.forEach((a: string) => set.add(a));
        });
        return set.size;
    }, [allStaff]);

    return (
        <div className="flex-1 space-y-6 p-4 md:p-8 pt-6 bg-slate-50/50 overflow-x-hidden max-w-full min-h-screen">
            {/* Header Section */}
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                    <Button variant="default" size="lg" className="h-12 w-12 p-0 shadow-lg" onClick={() => router.back()}>
                        <ArrowLeft className="h-6 w-6" />
                    </Button>
                    <div>
                        <h2 className="text-3xl font-black tracking-tighter uppercase text-slate-800 flex items-center gap-3">
                            <MapPinned className="text-primary h-8 w-8"/> Area Assignment
                        </h2>
                        <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest opacity-70">
                            Faliya & Territorial Allocation Registry
                        </p>
                    </div>
                </div>

                {/* Quick Add Area & Stats */}
                <div className="flex items-center gap-3 flex-wrap">
                    <div className="flex items-center gap-2 bg-white px-4 py-2 rounded-2xl shadow-sm border text-xs font-bold text-slate-700">
                        <Users className="h-4 w-4 text-primary" />
                        <span>{allStaff.length} Staff</span>
                        <Separator orientation="vertical" className="h-4" />
                        <Layers className="h-4 w-4 text-blue-600" />
                        <span>{faliyas.length} Areas</span>
                        <Separator orientation="vertical" className="h-4" />
                        <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                        <span>{totalAssignedUniqueAreas} Allocated</span>
                    </div>

                    <Dialog open={isAddAreaOpen} onOpenChange={setIsAddAreaOpen}>
                        <DialogTrigger asChild>
                            <Button className="h-11 px-4 font-black uppercase text-xs rounded-xl shadow-md gap-2">
                                <Plus className="h-4 w-4" /> Add New Area
                            </Button>
                        </DialogTrigger>
                        <DialogContent className="rounded-2xl max-w-md">
                            <DialogHeader>
                                <DialogTitle className="text-lg font-black uppercase tracking-tight flex items-center gap-2">
                                    <MapPinned className="h-5 w-5 text-primary" /> Register New Faliya / Area
                                </DialogTitle>
                                <DialogDescription className="text-xs font-medium">
                                    Add a new area name to the register. It will be immediately available to choose and assign to staff members.
                                </DialogDescription>
                            </DialogHeader>
                            <div className="space-y-4 py-2">
                                <div className="space-y-1.5">
                                    <Label className="text-xs font-bold uppercase tracking-tight">Faliya / Area Name *</Label>
                                    <Input 
                                        placeholder="e.g. Patel Faliya, Main Bazar, Station Road" 
                                        value={newAreaName}
                                        onChange={(e) => setNewAreaName(e.target.value)}
                                        className="h-11 font-bold"
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <Label className="text-xs font-bold uppercase tracking-tight">Estimated Population (Optional)</Label>
                                    <Input 
                                        type="number"
                                        placeholder="e.g. 450" 
                                        value={newAreaPopulation}
                                        onChange={(e) => setNewAreaPopulation(e.target.value)}
                                        className="h-11 font-bold"
                                    />
                                </div>
                            </div>
                            <DialogFooter className="gap-2">
                                <Button variant="ghost" onClick={() => setIsAddAreaOpen(false)} className="font-bold text-xs uppercase">
                                    Cancel
                                </Button>
                                <Button onClick={handleAddNewArea} className="font-black text-xs uppercase">
                                    Save & Assign Area
                                </Button>
                            </DialogFooter>
                        </DialogContent>
                    </Dialog>
                </div>
            </div>

            {/* Mobile / Quick Staff Selector Bar */}
            <div className="lg:hidden bg-white p-4 rounded-2xl shadow-md border space-y-2">
                <Label className="text-[10px] font-black uppercase tracking-wider text-slate-500">Select Staff Member</Label>
                <Select value={selectedStaffId || ''} onValueChange={setSelectedStaffId}>
                    <SelectTrigger className="h-12 font-bold text-xs uppercase">
                        <SelectValue placeholder="Choose Staff to Assign Areas" />
                    </SelectTrigger>
                    <SelectContent className="max-h-60 rounded-xl">
                        {allStaff.map(s => (
                            <SelectItem key={s.id} value={s.id} className="font-bold text-xs uppercase">
                                {s.name} ({s.role}) - {(s.assignedAreas || (s as any).assignedFaliyas || []).length} Areas
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>

            {/* Main Layout Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Staff Selection Sidebar */}
                <div className="lg:col-span-4 space-y-4">
                    <Card className="border-none shadow-xl rounded-2xl overflow-hidden bg-white">
                        <CardHeader className="bg-slate-800 text-white p-4">
                            <div className="flex items-center justify-between">
                                <CardTitle className="text-sm font-black uppercase tracking-tight flex items-center gap-2">
                                    <UserCheck className="h-4 w-4 text-primary" /> Health Team Staff
                                </CardTitle>
                                <Badge variant="secondary" className="font-black text-[9px] uppercase px-2 py-0.5">
                                    {allStaff.length} Members
                                </Badge>
                            </div>
                            <div className="relative mt-3">
                                <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
                                <Input 
                                    placeholder="Search name or role (ANM, CHO, ASHA)..." 
                                    className="pl-8 h-9 bg-slate-700/80 border-none text-white text-xs font-bold placeholder:text-slate-400 focus-visible:ring-1 focus-visible:ring-primary"
                                    value={staffSearchTerm}
                                    onChange={(e) => setStaffSearchTerm(e.target.value)}
                                />
                            </div>
                        </CardHeader>
                        <CardContent className="p-0">
                            <ScrollArea className="h-[calc(100vh-320px)]">
                                <div className="divide-y divide-slate-100">
                                    {filteredStaff.length > 0 ? (
                                        filteredStaff.map(staff => {
                                            const assignedCount = (staff.assignedAreas || (staff as any).assignedFaliyas || []).length;
                                            const isSelected = selectedStaffId === staff.id;
                                            return (
                                                <div 
                                                    key={staff.id} 
                                                    className={cn(
                                                        "p-4 cursor-pointer transition-all hover:bg-primary/5 flex items-center justify-between group",
                                                        isSelected ? "bg-primary/10 border-l-4 border-primary shadow-inner" : "border-l-4 border-transparent"
                                                    )}
                                                    onClick={() => setSelectedStaffId(staff.id)}
                                                >
                                                    <div className="flex items-center gap-3">
                                                        <div className={cn(
                                                            "h-9 w-9 rounded-full flex items-center justify-center font-black text-xs transition-colors",
                                                            isSelected ? "bg-primary text-white" : "bg-slate-100 text-slate-500 group-hover:bg-primary/20 group-hover:text-primary"
                                                        )}>
                                                            {staff.role}
                                                        </div>
                                                        <div>
                                                            <p className="font-black text-xs text-slate-800 uppercase leading-none">{staff.name}</p>
                                                            <p className="text-[10px] font-bold text-muted-foreground mt-1 uppercase tracking-tighter">
                                                                {staff.role}
                                                            </p>
                                                        </div>
                                                    </div>
                                                    <Badge 
                                                        variant={assignedCount > 0 ? "default" : "outline"} 
                                                        className={cn(
                                                            "h-6 text-[9px] font-black uppercase px-2.5 rounded-lg",
                                                            assignedCount > 0 ? "bg-emerald-600 hover:bg-emerald-700 text-white" : "text-slate-400 border-slate-200"
                                                        )}
                                                    >
                                                        {assignedCount} {assignedCount === 1 ? 'Area' : 'Areas'}
                                                    </Badge>
                                                </div>
                                            );
                                        })
                                    ) : (
                                        <div className="py-12 text-center text-xs font-bold text-slate-400 uppercase">
                                            No staff found matching search
                                        </div>
                                    )}
                                </div>
                            </ScrollArea>
                        </CardContent>
                    </Card>
                </div>

                {/* Assignment Workspace */}
                <div className="lg:col-span-8">
                    {selectedStaff ? (
                        <Card className="border-none shadow-2xl rounded-3xl overflow-hidden bg-white min-h-[calc(100vh-250px)] flex flex-col justify-between">
                            {/* Staff banner */}
                            <div>
                                <CardHeader className="bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 text-white p-6 sm:p-8">
                                    <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
                                        <div className="space-y-1">
                                            <div className="flex items-center gap-2">
                                                <Badge className="bg-primary/80 text-white border-none font-black text-[9px] uppercase tracking-widest px-2.5 py-0.5">
                                                    ACTIVE ASSIGNMENT TARGET
                                                </Badge>
                                                <Badge variant="outline" className="text-white border-white/30 font-bold text-[9px] uppercase">
                                                    ROLE: {selectedStaff.role}
                                                </Badge>
                                            </div>
                                            <h3 className="text-2xl sm:text-3xl font-black uppercase tracking-tight text-white leading-tight">
                                                {selectedStaff.name}
                                            </h3>
                                            <p className="text-xs font-bold text-slate-300 tracking-wider">
                                                {currentAssignedAreaIds.length} {currentAssignedAreaIds.length === 1 ? 'Area' : 'Areas'} currently allocated to this personnel
                                            </p>
                                        </div>

                                        <div className="flex items-center gap-2 self-start sm:self-center">
                                            <Button 
                                                variant="outline" 
                                                size="sm" 
                                                className="bg-white/10 hover:bg-white/20 text-white border-white/20 text-xs font-black uppercase h-9 rounded-xl"
                                                onClick={handleClearAllAssignments}
                                                disabled={currentAssignedAreaIds.length === 0}
                                            >
                                                Clear All
                                            </Button>
                                            <Button 
                                                size="sm" 
                                                className="bg-primary text-white hover:bg-primary/90 text-xs font-black uppercase h-9 rounded-xl shadow-lg"
                                                onClick={handleSelectAllFiltered}
                                                disabled={filteredFaliyas.length === 0}
                                            >
                                                Select All
                                            </Button>
                                        </div>
                                    </div>
                                </CardHeader>

                                <CardContent className="p-6 sm:p-8 space-y-6">
                                    {/* Selected Areas Summary Bar */}
                                    <div className="space-y-2">
                                        <div className="flex items-center justify-between">
                                            <h4 className="font-black text-[10px] uppercase tracking-[0.2em] text-slate-400 flex items-center gap-1.5">
                                                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                                                Currently Assigned Areas ({currentAssignedAreaIds.length})
                                            </h4>
                                            <span className="text-[9px] font-bold text-slate-400 uppercase">
                                                Click "X" to remove an area
                                            </span>
                                        </div>

                                        <div className="flex flex-wrap gap-2 min-h-12 p-3 bg-slate-50 rounded-2xl border-2 border-dashed border-slate-200">
                                            {currentAssignedAreaIds.length > 0 ? (
                                                currentAssignedAreaIds.map((faliyaId: string) => {
                                                    const faliya = faliyas.find(f => f.id === faliyaId);
                                                    return (
                                                        <Badge 
                                                            key={faliyaId} 
                                                            variant="secondary" 
                                                            className="bg-primary/10 text-primary border border-primary/20 px-3 py-1.5 rounded-xl font-black text-xs flex items-center gap-2 shadow-sm transition-all hover:bg-primary/15"
                                                        >
                                                            <span>{faliya?.name || 'Unknown Faliya'}</span>
                                                            <button 
                                                                type="button"
                                                                className="h-4 w-4 rounded-full flex items-center justify-center text-primary/70 hover:text-destructive hover:bg-white transition-colors"
                                                                onClick={(e) => {
                                                                    e.stopPropagation();
                                                                    handleToggleArea(faliyaId, false);
                                                                }}
                                                                title="Remove Area"
                                                            >
                                                                <X className="h-3 w-3" />
                                                            </button>
                                                        </Badge>
                                                    );
                                                })
                                            ) : (
                                                <div className="w-full py-2 flex items-center justify-center gap-2 text-slate-400 text-xs font-bold uppercase tracking-wider">
                                                    <Info className="h-4 w-4" /> No areas chosen yet. Click on any area below to assign it.
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    {/* Area Search and Filter Controls */}
                                    <div className="space-y-4 pt-2">
                                        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                                            <div className="relative flex-1">
                                                <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                                                <Input 
                                                    placeholder="Search available areas / faliyas..."
                                                    value={areaSearchTerm}
                                                    onChange={(e) => setAreaSearchTerm(e.target.value)}
                                                    className="pl-9 h-11 font-bold text-xs rounded-xl border-slate-200 bg-white"
                                                />
                                            </div>

                                            <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl self-start sm:self-center">
                                                <Button 
                                                    size="sm" 
                                                    variant={areaFilter === 'all' ? 'default' : 'ghost'} 
                                                    className="h-8 text-[10px] font-black uppercase rounded-lg px-3"
                                                    onClick={() => setAreaFilter('all')}
                                                >
                                                    All ({faliyas.length})
                                                </Button>
                                                <Button 
                                                    size="sm" 
                                                    variant={areaFilter === 'assigned' ? 'default' : 'ghost'} 
                                                    className="h-8 text-[10px] font-black uppercase rounded-lg px-3"
                                                    onClick={() => setAreaFilter('assigned')}
                                                >
                                                    Assigned ({currentAssignedAreaIds.length})
                                                </Button>
                                                <Button 
                                                    size="sm" 
                                                    variant={areaFilter === 'unassigned' ? 'default' : 'ghost'} 
                                                    className="h-8 text-[10px] font-black uppercase rounded-lg px-3"
                                                    onClick={() => setAreaFilter('unassigned')}
                                                >
                                                    Available ({faliyas.length - currentAssignedAreaIds.length})
                                                </Button>
                                            </div>
                                        </div>

                                        {/* Area Selection Grid / Cards */}
                                        <div className="space-y-3">
                                            <div className="flex items-center justify-between">
                                                <Label className="font-black text-[10px] uppercase tracking-wider text-slate-500">
                                                    Choose Areas to Assign (Click card to toggle)
                                                </Label>
                                                <span className="text-[10px] font-bold text-primary">
                                                    Showing {filteredFaliyas.length} areas
                                                </span>
                                            </div>

                                            {faliyas.length === 0 ? (
                                                <div className="p-8 rounded-2xl bg-amber-50/60 border-2 border-dashed border-amber-200 text-center space-y-3">
                                                    <AlertCircle className="h-8 w-8 text-amber-600 mx-auto" />
                                                    <div>
                                                        <h5 className="font-black text-sm uppercase text-amber-900">No Areas Registered in System</h5>
                                                        <p className="text-xs font-medium text-amber-700 mt-1 max-w-md mx-auto">
                                                            Currently there are no faliyas or areas saved. Click the button below to add your first area!
                                                        </p>
                                                    </div>
                                                    <Button 
                                                        onClick={() => setIsAddAreaOpen(true)}
                                                        className="h-10 px-6 font-black uppercase text-xs rounded-xl bg-amber-600 hover:bg-amber-700 text-white"
                                                    >
                                                        <Plus className="h-4 w-4 mr-2" /> Add Your First Area Now
                                                    </Button>
                                                </div>
                                            ) : filteredFaliyas.length === 0 ? (
                                                <div className="p-8 rounded-2xl bg-slate-50 border-2 border-dashed border-slate-200 text-center space-y-2">
                                                    <Info className="h-6 w-6 text-slate-400 mx-auto" />
                                                    <p className="text-xs font-bold text-slate-500 uppercase">
                                                        No areas match your current search/filter.
                                                    </p>
                                                    <Button 
                                                        variant="ghost" 
                                                        size="sm" 
                                                        onClick={() => { setAreaSearchTerm(''); setAreaFilter('all'); }} 
                                                        className="text-xs font-bold text-primary uppercase"
                                                    >
                                                        Reset Filters
                                                    </Button>
                                                </div>
                                            ) : (
                                                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
                                                    {filteredFaliyas.map(faliya => {
                                                        const isAssigned = currentAssignedAreaIds.includes(faliya.id);
                                                        const takenBy = getAreaOwner(faliya.id, selectedStaff.role, selectedStaff.id);
                                                        
                                                        return (
                                                            <div 
                                                                key={faliya.id}
                                                                onClick={() => {
                                                                    if (takenBy && !isAssigned) {
                                                                        // Prompt or allow reassign
                                                                        handleToggleArea(faliya.id, true, true);
                                                                    } else {
                                                                        handleToggleArea(faliya.id, !isAssigned);
                                                                    }
                                                                }}
                                                                className={cn(
                                                                    "group relative p-3.5 rounded-2xl border-2 transition-all cursor-pointer flex items-start gap-3 select-none",
                                                                    isAssigned 
                                                                        ? "bg-primary/5 border-primary shadow-sm" 
                                                                        : takenBy 
                                                                            ? "bg-slate-50/80 border-slate-200 hover:border-amber-400 hover:bg-amber-50/30" 
                                                                            : "bg-white border-slate-200 hover:border-primary/50 hover:bg-slate-50/50 hover:shadow-md"
                                                                )}
                                                            >
                                                                {/* Custom checkbox box */}
                                                                <div className={cn(
                                                                    "h-5 w-5 rounded-lg flex items-center justify-center border-2 mt-0.5 transition-colors shrink-0",
                                                                    isAssigned 
                                                                        ? "bg-primary border-primary text-white" 
                                                                        : "border-slate-300 bg-white group-hover:border-primary"
                                                                )}>
                                                                    {isAssigned && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                                                                </div>

                                                                {/* Area content */}
                                                                <div className="flex-1 min-w-0">
                                                                    <div className="flex items-center justify-between gap-1">
                                                                        <p className={cn(
                                                                            "font-black text-xs uppercase tracking-tight truncate",
                                                                            isAssigned ? "text-primary" : "text-slate-800"
                                                                        )}>
                                                                            {faliya.name}
                                                                        </p>
                                                                        {isAssigned && (
                                                                            <Badge className="bg-emerald-600 text-white font-black text-[8px] uppercase px-1.5 py-0 h-4">
                                                                                ALLOCATED
                                                                            </Badge>
                                                                        )}
                                                                    </div>

                                                                    {/* Population info */}
                                                                    {(faliya.malePopulation || faliya.femalePopulation) ? (
                                                                        <p className="text-[9px] font-bold text-slate-400 uppercase mt-0.5">
                                                                            Pop: {(faliya.malePopulation || 0) + (faliya.femalePopulation || 0)}
                                                                        </p>
                                                                    ) : null}

                                                                    {/* Already assigned to someone else warning */}
                                                                    {takenBy && !isAssigned && (
                                                                        <div className="mt-1.5 flex items-center justify-between gap-1 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-md">
                                                                            <span className="text-[8px] font-bold text-amber-800 uppercase truncate">
                                                                                With: {takenBy.name}
                                                                            </span>
                                                                            <span className="text-[8px] font-black text-amber-700 uppercase underline flex items-center gap-0.5 shrink-0">
                                                                                <ArrowRightLeft className="h-2.5 w-2.5" /> Reassign
                                                                            </span>
                                                                        </div>
                                                                    )}
                                                                </div>
                                                            </div>
                                                        );
                                                    })}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </CardContent>
                            </div>

                            {/* Footer */}
                            <CardFooter className="bg-slate-50 border-t p-6 flex flex-col sm:flex-row justify-between items-center gap-3">
                                <div className="flex items-center gap-2 text-slate-500 text-xs font-bold">
                                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                                    <span>Changes are saved automatically to the cloud & local registry.</span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <Button 
                                        variant="outline" 
                                        onClick={() => setIsAddAreaOpen(true)}
                                        className="font-bold text-xs uppercase h-10 rounded-xl"
                                    >
                                        <Plus className="h-3.5 w-3.5 mr-1" /> New Area
                                    </Button>
                                    <Button 
                                        onClick={() => router.push('/staff-biodata')}
                                        className="font-black text-xs uppercase h-10 rounded-xl px-5 shadow-md"
                                    >
                                        View Staff Biodata
                                    </Button>
                                </div>
                            </CardFooter>
                        </Card>
                    ) : (
                        <div className="flex flex-col items-center justify-center h-[calc(100vh-250px)] bg-white rounded-3xl border-2 border-dashed border-slate-200 p-8 text-center">
                            <MapPinned className="h-16 w-16 mb-4 text-slate-300 animate-pulse" />
                            <h4 className="font-black text-xl uppercase tracking-tight text-slate-700">
                                Select Staff to Begin Allocation
                            </h4>
                            <p className="text-xs font-bold text-slate-400 mt-1 max-w-sm">
                                Choose a staff member from the left directory to allocate faliyas and review assigned territorial areas.
                            </p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
