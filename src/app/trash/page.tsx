

"use client";

import React, {useState} from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Trash2, Undo, ServerCrash } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useTrash } from '@/hooks/use-trash';
import { format, differenceInDays } from 'date-fns';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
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
import { useToast } from '@/hooks/use-toast';
import { Skeleton } from '@/components/ui/skeleton';

const getItemDescription = (itemData: any): string => {
    if (!itemData) return 'Unknown Item';
    if(itemData.name) return itemData.name;
    if(itemData.title) return itemData.title;
    if(itemData.label) return itemData.label;
    if(itemData.disease) return `${itemData.disease} Patient (${itemData.name})`;
    if(itemData.placeConduct) return `Collection at ${itemData.placeConduct}`;
    if(itemData.noticeNumber) return `Notice #${itemData.noticeNumber}`;
    return `Item ID: ${itemData.id}`;
}

const getDaysRemaining = (deletedAt: string) => {
    const remaining = 30 - differenceInDays(new Date(), new Date(deletedAt));
    return remaining > 0 ? remaining : 0;
}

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
                <AlertDialogFooter>
                    <AlertDialogCancel onClick={handleCancel}>Cancel</AlertDialogCancel>
                    <AlertDialogAction onClick={handleAction} className={step === 2 ? "bg-destructive hover:bg-destructive/90" : ""}>
                        {step === 1 ? 'Continue' : 'Yes, delete permanently'}
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    )
}

export default function TrashPage() {
    const router = useRouter();
    const { toast } = useToast();
    const { trashedItems, restoreItem, permanentDeleteItem, isDataLoaded } = useTrash();

    const handleRestore = (item: any) => {
        restoreItem(item);
        toast({ title: "Item Restored", description: `${getItemDescription(item.data)} has been restored successfully.` });
    };

    const handlePermanentDelete = (id: string, dataType: string) => {
        permanentDeleteItem(id, dataType);
        toast({ title: "Item Permanently Deleted", description: `The item has been permanently removed.`, variant: 'destructive' });
    };

    if (!isDataLoaded) {
        return (
            <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
                <Skeleton className="h-12 w-1/2" />
                <Card>
                    <CardHeader>
                        <Skeleton className="h-8 w-1/4" />
                        <Skeleton className="h-4 w-1/3" />
                    </CardHeader>
                    <CardContent>
                        <Skeleton className="h-40 w-full" />
                    </CardContent>
                </Card>
            </div>
        );
    }

    return (
        <div className="flex-1 space-y-4 p-4 md:p-8 pt-6 page-trash">
            <div className="flex items-center gap-4">
                <Button variant="default" size="lg" className="h-12 w-12 p-0 border-2 border-primary-foreground/50 shadow-lg" onClick={() => router.back()}>
                    <ArrowLeft className="h-6 w-6" />
                </Button>
                <div>
                    <h2 className="text-3xl font-bold tracking-tight">Trash / Deleted Information</h2>
                    <p className="text-muted-foreground">Items are permanently deleted after 30 days.</p>
                </div>
            </div>
            
            <Card>
                <CardHeader>
                    <CardTitle>Deleted Items</CardTitle>
                    <CardDescription>
                        You have {trashedItems.length} item(s) in the trash.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    {trashedItems.length === 0 ? (
                        <div className="flex flex-col items-center justify-center h-60 border-2 border-dashed rounded-lg">
                            <ServerCrash className="h-12 w-12 text-muted-foreground" />
                            <p className="mt-4 text-lg text-muted-foreground">The trash is empty.</p>
                        </div>
                    ) : (
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Type</TableHead>
                                    <TableHead>Description</TableHead>
                                    <TableHead>Deleted On</TableHead>
                                    <TableHead>Days Remaining</TableHead>
                                    <TableHead className="text-right">Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {trashedItems.map(item => (
                                    <TableRow key={item.id}>
                                        <TableCell><Badge variant="outline">{item.dataType}</Badge></TableCell>
                                        <TableCell className="font-medium">{getItemDescription(item.data)}</TableCell>
                                        <TableCell>{format(new Date(item.deletedAt), 'PPP p')}</TableCell>
                                        <TableCell>{getDaysRemaining(item.deletedAt)} days</TableCell>
                                        <TableCell className="text-right">
                                            <Button variant="ghost" size="icon" onClick={() => handleRestore(item)}>
                                                <Undo className="h-4 w-4 text-primary" />
                                            </Button>
                                             <DoubleConfirmationDialog
                                                onConfirm={() => handlePermanentDelete(item.id, item.dataType)}
                                                triggerText={
                                                     <Button variant="ghost" size="icon" className="text-destructive">
                                                        <Trash2 className="h-4 w-4" />
                                                    </Button>
                                                }
                                                title="Are you sure?"
                                                description="This action cannot be undone. This will permanently delete the item from the trash."
                                            />
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
