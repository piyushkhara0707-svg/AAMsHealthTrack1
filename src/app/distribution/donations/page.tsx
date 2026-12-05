"use client";

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import type { Donation } from '@/lib/types';
import { format, parseISO } from 'date-fns';
import { PlusCircle, Trash2, ArrowLeft, Save, Edit, Eye, Download, User, MapPin, FileUp, Camera, Gift, X } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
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
import { Dialog, DialogContent, DialogHeader, DialogTitle as DialogTitleModal, DialogFooter } from '@/components/ui/dialog';
import Image from 'next/image';
import { Separator } from '@/components/ui/separator';
import { DonationForm } from '@/components/donation-form';
import { useAppContext } from '@/context/app-context';
import { Skeleton } from '@/components/ui/skeleton';

export default function DonationsPage() {
  const { settings, updateSettings } = useAppContext();
  const [donations, setDonations] = useState<Donation[]>(settings.donations || []);
  const [isDataLoaded, setIsDataLoaded] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingDonation, setEditingDonation] = useState<Donation | null>(null);
  const [viewingDonation, setViewingDonation] = useState<Donation | null>(null);

  const { toast } = useToast();
  const router = useRouter();

  useEffect(() => {
    setDonations(settings.donations || []);
    setIsDataLoaded(true);
  }, [settings.donations]);
  
  const updateDonations = (newDonations: Donation[]) => {
      setDonations(newDonations);
      updateSettings({ ...settings, donations: newDonations });
  }

  const sortedDonations = useMemo(() => {
    if (!donations) return [];
    return [...donations].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [donations]);

  const handleMasterSave = () => {
    toast({
      title: "Data Synced",
      description: "All donation data is saved automatically.",
    });
  };

  const handleFormSubmit = (data: Omit<Donation, 'id'>) => {
    if (editingDonation) {
        updateDonations((donations || []).map(b => b.id === editingDonation.id ? { ...editingDonation, ...data } : b));
        toast({ title: "Success", description: "Donation record updated." });
    } else {
        const newDonation: Donation = {
            ...data,
            id: `donation-${Date.now()}`,
        };
        updateDonations([...(donations || []), newDonation]);
        toast({ title: "Donation Added", description: `Record for ${newDonation.recipientName} has been added.` });
    }
    setShowForm(false);
    setEditingDonation(null);
  }

  const handleDelete = (id: string) => {
    updateDonations((donations || []).filter(b => b.id !== id));
    toast({ title: "Record Deleted", description: "The donation record has been removed.", variant: "destructive" });
  };
  
  const handleEdit = (donation: Donation) => {
    setEditingDonation(donation);
    setShowForm(true);
  };
  
  if (!isDataLoaded) {
    return (
        <div className="flex-1 space-y-4 p-8 pt-6">
            <Skeleton className="h-12 w-1/2"/>
            <Card><CardHeader><Skeleton className="h-8 w-1/4"/></CardHeader><CardContent><Skeleton className="h-40 w-full"/></CardContent></Card>
        </div>
    );
  }

  return (
    <div className="flex-1 space-y-4 p-8 pt-6">
      <div className="flex items-center justify-between space-y-2">
        <div className="flex items-center gap-4">
            <Button variant="default" size="lg" className="h-12 w-12 p-0 border-2 border-primary-foreground/50 shadow-lg" onClick={() => router.push('/distribution')}>
                <ArrowLeft className="h-6 w-6" />
            </Button>
            <h2 className="text-3xl font-bold tracking-tight">Donations</h2>
        </div>
        <Button size="lg" className="text-lg font-bold" onClick={handleMasterSave}>
            <Save className="mr-2 h-6 w-6" />
            Master Save
        </Button>
      </div>

      {showForm ? (
           <Card>
                <CardHeader className="flex flex-row items-start justify-between">
                    <div>
                        <CardTitle>{editingDonation ? 'Edit Donation Record' : 'Add New Donation Record'}</CardTitle>
                        <CardDescription>
                            Enter details for the donation made by a CSR partner.
                        </CardDescription>
                    </div>
                    <Button variant="ghost" size="icon" onClick={() => { setShowForm(false); setEditingDonation(null); }}>
                        <X className="h-4 w-4" />
                    </Button>
                </CardHeader>
                <CardContent>
                    <DonationForm 
                        onSubmit={handleFormSubmit} 
                        onFinished={() => {setShowForm(false); setEditingDonation(null)}} 
                        donationToEdit={editingDonation}
                    />
                </CardContent>
            </Card>
      ) : (
        <Card>
            <CardHeader>
                <div className="flex justify-between items-center">
                    <div>
                        <CardTitle>Donation List</CardTitle>
                        <CardDescription>A log of all donations recorded.</CardDescription>
                    </div>
                    <div className="flex gap-2">
                        <Button onClick={() => setShowForm(true)}>
                            <PlusCircle className="mr-2" /> Add Donation
                        </Button>
                    </div>
                </div>
            </CardHeader>
            <CardContent>
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Recipient</TableHead>
                            <TableHead>Donated By (CSR)</TableHead>
                            <TableHead>Item</TableHead>
                            <TableHead>Date</TableHead>
                            <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {sortedDonations.length > 0 ? (
                            sortedDonations.map(d => (
                                <TableRow key={d.id}>
                                    <TableCell 
                                        className="cursor-pointer hover:underline font-medium"
                                        onClick={() => setViewingDonation(d)}
                                    >
                                        {d.recipientName}
                                    </TableCell>
                                    <TableCell>{d.csrName}</TableCell>
                                    <TableCell>{d.itemDonated}</TableCell>
                                    <TableCell>{format(parseISO(d.date), 'dd-MM-yyyy')}</TableCell>
                                    <TableCell className="text-right">
                                        <Button variant="ghost" size="icon" onClick={() => setViewingDonation(d)}><Eye/></Button>
                                        <Button variant="ghost" size="icon" onClick={() => handleEdit(d)}><Edit/></Button>
                                        <AlertDialog>
                                            <AlertDialogTrigger asChild>
                                                <Button variant="ghost" size="icon" className="text-destructive"><Trash2/></Button>
                                            </AlertDialogTrigger>
                                            <AlertDialogContent>
                                                <AlertDialogHeader><AlertDialogTitle>Are you sure?</AlertDialogTitle><AlertDialogDescription>This will permanently delete the record for {d.recipientName}.</AlertDialogDescription></AlertDialogHeader>
                                                <AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel><AlertDialogAction onClick={() => handleDelete(d.id)}>Delete</AlertDialogAction></AlertDialogFooter>
                                            </AlertDialogContent>
                                        </AlertDialog>
                                    </TableCell>
                                </TableRow>
                            ))
                        ) : (
                            <TableRow><TableCell colSpan={5} className="text-center h-24">No donations recorded yet.</TableCell></TableRow>
                        )}
                    </TableBody>
                </Table>
            </CardContent>
        </Card>
      )}

      {viewingDonation && (
        <Dialog open={!!viewingDonation} onOpenChange={() => setViewingDonation(null)}>
            <DialogContent className="max-w-2xl">
                <DialogHeader>
                    <DialogTitleModal>Donation Details</DialogTitleModal>
                </DialogHeader>
                <div className="space-y-4 pt-4">
                    <h2 className="text-xl font-bold mt-2">Donation to {viewingDonation.recipientName}</h2>
                    <p className="text-muted-foreground">by {viewingDonation.csrName}</p>
                    <Separator />
                    <p><strong>Item Donated:</strong> {viewingDonation.itemDonated}</p>
                    <p><strong>Date:</strong> {format(parseISO(viewingDonation.date), 'PPP')}</p>
                    <p><strong>Remarks:</strong> {viewingDonation.remarks || 'N/A'}</p>
                     {viewingDonation.photo && (
                        <div className="space-y-2 pt-4">
                            <Separator />
                            <h3 className="font-semibold text-lg my-2 text-center">Donation Photo</h3>
                            <div className="flex justify-center p-1 bg-white border border-black">
                                <Image src={viewingDonation.photo} alt={`Donation to ${viewingDonation.recipientName}`} width={500} height={350} className="rounded-lg object-contain w-full h-auto" />
                            </div>
                        </div>
                    )}
                </div>
            </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
