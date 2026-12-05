
"use client";

import React, { useState, useMemo, useRef, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ArrowLeft, PlusCircle, Trash2, Edit, Save, X, Eye, FolderOpen, QrCode, MoreHorizontal } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useToast } from '@/hooks/use-toast';
import { Loader } from '@/components/loader';
import type { VillagePlace, School, Anganwadi, Industry, Chawl, Shop, WaterTank } from '@/lib/types';
import { useAppContext } from '@/context/app-context';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import Image from 'next/image';
import imageCompression from 'browser-image-compression';
import { Progress } from '@/components/ui/progress';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogHeader, AlertDialogTitle, AlertDialogFooter as AlertDialogFooterComponent, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';

const DoubleConfirmationDialog = ({ onConfirm, triggerText, title, description }: { onConfirm: () => void, triggerText: React.ReactNode, title: string, description: string }) => {
    const [step, setStep] = useState(1);
    const [open, setOpen] = useState(false);

    const handleAction = () => {
        if (step === 1) {
            setStep(2);
        } else {
            onConfirm();
            setOpen(false);
            setStep(1);
        }
    };
    
    const handleCancel = () => {
        setOpen(false);
        setTimeout(() => setStep(1), 150); // Reset after closing animation
    }

    return (
        <AlertDialog open={open} onOpenChange={setOpen}>
            <AlertDialogTrigger asChild>
                {triggerText}
            </AlertDialogTrigger>
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>{step === 1 ? title : "Are you absolutely sure?"}</AlertDialogTitle>
                    <AlertDialogDescription>
                        {step === 1 ? description : "This action cannot be undone. This will permanently delete the item."}
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooterComponent>
                    <AlertDialogCancel onClick={handleCancel}>Cancel</AlertDialogCancel>
                    <AlertDialogAction onClick={handleAction} className={step === 2 ? "bg-destructive hover:bg-destructive/90" : ""}>
                        {step === 1 ? 'Continue' : 'Yes, delete permanently'}
                    </AlertDialogAction>
                </AlertDialogFooterComponent>
            </AlertDialogContent>
        </AlertDialog>
    )
}

const placeCategories = [
    "Panchayat House",
    "Rixa Stand",
    "AAM Centre",
    "Anganwadi Center",
    "Industry",
    "Chawl",
    "Shop",
    "School",
    "Water Tank",
    "Post office",
    "श्मशान घाट (Crematorium)",
    "अंतिम संस्कार की जगह (Funeral Ground)",
    "मंदिर (Temple)",
    "सामुदायिक हॉल (Community Hall)",
    "बस स्टॉप (Bus Stop)",
    "बाजार (Marketplace)",
    "अन्य (Other)",
];

const dynamicCategories = ["School", "Anganwadi Center", "Industry", "Chawl", "Shop", "Water Tank"];

const PlaceForm = ({ onSave, onCancel, placeToEdit, settings }: { onSave: (data: Omit<VillagePlace, 'id' | 'aamCentreId'>) => void, onCancel: () => void, placeToEdit?: VillagePlace | null, settings: any }) => {
    const [name, setName] = useState(placeToEdit?.name || '');
    const [category, setCategory] = useState(placeToEdit?.category || '');
    const [photo, setPhoto] = useState(placeToEdit?.photo || '');
    const [latitude, setLatitude] = useState(placeToEdit?.latitude || '');
    const [longitude, setLongitude] = useState(placeToEdit?.longitude || '');
    const [uploadProgress, setUploadProgress] = useState(100);
    const photoInputRef = useRef<HTMLInputElement>(null);
    const { toast } = useToast();

    const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setUploadProgress(0);
        try {
            const compressedFile = await imageCompression(file, {
                maxSizeMB: 1,
                maxWidthOrHeight: 1024,
                onProgress: (p) => setUploadProgress(p),
            });
            const dataUrl = await imageCompression.getDataUrlFromFile(compressedFile);
            setPhoto(dataUrl);
        } catch (error) {
            toast({ variant: 'destructive', title: 'Upload Error' });
        }
    };
    
    const handleSave = () => {
        if (!name || !category) {
            toast({ variant: 'destructive', title: 'Missing Fields', description: 'Name and Category are required.' });
            return;
        }
        onSave({ name, category, photo, latitude, longitude });
    };

    const getDynamicOptions = () => {
        switch (category) {
            case 'School': return settings.schools || [];
            case 'Anganwadi Center': return settings.anganwadis || [];
            case 'Industry': return settings.industries || [];
            case 'Chawl': return settings.chawls || [];
            case 'Shop': return settings.shops || [];
            case 'Water Tank': return settings.waterTanks || [];
            default: return [];
        }
    };

    return (
        <div className="space-y-4">
            <div className="space-y-1">
                <Label htmlFor="category">Category</Label>
                 <Select value={category} onValueChange={setCategory}>
                    <SelectTrigger><SelectValue placeholder="Select a category" /></SelectTrigger>
                    <SelectContent>
                        {placeCategories.map(cat => <SelectItem key={cat} value={cat}>{cat}</SelectItem>)}
                    </SelectContent>
                </Select>
            </div>

            <div className="space-y-1">
                <Label htmlFor="name">Place Name</Label>
                {dynamicCategories.includes(category) ? (
                     <Select value={name} onValueChange={setName}>
                        <SelectTrigger><SelectValue placeholder={`Select a ${category}`} /></SelectTrigger>
                        <SelectContent>
                            {getDynamicOptions().map((item: any) => (
                                <SelectItem key={item.id} value={item.name}>{item.name}</SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                ) : (
                    <Input id="name" value={name} onChange={(e) => setName(e.target.value)} />
                )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1"><Label>Latitude</Label><Input value={latitude} onChange={(e) => setLatitude(e.target.value)} placeholder="e.g., 20.3789" /></div>
                <div className="space-y-1"><Label>Longitude</Label><Input value={longitude} onChange={(e) => setLongitude(e.target.value)} placeholder="e.g., 73.0411" /></div>
            </div>
            <div className="space-y-2">
                <Label>Photo</Label>
                <Input type="file" ref={photoInputRef} className="hidden" accept="image/*" onChange={handlePhotoUpload} />
                <Button variant="outline" onClick={() => photoInputRef.current?.click()}><FolderOpen className="mr-2 h-4 w-4"/>Upload Photo</Button>
                {uploadProgress < 100 && <Progress value={uploadProgress} />}
                {photo && <Image src={photo} alt="Preview" width={100} height={100} className="rounded-md border p-1 mt-2" />}
            </div>
            <DialogFooter>
                <Button variant="ghost" onClick={onCancel}>Cancel</Button>
                <Button onClick={handleSave}><Save className="mr-2"/>Save Place</Button>
            </DialogFooter>
        </div>
    );
};

export default function VillagePlacesPage() {
    const router = useRouter();
    const { toast } = useToast();
    const { settings, updateSettings } = useAppContext();
    const [allPlaces, setAllPlaces] = useState<VillagePlace[]>([]);
    const [editingPlace, setEditingPlace] = useState<VillagePlace | 'new' | null>(null);
    const [viewingPlace, setViewingPlace] = useState<VillagePlace | null>(null);
    const canEdit = true; 

    useEffect(() => {
        setAllPlaces(settings.villagePlaces || []);
    }, [settings.villagePlaces]);

    const updateVillagePlaces = (places: VillagePlace[]) => {
        setAllPlaces(places);
        updateSettings({...settings, villagePlaces: places});
    }

    const placesForCentre = useMemo(() => {
        if (!allPlaces || !settings.aamCentreId) return [];
        return allPlaces;
    }, [allPlaces, settings.aamCentreId]);

    const handleSave = (data: Omit<VillagePlace, 'id' | 'aamCentreId'>) => {
        if (!settings.aamCentreId) return;
        
        let updatedPlaces;
        if (editingPlace && typeof editingPlace === 'object') {
            updatedPlaces = (allPlaces || []).map(p => p.id === editingPlace.id ? { ...editingPlace, ...data } : p);
            toast({ title: 'Place Updated' });
        } else {
            const newPlace: VillagePlace = { ...data, id: `vp-${Date.now()}`, aamCentreId: settings.aamCentreId };
            updatedPlaces = [...(allPlaces || []), newPlace];
            toast({ title: 'Place Added' });
        }
        updateVillagePlaces(updatedPlaces);
        setEditingPlace(null);
    };

    const handleDelete = (id: string) => {
        const updatedPlaces = (allPlaces || []).filter(p => p.id !== id);
        updateVillagePlaces(updatedPlaces);
        toast({ title: 'Place Deleted', variant: 'destructive' });
    };

    if (!settings.aamCentreId) {
        return <Loader />;
    }

    return (
        <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
            <div className="flex items-center gap-4">
                <Button variant="default" size="lg" className="h-12 w-12 p-0 border-2 border-primary-foreground/50 shadow-lg" onClick={() => router.back()}>
                    <ArrowLeft className="h-6 w-6" />
                </Button>
                <div>
                    <h2 className="text-3xl font-bold tracking-tight">AAM Village Places</h2>
                    <p className="text-muted-foreground">Manage important places in and around {settings.aamCentreName}.</p>
                </div>
            </div>

            <Card>
                <CardHeader>
                    <div className="flex justify-between items-center">
                        <CardTitle>Places List</CardTitle>
                        {canEdit && <Button onClick={() => setEditingPlace('new')}><PlusCircle className="mr-2"/>Add Place</Button>}
                    </div>
                </CardHeader>
                <CardContent className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
                    {placesForCentre.map(place => (
                        <Card key={place.id} className="flex flex-col group overflow-hidden">
                            {place.photo && (
                                <div className="relative aspect-video">
                                    <Image src={place.photo} alt={place.name} fill className="object-cover" />
                                </div>
                            )}
                             <div className="p-2 flex flex-col flex-grow">
                                <div className="flex justify-between items-start gap-1">
                                    <h3 className="font-semibold text-xs leading-tight flex-grow">{place.name}</h3>
                                    {canEdit && (
                                        <DropdownMenu>
                                            <DropdownMenuTrigger asChild>
                                                <Button variant="ghost" size="icon" className="h-6 w-6"><MoreHorizontal className="h-4 w-4"/></Button>
                                            </DropdownMenuTrigger>
                                            <DropdownMenuContent>
                                                <DropdownMenuItem onClick={() => setViewingPlace(place)}><Eye className="mr-2"/>View</DropdownMenuItem>
                                                <DropdownMenuItem onClick={() => setEditingPlace(place)}><Edit className="mr-2"/>Edit</DropdownMenuItem>
                                                <DropdownMenuItem onSelect={e=> e.preventDefault()} asChild>
                                                    <DoubleConfirmationDialog
                                                        onConfirm={() => handleDelete(place.id)}
                                                        triggerText={<div className="relative flex cursor-default select-none items-center gap-2 rounded-sm px-2 py-1.5 text-sm outline-none transition-colors focus:bg-accent focus:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50 text-destructive">Delete</div>}
                                                        title="Are you sure?"
                                                        description={`This will permanently delete the place "${place.name}".`}
                                                    />
                                                </DropdownMenuItem>
                                            </DropdownMenuContent>
                                        </DropdownMenu>
                                    )}
                                </div>
                                <p className="text-[10px] text-muted-foreground mt-1">{place.category}</p>
                            </div>
                        </Card>
                    ))}
                </CardContent>
            </Card>

            <Dialog open={!!editingPlace} onOpenChange={() => setEditingPlace(null)}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>{editingPlace === 'new' ? 'Add New Place' : 'Edit Place'}</DialogTitle>
                    </DialogHeader>
                    <PlaceForm
                        onSave={handleSave}
                        onCancel={() => setEditingPlace(null)}
                        placeToEdit={typeof editingPlace === 'object' ? editingPlace : null}
                        settings={settings}
                    />
                </DialogContent>
            </Dialog>

             <Dialog open={!!viewingPlace} onOpenChange={() => setViewingPlace(null)}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>{viewingPlace?.name}</DialogTitle>
                         <DialogDescription>{viewingPlace?.category}</DialogDescription>
                    </DialogHeader>
                    {viewingPlace && (
                        <div className="space-y-4">
                            {viewingPlace.photo && (
                                <div className="relative aspect-video">
                                     <Image src={viewingPlace.photo} alt={viewingPlace.name} fill className="object-cover rounded-md" />
                                </div>
                            )}
                            {(viewingPlace.latitude && viewingPlace.longitude) && (
                                <div className="flex flex-col items-center">
                                    <Image src={`https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=https://www.google.com/maps?q=${viewingPlace.latitude},${viewingPlace.longitude}`} alt="Location QR Code" width={128} height={128} className="border p-1 rounded-md" />
                                    <p className="text-xs text-muted-foreground mt-2">Scan to view on map</p>
                                    <p className="text-xs text-muted-foreground mt-1">Lat: {viewingPlace.latitude}, Lon: {viewingPlace.longitude}</p>
                                </div>
                            )}
                        </div>
                    )}
                </DialogContent>
            </Dialog>
        </div>
    );
}
