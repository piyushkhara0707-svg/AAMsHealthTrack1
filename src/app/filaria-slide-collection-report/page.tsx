
"use client";

import React, { useState, useMemo, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowLeft, PlusCircle, Trash2, Edit, Beaker, MoreHorizontal, Eye, FileText, FileSpreadsheet } from 'lucide-react';
import { useRouter } from 'next/navigation';
import type { FilariaNightBloodSlideCollection } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { format, getYear, getMonth, parseISO } from 'date-fns';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Dialog, DialogContent, DialogHeader, DialogTitle as DialogTitleModal, DialogTrigger, DialogDescription } from '@/components/ui/dialog';
import FilariaNightBloodSlideCollectionForm from '@/components/filaria-form';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { useAppContext } from '@/context/app-context';
import SetupScreen from '@/components/setup-screen';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import * as XLSX from 'xlsx';

const months = Array.from({ length: 12 }, (_, i) => format(new Date(2000, i, 1), 'MMMM'));

const FilariaDetailsView = ({ collection }: { collection: FilariaNightBloodSlideCollection | null }) => {
    if (!collection) return null;

    return (
        <div className="space-y-3">
            <p><strong>Date:</strong> {format(parseISO(collection.date), 'PPP')}</p>
            <p><strong>Address:</strong> {collection.generatedAddress || collection.placeConduct}</p>
            <p><strong>Time:</strong> {collection.startTime} - {collection.endTime}</p>
            <p><strong>Population Covered:</strong> {collection.populationCovered}</p>
            <p><strong>Houses Visited:</strong> {collection.housesVisited}</p>
            <p><strong>Local Slides:</strong> {collection.localSlides}</p>
            <p><strong>Migrant Slides:</strong> {collection.migrantSlides}</p>
            <p><strong>Total Slides:</strong> {collection.totalSlides}</p>
            <p><strong>Positive Slides:</strong> {collection.positiveSlides}</p>
            <p><strong>Remarks:</strong> {collection.remarks || 'N/A'}</p>
             {collection.presentStaff && (
                <div>
                    <strong>Present Staff:</strong>
                    <ul className="list-disc list-inside">
                        {collection.presentStaff.roles?.map(role => <li key={role}>{role}</li>)}
                        {collection.presentStaff.manualStaff?.map(staff => <li key={staff.id}>{staff.name} ({staff.designation})</li>)}
                    </ul>
                </div>
            )}
        </div>
    )
}

export default function FilariaCollectionPage() {
  const router = useRouter();
  const { settings, updateSettings, isInitialSetup } = useAppContext();
  const [collections, setCollections] = useState<FilariaNightBloodSlideCollection[]>(settings.filariaCollections || []);
  const [editingCollection, setEditingCollection] = useState<FilariaNightBloodSlideCollection | null>(null);
  const [viewingCollection, setViewingCollection] = useState<FilariaNightBloodSlideCollection | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const { toast } = useToast();
  const [hasMounted, setHasMounted] = useState(false);

  const faliyas = useMemo(() => {
    if (!settings.faliyas) return [];
    return settings.faliyas.map(f => f.name);
  }, [settings.faliyas]);

  useEffect(() => {
    setHasMounted(true);
  }, []);

  useEffect(() => {
      if (hasMounted) {
          const newSettings = { ...settings, filariaCollections: collections };
          updateSettings(newSettings);
      }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [collections, hasMounted]);


   const collectionsByYear = useMemo(() => {
        if (!hasMounted) return [];
        const grouped: { [year: number]: FilariaNightBloodSlideCollection[] } = {};
        (collections || []).forEach(c => {
            const year = c.year || getYear(parseISO(c.date));
            if (!grouped[year]) grouped[year] = [];
            grouped[year].push(c);
        });
        return Object.entries(grouped).sort(([yearA], [yearB]) => Number(yearB) - Number(yearA));
    }, [collections, hasMounted]);

   const handleSave = (data: Omit<FilariaNightBloodSlideCollection, 'id' | 'year' | 'month' | 'srNo' | 'aamCentreId' | 'aamCentreName'>) => {
        if (!settings.aamCentreId) return;
        const collectionDate = parseISO(data.date);
        const year = getYear(collectionDate);
        const month = getMonth(collectionDate);

        setCollections(prev => {
            let currentCollections = [...(prev || [])];
             if (editingCollection) {
                toast({ title: 'Collection Updated' });
                return currentCollections.map(c => c.id === editingCollection.id ? { ...c, ...data, year, month, aamCentreId: settings.aamCentreId!, aamCentreName: settings.aamCentreName } as FilariaNightBloodSlideCollection : c)
            } else {
                const srNo = (currentCollections.filter(c => getYear(parseISO(c.date)) === year).length || 0) + 1;
                const newCollection: FilariaNightBloodSlideCollection = { ...data, id: `fnbsc-${Date.now()}`, year, month, srNo, aamCentreId: settings.aamCentreId!, aamCentreName: settings.aamCentreName };
                toast({ title: "Collection Added" });
                return [...currentCollections, newCollection];
            }
        });
       
        setIsFormOpen(false);
        setEditingCollection(null);
   };
   
   const handleDelete = (id: string) => {
       setCollections(prev => (prev || []).filter(c => c.id !== id));
       toast({title: 'Collection Deleted', variant: 'destructive'})
   }
   
    const handleExport = (format: 'pdf' | 'excel', collection?: FilariaNightBloodSlideCollection) => {
        const collectionsToExport = collection ? [collection] : collections;
        if (collectionsToExport.length === 0) {
            toast({ variant: 'destructive', title: 'No data to export' });
            return;
        }

        const data = collectionsToExport.map(c => ({
            'Date': format(parseISO(c.date), 'dd-MM-yyyy'),
            'Address': c.generatedAddress || c.placeConduct,
            'Team': (c.presentStaff?.manualStaff || []).map(s => s.name).join(', '),
            'Start Time': c.startTime,
            'End Time': c.endTime,
            'Total Slides': c.totalSlides,
            'Positive Slides': c.positiveSlides
        }));

        if (format === 'pdf') {
            const doc = new jsPDF();
            const pageHeight = doc.internal.pageSize.getHeight();
            doc.text(`Filaria Night Blood Slide Collection Report`, 14, 15);
            (doc as any).autoTable({
                head: [Object.keys(data[0])],
                body: data.map(row => Object.values(row)),
                startY: 20
            });
            const footerText = "Generated By - AAM's Health Track Pro Application";
            doc.setFontSize(8);
            doc.text(footerText, doc.internal.pageSize.getWidth() - 15, pageHeight - 10, { align: 'right' });
            doc.save(`filaria_report.pdf`);
        } else {
            const worksheet = XLSX.utils.json_to_sheet(data);
            const workbook = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(workbook, worksheet, 'Filaria Report');
            XLSX.writeFile(workbook, `filaria_report.xlsx`);
        }
        toast({ title: 'Export Successful' });
    }

  if (isInitialSetup) return <SetupScreen />;

  return (
    <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
        <div className="flex items-center gap-4">
            <Button variant="default" size="lg" className="h-12 w-12 p-0 border-2 border-primary-foreground/50 shadow-lg" onClick={() => router.back()}>
                <ArrowLeft className="h-6 w-6" />
            </Button>
            <div>
                <h2 className="text-3xl font-bold tracking-tight">Filaria Night Blood Slide Collections</h2>
                <p className="text-muted-foreground">Recorded filaria night blood slide collection activities.</p>
            </div>
        </div>
        <Card className="mt-6">
            <CardHeader className="flex flex-row items-center justify-between">
                <div>
                    <CardTitle>Collection Records</CardTitle>
                    <CardDescription>Manage all recorded collection drives for {settings.aamCentreName}.</CardDescription>
                </div>
                <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
                    <DialogTrigger asChild>
                        <Button onClick={() => { setEditingCollection(null); setIsFormOpen(true); }}><PlusCircle className="mr-2"/>Add Entry</Button>
                    </DialogTrigger>
                    <DialogContent className="sm:max-w-4xl">
                        <DialogHeader>
                            <DialogTitleModal>{editingCollection ? 'Edit Collection' : 'Add New Collection'}</DialogTitleModal>
                        </DialogHeader>
                        <FilariaNightBloodSlideCollectionForm 
                            onSave={handleSave} 
                            onCancel={() => setIsFormOpen(false)} 
                            collectionToEdit={editingCollection}
                            faliyas={faliyas}
                        />
                    </DialogContent>
                </Dialog>
            </CardHeader>
            <CardContent>
                <Accordion type="multiple" className="w-full space-y-4" defaultValue={collectionsByYear.length > 0 ? [String(collectionsByYear[0][0])] : []}>
                  {collectionsByYear.map(([year, yearCollections]) => (
                    <AccordionItem value={year} key={year}>
                      <AccordionTrigger className="text-xl font-bold bg-muted/50 px-4 rounded-md">{year}</AccordionTrigger>
                      <AccordionContent className="p-2">
                        <Table>
                            <TableHeader><TableRow><TableHead>Date</TableHead><TableHead>Address</TableHead><TableHead>Team</TableHead><TableHead>Total</TableHead><TableHead>Positive</TableHead><TableHead className="text-right">Actions</TableHead></TableRow></TableHeader>
                            <TableBody>
                                {yearCollections.sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime()).map(c => (
                                    <TableRow key={c.id}>
                                        <TableCell>{format(parseISO(c.date), 'dd-MM-yyyy')}</TableCell>
                                        <TableCell>{c.generatedAddress || c.placeConduct}</TableCell>
                                        <TableCell>{(c.presentStaff?.manualStaff || []).map(s => s.name).join(', ')}</TableCell>
                                        <TableCell>{c.totalSlides}</TableCell>
                                        <TableCell className="font-bold text-destructive">{c.positiveSlides}</TableCell>
                                        <TableCell className="text-right">
                                            <DropdownMenu>
                                                <DropdownMenuTrigger asChild>
                                                    <Button variant="ghost" size="icon"><MoreHorizontal /></Button>
                                                </DropdownMenuTrigger>
                                                <DropdownMenuContent>
                                                    <DropdownMenuItem onClick={() => setViewingCollection(c)}><Eye className="mr-2 h-4 w-4"/>View Details</DropdownMenuItem>
                                                    <DropdownMenuItem onClick={() => { setEditingCollection(c); setIsFormOpen(true); }}><Edit className="mr-2 h-4 w-4"/>Edit</DropdownMenuItem>
                                                    <DropdownMenuItem onClick={() => handleExport('pdf', c)}><FileText className="mr-2 h-4 w-4"/>Download PDF</DropdownMenuItem>
                                                    <DropdownMenuItem onClick={() => handleExport('excel', c)}><FileSpreadsheet className="mr-2 h-4 w-4"/>Download Excel</DropdownMenuItem>
                                                    <AlertDialog>
                                                        <AlertDialogTrigger asChild><DropdownMenuItem onSelect={e => e.preventDefault()} className="text-destructive"><Trash2 className="mr-2 h-4 w-4"/>Delete</DropdownMenuItem></AlertDialogTrigger>
                                                        <AlertDialogContent>
                                                            <AlertDialogHeader><AlertDialogTitle>Are you sure?</AlertDialogTitle><AlertDialogDescription>This will permanently delete this record.</AlertDialogDescription></AlertDialogHeader>
                                                            <AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel><AlertDialogAction onClick={() => handleDelete(c.id)}>Delete</AlertDialogAction></AlertDialogFooter>
                                                        </AlertDialogContent>
                                                    </AlertDialog>
                                                </DropdownMenuContent>
                                            </DropdownMenu>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                      </AccordionContent>
                    </AccordionItem>
                  ))}
                </Accordion>
                 {collectionsByYear.length === 0 && <p className="text-sm text-muted-foreground text-center py-4">No filaria collections recorded yet.</p>}
            </CardContent>
        </Card>
        <Dialog open={!!viewingCollection} onOpenChange={(open) => !open && setViewingCollection(null)}>
            <DialogContent>
                 <DialogHeader>
                    <DialogTitleModal>Collection Details</DialogTitleModal>
                 </DialogHeader>
                 <FilariaDetailsView collection={viewingCollection} />
            </DialogContent>
        </Dialog>
    </div>
  );
}
