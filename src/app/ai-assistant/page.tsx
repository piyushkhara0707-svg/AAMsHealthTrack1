
"use client";

import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Loader2, Sparkles, Bug, CheckCircle2, Wrench, SearchCode } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useToast } from '@/hooks/use-toast';
import { scanProject, type ScanProjectOutput } from '@/ai/flows/scan-project-flow';
import { fixIssue, type FixIssueOutput } from '@/ai/flows/fix-issue-flow';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';

export default function AiAssistantPage() {
    const router = useRouter();
    const { toast } = useToast();
    const [isScanning, setIsScanning] = useState(false);
    const [isFixing, setIsFixing] = useState<string | null>(null);
    const [scanResult, setScanResult] = useState<ScanProjectOutput | null>(null);
    const [fixedIssues, setFixedIssues] = useState<Set<string>>(new Set());

    const handleScanProject = async () => {
        setIsScanning(true);
        setScanResult(null);
        setFixedIssues(new Set());
        try {
            const result = await scanProject();
            setScanResult(result);
            if(result && result.foundIssues) {
                toast({
                    title: 'Scan Complete',
                    description: `AI found ${result.issues.length} potential issues. You can now apply fixes.`,
                });
            } else if (result) {
                 toast({
                    title: 'System Healthy',
                    description: 'No critical issues found in the project scan.',
                });
            }
        } catch (error) {
            console.error("Scan Error:", error);
            toast({ variant: 'destructive', title: 'Scan Failed' });
        } finally {
            setIsScanning(false);
        }
    };

    const handleFixIssue = async (issue: any) => {
        setIsFixing(issue.filePath);
        try {
            const result = await fixIssue({
                filePath: issue.filePath,
                error: issue.error,
                suggestion: issue.suggestion
            });
            
            if (result && result.success) {
                setFixedIssues(prev => {
                    const next = new Set(prev);
                    next.add(issue.filePath);
                    return next;
                });
                toast({
                    title: 'Issue Fixed',
                    description: result.message,
                });
            }
        } catch (error) {
            toast({ variant: 'destructive', title: 'Fix Failed', description: 'Could not apply the fix automatically.' });
        } finally {
            setIsFixing(null);
        }
    };

    return (
        <div className="flex-1 space-y-6 p-4 md:p-8 pt-6 bg-slate-50/30 min-h-screen">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                <div className="flex items-center gap-4 text-left">
                    <Button variant="default" size="lg" className="h-12 w-12 p-0 shadow-lg" onClick={() => router.back()}>
                        <ArrowLeft className="h-6 w-6" />
                    </Button>
                    <div className="flex flex-col">
                        <h2 className="text-3xl font-black tracking-tighter uppercase text-slate-800 leading-none">AI Maintenance Hub</h2>
                        <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.3em] opacity-60 mt-1 leading-none">System Health & Automated Repair</p>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <Card className="lg:col-span-1 border-none shadow-xl rounded-3xl overflow-hidden bg-white h-fit text-left">
                    <CardHeader className="bg-slate-800 text-white">
                        <CardTitle className="text-sm font-black uppercase tracking-widest flex items-center gap-2 leading-none">
                            <SearchCode className="h-4 w-4 text-primary"/> Phase 1: Diagnosis
                        </CardTitle>
                        <CardDescription className="text-slate-400 text-[10px] font-bold uppercase mt-1 leading-none">Scan project source code for anomalies</CardDescription>
                    </CardHeader>
                    <CardContent className="p-6 space-y-4">
                        <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 mb-4 text-left">
                            <p className="text-xs font-bold text-slate-600 leading-relaxed">
                                AI project scanner analyzes your local files to identify logic errors, performance bottlenecks, and potential UX improvements.
                            </p>
                        </div>
                        <Button 
                            onClick={handleScanProject} 
                            disabled={isScanning}
                            className="w-full h-14 font-black uppercase tracking-widest shadow-lg shadow-primary/20 rounded-2xl leading-none"
                        >
                            {isScanning ? (
                                <><Loader2 className="mr-2 h-5 w-5 animate-spin" /> SCANNING ENGINE...</>
                            ) : (
                                <><Bug className="mr-2 h-5 w-5" /> FIND PROJECT ISSUES</>
                            )}
                        </Button>
                    </CardContent>
                </Card>

                <Card className="lg:col-span-2 border-none shadow-2xl rounded-[2.5rem] overflow-hidden bg-white min-h-[400px] text-left">
                    <CardHeader className="bg-white border-b border-slate-100 p-8">
                        <div className="flex justify-between items-center">
                            <div className="flex flex-col text-left">
                                <CardTitle className="text-2xl font-black uppercase tracking-tight text-slate-800 leading-none">Phase 2: Repair Hub</CardTitle>
                                <CardDescription className="text-[10px] font-black uppercase tracking-widest text-slate-400 mt-2 leading-none">Automated Resolution Portal</CardDescription>
                            </div>
                            {scanResult && (
                                <Badge variant={scanResult.foundIssues ? "destructive" : "default"} className="font-black text-[10px] px-4 py-1 uppercase border-none h-6 leading-none">
                                    {scanResult.foundIssues ? `${scanResult.issues.length} ANOMALIES FOUND` : 'SYSTEM HEALTHY'}
                                </Badge>
                            )}
                        </div>
                    </CardHeader>
                    <CardContent className="p-8">
                        {!scanResult && !isScanning ? (
                            <div className="flex flex-col items-center justify-center py-20 opacity-20 text-slate-400">
                                <Wrench className="h-20 w-20 mb-4" />
                                <p className="font-black uppercase tracking-tighter text-xl text-center leading-tight">Run Diagnosis to Populate<br/>Repair Queue</p>
                            </div>
                        ) : isScanning ? (
                            <div className="flex flex-col items-center justify-center py-20 gap-4">
                                <div className="relative h-16 w-16">
                                    <div className="absolute inset-0 border-4 border-primary/20 rounded-full" />
                                    <div className="absolute inset-0 border-4 border-primary border-t-transparent rounded-full animate-spin" />
                                </div>
                                <p className="font-black uppercase text-[10px] tracking-[0.3em] text-primary leading-none">Analyzing Repository Architecture...</p>
                            </div>
                        ) : scanResult?.foundIssues ? (
                            <div className="space-y-6">
                                {scanResult.issues.map((issue, index) => {
                                    const isFixed = fixedIssues.has(issue.filePath);
                                    const processing = isFixing === issue.filePath;

                                    return (
                                        <Card key={index} className={cn(
                                            "border-2 transition-all rounded-3xl overflow-hidden text-left",
                                            isFixed ? "bg-green-50/50 border-green-100" : "bg-white border-slate-100"
                                        )}>
                                            <div className="p-6 flex flex-col md:flex-row justify-between gap-6">
                                                <div className="flex-1 space-y-3">
                                                    <div className="flex items-center gap-2">
                                                        <Badge variant="outline" className="font-mono text-[9px] font-black tracking-tighter border-slate-200 h-5 leading-none">
                                                            {issue.filePath}
                                                        </Badge>
                                                        {isFixed && (
                                                            <Badge className="bg-green-600 text-white border-none font-black text-[8px] uppercase px-2 h-4 leading-none">RESOLVED</Badge>
                                                        )}
                                                    </div>
                                                    <div className="space-y-1">
                                                        <p className="text-xs font-black uppercase text-slate-800 tracking-tight leading-none">Issue Detected:</p>
                                                        <p className="text-sm font-bold text-slate-600 leading-relaxed">{issue.error}</p>
                                                    </div>
                                                    <div className="space-y-1 bg-slate-50 p-3 rounded-xl border border-slate-100">
                                                        <p className="text-[9px] font-black uppercase text-primary tracking-widest leading-none">Suggested Fix:</p>
                                                        <p className="text-[11px] font-bold text-slate-700 italic leading-snug">{issue.suggestion}</p>
                                                    </div>
                                                </div>
                                                <div className="flex items-center">
                                                    <Button 
                                                        disabled={isFixed || !!isFixing}
                                                        onClick={() => handleFixIssue(issue)}
                                                        variant={isFixed ? "ghost" : "default"}
                                                        className={cn(
                                                            "w-full md:w-40 h-12 font-black uppercase text-[10px] tracking-widest rounded-xl transition-all shadow-lg leading-none",
                                                            isFixed ? "text-green-600 cursor-default" : "shadow-primary/20"
                                                        )}
                                                    >
                                                        {processing ? (
                                                            <><Loader2 className="mr-2 h-3.5 w-3.5 animate-spin"/> APPLYING...</>
                                                        ) : isFixed ? (
                                                            <><CheckCircle2 className="mr-2 h-4 w-4"/> FIXED</>
                                                        ) : (
                                                            <><Wrench className="mr-2 h-4 w-4"/> FIX ISSUE</>
                                                        )}
                                                    </Button>
                                                </div>
                                            </div>
                                        </Card>
                                    );
                                })}
                            </div>
                        ) : (
                            <div className="flex flex-col items-center justify-center py-20 text-center">
                                <CheckCircle2 className="h-16 w-16 text-green-500 mb-4" />
                                <p className="text-xl font-black uppercase tracking-tighter text-slate-800 leading-none">Project Integrity Confirmed</p>
                                <p className="text-xs font-bold text-slate-400 mt-2 uppercase tracking-widest leading-none">No repairs required at this time.</p>
                            </div>
                        )}
                    </CardContent>
                    <CardFooter className="bg-slate-50 border-t py-4 flex justify-center">
                        <p className="text-[10px] font-black uppercase text-slate-400 tracking-[0.5em] leading-none">AAM System Health Protocol Sync Active</p>
                    </CardFooter>
                </Card>
            </div>
        </div>
    );
}
