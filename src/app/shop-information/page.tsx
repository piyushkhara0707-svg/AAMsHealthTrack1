
"use client";

import React, { useState, useMemo, useEffect, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ArrowLeft, PlusCircle, Trash2, Edit, Save, X, FileDown, Eye, FileText, FileSpreadsheet, MoreHorizontal, Store, Search, BadgeCheck, Globe, ExternalLink, Upload, Camera, FolderOpen, MapPin, ShieldCheck } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useToast } from '@/hooks/use-toast';
import { Separator } from '@/components/ui/separator';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle as DialogTitleModal, DialogFooter, DialogDescription } from '@/components/ui/dialog';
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
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import * as XLSX from 'xlsx';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import type { Shop } from '@/lib/types';
import Image from 'next/image';
import { useAppContext } from '@/context/app-context';
import { useTrash } from '@/hooks/use-trash';
import SetupScreen from '@/components/setup-screen';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { addFontAndSet } from '@/lib/fonts/PTSans-Regular-normal';
import { format } from 'date-fns';

const shopCategories = ["General Store", "Medical Store", "Food Store", "Clothes Store", "Liquor Store", "Dhaba", "Other"];
const foodCategories = ["Fast Food", "Thali", "Restaurant", "Cafe", "Sweet Shop"];
const statusOptions = ["Open (Permanent)", "Open (Temporary)", "Temporary Closed", "Permanent Closed"];

const ShopForm = ({ onSave, onCancel, shopToEdit }: { onSave: (data: Omit<Shop, 'id' | 'srNo' | 'createdAt' | 'aamCentreId' | 'aamCentreName'>) => void; onCancel: () => void; shopToEdit?: Shop | null; }) => {
    const [formData, setFormData] = useState(shopToEdit || {
        name: '', ownerName: '', category: '', contactNumber: '', status: 'Open (Permanent)', foodCategory: '', otherCategory: '', latitude: '', longitude: '', nearbyLandmark: ''
    });
    const { toast } = useToast();

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        setFormData(p => ({...p, [name]: value}));
    };

    const handleSelectChange = (name: keyof typeof formData, value: string) => {
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleSave = () => {
        if (!formData.name || !formData.ownerName || !formData.category) {
            toast({ title: 'Error', description: 'Establishment name, owner and category are required.', variant: 'destructive' });
            return;
        }
        onSave(formData as Omit<Shop, 'id' | 'srNo' | 'createdAt' | 'aamCentreId' | 'aamCentreName'>);
    };

    return (
        <div className="space-y-5 max-h-[75vh] overflow-y-auto p-1 pr-4 scrollbar-hide">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="space-y-1.5">
                    <Label className="text-[10px] font-black uppercase text-slate-500 ml-1">Establishment Name *</Label>
                    <Input name="name" value={formData.name} onChange={handleChange} className="h-10 font-black uppercase text-xs border-slate-200" placeholder="e.g., SAI GENERAL STORE" />
                </div>
                <div className="space-y-1.5">
                    <Label className="text-[10px] font-black uppercase text-slate-500 ml-1">Owner Full Name *</Label>
                    <Input name="ownerName" value={formData.ownerName} onChange={handleChange} className="h-10 font-bold text-xs border-slate-200" placeholder="Enter owner name" />
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="space-y-1.5">
                    <Label className="text-[10px] font-black uppercase text-slate-500 ml-1">Trade Category *</Label>
                    <Select value={formData.category} onValueChange={(v) => handleSelectChange('category', v)}>
                        <SelectTrigger className="h-10 font-bold border-slate-200 uppercase text-xs"><SelectValue placeholder="Select Category"/></SelectTrigger>
                        <SelectContent className="rounded-xl">
                            {shopCategories.map(c => <SelectItem key={c} value={c} className="font-bold uppercase text-[10px]">{c}</SelectItem>)}
                        </SelectContent>
                    </Select>
                </div>
                {formData.category === 'Food Store' ? (
                    <div className="space-y-1.5">
                        <Label className="text-[10px] font-black uppercase text-slate-500 ml-1">Cuisine / Food Type</Label>
                        <Select value={formData.foodCategory} onValueChange={(v) => handleSelectChange('foodCategory', v)}>
                            <SelectTrigger className="h-10 font-bold border-slate-200 uppercase text-xs"><SelectValue placeholder="Select Food Category"/></SelectTrigger>
                            <SelectContent className="rounded-xl">
                                {foodCategories.map(c => <SelectItem key={c} value={c} className="font-bold uppercase text-[10px]">{c}</SelectItem>)}
                            </SelectContent>
                        </Select>
                    </div>
                ) : formData.category === 'Other' ? (
                    <div className="space-y-1.5">
                        <Label className="text-[10px] font-black uppercase text-slate-500 ml-1">Specify Category</Label>
                        <Input name="otherCategory" value={formData.otherCategory || ''} onChange={handleChange} className="h-10 font-bold border-slate-200" />
                    </div>
                ) : null}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="space-y-1.5">
                    <Label className="text-[10px] font-black uppercase text-slate-500 ml-1">Contact Number</Label>
                    <Input name="contactNumber" value={formData.contactNumber} onChange={handleChange} type="tel" className="h-10 font-mono font-bold border-slate-200 text-xs" placeholder="10-digit number" />
                </div>
                <div className="space-y-1.5">
                    <Label className="text-[10px] font-black uppercase text-slate-500 ml-1">Operational Status</Label>
                    <Select value={formData.status} onValueChange={(v) => handleSelectChange('status', v)}>
                        <SelectTrigger className="h-10 font-black border-slate-200 uppercase text-[9px]"><SelectValue /></SelectTrigger>
                        <SelectContent className="rounded-xl">
                            {statusOptions.map(s => <SelectItem key={s} value={s} className="font-bold uppercase text-[10px]">{s}</SelectItem>)}
                        </SelectContent>
                    </Select>
                </div>
            </div>

            <div className="space-y-1.5">
                <Label className="text-[10px] font-black uppercase text-slate-500 ml-1">Nearby Landmark / Location Ref.</Label>
                <Input name="nearbyLandmark" value={formData.nearbyLandmark || ''} onChange={handleChange} placeholder="e.g., Adjacent to Panchayat Bhavan" className="h-10 font-bold border-slate-200 text-xs" />
            </div>

            <Separator className="bg-slate-100" />

            <div className="space-y-4 bg-slate-50 p-5 rounded-[1.25rem] border-2 border-slate-100">
                <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-primary flex items-center gap-2">
                    <Globe className="h-3 w-3" /> Geolocation Coordinates
                </h4>
                <div className="grid grid-cols-2 gap-5">
                    <div className="space-y-1.5">
                        <Label className="text-[9px] font-black uppercase text-slate-400">Latitude</Label>
                        <Input name="latitude" value={formData.latitude} onChange={handleChange} placeholder="e.g., 20.2961" className="h-9 font-mono font-bold bg-white border-slate-200 text-xs" />
                    </div>
                    <div className="space-y-1.5">
                        <Label className="text-[9px] font-black uppercase text-slate-400">Longitude</Label>
                        <Input name="longitude" value={formData.longitude} onChange={handleChange} placeholder="e.g., 73.0123" className="h-9 font-mono font-bold bg-white border-slate-200 text-xs" />
                    </div>
                </div>
            </div>

            <DialogFooter className="border-t pt-5 bg-slate-50 -mx-6 px-6 -mb-6 pb-6">
                <Button variant="ghost" onClick={onCancel} className="font-black uppercase text-[10px]">Discard</Button>
                <Button onClick={handleSave} className="font-black uppercase tracking-widest shadow-xl shadow-primary/30 h-11 px-10 rounded-2xl">COMMIT RECORD</Button>
            </DialogFooter>
        </div>
    )
}

export default function ShopsPage() {
  const router = useRouter();
  const { toast } = useToast();
  const { settings, updateShops, isInitialSetup } = useAppContext();
  const { addToTrash } = useTrash();
  
  const [formOpen, setFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<Shop | null>(null);
  const [viewingShop, setViewingShop] = useState<Shop | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

  const sortedShops = useMemo(() => {
    const list = settings.shops || [];
    return [...list].sort((a,b) => a.name.localeCompare(b.name)).map((item, index) => ({ ...item, srNo: index + 1 }));
  }, [settings.shops]);

  const filteredShops = useMemo(() => {
    if (!searchTerm) return sortedShops;
    const lowerCaseSearch = searchTerm.toLowerCase();
    return sortedShops.filter(shop =>
      shop.name.toLowerCase().includes(lowerCaseSearch) ||
      shop.ownerName.toLowerCase().includes(lowerCaseSearch) ||
      shop.category.toLowerCase().includes(lowerCaseSearch)
    );
  }, [sortedShops, searchTerm]);


  const handleSave = (data: Omit<Shop, 'id' | 'srNo' | 'createdAt' | 'aamCentreId' | 'aamCentreName'>) => {
    const isEditing = !!editingItem;
    if (!settings.aamCentreId) return;

    const commonData = {
        aamCentreId: settings.aamCentreId,
        aamCentreName: settings.aamCentreName,
        createdAt: isEditing && editingItem ? editingItem.createdAt : new Date().toISOString()
    };

    let updatedList;
    if (isEditing) {
        updatedList = (settings.shops || []).map(s => s.id === editingItem!.id ? ({ ...s, ...data, ...commonData } as Shop) : s);
    } else {
        const newItem = { ...data, ...commonData, id: `shop-${Date.now()}` };
        updatedList = [...(settings.shops || []), newItem];
    }

    updateShops(updatedList as Shop[]);
    setFormOpen(false);
    setEditingItem(null);
    toast({ title: 'System Registry Updated' });
  };
  
  const handleDelete = (item: Shop) => {
    updateShops((settings.shops || []).filter(s => s.id !== item.id));
    addToTrash({
        id: item.id,
        dataType: 'shops',
        deletedAt: new Date().toISOString(),
        aamCentreId: item.aamCentreId,
        data: item,
    });
    toast({ title: 'Record Moved to Trash', variant: 'destructive' });
  };

  const handleExport = (formatType: 'pdf' | 'excel', singleShop?: Shop) => {
      const data = singleShop ? [singleShop] : filteredShops;
      if (data.length === 0) return;
      
      const filename = singleShop 
        ? `SHOP_AUDIT_${singleShop.name.replace(/\s/g, '_')}`
        : `SHOP_REGISTRY_${settings.aamCentreName.replace(/\s/g, '_')}`;
      
      if (formatType === 'pdf') {
        const doc = new jsPDF();
        addFontAndSet(doc);
        const pageWidth = doc.internal.pageSize.getWidth();
        const pageHeight = doc.internal.pageSize.getHeight();

        const drawFrame = () => {
            doc.setDrawColor(30, 41, 59);
            doc.setLineWidth(0.5);
            doc.rect(5, 5, pageWidth - 10, pageHeight - 10);
            doc.setLineWidth(0.1);
            doc.rect(6, 6, pageWidth - 12, pageHeight - 12);
        };

        if (singleShop) {
            drawFrame();
            doc.setFontSize(18).setFont('helvetica', 'bold');
            doc.text(settings.aamCentreName.toUpperCase(), pageWidth / 2, 15, { align: 'center' });
            doc.setFontSize(10).setFont('helvetica', 'normal');
            doc.text(`PHC: ${settings.phcName} | Official Audit Record`, pageWidth / 2, 22, { align: 'center' });
            
            doc.setFontSize(10).setFont('helvetica', 'bold').setTextColor(100);
            doc.text(singleShop.category.toUpperCase(), 15, 40);
            
            doc.setFontSize(24).setFont('helvetica', 'bold').setTextColor(0);
            doc.text(singleShop.name.toUpperCase(), 15, 50);
            
            doc.setDrawColor(200);
            doc.line(15, 55, pageWidth - 15, 55);

            (doc as any).autoTable({
                startY: 65,
                margin: { left: 15, right: 15 },
                body: [
                    ['Owner Name', singleShop.ownerName],
                    ['Category', `${singleShop.category}${singleShop.foodCategory ? ` (${singleShop.foodCategory})` : ''}`],
                    ['Status', singleShop.status],
                    ['Contact No.', singleShop.contactNumber || 'N/A'],
                    ['Nearby Landmark', singleShop.nearbyLandmark || 'N/A'],
                    ['Latitude', singleShop.latitude || 'N/A'],
                    ['Longitude', singleShop.longitude || 'N/A'],
                ],
                theme: 'grid',
                styles: { font: 'helvetica', fontSize: 11, cellPadding: 4 },
                columnStyles: { 0: { fontStyle: 'bold', cellWidth: 50, fillColor: [245, 247, 250] } }
            });

            if (singleShop.latitude && singleShop.longitude) {
                const qrY = (doc as any).lastAutoTable.finalY + 15;
                const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=https://www.google.com/maps?q=${singleShop.latitude},${singleShop.longitude}`;
                doc.setFontSize(10).text("Location QR Identification:", 15, qrY);
                doc.addImage(qrUrl, 'PNG', 15, qrY + 5, 40, 40);
            }

        } else {
            doc.setFontSize(18).setFont('helvetica', 'bold');
            doc.text("SHOP REGISTRY MASTER LIST", pageWidth / 2, 15, { align: 'center' });
            doc.setFontSize(10).setFont('helvetica', 'normal');
            doc.text(`${settings.aamCentreName} | Total Records: ${data.length}`, pageWidth / 2, 22, { align: 'center' });

            (doc as any).autoTable({
                startY: 30,
                head: [['#', 'ESTABLISHMENT NAME', 'OWNER', 'CATEGORY', 'STATUS']],
                body: data.map(s => [s.srNo, s.name.toUpperCase(), s.ownerName, s.category.toUpperCase(), s.status.toUpperCase()]),
                theme: 'grid',
                headStyles: { fillColor: [30, 41, 59], fontSize: 9, halign: 'center' },
                styles: { fontSize: 8, font: 'helvetica', halign: 'center' },
                columnStyles: { 1: { halign: 'left', cellWidth: 50 }, 2: { halign: 'left' } },
                didDrawPage: () => drawFrame()
            });
        }

        const footerText = `Generated via Health Track Pro | ${format(new Date(), 'PPP')}`;
        doc.setFontSize(7).setTextColor(150);
        doc.text(footerText, pageWidth - 15, pageHeight - 15, { align: 'right' });
        doc.save(`${filename}.pdf`);

      } else {
          const worksheet = XLSX.utils.json_to_sheet(data.map(d => ({
              SR: d.srNo, NAME: d.name, OWNER: d.ownerName, CATEGORY: d.category, STATUS: d.status, CONTACT: d.contactNumber, ADDRESS: d.nearbyLandmark
          })));
          const workbook = XLSX.utils.book_new();
          XLSX.utils.book_append_sheet(workbook, worksheet, "Shops");
          XLSX.writeFile(workbook, `${filename}.xlsx`);
      }
      toast({ title: 'Export Generated' });
  };

  if (isInitialSetup) return <SetupScreen />;

  return (
    <div className="flex flex-col min-h-screen bg-slate-50/30 p-4 md:p-8 pt-6 w-full max-w-full overflow-x-hidden">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Button variant="default" size="lg" className="h-12 w-12 p-0 shadow-lg" onClick={() => router.back()}>
            <ArrowLeft className="h-6 w-6" />
          </Button>
          <div>
            <h2 className="text-3xl font-black tracking-tighter uppercase text-slate-800">Shop Registry</h2>
            <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.3em] opacity-60">Commercial Infrastructure Index</p>
          </div>
        </div>
        <div className="flex gap-2 w-full md:w-auto">
            <Badge variant="outline" className="h-11 px-4 border-2 border-primary/20 bg-white flex items-center gap-2">
                <BadgeCheck className="h-4 w-4 text-primary" />
                <span className="font-black text-[10px] uppercase tracking-widest text-slate-600">Protocol Active</span>
            </Badge>
            <Button onClick={() => { setEditingItem(null); setFormOpen(true); }} className="font-black uppercase tracking-widest shadow-xl shadow-primary/30 h-11 px-8 rounded-2xl">
                <PlusCircle className="mr-2 h-4 w-4"/>ADD NEW SHOP
            </Button>
        </div>
      </div>
      
      <Card className="border-none shadow-xl rounded-[2.5rem] overflow-hidden bg-white mt-8">
          <CardHeader className="bg-slate-800 text-white p-8">
              <div className="flex flex-col sm:flex-row justify-between items-start md:items-center gap-6">
                  <div className="flex items-center gap-4">
                      <div className="h-14 w-14 rounded-2xl bg-primary/10 flex items-center justify-center text-primary border border-primary/20 shadow-inner">
                          <Store className="h-8 w-8" />
                      </div>
                      <div>
                          <CardTitle className="text-2xl font-black uppercase tracking-tight">Active Index</CardTitle>
                          <CardDescription className="text-slate-400 font-bold uppercase text-[10px] tracking-widest mt-1">Live Database of Establishments</CardDescription>
                      </div>
                  </div>
                  <div className="flex flex-wrap gap-3 w-full md:w-auto">
                    <div className="relative flex-1 md:w-72">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                        <Input
                            placeholder="Filter registry..."
                            className="pl-10 h-11 bg-slate-700/50 border-none text-white font-bold text-xs rounded-xl placeholder:text-slate-500 focus:ring-primary/20"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button variant="outline" className="h-11 font-black uppercase text-[10px] border-none bg-slate-700 text-white hover:bg-slate-600 rounded-xl px-6">
                                <FileDown className="mr-2 h-4 w-4"/> EXPORT REGISTRY
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="rounded-xl border-none shadow-2xl">
                            <DropdownMenuItem onClick={() => handleExport('pdf')} className="font-bold text-xs uppercase tracking-tight"><FileText className="mr-2 h-4 w-4 text-primary"/>Registry as PDF</DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleExport('excel')} className="font-bold text-xs uppercase tracking-tight"><FileSpreadsheet className="mr-2 h-4 w-4 text-green-600"/>Registry as Excel</DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
              </div>
          </CardHeader>
          <CardContent className="p-0">
              <div className="overflow-x-auto scrollbar-hide">
                  <Table>
                      <TableHeader className="bg-slate-50">
                          <TableRow>
                              <TableHead className="w-16 text-center font-black text-[10px] text-slate-500 border-r border-slate-200">#</TableHead>
                              <TableHead className="font-black text-[10px] text-slate-500 border-r border-slate-200 min-w-[200px]">ESTABLISHMENT NAME</TableHead>
                              <TableHead className="font-black text-[10px] text-slate-500 border-r border-slate-200">PRIMARY OWNER</TableHead>
                              <TableHead className="font-black text-[10px] text-slate-500 border-r border-slate-200">TRADE CATEGORY</TableHead>
                              <TableHead className="text-center font-black text-[10px] text-slate-500 border-r border-slate-200 min-w-[180px]">OPERATIONAL STATUS</TableHead>
                              <TableHead className="text-right font-black text-[10px] text-slate-500 pr-8">MANAGE</TableHead>
                          </TableRow>
                      </TableHeader>
                      <TableBody>
                          {filteredShops.length > 0 ? filteredShops.map(shop => (
                              <TableRow key={shop.id} className="h-20 hover:bg-primary/5 transition-colors border-slate-100">
                                  <TableCell className="text-center font-black text-slate-400 text-[10px] border-r border-slate-100">{shop.srNo}</TableCell>
                                  <TableCell className="border-r border-slate-100">
                                      <p className="font-black text-sm uppercase text-slate-800 tracking-tight leading-none">{shop.name}</p>
                                      {shop.nearbyLandmark && <p className="text-[8px] font-bold text-slate-400 uppercase mt-1 tracking-widest">{shop.nearbyLandmark}</p>}
                                  </TableCell>
                                  <TableCell className="font-bold text-xs text-slate-600 border-r border-slate-100 uppercase">{shop.ownerName}</TableCell>
                                  <TableCell className="border-r border-slate-100">
                                      <Badge variant="secondary" className="font-black text-[8px] uppercase h-5 border-none bg-slate-100 text-slate-600">{shop.category}</Badge>
                                  </TableCell>
                                  <TableCell className="text-center border-r border-slate-100 p-0">
                                      <div className="flex items-center justify-center h-full py-2">
                                          <div className={cn(
                                              "inline-flex flex-col items-center justify-center rounded-2xl px-6 py-2 shadow-xl ring-2 transition-all duration-300 min-w-[140px]",
                                              shop.status.includes('Permanent') 
                                                  ? "bg-green-600 text-white ring-green-200" 
                                                  : (shop.status.includes('Closed') ? "bg-slate-800 text-white ring-slate-200" : "bg-amber-500 text-white ring-amber-200")
                                          )}>
                                              <span className="text-[11px] font-black uppercase tracking-tighter leading-none">{shop.status}</span>
                                              <span className="text-[7px] font-black uppercase tracking-[0.2em] mt-1 opacity-60">SYSTEM STATUS</span>
                                          </div>
                                      </div>
                                  </TableCell>
                                  <TableCell className="text-right pr-6">
                                      <div className="flex justify-end gap-1">
                                          <Button variant="ghost" size="icon" className="h-9 w-9 text-primary hover:bg-primary/10 rounded-full" onClick={() => setViewingShop(shop)}><Eye className="h-4 w-4"/></Button>
                                          <Button variant="ghost" size="icon" className="h-9 w-9 text-blue-600 hover:bg-blue-50 rounded-full" onClick={() => { setEditingItem(shop); setFormOpen(true); }}><Edit className="h-4 w-4"/></Button>
                                          <AlertDialog>
                                              <AlertDialogTrigger asChild>
                                                  <Button variant="ghost" size="icon" className="h-9 w-9 text-destructive hover:bg-destructive/10 rounded-full"><Trash2 className="h-4 w-4"/></Button>
                                              </AlertDialogTrigger>
                                              <AlertDialogContent className="rounded-3xl border-none shadow-2xl">
                                                  <AlertDialogHeader>
                                                      <AlertDialogTitle className="font-black uppercase tracking-tighter text-destructive text-xl">Purge Registry Record?</AlertDialogTitle>
                                                      <AlertDialogDescription className="font-bold text-slate-600 pt-2">
                                                          Are you sure you want to remove <span className="text-slate-900 font-black">"{shop.name}"</span> from the official database? This action is irreversible.
                                                      </AlertDialogDescription>
                                                  </AlertDialogHeader>
                                                  <AlertDialogFooter>
                                                      <AlertDialogCancel className="font-bold rounded-xl">Cancel</AlertDialogCancel>
                                                      <AlertDialogAction onClick={() => handleDelete(shop)} className="bg-destructive font-black rounded-xl uppercase text-[10px] tracking-widest">COMMIT DELETE</AlertDialogAction>
                                                  </AlertDialogFooter>
                                              </AlertDialogContent>
                                          </AlertDialog>
                                      </div>
                                  </TableCell>
                              </TableRow>
                          )) : (
                              <TableRow>
                                  <TableCell colSpan={6} className="text-center py-32 opacity-20 flex flex-col items-center">
                                      <Store className="h-20 w-20 mb-4" />
                                      <p className="font-black text-xl uppercase tracking-[0.2em]">Registry Index Empty</p>
                                  </TableCell>
                              </TableRow>
                          )}
                      </TableBody>
                  </Table>
              </div>
          </CardContent>
          <CardFooter className="bg-slate-50 border-t p-6 flex justify-center">
              <p className="text-[10px] font-black uppercase text-slate-400 tracking-[0.5em]">AAM Commercial Infrastructure Protocol Active</p>
          </CardFooter>
      </Card>

      <Dialog open={formOpen} onOpenChange={(v) => { if(!v) { setFormOpen(false); setEditingItem(null); } }}>
        <DialogContent className="max-w-4xl rounded-[2rem] border-none shadow-2xl overflow-hidden p-0 bg-white">
            <DialogHeader className="bg-slate-800 text-white p-8">
                <DialogTitleModal className="text-3xl font-black uppercase tracking-tighter">{editingItem ? 'System Record Update' : 'New Registry Commitment'}</DialogTitleModal>
                <DialogDescription className="text-slate-400 font-bold uppercase text-[10px] tracking-widest mt-1">Official Establishment Entry Terminal</DialogDescription>
            </DialogHeader>
            <div className="p-8">
                <ShopForm onSave={handleSave} onCancel={() => { setFormOpen(false); setEditingItem(null); }} shopToEdit={editingItem}/>
            </div>
        </DialogContent>
      </Dialog>
      
      <Dialog open={!!viewingShop} onOpenChange={() => setViewingShop(null)}>
        <DialogContent className="max-w-xl rounded-[2.5rem] border-none shadow-2xl p-0 overflow-hidden bg-white">
            <DialogHeader className="bg-slate-800 text-white p-6 pb-4 space-y-1 text-left">
                <div className="flex justify-between items-start">
                    <div className="space-y-1">
                        <p className="text-primary font-black uppercase text-[9px] tracking-[0.3em]">{viewingShop?.category}</p>
                        <DialogTitleModal className="text-2xl md:text-3xl font-black uppercase tracking-tighter leading-tight text-white drop-shadow-sm">
                            {viewingShop?.name}
                        </DialogTitleModal>
                    </div>
                    <Badge className="bg-white/20 text-white border-none font-black text-[10px] py-1 px-3">RECORD AUDIT</Badge>
                </div>
            </DialogHeader>
            <ScrollArea className="max-h-[60vh] overflow-y-auto pr-2 scrollbar-hide">
                {viewingShop && (
                    <div className="p-6 space-y-6">
                        <div className="grid grid-cols-2 gap-5">
                            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 shadow-inner">
                                <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">OWNER ENTITY</p>
                                <p className="text-xs font-black text-slate-800 uppercase">{viewingShop.ownerName}</p>
                            </div>
                            <div className="p-0 rounded-2xl overflow-hidden shadow-inner">
                                <div className={cn(
                                    "flex flex-col items-center justify-center p-4 h-full ring-4 ring-inset ring-white/10",
                                    viewingShop.status.includes('Permanent') ? "bg-green-600" : "bg-amber-500"
                                )}>
                                    <p className="text-[7px] font-black text-white/60 uppercase tracking-widest mb-1">SYSTEM STATUS</p>
                                    <p className="text-xs font-black text-white uppercase text-center leading-none">{viewingShop.status}</p>
                                </div>
                            </div>
                        </div>

                        <div className="space-y-4">
                            <div className="flex items-center gap-3">
                                <div className="h-9 w-9 rounded-2xl bg-primary/10 flex items-center justify-center text-primary shadow-sm">
                                    <MapPin className="h-4 w-4" />
                                </div>
                                <div className="flex-1">
                                    <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Location Identifier</p>
                                    <p className="text-xs font-bold text-slate-700 uppercase leading-relaxed">{viewingShop.nearbyLandmark || 'No landmark recorded in registry.'}</p>
                                </div>
                            </div>
                            <div className="flex items-center gap-3">
                                <div className="h-9 w-9 rounded-2xl bg-primary/10 flex items-center justify-center text-primary shadow-sm">
                                    <BadgeCheck className="h-4 w-4" />
                                </div>
                                <div className="flex-1">
                                    <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Registry ID</p>
                                    <p className="text-[10px] font-mono font-bold text-slate-700 uppercase">{viewingShop.id}</p>
                                </div>
                            </div>
                        </div>

                        {viewingShop.latitude && viewingShop.longitude && (
                            <div className="p-5 bg-slate-900 rounded-[1.5rem] text-white flex flex-col items-center gap-5 shadow-2xl relative overflow-hidden">
                                <Globe className="absolute -right-4 -bottom-4 h-24 w-24 opacity-5" />
                                <div className="flex items-center justify-center gap-6 relative z-10 w-full">
                                    <div className="text-center">
                                        <p className="text-[9px] font-black text-primary uppercase tracking-widest mb-1">Terminal GPS</p>
                                        <div className="p-2 bg-white rounded-xl shadow-inner border-2 border-slate-800">
                                            <Image src={`https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=https://www.google.com/maps?q=${viewingShop.latitude},${viewingShop.longitude}`} alt="GPS QR" width={100} height={100} className="rounded-lg" />
                                        </div>
                                    </div>
                                    <div className="space-y-3 flex-1">
                                        <div>
                                            <p className="text-[7px] font-black text-slate-500 uppercase tracking-widest">LATITUDE</p>
                                            <p className="text-base font-mono font-bold tracking-tighter text-primary">{viewingShop.latitude}</p>
                                        </div>
                                        <div>
                                            <p className="text-[7px] font-black text-slate-500 uppercase tracking-widest">LONGITUDE</p>
                                            <p className="text-base font-mono font-bold tracking-tighter text-primary">{viewingShop.longitude}</p>
                                        </div>
                                        <Button asChild size="sm" className="w-full bg-primary hover:bg-primary/90 font-black text-[9px] uppercase h-8 rounded-xl">
                                            <a href={`https://www.google.com/maps?q=${viewingShop.latitude},${viewingShop.longitude}`} target="_blank" rel="noopener noreferrer">
                                                <ExternalLink className="mr-2 h-3.5 w-3.5"/> OPEN MAP
                                            </a>
                                        </Button>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </ScrollArea>
            <DialogFooter className="p-4 bg-slate-50 border-t flex flex-row gap-2">
                <Button variant="outline" onClick={() => viewingShop && handleExport('pdf', viewingShop)} className="flex-1 font-black text-[9px] uppercase h-10 border-2 bg-white shadow-sm"><FileDown className="mr-2 h-4 w-4"/>PRINT RECORD</Button>
                <Button className="flex-1 font-black uppercase tracking-widest h-10 text-[10px]" onClick={() => setViewingShop(null)}>CLOSE TERMINAL</Button>
            </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
