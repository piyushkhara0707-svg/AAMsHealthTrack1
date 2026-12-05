
"use client";

import React, { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import { useAppContext } from '@/context/app-context';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Save, FileSpreadsheet, Loader2, ShieldCheck, Bold, Italic, Underline, AlignLeft, AlignCenter, AlignRight, AlignVerticalJustifyStart, AlignVerticalJustifyCenter, AlignVerticalJustifyEnd, Type, Palette, Square } from 'lucide-react';
import { useParams, useRouter } from 'next/navigation';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import { addFontAndSet } from '@/lib/fonts/PTSans-Regular-normal';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

const ROWS = 1000;
const COLS = 100;

const getColumnLabel = (index: number) => {
    let label = '';
    while (index >= 0) {
        label = String.fromCharCode((index % 26) + 65) + label;
        index = Math.floor(index / 26) - 1;
    }
    return label;
};

const fontSizes = ["8px", "10px", "12px", "14px", "16px", "18px", "20px", "24px"];
const colors = ["#000000", "#ef4444", "#3b82f6", "#22c55e", "#eab308", "#8b5cf6", "#ffffff", "#f1f5f9"];

export default function SheetEditorPage() {
    const params = useParams();
    const id = params?.id as string;
    const router = useRouter();
    const { toast } = useToast();
    const { settings, updateSheets } = useAppContext();
    
    const sheet = useMemo(() => 
        (settings.sheets || []).find(s => s.id === id)
    , [settings.sheets, id]);

    const [sheetData, setSheetData] = useState<Record<number, Record<number, string | number>>>(sheet?.data || {});
    const [cellStyles, setCellStyles] = useState<Record<string, any>>(sheet?.styles || {});
    const [colWidths, setColWidths] = useState<Record<number, number>>(sheet?.colWidths || {});
    const [rowHeights, setRowHeights] = useState<Record<number, number>>(sheet?.rowHeights || {});
    
    const [activeCell, setActiveCell] = useState<{ r: number, c: number } | null>(null);
    const [inputValue, setInputValue] = useState('');
    const [isSaving, setIsSaving] = useState(false);

    useEffect(() => {
        if (sheet) {
            setSheetData(sheet.data || {});
            setCellStyles(sheet.styles || {});
            setColWidths(sheet.colWidths || {});
            setRowHeights(sheet.rowHeights || {});
        }
    }, [id]); // Only reset on ID change

    const activeStyle = useMemo(() => {
        if (!activeCell) return {};
        return cellStyles[`${activeCell.r}-${activeCell.c}`] || {};
    }, [activeCell, cellStyles]);

    const commitValue = useCallback(() => {
        if (!activeCell) return;
        const { r, c } = activeCell;
        setSheetData(prev => {
            const row = prev[r] || {};
            if (row[c] === inputValue) return prev;
            const newRow = { ...row, [c]: inputValue };
            if (inputValue === '') delete newRow[c];
            
            const newData = { ...prev, [r]: newRow };
            if (Object.keys(newRow).length === 0) delete newData[r];
            return newData;
        });
    }, [activeCell, inputValue]);

    const handleCellClick = (r: number, c: number) => {
        if (activeCell?.r === r && activeCell?.c === c) return;
        commitValue();
        setActiveCell({ r, c });
        setInputValue(String(sheetData[r]?.[c] || ''));
    };

    const updateActiveStyle = (updates: any) => {
        if (!activeCell) return;
        const key = `${activeCell.r}-${activeCell.c}`;
        setCellStyles(prev => ({
            ...prev,
            [key]: { ...(prev[key] || {}), ...updates }
        }));
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            commitValue();
            if (activeCell && activeCell.r < ROWS - 1) handleCellClick(activeCell.r + 1, activeCell.c);
        } else if (e.key === 'Tab') {
            e.preventDefault();
            commitValue();
            if (activeCell && activeCell.c < COLS - 1) handleCellClick(activeCell.r, activeCell.c + 1);
        } else if (e.key === 'Escape') {
            setActiveCell(null);
        }
    };

    const handleSave = async () => {
        if (!id) return;
        setIsSaving(true);
        commitValue();

        updateSheets(prev => (prev || []).map(s => 
            s.id === id ? { 
                ...s, 
                data: sheetData, 
                styles: cellStyles, 
                colWidths, 
                rowHeights, 
                updatedAt: new Date().toISOString() 
            } : s
        ));

        setTimeout(() => {
            setIsSaving(false);
            toast({ title: 'Cloud Sync Successful', description: 'Registry data committed.' });
        }, 500);
    };

    const handleExportExcel = () => {
        const title = sheet?.title || "SPREADSHEET";
        const rows = [];
        for (let r = 0; r < ROWS; r++) {
            if (sheetData[r]) {
                const row: any[] = [];
                for (let c = 0; c < COLS; c++) {
                    row.push(sheetData[r][c] || '');
                }
                if (row.some(v => v !== '')) rows.push(row);
            }
        }

        if (rows.length === 0) {
            toast({ variant: 'destructive', title: 'Empty Data' });
            return;
        }

        const headers = Array.from({ length: COLS }, (_, i) => getColumnLabel(i));
        const worksheet = XLSX.utils.aoa_to_sheet([headers, ...rows]);
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, "Sheet1");
        XLSX.writeFile(workbook, `${title.replace(/\s/g, '_')}.xlsx`);
    };

    const ToolbarButton = ({ active, onClick, icon: Icon, label }: any) => (
        <Button 
            variant="ghost" 
            size="icon" 
            className={cn("h-8 w-8", active && "bg-primary text-white hover:bg-primary hover:text-white")} 
            onClick={onClick}
            title={label}
        >
            <Icon className="h-4 w-4" />
        </Button>
    );

    return (
        <div className="flex flex-col h-screen bg-white overflow-hidden">
            <header className="bg-slate-800 text-white p-3 flex items-center justify-between shadow-xl z-20">
                <div className="flex items-center gap-4">
                    <Button variant="default" size="icon" className="h-8 w-8 shadow-lg" onClick={() => router.push('/sheets')}>
                        <ArrowLeft className="h-4 w-4" />
                    </Button>
                    <div className="flex flex-col">
                        <h2 className="text-base font-black tracking-tighter uppercase leading-none">{sheet?.title || 'SPREADSHEET'}</h2>
                        <p className="text-[8px] font-black text-primary uppercase tracking-[0.3em] mt-1 leading-none">REGISTRY TERMINAL v5.4</p>
                    </div>
                </div>
                <div className="flex items-center gap-3">
                    <Button variant="outline" size="sm" onClick={handleExportExcel} className="h-8 font-black uppercase text-[9px] border-white/20 bg-transparent text-white">
                        <FileSpreadsheet className="mr-1.5 h-3.5 w-3.5 text-green-400"/> EXCEL
                    </Button>
                    <Button size="sm" onClick={handleSave} disabled={isSaving} className="h-8 font-black uppercase text-[9px] px-6 shadow-lg shadow-primary/30">
                        {isSaving ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin"/> : <Save className="mr-1.5 h-3.5 w-3.5"/>} COMMIT
                    </Button>
                </div>
            </header>

            <div className="bg-slate-50 border-b p-1 px-4 flex items-center gap-2 shadow-sm z-10 flex-wrap">
                <div className="flex items-center gap-1 border-r pr-2 mr-1 border-slate-200">
                    <ToolbarButton active={activeStyle.bold} onClick={() => updateActiveStyle({ bold: !activeStyle.bold })} icon={Bold} label="Bold" />
                    <ToolbarButton active={activeStyle.italic} onClick={() => updateActiveStyle({ italic: !activeStyle.italic })} icon={Italic} label="Italic" />
                    <ToolbarButton active={activeStyle.underline} onClick={() => updateActiveStyle({ underline: !activeStyle.underline })} icon={Underline} label="Underline" />
                </div>

                <div className="flex items-center gap-1 border-r pr-2 mr-1 border-slate-200">
                    <ToolbarButton active={activeStyle.align === 'left'} onClick={() => updateActiveStyle({ align: 'left' })} icon={AlignLeft} label="Align Left" />
                    <ToolbarButton active={activeStyle.align === 'center'} onClick={() => updateActiveStyle({ align: 'center' })} icon={AlignCenter} label="Align Center" />
                    <ToolbarButton active={activeStyle.align === 'right'} onClick={() => updateActiveStyle({ align: 'right' })} icon={AlignRight} label="Align Right" />
                </div>

                <div className="flex items-center gap-2 border-r pr-2 mr-1 border-slate-200">
                    <Select value={activeStyle.fontSize || "12px"} onValueChange={(v) => updateActiveStyle({ fontSize: v })}>
                        <SelectTrigger className="h-8 w-20 text-[10px] font-bold"><SelectValue /></SelectTrigger>
                        <SelectContent className="rounded-xl">
                            {fontSizes.map(s => <SelectItem key={s} value={s} className="text-xs">{s}</SelectItem>)}
                        </SelectContent>
                    </Select>
                </div>

                <div className="flex items-center gap-1">
                    <Popover>
                        <PopoverTrigger asChild><Button variant="ghost" size="icon" className="h-8 w-8" style={{ color: activeStyle.color || '#000' }}><Type className="h-4 w-4"/></Button></PopoverTrigger>
                        <PopoverContent className="w-40 p-2 rounded-xl border-none shadow-2xl">
                            <div className="grid grid-cols-4 gap-1">
                                {colors.map(c => <div key={c} onClick={() => updateActiveStyle({ color: c })} className="h-6 w-6 rounded-full cursor-pointer border shadow-sm" style={{ backgroundColor: c }} />)}
                            </div>
                        </PopoverContent>
                    </Popover>
                    <Popover>
                        <PopoverTrigger asChild><Button variant="ghost" size="icon" className="h-8 w-8" style={{ color: activeStyle.bg || '#ccc' }}><Palette className="h-4 w-4"/></Button></PopoverTrigger>
                        <PopoverContent className="w-40 p-2 rounded-xl border-none shadow-2xl">
                            <div className="grid grid-cols-4 gap-1">
                                {colors.map(c => <div key={c} onClick={() => updateActiveStyle({ bg: c })} className="h-6 w-6 rounded-md cursor-pointer border shadow-sm" style={{ backgroundColor: c }} />)}
                            </div>
                        </PopoverContent>
                    </Popover>
                    <ToolbarButton active={activeStyle.border} onClick={() => updateActiveStyle({ border: !activeStyle.border })} icon={Square} label="Border" />
                </div>
            </div>

            <div className="bg-slate-50 border-b p-1.5 flex items-center gap-3 shadow-inner z-10">
                <div className="bg-white border rounded px-3 py-1 font-mono text-[10px] font-black text-primary min-w-[60px] text-center uppercase">
                    {activeCell ? `${getColumnLabel(activeCell.c)}${activeCell.r + 1}` : '--'}
                </div>
                <div className="flex-1 bg-white border rounded flex items-center px-3 h-8">
                    <input 
                        className="w-full bg-transparent border-none text-xs font-bold outline-none text-slate-700" 
                        value={inputValue}
                        onChange={e => setInputValue(e.target.value)}
                        onKeyDown={handleKeyDown}
                        placeholder="fx | Enter cell content..."
                    />
                </div>
            </div>

            <div className="flex-1 overflow-auto bg-slate-200 relative">
                <table className="border-collapse bg-white table-fixed">
                    <thead className="sticky top-0 z-30">
                        <tr>
                            <th className="w-12 h-8 bg-slate-100 border border-slate-300 sticky left-0 z-40" />
                            {Array.from({ length: COLS }, (_, i) => (
                                <th key={i} style={{ width: colWidths[i] || 120 }} className="h-8 bg-slate-100 border border-slate-300 font-black text-[10px] text-slate-500 uppercase relative">
                                    {getColumnLabel(i)}
                                    <div 
                                        className="absolute right-0 top-0 w-1 h-full cursor-col-resize hover:bg-primary/50"
                                        onMouseDown={(e) => {
                                            const startX = e.pageX;
                                            const startWidth = colWidths[i] || 120;
                                            const moveListener = (ev: MouseEvent) => {
                                                const newWidth = Math.max(40, startWidth + (ev.pageX - startX));
                                                setColWidths(prev => ({ ...prev, [i]: newWidth }));
                                            };
                                            const upListener = () => {
                                                window.removeEventListener('mousemove', moveListener);
                                                window.removeEventListener('mouseup', upListener);
                                            };
                                            window.addEventListener('mousemove', moveListener);
                                            window.addEventListener('mouseup', upListener);
                                        }}
                                    />
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {Array.from({ length: 100 }, (_, r) => ( // Render 100 for now, full 1000 can be slow without virtualization
                            <tr key={r} style={{ height: rowHeights[r] || 32 }}>
                                <td className="w-12 bg-slate-100 border border-slate-300 sticky left-0 z-20 text-center font-bold text-[9px] text-slate-400 relative">
                                    {r + 1}
                                    <div 
                                        className="absolute bottom-0 left-0 w-full h-1 cursor-row-resize hover:bg-primary/50"
                                        onMouseDown={(e) => {
                                            const startY = e.pageY;
                                            const startHeight = rowHeights[r] || 32;
                                            const moveListener = (ev: MouseEvent) => {
                                                const newHeight = Math.max(20, startHeight + (ev.pageY - startY));
                                                setRowHeights(prev => ({ ...prev, [r]: newHeight }));
                                            };
                                            const upListener = () => {
                                                window.removeEventListener('mousemove', moveListener);
                                                window.removeEventListener('mouseup', upListener);
                                            };
                                            window.addEventListener('mousemove', moveListener);
                                            window.addEventListener('mouseup', upListener);
                                        }}
                                    />
                                </td>
                                {Array.from({ length: COLS }, (_, c) => {
                                    const value = sheetData[r]?.[c] || '';
                                    const style = cellStyles[`${r}-${c}`] || {};
                                    const isSelected = activeCell?.r === r && activeCell?.c === c;

                                    return (
                                        <td 
                                            key={c} 
                                            onClick={() => handleCellClick(r, c)}
                                            className={cn(
                                                "border border-slate-200 cursor-cell relative truncate transition-all",
                                                isSelected ? "ring-2 ring-primary ring-inset z-10 bg-primary/5 shadow-inner" : "hover:bg-slate-50",
                                                style.border && "border-2 border-slate-800"
                                            )}
                                            style={{
                                                fontWeight: style.bold ? 'bold' : 'normal',
                                                fontStyle: style.italic ? 'italic' : 'normal',
                                                textDecoration: style.underline ? 'underline' : 'none',
                                                fontSize: style.fontSize || '12px',
                                                textAlign: style.align || 'left',
                                                verticalAlign: style.valign || 'middle',
                                                color: style.color || 'inherit',
                                                backgroundColor: style.bg || (isSelected ? undefined : 'transparent'),
                                            }}
                                        >
                                            {isSelected ? (
                                                <input 
                                                    className="absolute inset-0 w-full h-full border-none outline-none px-2 bg-transparent font-bold text-primary" 
                                                    value={inputValue}
                                                    onChange={e => setInputValue(e.target.value)}
                                                    onKeyDown={handleKeyDown}
                                                    autoFocus
                                                />
                                            ) : (
                                                <span className="px-2">{value}</span>
                                            )}
                                        </td>
                                    );
                                })}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            <footer className="bg-slate-50 border-t p-2 px-6 flex justify-between items-center text-[9px] font-black uppercase text-slate-400 tracking-widest">
                <div className="flex gap-6">
                    <span className="flex items-center gap-1.5"><ShieldCheck className="h-3 w-3 text-green-600"/> SYSTEM SECURE</span>
                    <span className="flex items-center gap-1.5"><Activity className="h-3 w-3 text-primary"/> TERMINAL ONLINE</span>
                </div>
                <div>AAM HEALTH TRACK PRO SPREADSHEET V5.4</div>
            </footer>
        </div>
    );
}
