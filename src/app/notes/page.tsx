
"use client";

import React, { useState, useMemo } from 'react';
import { useAppContext } from '@/context/app-context';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { ArrowLeft, PlusCircle, Save, Trash2, Edit, Download, Eye, NotebookPen, Pencil } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useToast } from '@/hooks/use-toast';
import type { Note } from '@/lib/types';
import { format, parseISO } from 'date-fns';
import { Separator } from '@/components/ui/separator';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import { addFontAndSet } from '@/lib/fonts/PTSans-Regular-normal';

export default function NotesPage() {
    const router = useRouter();
    const { settings, updateNotes } = useAppContext();
    const { toast } = useToast();

    const notes = useMemo(() => settings.notes || [], [settings.notes]);

    const [title, setTitle] = useState('');
    const [content, setContent] = useState('');
    const [editingNote, setEditingNote] = useState<Note | null>(null);
    const [viewingNote, setViewingNote] = useState<Note | null>(null);

    const sortedNotes = useMemo(() => {
        return [...notes].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    }, [notes]);

    const handleSave = () => {
        if (!title.trim() || !content.trim()) {
            toast({ variant: 'destructive', title: 'Missing fields', description: 'Heading and Detailed Text are required.' });
            return;
        }

        if (editingNote) {
            updateNotes(prev => prev.map(n => n.id === editingNote.id ? { ...n, title, content } : n));
            toast({ title: 'Note Updated' });
        } else {
            const newNote: Note = {
                id: `note-${Date.now()}`,
                title,
                content,
                createdAt: new Date().toISOString(),
            };
            updateNotes(prev => [newNote, ...(prev || [])]);
            toast({ title: 'Note Saved' });
        }
        
        setTitle('');
        setContent('');
        setEditingNote(null);
    };
    
    const handleEdit = (note: Note) => {
        setEditingNote(note);
        setTitle(note.title);
        setContent(note.content);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const handleDelete = (id: string) => {
        updateNotes(prev => prev.filter(n => n.id !== id));
        toast({ title: 'Note Deleted', variant: 'destructive' });
    };
    
    const handleDownload = (note: Note) => {
        const doc = new jsPDF();
        addFontAndSet(doc);
        const pageWidth = doc.internal.pageSize.getWidth();
        
        doc.setFontSize(18);
        doc.text(note.title, pageWidth / 2, 20, { align: 'center' });
        
        doc.setFontSize(10);
        doc.text(`Created on: ${format(parseISO(note.createdAt), 'PPP p')}`, pageWidth / 2, 28, { align: 'center' });

        doc.setLineWidth(0.5);
        doc.line(15, 35, pageWidth - 15, 35);
        
        doc.setFontSize(12);
        const splitContent = doc.splitTextToSize(note.content, pageWidth - 30);
        doc.text(splitContent, 15, 45);

        doc.save(`${note.title.replace(/\s+/g, '_')}.pdf`);
        toast({ title: "PDF Downloaded" });
    };
    
    const handleCancelEdit = () => {
        setEditingNote(null);
        setTitle('');
        setContent('');
    }

    return (
        <div className="flex-1 space-y-4 p-4 md:p-8 pt-6 overflow-x-hidden max-w-full">
            <div className="flex items-center gap-4">
                <Button variant="default" size="lg" className="h-12 w-12 p-0" onClick={() => router.back()}>
                    <ArrowLeft className="h-6 w-6" />
                </Button>
                <div>
                    <h2 className="text-3xl font-bold tracking-tight flex items-center gap-2">
                        <NotebookPen className="text-primary"/> Notes
                    </h2>
                    <p className="text-muted-foreground">Manage your real-time synced personal or official notes.</p>
                </div>
            </div>
            
            <Card className="border-primary/20 shadow-lg overflow-hidden">
                <CardHeader>
                    <CardTitle className="text-lg font-bold">{editingNote ? 'Edit Note' : 'Create a New Note'}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                    <Input 
                        placeholder="Heading / Title" 
                        value={title} 
                        onChange={(e) => setTitle(e.target.value)} 
                        className="text-lg font-bold border-primary/10"
                    />
                    <Textarea 
                        placeholder="Start typing your notes here..." 
                        value={content} 
                        onChange={(e) => setContent(e.target.value)} 
                        rows={6}
                        className="border-primary/10 resize-none"
                    />
                </CardContent>
                <CardFooter className="flex justify-end gap-2">
                    {editingNote && <Button variant="ghost" onClick={handleCancelEdit}>Cancel Edit</Button>}
                    <Button onClick={handleSave} className="font-bold">
                        {editingNote ? <Save className="mr-2 h-4 w-4"/> : <PlusCircle className="mr-2 h-4 w-4"/>}
                        {editingNote ? 'Update Note' : 'Save Note'}
                    </Button>
                </CardFooter>
            </Card>

            <Separator className="my-8" />

            <h3 className="text-xl font-black tracking-tight text-slate-700 uppercase">Saved Records</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {sortedNotes.length > 0 ? (
                    sortedNotes.map(note => (
                        <Card key={note.id} className="hover:shadow-md transition-shadow overflow-hidden">
                            <CardHeader className="pb-2">
                                <div className="flex justify-between items-start">
                                    <CardTitle className="text-base font-bold line-clamp-1">{note.title}</CardTitle>
                                    <div className="flex items-center gap-1">
                                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setViewingNote(note)}><Eye className="h-4 w-4"/></Button>
                                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleEdit(note)}><Pencil className="h-4 w-4 text-blue-600"/></Button>
                                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleDownload(note)}><Download className="h-4 w-4 text-green-600"/></Button>
                                        <AlertDialog>
                                            <AlertDialogTrigger asChild>
                                                <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive"><Trash2 className="h-4 w-4"/></Button>
                                            </AlertDialogTrigger>
                                            <AlertDialogContent>
                                                <AlertDialogHeader><AlertDialogTitle>Delete this note?</AlertDialogTitle><AlertDialogDescription>This action will permanently delete this note from the database.</AlertDialogDescription></AlertDialogHeader>
                                                <AlertDialogFooter>
                                                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                    <AlertDialogAction onClick={() => handleDelete(note.id)} className="bg-destructive hover:bg-destructive/90">Delete</AlertDialogAction>
                                                </AlertDialogFooter>
                                            </AlertDialogContent>
                                        </AlertDialog>
                                    </div>
                                </div>
                                <CardDescription className="text-[10px]">
                                    {format(parseISO(note.createdAt), 'PPP p')}
                                </CardDescription>
                            </CardHeader>
                            <CardContent>
                                <p className="line-clamp-3 text-xs text-muted-foreground">{note.content}</p>
                            </CardContent>
                        </Card>
                    ))
                ) : (
                    <div className="col-span-full py-20 text-center border-2 border-dashed rounded-xl bg-muted/20">
                        <NotebookPen className="mx-auto h-12 w-12 text-muted-foreground opacity-20 mb-4" />
                        <p className="text-muted-foreground font-bold">No notes saved yet.</p>
                    </div>
                )}
            </div>

            <Dialog open={!!viewingNote} onOpenChange={() => setViewingNote(null)}>
                <DialogContent className="max-w-2xl w-[95vw]">
                    <DialogHeader>
                        <DialogTitle className="text-2xl font-bold">{viewingNote?.title}</DialogTitle>
                        <DialogDescription>Created on: {viewingNote && format(parseISO(viewingNote.createdAt), 'PPP p')}</DialogDescription>
                    </DialogHeader>
                    <div className="max-h-[60vh] overflow-y-auto pr-4 py-4 border-t mt-4">
                        <p className="whitespace-pre-wrap text-slate-800 leading-relaxed">{viewingNote?.content}</p>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setViewingNote(null)}>Close</Button>
                        <Button onClick={() => viewingNote && handleDownload(viewingNote)}><Download className="mr-2 h-4 w-4"/> Download PDF</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
