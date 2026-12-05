
"use client";

import React from 'react';
import { Card, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowLeft, User, UserX, Users, Search, ClipboardList } from 'lucide-react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function TBReportPage() {
  const router = useRouter();

  return (
    <div className="flex-1 space-y-4 p-8 pt-6 page-tb-register bg-slate-50/30">
      <div className="flex items-center justify-between space-y-2">
        <div className="flex items-center gap-4">
            <Button variant="default" size="lg" className="h-12 w-12 p-0 shadow-lg" onClick={() => router.back()}>
                <ArrowLeft className="h-6 w-6" />
            </Button>
            <h2 className="text-3xl font-black tracking-tighter uppercase text-slate-800">TB Master Register</h2>
        </div>
      </div>

       <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-8">
            <Link href="/tb-register/monthly-surveillance" className="group">
                <Card className="hover:shadow-xl hover:bg-white transition-all cursor-pointer border-none shadow-md rounded-[2rem] overflow-hidden">
                    <CardHeader className="bg-primary/5 group-hover:bg-primary/10 transition-colors">
                        <CardTitle className="flex items-center gap-3 text-lg font-black uppercase tracking-tight text-slate-800">
                            <div className="p-2 bg-primary text-white rounded-xl"><User /></div>
                            TB Patient Register
                        </CardTitle>
                        <CardDescription className="text-xs font-bold uppercase tracking-widest text-slate-500">View, add, and manage diagnosed TB cases</CardDescription>
                    </CardHeader>
                </Card>
            </Link>

            <Link href="/tb-register/suspect-list" className="group">
                <Card className="hover:shadow-xl hover:bg-white transition-all cursor-pointer border-none shadow-md rounded-[2rem] overflow-hidden">
                    <CardHeader className="bg-slate-800 text-white group-hover:bg-slate-900 transition-colors">
                        <CardTitle className="flex items-center gap-3 text-lg font-black uppercase tracking-tight">
                            <div className="p-2 bg-primary text-white rounded-xl"><Search /></div>
                            TB Suspect Register
                        </CardTitle>
                        <CardDescription className="text-slate-400 text-xs font-bold uppercase tracking-widest">Track suspected cases and specimen collection</CardDescription>
                    </CardHeader>
                </Card>
            </Link>

            <Link href="/tb-register/referral-report" className="group">
                <Card className="hover:shadow-xl hover:bg-white transition-all cursor-pointer border-none shadow-md rounded-[2rem] overflow-hidden">
                    <CardHeader className="bg-amber-50 group-hover:bg-amber-100 transition-colors">
                        <CardTitle className="flex items-center gap-3 text-lg font-black uppercase tracking-tight text-slate-800">
                            <div className="p-2 bg-amber-500 text-white rounded-xl"><ClipboardList /></div>
                            Sputum & Referral Index
                        </CardTitle>
                        <CardDescription className="text-xs font-bold uppercase tracking-widest text-slate-500">Monthly Sputum & Referral Statistics</CardDescription>
                    </CardHeader>
                </Card>
            </Link>

             <Link href="/tb-register/tpt-register" className="group">
                <Card className="hover:shadow-xl hover:bg-white transition-all cursor-pointer border-none shadow-md rounded-[2rem] overflow-hidden">
                    <CardHeader className="bg-slate-50 group-hover:bg-slate-100 transition-colors">
                        <CardTitle className="flex items-center gap-3 text-lg font-black uppercase tracking-tight text-slate-800">
                            <div className="p-2 bg-accent text-white rounded-xl"><Users /></div>
                            TB Patient TPT Register
                        </CardTitle>
                        <CardDescription className="text-xs font-bold uppercase tracking-widest text-slate-500">Manage preventive therapy for contacts</CardDescription>
                    </CardHeader>
                </Card>
            </Link>

             <Link href="/tb-register/old-patients" className="group">
                <Card className="hover:shadow-xl hover:bg-white transition-all cursor-pointer border-none shadow-md rounded-[2rem] overflow-hidden">
                    <CardHeader className="bg-slate-50 group-hover:bg-slate-100 transition-colors">
                        <CardTitle className="flex items-center gap-3 text-lg font-black uppercase tracking-tight text-slate-800">
                            <div className="p-2 bg-slate-400 text-white rounded-xl"><UserX/></div>
                            Old Patient List
                        </CardTitle>
                        <CardDescription className="text-xs font-bold uppercase tracking-widest text-slate-500">Archive of Cured/Defaulted TB patients</CardDescription>
                    </CardHeader>
                </Card>
            </Link>
       </div>
    </div>
  );
}
