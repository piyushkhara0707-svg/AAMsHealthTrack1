
"use client";

import React, { useState, useMemo, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowLeft, PlusCircle, Trash2, Edit, Download, QrCode, FileText, FileSpreadsheet } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useToast } from '@/hooks/use-toast';
import { Loader } from '@/components/loader';
import type { Complaint, StaffMember, AshaWorker } from '@/lib/types';
import { format, parseISO } from 'date-fns';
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
import { Dialog, DialogTrigger, DialogContent, DialogHeader, DialogTitle as DialogTitleModal } from '@/components/ui/dialog';
import { ComplaintForm } from '@/components/complaint-form';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import Image from 'next/image';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import * as XLSX from 'xlsx';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { useAppContext } from '@/context/app-context';
import { useTrash } from '@/hooks/use-trash';

export default function ComplaintBoxPage() {
    const router = useRouter();
    const { toast } = useToast();
    const { settings, updateComplaints } = useAppContext();
    const [allComplaints, setAllComplaints] = useState<Complaint[]>(settings.complaints || []);
    const { addToTrash } = useTrash();
    const [isDataLoaded, setIsDataLoaded] = useState(false);
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [editingComplaint, setEditingComplaint] = useState<Complaint | null>(null);

    const complaints = useMemo(() => {
        if (!allComplaints || !settings.aamCentreId) return [];
        return allComplaints.filter(c => c.aamCentreId === settings.aamCentreId);
    }, [allComplaints, settings.aamCentreId]);

    React.useEffect(() => {
        setAllComplaints(settings.complaints || []);
        setIsDataLoaded(true);
    }, [settings.complaints]);
    
    const allStaff = useMemo(() => {
        const combinedStaff = [...(settings.staff || []), ...(settings.ashaWorkers || [])];
        return Array.from(new Map(combinedStaff.map(s => [s.id, s])).values());
    }, [settings.staff, settings.ashaWorkers]);
    
    const sortedComplaints = useMemo(() => (complaints || []).sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime()), [complaints]);

    const handleSave = (data: Omit<Complaint, 'id'>) => {
        if (!settings.aamCentreId) return;
        const complaintWithCentre = { ...data, aamCentreId: settings.aamCentreId, aamCentreName: settings.aamCentreName };

        let updatedComplaints;
        if (editingComplaint) {
            updatedComplaints = (allComplaints || []).map(c => c.id === editingComplaint.id ? { ...editingComplaint, ...complaintWithCentre } as Complaint : c);
            toast({ title: "Complaint Updated", description: "Changes have been saved successfully." });
        } else {
            const newComplaint: Complaint = { ...complaintWithCentre, id: `comp-${Date.now()}` };
            updatedComplaints = [newComplaint, ...(allComplaints || [])];
            toast({ title: "Complaint Logged", description: "Your complaint has been submitted successfully." });
        }
        updateComplaints(updatedComplaints);
        setIsFormOpen(false);
        setEditingComplaint(null);
    };

    const handleDelete = (complaint: Complaint) => {
        const updatedComplaints = allComplaints.filter(c => c.id !== complaint.id);
        updateComplaints(updatedComplaints);
        addToTrash({
            id: complaint.id,
            dataType: 'complaints',
            deletedAt: new Date().toISOString(),
            aamCentreId: complaint.aamCentreId,
            data: complaint,
        });
        toast({ title: "Complaint Removed", variant: 'destructive' });
    };
    
    const handleEdit = (complaint: Complaint) => {
        setEditingComplaint(complaint);
        setIsFormOpen(true);
    }
    
    const getQrCodeUrl = () => {
        if (typeof window !== 'undefined' && settings.aamCentreId) {
            const formUrl = `${window.location.origin}/complaint-form?centreId=${settings.aamCentreId}`;
            return `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(formUrl)}`;
        }
        return '';
    };

    const handleExport = (formatType: 'pdf' | 'excel') => {
        if (sortedComplaints.length === 0) {
            toast({ variant: 'destructive', title: 'No Data', description: 'There are no complaints to export.' });
            return;
        }

        const exportData = sortedComplaints.flatMap(c => 
            c.staffFeedback.map(fb => ({
                'Date': format(parseISO(c.date), 'dd-MM-yyyy'),
                'Complainant': c.complainantName || 'Anonymous',
                'Staff Name': fb.staffName,
                'Rating (0-5)': fb.rating,
                'Comment': fb.comment,
                'General Remarks': c.generalRemarks || 'N/A',
            }))
        );
        
        const title = `AAM Sili - Complaint Box Report for ${settings.aamCentreName}`;
        if (formatType === 'pdf') {
            const doc = new jsPDF();
            const pageHeight = doc.internal.pageSize.getHeight();
            doc.text(title, 14, 15);
            (doc as any).autoTable({
                head: [Object.keys(exportData[0])],
                body: exportData.map(Object.values),
                startY: 25
            });
            const footerText = "Generated By - AAM's Health Track Pro Application";
            doc.setFontSize(8);
            doc.text(footerText, doc.internal.pageSize.getWidth() - 15, pageHeight - 10, { align: 'right' });
            doc.save('Complaint_Box_Report.pdf');
        } else {
            const ws = XLSX.utils.json_to_sheet(exportData);
            const wb = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(wb, ws, "Complaints");
            XLSX.writeFile(wb, "Complaint_Box_Report.xlsx");
        }
    };

    if (!isDataLoaded) return <Loader />;

    return (
        <div className="flex-1 space-y-4 p-4 md:p-8 pt-6 page-complaint-box">
            <div className="flex items-center gap-4">
                <Button variant="default" size="lg" className="h-12 w-12 p-0 border-2 border-primary-foreground/50 shadow-lg" onClick={() => router.back()}>
                    <ArrowLeft className="h-6 w-6" />
                </Button>
                <h2 className="text-3xl font-bold tracking-tight">Complaint Box</h2>
            </div>
            
            <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                    <div>
                        <CardTitle>Complaints List</CardTitle>
                        <CardDescription>View all logged complaints here.</CardDescription>
                    </div>
                     <div className="flex gap-2">
                        <Dialog>
                            <DialogTrigger asChild><Button variant="outline"><QrCode className="mr-2"/>Show QR Code</Button></DialogTrigger>
                            <DialogContent>
                                <DialogHeader>
                                    <DialogTitleModal>QR Code for Complaint Form</DialogTitleModal>
                                </DialogHeader>
                                <div className="flex flex-col items-center justify-center p-4">
                                    <Image src={getQrCodeUrl()} alt="Complaint Form QR Code" width={200} height={200} />
                                    <p className="mt-4 text-center text-sm text-muted-foreground">Anyone can scan this QR code to fill out the complaint form.</p>
                                </div>
                            </DialogContent>
                        </Dialog>
                        <Button onClick={() => { setEditingComplaint(null); setIsFormOpen(true); }}><PlusCircle className="mr-2"/>Add New Complaint</Button>
                    </div>
                </CardHeader>
                <CardContent>
                    <div className="overflow-x-auto">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Date</TableHead>
                                    <TableHead>Complainant</TableHead>
                                    <TableHead>Staff</TableHead>
                                    <TableHead>Rating</TableHead>
                                    <TableHead className="text-right">Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {sortedComplaints.length > 0 ? (
                                    sortedComplaints.map(c => (
                                        <TableRow key={c.id}>
                                            <TableCell>{format(parseISO(c.date), 'dd-MM-yyyy')}</TableCell>
                                            <TableCell>{c.complainantName || 'Anonymous'}</TableCell>
                                            <TableCell>{c.staffFeedback.map(fb => fb.staffName).join(', ')}</TableCell>
                                            <TableCell>
                                                <div className="flex items-center gap-1">
                                                    {c.staffFeedback.map(fb => (
                                                        <Badge key={fb.staffId} variant={fb.rating < 2 ? "destructive" : "secondary"}>{fb.rating}/5</Badge>
                                                    ))}
                                                </div>
                                            </TableCell>
                                            <TableCell className="text-right">
                                                <Button variant="ghost" size="icon" onClick={() => handleEdit(c)}><Edit className="h-4 w-4"/></Button>
                                                <AlertDialog>
                                                    <AlertDialogTrigger asChild><Button variant="ghost" size="icon" className="text-destructive"><Trash2 className="h-4 w-4"/></Button></AlertDialogTrigger>
                                                    <AlertDialogContent>
                                                        <AlertDialogHeader><AlertDialogTitle>Are you sure?</AlertDialogTitle><AlertDialogDescription>This complaint will be permanently deleted.</AlertDialogDescription></AlertDialogHeader>
                                                        <AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel><AlertDialogAction onClick={() => handleDelete(c)}>Delete</AlertDialogAction></AlertDialogFooter>
                                                    </AlertDialogContent>
                                                </AlertDialog>
                                            </TableCell>
                                        </TableRow>
                                    ))
                                ) : (
                                    <TableRow><TableCell colSpan={5} className="text-center h-24">No complaints have been logged.</TableCell></TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </div>
                </CardContent>
                <CardFooter>
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button variant="outline"><Download className="mr-2"/>Download Report</Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent>
                            <DropdownMenuItem onClick={() => handleExport('pdf')}><FileText className="mr-2"/>As PDF</DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleExport('excel')}><FileSpreadsheet className="mr-2"/>As Excel</DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                </CardFooter>
            </Card>

             <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
                <DialogContent className="max-w-2xl">
                    <DialogHeader>
                        <DialogTitleModal>{editingComplaint ? 'Edit Complaint' : 'Log New Complaint'}</DialogTitleModal>
                    </DialogHeader>
                    <ComplaintForm 
                        onSave={handleSave} 
                        onCancel={() => { setIsFormOpen(false); setEditingComplaint(null); }} 
                        complaintToEdit={editingComplaint}
                        allStaff={allStaff}
                    />
                </DialogContent>
            </Dialog>
        </div>
    )
}
