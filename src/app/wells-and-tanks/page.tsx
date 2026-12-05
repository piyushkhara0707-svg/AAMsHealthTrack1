

"use client";

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { ArrowLeft, PlusCircle, Trash2, Edit, Eye, Droplet, User, Home, QrCode, Upload, Camera, FolderOpen, Download, FileText, FileSpreadsheet, MoreHorizontal, Search, Save, FileDown } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useToast } from '@/hooks/use-toast';
import type { Well, WaterTank, Faliya } from '@/lib/types';
import { Loader } from '@/components/loader';
import { Dialog, DialogContent, DialogHeader, DialogTitle as DialogTitleModal, DialogFooter } from '@/components/ui/dialog';
import Image from 'next/image';
import { Progress } from '@/components/ui/progress';
import imageCompression from 'browser-image-compression';
import { Textarea } from '@/components/ui/textarea';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import * as XLSX from 'xlsx';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { useTrash } from '@/hooks/use-trash';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAppContext } from '@/context/app-context';
import SetupScreen from '@/components/setup-screen';


const WellForm = ({ onSave, onCancel, wellToEdit, canEdit, allFaliyas }: { onSave: (data: Omit<Well, 'id' | 'createdAt' | 'aamCentreId' | 'aamCentreName'>) => void; onCancel: () => void; wellToEdit?: Well | null; canEdit: boolean; allFaliyas: Faliya[] }) => {
    const [formData, setFormData] = useState<Omit<Well, 'id' | 'createdAt' | 'aamCentreId' | 'aamCentreName'>>(wellToEdit ? { ...wellToEdit, nearbyHouseOwners: wellToEdit.nearbyHouseOwners || ['', ''] } : {
        name: '', ownership: 'Private', waterUsage: 'Drinking', address: '', padaFaliya: '', nearbyHouseOwners: ['', ''], location: { latitude: '', longitude: '' }, type: 'Pukka (With Border)', status: 'Good Condition'
    });
    const { toast } = useToast();
    const photoInputRef = useRef<HTMLInputElement>(null);
    const [uploadProgress, setUploadProgress] = useState(100);
    
    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };
    
    const handleLocationChange = (field: 'latitude' | 'longitude', value: string) => {
        setFormData(prev => ({...prev, location: { ...(prev.location || {latitude: '', longitude: ''}), [field]: value }}));
    };
    
    const handleOwnerChange = (index: number, value: string) => {
        const newOwners = [...(formData.nearbyHouseOwners || ['', ''])];
        newOwners[index] = value;
        setFormData(prev => ({ ...prev, nearbyHouseOwners: newOwners }));
    }

    const processPhoto = async (file: File) => {
        try {
            setUploadProgress(0);
            const compressedFile = await imageCompression(file, {
                maxSizeMB: 1, maxWidthOrHeight: 1024, useWebWorker: true,
                onProgress: p => setUploadProgress(p)
            });
            const dataUrl = await imageCompression.getDataUrlFromFile(compressedFile);
            setFormData(prev => ({ ...prev, photo: dataUrl }));
        } catch (error) {
            toast({ variant: 'destructive', title: 'Upload Error', description: 'Could not process the photo.' });
        }
    };
    
    const handleSave = () => {
        if (!formData.name || !formData.address || !formData.padaFaliya) {
            toast({ title: 'Error', description: 'Name, Address, and Pada/Faliya are required.', variant: 'destructive' });
            return;
        }
        onSave(formData);
    };

    const qrCodeUrl = useMemo(() => {
        if (formData.location?.latitude && formData.location?.longitude) {
            return `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=https://www.google.com/maps?q=${formData.location.latitude},${formData.location.longitude}`;
        }
        return null;
    }, [formData.location]);

    return (
        <div className="space-y-4 max-h-[70vh] overflow-y-auto p-1 pr-4">
            <div className="flex flex-col items-center space-y-2">
                <div className="w-full h-48 rounded-md bg-muted flex items-center justify-center overflow-hidden border">
                    {formData.photo ? <Image src={formData.photo} alt="Well preview" width={300} height={200} className="object-cover h-full w-full" /> : <Droplet className="h-24 w-24 text-muted-foreground"/>}
                </div>
                 {canEdit && <Button type="button" variant="outline" onClick={() => photoInputRef.current?.click()}><FolderOpen className="mr-2"/>Upload Photo</Button>}
                <input type="file" ref={photoInputRef} className="hidden" accept="image/*" onChange={e => e.target.files && processPhoto(e.target.files[0])} />
                {uploadProgress < 100 && <Progress value={uploadProgress}/>}
            </div>
            <div className="space-y-1"><Label>Well Name / Owner</Label><Input name="name" value={formData.name} onChange={handleChange} disabled={!canEdit}/></div>
            <div className="space-y-1"><Label>Full Address</Label><Textarea name="address" value={formData.address} onChange={handleChange} disabled={!canEdit}/></div>
             <div className="space-y-1">
                <Label>Pada / Faliya</Label>
                <Select value={formData.padaFaliya} onValueChange={(v) => setFormData(p => ({...p, padaFaliya:v}))} disabled={!canEdit}>
                    <SelectTrigger><SelectValue placeholder="Select Faliya" /></SelectTrigger>
                    <SelectContent>
                        {allFaliyas.map(f => <SelectItem key={f.id} value={f.name}>{f.name}</SelectItem>)}
                    </SelectContent>
                </Select>
            </div>
             <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2"><Label>Ownership</Label><RadioGroup value={formData.ownership} onValueChange={(v: 'Government'|'Private') => setFormData(p => ({...p, ownership:v}))} className="flex gap-4 pt-2" disabled={!canEdit}><RadioGroupItem value="Government" id="gov"/><Label htmlFor="gov">Government</Label><RadioGroupItem value="Private" id="pri"/><Label htmlFor="pri">Private</Label></RadioGroup></div>
                <div className="space-y-2"><Label>Water Usage</Label><RadioGroup value={formData.waterUsage} onValueChange={(v: 'Drinking'|'Farming'|'Both') => setFormData(p => ({...p, waterUsage:v}))} className="flex gap-4 pt-2" disabled={!canEdit}><RadioGroupItem value="Drinking" id="drink"/><Label htmlFor="drink">Drinking</Label><RadioGroupItem value="Farming" id="farm"/><Label htmlFor="farm">Farming</Label><RadioGroupItem value="Both" id="both"/><Label htmlFor="both">Both</Label></RadioGroup></div>
            </div>
             <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2"><Label>Well Type</Label><RadioGroup value={formData.type} onValueChange={(v: 'Kachha (without Border)'|'Pukka (With Border)') => setFormData(p => ({...p, type:v}))} className="flex gap-4 pt-2" disabled={!canEdit}><RadioGroupItem value="Kachha (without Border)" id="kachha"/><Label htmlFor="kachha">Kachha</Label><RadioGroupItem value="Pukka (With Border)" id="pukka"/><Label htmlFor="pukka">Pukka</Label></RadioGroup></div>
                <div className="space-y-2"><Label>Construction Status</Label><Select value={formData.status} onValueChange={(v: 'Good Condition'|'Abandoned') => setFormData(p => ({...p, status:v}))} disabled={!canEdit}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="Good Condition">Good Condition</SelectItem><SelectItem value="Abandoned">Abandoned</SelectItem></SelectContent></Select></div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1"><Label>Nearby House Owner 1</Label><Input value={(formData.nearbyHouseOwners || [])[0] || ''} onChange={e => handleOwnerChange(0, e.target.value)} disabled={!canEdit}/></div>
                <div className="space-y-1"><Label>Nearby House Owner 2</Label><Input value={(formData.nearbyHouseOwners || [])[1] || ''} onChange={e => handleOwnerChange(1, e.target.value)} disabled={!canEdit}/></div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1"><Label>Latitude</Label><Input value={formData.location?.latitude || ''} placeholder="e.g., 20.3789" onChange={e => handleLocationChange('latitude', e.target.value)} disabled={!canEdit}/></div>
                <div className="space-y-1"><Label>Longitude</Label><Input value={formData.location?.longitude || ''} placeholder="e.g., 73.0411" onChange={e => handleLocationChange('longitude', e.target.value)} disabled={!canEdit}/></div>
            </div>
            {qrCodeUrl && (
                <div className="flex flex-col items-center mt-4">
                    <Image src={qrCodeUrl} alt="Location QR Code" width={128} height={128} className="border p-1 rounded-md" />
                    <p className="text-xs text-muted-foreground mt-2">Scan to view on map</p>
                </div>
            )}
            <DialogFooter className="pt-4">
                <Button type="button" variant="ghost" onClick={onCancel}>Cancel</Button>
                {canEdit && <Button type="button" onClick={handleSave}>Save</Button>}
            </DialogFooter>
        </div>
    );
};

const WaterTankForm = ({ onSave, onCancel, tankToEdit, canEdit }: { onSave: (data: Omit<WaterTank, 'id' | 'createdAt' | 'aamCentreId' | 'aamCentreName'>) => void; onCancel: () => void; tankToEdit?: WaterTank | null; canEdit: boolean; }) => {
    const [formData, setFormData] = useState<Omit<WaterTank, 'id' | 'createdAt' | 'aamCentreId' | 'aamCentreName'>>(tankToEdit || {
        name: '', capacityLiters: 0, shape: 'Round', location: { latitude: '', longitude: '' }, status: 'Good Condition'
    });
    const { toast } = useToast();
    const photoInputRef = useRef<HTMLInputElement>(null);
    const [uploadProgress, setUploadProgress] = useState(100);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value, type } = e.target;
        setFormData(prev => ({...prev, [name]: type === 'number' ? Number(value) : value}));
    };

    const handleLocationChange = (field: 'latitude' | 'longitude', value: string) => {
        setFormData(prev => ({...prev, location: { ...(prev.location || {latitude: '', longitude: ''}), [field]: value }}));
    };

     const processPhoto = async (file: File) => {
        try {
            setUploadProgress(0);
            const compressedFile = await imageCompression(file, { maxSizeMB: 1, maxWidthOrHeight: 1024, onProgress: p => setUploadProgress(p) });
            const dataUrl = await imageCompression.getDataUrlFromFile(compressedFile);
            setFormData(prev => ({ ...prev, photo: dataUrl }));
        } catch (error) { toast({ variant: "destructive", title: "Upload Error" }) }
    };

    const handleSave = () => {
        if (!formData.name || !formData.capacityLiters) {
            toast({ title: 'Error', description: 'Name and Capacity are required.', variant: 'destructive' });
            return;
        }
        onSave(formData);
    };

    const qrCodeUrl = useMemo(() => {
        if (formData.location?.latitude && formData.location?.longitude) {
            return `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=https://www.google.com/maps?q=${formData.location.latitude},${formData.location.longitude}`;
        }
        return null;
    }, [formData.location]);

    return (
         <div className="space-y-4 max-h-[70vh] overflow-y-auto p-1 pr-4">
            <div className="flex flex-col items-center space-y-2">
                <div className="w-full h-48 rounded-md bg-muted flex items-center justify-center overflow-hidden border">
                    {formData.photo ? <Image src={formData.photo} alt="Tank preview" width={300} height={200} className="object-cover h-full w-full" /> : <Droplet className="h-24 w-24 text-muted-foreground"/>}
                </div>
                 {canEdit && <Button type="button" variant="outline" onClick={() => photoInputRef.current?.click()}><FolderOpen className="mr-2"/>Upload Photo</Button>}
                <input type="file" ref={photoInputRef} className="hidden" accept="image/*" onChange={e => e.target.files && processPhoto(e.target.files[0])} />
                {uploadProgress < 100 && <Progress value={uploadProgress}/>}
            </div>
            <div className="space-y-1"><Label>Tank Name / Identifier</Label><Input name="name" value={formData.name} onChange={handleChange} disabled={!canEdit}/></div>
             <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1"><Label>Capacity (in Liters)</Label><Input name="capacityLiters" type="number" value={formData.capacityLiters || ''} onChange={handleChange} disabled={!canEdit}/></div>
                <div className="space-y-1"><Label>Shape</Label><Select value={formData.shape} onValueChange={(v: 'Round' | 'Square' | 'Hexagon' | 'Other') => setFormData(p => ({...p, shape:v}))} disabled={!canEdit}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="Round">Round</SelectItem><SelectItem value="Square">Square</SelectItem><SelectItem value="Hexagon">Hexagon</SelectItem><SelectItem value="Other">Other</SelectItem></SelectContent></Select></div>
            </div>
            {formData.shape === 'Other' && <div className="space-y-1"><Label>Specify Other Shape</Label><Input name="otherShape" value={formData.otherShape || ''} onChange={handleChange} disabled={!canEdit}/></div>}
            <div className="space-y-1"><Label>Construction Status</Label><Select value={formData.status} onValueChange={(v: 'Good Condition'|'Abandoned') => setFormData(p => ({...p, status:v}))} disabled={!canEdit}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="Good Condition">Good Condition</SelectItem><SelectItem value="Abandoned">Abandoned</SelectItem></SelectContent></Select></div>
             <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1"><Label>Latitude</Label><Input value={formData.location?.latitude || ''} placeholder="e.g., 20.3789" onChange={e => handleLocationChange('latitude', e.target.value)} disabled={!canEdit}/></div>
                <div className="space-y-1"><Label>Longitude</Label><Input value={formData.location?.longitude || ''} placeholder="e.g., 73.0411" onChange={e => handleLocationChange('longitude', e.target.value)} disabled={!canEdit}/></div>
            </div>
            {qrCodeUrl && (
                <div className="flex flex-col items-center mt-4">
                    <Image src={qrCodeUrl} alt="Location QR Code" width={128} height={128} className="border p-1 rounded-md" />
                    <p className="text-xs text-muted-foreground mt-2">Scan to view on map</p>
                </div>
            )}
            <DialogFooter className="pt-4">
                <Button type="button" variant="ghost" onClick={onCancel}>Cancel</Button>
                {canEdit && <Button type="button" onClick={handleSave}>Save</Button>}
            </DialogFooter>
        </div>
    )
}


export default function WellsAndTanksPage() {
    const router = useRouter();
    const { toast } = useToast();
    const { settings, updateSettings } = useAppContext();
    const { addToTrash } = useTrash();

    const [editingWell, setEditingWell] = useState<Well | null>(null);
    const [showWellForm, setShowWellForm] = useState(false);
    
    const [editingTank, setEditingTank] = useState<WaterTank | null>(null);
    const [showTankForm, setShowTankForm] = useState(false);
    
    const [searchTerm, setSearchTerm] = useState('');
    const canEdit = true; // Simplified for now
    
    const wellsForCentre = useMemo(() => {
        if (!settings.wells || !settings.aamCentreId) return [];
        return settings.wells;
    }, [settings.wells, settings.aamCentreId]);

     const tanksForCentre = useMemo(() => {
        if (!settings.waterTanks || !settings.aamCentreId) return [];
        return settings.waterTanks;
    }, [settings.waterTanks, settings.aamCentreId]);

    const filteredWells = useMemo(() => {
        if (!searchTerm) return wellsForCentre;
        const lowerCaseSearch = searchTerm.toLowerCase();
        return wellsForCentre.filter(well => 
            well.name.toLowerCase().includes(lowerCaseSearch) ||
            well.address.toLowerCase().includes(lowerCaseSearch) ||
            well.padaFaliya.toLowerCase().includes(lowerCaseSearch)
        );
    }, [wellsForCentre, searchTerm]);
    
    const filteredTanks = useMemo(() => {
        if (!searchTerm) return tanksForCentre;
        const lowerCaseSearch = searchTerm.toLowerCase();
        return tanksForCentre.filter(tank => 
            tank.name.toLowerCase().includes(lowerCaseSearch)
        );
    }, [tanksForCentre, searchTerm]);
    
    const handleSaveWell = (data: Omit<Well, 'id' | 'createdAt' | 'aamCentreId' | 'aamCentreName'>) => {
        if(!settings.aamCentreId) return;
        
        let updatedWells;
        if (editingWell) {
            updatedWells = (settings.wells || []).map(p => p.id === editingWell.id ? { ...editingWell, ...data, aamCentreId: settings.aamCentreId!, aamCentreName: settings.aamCentreName } : p);
            toast({ title: 'Success', description: 'Well record updated successfully.' });
        } else {
            const newWell: Well = { ...data, id: `well-${Date.now()}`, createdAt: new Date().toISOString(), aamCentreId: settings.aamCentreId!, aamCentreName: settings.aamCentreName, type: data.type || 'Pukka (With Border)', status: data.status || 'Good Condition' };
            updatedWells = [...(settings.wells || []), newWell];
            toast({ title: 'Success', description: 'New well record added.' });
        }
        updateSettings({...settings, wells: updatedWells });
        setShowWellForm(false);
        setEditingWell(null);
    };

    const handleDeleteWell = (well: Well) => {
        const updatedWells = (settings.wells || []).filter(w => w.id !== well.id);
        updateSettings({...settings, wells: updatedWells});
        addToTrash({id: well.id, dataType: 'wells', deletedAt: new Date().toISOString(), aamCentreId: settings.aamCentreId!, data: well});
        toast({ title: 'Success', description: 'Well record moved to trash.', variant: 'destructive' });
    };

    const handleSaveTank = (data: Omit<WaterTank, 'id' | 'createdAt' | 'aamCentreId' | 'aamCentreName'>) => {
        if(!settings.aamCentreId) return;
        
        let updatedTanks;
        if (editingTank) {
            updatedTanks = (settings.waterTanks || []).map(t => t.id === editingTank.id ? { ...editingTank, ...data, aamCentreId: settings.aamCentreId!, aamCentreName: settings.aamCentreName } : t);
            toast({ title: 'Success', description: 'Water tank record updated.' });
        } else {
            const newTank: WaterTank = { ...data, id: `tank-${Date.now()}`, createdAt: new Date().toISOString(), aamCentreId: settings.aamCentreId!, aamCentreName: settings.aamCentreName, status: data.status || 'Good Condition' };
            updatedTanks = [...(settings.waterTanks || []), newTank];
            toast({ title: 'Success', description: 'New water tank record added.' });
        }
        updateSettings({...settings, waterTanks: updatedTanks});
        setShowTankForm(false);
        setEditingTank(null);
    };
    
    const handleDeleteTank = (tank: WaterTank) => {
        const updatedTanks = (settings.waterTanks || []).filter(t => t.id !== tank.id);
        updateSettings({...settings, waterTanks: updatedTanks});
        addToTrash({id: tank.id, dataType: 'waterTanks', deletedAt: new Date().toISOString(), aamCentreId: settings.aamCentreId!, data: tank});
        toast({ title: 'Success', description: 'Water tank record moved to trash.', variant: 'destructive' });
    };
    
    if (settings.isInitialSetup) {
      return <SetupScreen />
    }

    return (
        <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
            <div className="flex items-center gap-4">
                <Button variant="default" size="lg" className="h-12 w-12 p-0" onClick={() => router.back()}><ArrowLeft className="h-6 w-6" /></Button>
                <div>
                    <h2 className="text-3xl font-bold tracking-tight">Wells &amp; Water Tanks</h2>
                    <p className="text-muted-foreground">Manage water source information for {settings.aamCentreName}.</p>
                </div>
            </div>

            <div className="flex w-full justify-end gap-2">
                 <Input
                    placeholder="Search..."
                    className="max-w-sm"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                />
            </div>
            
            <div className="space-y-6">
                <Card>
                    <CardHeader>
                        <div className="flex justify-between items-center">
                            <div><CardTitle>Wells</CardTitle><CardDescription>List of all wells in the area.</CardDescription></div>
                            {canEdit && <Button onClick={() => { setEditingWell(null); setShowWellForm(true); }}><PlusCircle className="mr-2"/>Add Well</Button>}
                        </div>
                    </CardHeader>
                    <CardContent>
                        {filteredWells.map(well => (
                            <Card key={well.id} className="mb-2">
                              <CardHeader>
                                <div className="flex justify-between items-start">
                                  <CardTitle>{well.name}</CardTitle>
                                  {canEdit && (
                                    <DropdownMenu>
                                      <DropdownMenuTrigger asChild><Button variant="ghost" size="icon"><MoreHorizontal/></Button></DropdownMenuTrigger>
                                      <DropdownMenuContent>
                                        <DropdownMenuItem onClick={() => { setEditingWell(well); setShowWellForm(true); }}>Edit</DropdownMenuItem>
                                        <DropdownMenuItem onClick={() => handleDeleteWell(well)} className="text-destructive">Delete</DropdownMenuItem>
                                      </DropdownMenuContent>
                                    </DropdownMenu>
                                  )}
                                </div>
                                <CardDescription>{well.address}</CardDescription>
                              </CardHeader>
                            </Card>
                        ))}
                        {filteredWells.length === 0 && <p className="text-muted-foreground text-center">No wells found.</p>}
                    </CardContent>
                </Card>
                 <Card>
                     <CardHeader>
                        <div className="flex justify-between items-center">
                            <div><CardTitle>Water Tanks</CardTitle><CardDescription>List of all water tanks in the area.</CardDescription></div>
                            {canEdit && <Button onClick={() => { setEditingTank(null); setShowTankForm(true); }}><PlusCircle className="mr-2"/>Add Tank</Button>}
                        </div>
                    </CardHeader>
                    <CardContent>
                         {filteredTanks.map(tank => (
                            <Card key={tank.id} className="mb-2">
                              <CardHeader>
                                <div className="flex justify-between items-start">
                                  <CardTitle>{tank.name}</CardTitle>
                                   {canEdit && (
                                    <DropdownMenu>
                                      <DropdownMenuTrigger asChild><Button variant="ghost" size="icon"><MoreHorizontal/></Button></DropdownMenuTrigger>
                                      <DropdownMenuContent>
                                        <DropdownMenuItem onClick={() => { setEditingTank(tank); setShowTankForm(true); }}>Edit</DropdownMenuItem>
                                        <DropdownMenuItem onClick={() => handleDeleteTank(tank)} className="text-destructive">Delete</DropdownMenuItem>
                                      </DropdownMenuContent>
                                    </DropdownMenu>
                                  )}
                                </div>
                                <CardDescription>Capacity: {tank.capacityLiters}L</CardDescription>
                              </CardHeader>
                            </Card>
                        ))}
                         {filteredTanks.length === 0 && <p className="text-muted-foreground text-center">No water tanks found.</p>}
                    </CardContent>
                </Card>
            </div>
            
            <Dialog open={showWellForm} onOpenChange={(open) => !open && (setShowWellForm(false), setEditingWell(null))}>
                <DialogContent className="max-w-2xl">
                    <DialogHeader><DialogTitleModal>{editingWell ? 'Edit Well' : 'Add New Well'}</DialogTitleModal></DialogHeader>
                    <WellForm onSave={handleSaveWell} onCancel={() => {setShowWellForm(false); setEditingWell(null);}} wellToEdit={editingWell} canEdit={canEdit} allFaliyas={settings.faliyas}/>
                </DialogContent>
            </Dialog>

            <Dialog open={showTankForm} onOpenChange={(open) => !open && (setShowTankForm(false), setEditingTank(null))}>
                <DialogContent className="max-w-2xl">
                    <DialogHeader><DialogTitleModal>{editingTank ? 'Edit Water Tank' : 'Add New Water Tank'}</DialogTitleModal></DialogHeader>
                    <WaterTankForm onSave={handleSaveTank} onCancel={() => {setShowTankForm(false); setEditingTank(null);}} tankToEdit={editingTank} canEdit={canEdit} />
                </DialogContent>
            </Dialog>

        </div>
    );
}

