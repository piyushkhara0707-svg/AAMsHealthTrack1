
"use client";

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import type { ArchivedData, YearlyArchivedData, Patient } from '@/lib/types';
import { format, parseISO } from 'date-fns';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { FileDown, Archive as ArchiveIcon, Calendar as CalendarIcon, RotateCcw } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useAppContext } from '@/context/app-context';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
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

const DATA_TYPE_LABELS: { [key: string]: string } = {
    dengue_patients: 'Dengue Patients',
    malaria_patients: 'Malaria Patients',
    leprosy_patients: 'Leprosy Patients',
    dengue_reports: 'Dengue Reports',
    malaria_reports: 'Malaria Reports',
    leprosy_reports: 'Leprosy Reports',
    breeding_site_reports: 'Breeding Site Reports',
    filariaCollections: 'Filaria Collections',
    industries: 'Industries',
    chawls: 'Chawls',
    schools: 'Schools',
    anganwadis: 'Anganwadis',
    nvbdcpNotices: 'NVBDCP Notices',
    nvbdcpNoticePhotos: 'NVBDCP Notice Photos',
    leprosySuspects: 'Leprosy Suspects',
};

const getItemName = (item: any, dataType: string): string => {
    if (dataType.includes('patients') || dataType.includes('suspects')) {
        return (item as Patient).name || 'Unknown Patient';
    }
    if (dataType.includes('reports') && item.month !== undefined) {
        return `${format(new Date(item.year, item.month), 'MMMM yyyy')} Report`;
    }
     if (item.name) return item.name;
    if (item.placeConduct) return `Collection at ${item.placeConduct}`;
    return item.id;
}


export default function ArchivePage() {
  const [centreArchives, setCentreArchives] = useState<ArchivedData[]>([]);
  const [yearlyArchives, setYearlyArchives] = useState<YearlyArchivedData[]>([]);
  const [hasMounted, setHasMounted] = useState(false);
  const { restoreArchivedItem } = useAppContext();
  const { toast } = useToast();

  useEffect(() => {
    try {
      const savedCentreArchives = localStorage.getItem('app_archives');
      if (savedCentreArchives) {
        setCentreArchives(JSON.parse(savedCentreArchives));
      }
      const savedYearlyArchives = localStorage.getItem('app_yearly_archives');
      if (savedYearlyArchives) {
        setYearlyArchives(JSON.parse(savedYearlyArchives));
      }
    } catch (error) {
      console.error("Failed to load archives from localStorage", error);
    }
    setHasMounted(true);
  }, []);

  const downloadArchive = (archive: ArchivedData | YearlyArchivedData, type: 'centre' | 'yearly') => {
    const dataStr = JSON.stringify(archive, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    
    let filename = '';
    if (type === 'centre') {
        filename = `archive_${(archive as ArchivedData).settings.aamCentreId}_${archive.id}.json`;
    } else {
        filename = `yearly_archive_${(archive as YearlyArchivedData).year}.json`;
    }
    
    link.download = filename;
    link.href = url;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleRestore = (item: any, dataType: string, year: number) => {
    restoreArchivedItem(item, dataType, year);
    
    const updatedYearlyArchives = yearlyArchives.map(archive => {
        if (archive.year === year) {
            const updatedData = { ...archive.data };
            if (updatedData[dataType]) {
                updatedData[dataType] = updatedData[dataType].filter((i: any) => i.id !== item.id);
            }
            return { ...archive, data: updatedData };
        }
        return archive;
    });

    setYearlyArchives(updatedYearlyArchives);
    localStorage.setItem('app_yearly_archives', JSON.stringify(updatedYearlyArchives));
    toast({ title: "Item Restored", description: `${getItemName(item, dataType)} has been restored from the ${year} archive.` });
  };


  if (!hasMounted) {
    return <div className="p-8">Loading archived data...</div>;
  }

  return (
    <div className="p-4 md:p-8 page-archive">
      <Card>
        <CardHeader>
          <CardTitle>Data Archive</CardTitle>
          <CardDescription>
            This page contains read-only data from previous centres or years. You can restore items from yearly archives.
          </CardDescription>
        </CardHeader>
        <CardContent>
            <Tabs defaultValue="yearly">
                <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="yearly"><CalendarIcon className="mr-2"/>Yearly Archives</TabsTrigger>
                    <TabsTrigger value="centre"><ArchiveIcon className="mr-2"/>Centre Archives</TabsTrigger>
                </TabsList>
                <TabsContent value="yearly">
                    {yearlyArchives.length === 0 ? (
                        <p className="py-8 text-center text-muted-foreground">No yearly data has been archived yet.</p>
                    ) : (
                        <Accordion type="single" collapsible className="w-full">
                            {yearlyArchives.sort((a,b) => b.year - a.year).map((archive) => (
                                <AccordionItem value={String(archive.year)} key={archive.year}>
                                    <AccordionTrigger className="text-lg">
                                        <div className="flex justify-between w-full pr-4 items-center">
                                            <span>Year {archive.year}</span>
                                            <Button size="sm" variant="outline" onClick={(e) => { e.stopPropagation(); downloadArchive(archive, 'yearly'); }}><FileDown className="mr-2 h-4 w-4"/>Download</Button>
                                        </div>
                                    </AccordionTrigger>
                                    <AccordionContent>
                                        <Accordion type="multiple" className="w-full pl-4">
                                            {Object.entries(archive.data).map(([dataType, items]) => (
                                                items.length > 0 && (
                                                <AccordionItem value={dataType} key={dataType}>
                                                    <AccordionTrigger>{DATA_TYPE_LABELS[dataType] || dataType} ({items.length})</AccordionTrigger>
                                                    <AccordionContent className="max-h-60 overflow-y-auto">
                                                        <ul className="space-y-2 pr-4">
                                                            {items.map((item: any) => (
                                                                <li key={item.id} className="flex justify-between items-center text-sm p-2 bg-muted/50 rounded-md">
                                                                    <span>{getItemName(item, dataType)}</span>
                                                                    <AlertDialog>
                                                                        <AlertDialogTrigger asChild><Button size="sm" variant="ghost"><RotateCcw className="h-4 w-4 mr-2"/>Restore</Button></AlertDialogTrigger>
                                                                        <AlertDialogContent>
                                                                            <AlertDialogHeader>
                                                                                <AlertDialogTitle>Restore this item?</AlertDialogTitle>
                                                                                <AlertDialogDescription>This will move "{getItemName(item, dataType)}" back to the active data. Are you sure?</AlertDialogDescription>
                                                                            </AlertDialogHeader>
                                                                            <AlertDialogFooter>
                                                                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                                                <AlertDialogAction onClick={() => handleRestore(item, dataType, archive.year)}>Restore</AlertDialogAction>
                                                                            </AlertDialogFooter>
                                                                        </AlertDialogContent>
                                                                    </AlertDialog>
                                                                </li>
                                                            ))}
                                                        </ul>
                                                    </AccordionContent>
                                                </AccordionItem>
                                                )
                                            ))}
                                        </Accordion>
                                    </AccordionContent>
                                </AccordionItem>
                            ))}
                        </Accordion>
                    )}
                </TabsContent>
                 <TabsContent value="centre">
                    {centreArchives.length === 0 ? (
                        <p className="py-8 text-center text-muted-foreground">No centre data has been archived yet.</p>
                    ) : (
                        <Accordion type="single" collapsible className="w-full">
                        {centreArchives.map((archive) => (
                            <AccordionItem value={archive.id} key={archive.id}>
                            <AccordionTrigger>
                                <div className="flex justify-between w-full pr-4 items-center">
                                    <div className="text-left">
                                        <p className="font-semibold">{archive.settings.aamCentreName}</p>
                                        <p className="text-sm text-muted-foreground">Archived on: {format(parseISO(archive.id), 'dd MMM yyyy, hh:mm a')}</p>
                                    </div>
                                    <Badge variant="secondary">
                                        {archive.denguePatients.length} Patients
                                    </Badge>
                                </div>
                            </AccordionTrigger>
                            <AccordionContent>
                                <div className="space-y-4 p-4 bg-muted/50 rounded-md">
                                    <div>
                                        <h4 className="font-semibold">Centre Details</h4>
                                        <ul className="text-sm list-disc list-inside">
                                            <li><strong>PHC:</strong> {archive.settings.phcName}</li>
                                            <li><strong>District:</strong> {archive.settings.districtName}</li>
                                            <li><strong>District Hospital:</strong> {archive.settings.districtHospitalName}</li>
                                        </ul>
                                    </div>
                                    <div>
                                        <h4 className="font-semibold">Archived Data Summary</h4>
                                        <ul className="text-sm list-disc list-inside">
                                            <li><strong>Dengue Reports:</strong> {archive.dengueReports.length}</li>
                                            <li><strong>Dengue Patients:</strong> {archive.denguePatients.length}</li>
                                            <li><strong>Breeding Site Reports:</strong> {archive.breedingSiteReports?.length || 0}</li>
                                        </ul>
                                    </div>
                                    <Button onClick={() => downloadArchive(archive, 'centre')} size="sm" variant="outline">
                                        <FileDown className="mr-2 h-4 w-4"/>
                                        Download Full Archive (.json)
                                    </Button>
                                </div>
                            </AccordionContent>
                            </AccordionItem>
                        ))}
                        </Accordion>
                    )}
                 </TabsContent>
            </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}
